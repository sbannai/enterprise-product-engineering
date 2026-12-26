import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import pg from "pg";
import { PostgresWorkflowOutboxStore } from "../dist/packages/workflows/postgres-workflow-outbox-store.js";
import { WorkflowOutboxWorker } from "../dist/packages/workflows/workflow-outbox-worker.js";
import { replayWorkflowOutboxDeadLetter } from "../dist/packages/workflows/workflow-outbox-dead-letter-replay.js";
import { reconcileWorkflowOutboxNeedsAttention } from "../dist/packages/workflows/workflow-outbox-reconciliation.js";

const workerUrlA = process.env.EPER_WORKFLOW_OUTBOX_TEST_DATABASE_URL;
const workerUrlB = process.env.EPER_WORKFLOW_OUTBOX_TEST_DATABASE_URL_B;
const adminUrl = process.env.DATABASE_URL;
const workflowAdminUrl = process.env.EPER_WORKFLOW_OUTBOX_ADMIN_DATABASE_URL;

test("ambiguous provider outcome is parked and requires audited reconciliation before retry", {
  skip: !workerUrlA || !workerUrlB || !adminUrl || !workflowAdminUrl,
}, async () => {
  const admin = new pg.Pool({ connectionString: adminUrl, max: 1 });
  const workflowAdmin = new pg.Pool({ connectionString: workflowAdminUrl, max: 2 });
  const poolA = new pg.Pool({
    connectionString: workerUrlA, max: 2, connectionTimeoutMillis: 5000,
    application_name: "eper-outbox-needs-attention-worker-a",
  });
  const poolB = new pg.Pool({
    connectionString: workerUrlB, max: 2, connectionTimeoutMillis: 5000,
    application_name: "eper-outbox-needs-attention-worker-b",
  });

  const token = randomUUID();
  const tenantId = "tenant-attn-" + token;
  const applicationId = "app-attn-" + token;
  const actorId = "operator-01";
  const workflowId = "workflow-needs-attention";
  const instanceId = randomUUID();
  const transitionId = randomUUID();
  const eventId = randomUUID();
  const correlationId = randomUUID();
  const digest = createHash("sha256").update(token).digest("hex");
  const context = { tenantId, applicationId };
  const auditContext = {
    tenantId, applicationId, actorId, correlationId, environment: "sandbox",
  };

  const storeA = new PostgresWorkflowOutboxStore(poolA);
  const storeB = new PostgresWorkflowOutboxStore(poolB);
  let dispatchCalls = 0;

  const ambiguousWorker = new WorkflowOutboxWorker(storeA, {
    async dispatch() {
      dispatchCalls += 1;
      // Simulate an unknown provider result: the side effect may have happened.
      throw new Error("synthetic provider response lost after submission");
    },
  }, {
    workerId: "worker-attention-a",
    maxAttempts: 8,
    baseRetryDelaySeconds: 0,
    maxRetryDelaySeconds: 1,
  });

  const delivered = new Set();
  const retryWorker = new WorkflowOutboxWorker(storeB, {
    async dispatch(event) {
      // Synthetic sink only: no network or provider calls.
      delivered.add(event.eventId);
    },
  }, {
    workerId: "worker-attention-b",
    maxAttempts: 8,
    baseRetryDelaySeconds: 0,
    maxRetryDelaySeconds: 1,
  });

  try {
    await admin.query(
      `INSERT INTO public.eper_tenant_application_assignment
        (tenant_id, application_id, assigned_by, updated_by)
       VALUES ($1,$2,'needs-attention-test','needs-attention-test')`,
      [tenantId, applicationId],
    );

    await admin.query(
      `INSERT INTO public.eper_actor_application_assignment
        (tenant_id, actor_id, application_id, assigned_by, updated_by)
       VALUES ($1,$2,$3,'needs-attention-test','needs-attention-test')`,
      [tenantId, actorId, applicationId],
    );

    await admin.query(
      `INSERT INTO public.eper_workflow_role_definition
        (tenant_id, application_id, role_id, name, permissions, created_by, updated_by)
       VALUES ($1,$2,'workflow-admin','Workflow Admin',
               '["workflow:admin"]'::jsonb,'needs-attention-test','needs-attention-test')`,
      [tenantId, applicationId],
    );

    await admin.query(
      `INSERT INTO public.eper_workflow_actor_role_assignment
        (tenant_id, application_id, actor_id, role_id, assigned_by, updated_by)
       VALUES ($1,$2,$3,'workflow-admin','needs-attention-test','needs-attention-test')`,
      [tenantId, applicationId, actorId],
    );

    await admin.query(
      `INSERT INTO public.eper_workflow_definition_versions
        (tenant_id, application_id, workflow_id, definition_version, definition,
         definition_digest, publication_status, published_by)
       VALUES ($1,$2,$3,1,'{}'::jsonb,$4,'active','needs-attention-test')`,
      [tenantId, applicationId, workflowId, digest],
    );

    await admin.query(
      `INSERT INTO public.eper_workflow_instances
        (tenant_id, application_id, instance_id, workflow_id, definition_version,
         definition_digest, status, current_activity_id, data, version, created_by)
       VALUES ($1,$2,$3,$4,1,$5,'running','start','{}'::jsonb,1,'needs-attention-test')`,
      [tenantId, applicationId, instanceId, workflowId, digest],
    );

    await admin.query(
      `INSERT INTO public.eper_workflow_transitions
        (tenant_id, application_id, transition_id, instance_id, action, actor_id,
         expected_version, resulting_version, idempotency_key, request_fingerprint, correlation_id)
       VALUES ($1,$2,$3,$4,'start','needs-attention-test',0,1,$5,$6,$7)`,
      [tenantId, applicationId, transitionId, instanceId, "attention-" + token, digest, correlationId],
    );

    await admin.query(
      `INSERT INTO public.eper_workflow_outbox_events
        (tenant_id, application_id, event_id, instance_id, transition_id,
         event_type, event_version, payload)
       VALUES ($1,$2,$3,$4,$5,'workflow.instance.started',1,'{}'::jsonb)`,
      [tenantId, applicationId, eventId, instanceId, transitionId],
    );

    await admin.query(
      `INSERT INTO public.eper_workflow_outbox_delivery
        (tenant_id, application_id, event_id)
       VALUES ($1,$2,$3)`,
      [tenantId, applicationId, eventId],
    );

    // Unknown provider outcome must be parked, not automatically retried.
    const first = await ambiguousWorker.runOnce(context, 1);
    assert.deepEqual(first, {
      claimed: 1,
      delivered: 0,
      retried: 0,
      deadLettered: 0,
      needsAttention: 1,
      leaseLost: 0,
      interrupted: 0,
    });
    assert.equal(dispatchCalls, 1);

    const parked = await admin.query(
      `SELECT delivery_status, attempts, last_error, locked_at, locked_by
         FROM public.eper_workflow_outbox_delivery
        WHERE tenant_id = $1 AND application_id = $2 AND event_id = $3`,
      [tenantId, applicationId, eventId],
    );
    assert.equal(parked.rows[0].delivery_status, "needs_attention");
    assert.equal(Number(parked.rows[0].attempts), 1);
    assert.equal(parked.rows[0].last_error, "WORKFLOW_OUTBOX_DISPATCH_OUTCOME_UNKNOWN");
    assert.equal(parked.rows[0].locked_at, null);
    assert.equal(parked.rows[0].locked_by, null);

    // A second worker cannot claim or redispatch the ambiguous event.
    const second = await retryWorker.runOnce(context, 1);
    assert.equal(second.claimed, 0);
    assert.equal(dispatchCalls, 1);

    // It is not part of the ordinary dead-letter queue or replay path.
    const deadLetters = await storeA.listDeadLetters(context, 50);
    assert.equal(deadLetters.some(item => item.event.eventId === eventId), false);

    await assert.rejects(
      replayWorkflowOutboxDeadLetter(workflowAdmin, auditContext, {
        eventId,
        workerId: "operator-console",
        reason: "Must not use dead-letter replay for an ambiguous event",
        idempotencyKey: "attention-replay-" + token.slice(0, 24),
      }),
      error => error instanceof Error &&
        error.message === "WORKFLOW_OUTBOX_REPLAY_NOT_DEAD_LETTERED",
    );

    // Explicit administrator decision is the only path back to pending.
    const reconciliationInput = {
      eventId,
      decision: "confirm_safe_to_retry",
      reason: "Provider outcome checked; no external side effect occurred",
      idempotencyKey: "attention-reconcile-" + token.slice(0, 24),
      maxAttempts: 8,
    };

    const reconciliation = await reconcileWorkflowOutboxNeedsAttention(
      workflowAdmin, auditContext, reconciliationInput,
    );
    assert.equal(reconciliation.eventId, eventId);
    assert.equal(reconciliation.decision, "confirm_safe_to_retry");
    assert.equal(reconciliation.priorAttempts, 1);
    assert.equal(reconciliation.alreadyApplied, false);

    const duplicate = await reconcileWorkflowOutboxNeedsAttention(
      workflowAdmin, auditContext, reconciliationInput,
    );
    assert.equal(duplicate.reconciliationId, reconciliation.reconciliationId);
    assert.equal(duplicate.auditEventId, reconciliation.auditEventId);
    assert.equal(duplicate.alreadyApplied, true);

    // Retry uses the original event ID and preserves the attempt count.
    const retried = await retryWorker.runOnce(context, 1);
    assert.deepEqual(retried, {
      claimed: 1,
      delivered: 1,
      retried: 0,
      deadLettered: 0,
      needsAttention: 0,
      leaseLost: 0,
      interrupted: 0,
    });
    assert.deepEqual([...delivered], [eventId]);

    const noDuplicate = await retryWorker.runOnce(context, 1);
    assert.equal(noDuplicate.claimed, 0);

    const final = await admin.query(
      `SELECT delivery_status, attempts, claim_generation, last_error
         FROM public.eper_workflow_outbox_delivery
        WHERE tenant_id = $1 AND application_id = $2 AND event_id = $3`,
      [tenantId, applicationId, eventId],
    );
    assert.equal(final.rows[0].delivery_status, "delivered");
    assert.equal(Number(final.rows[0].attempts), 2);
    assert.equal(Number(final.rows[0].claim_generation), 2);
    assert.equal(final.rows[0].last_error, null);

    const reconciliationRows = await admin.query(
      `SELECT decision, prior_attempts, audit_event_id
         FROM public.eper_workflow_outbox_reconciliation_audit
        WHERE tenant_id = $1 AND application_id = $2 AND event_id = $3`,
      [tenantId, applicationId, eventId],
    );
    assert.equal(reconciliationRows.rowCount, 1);
    assert.equal(reconciliationRows.rows[0].decision, "confirm_safe_to_retry");
    assert.equal(Number(reconciliationRows.rows[0].prior_attempts), 1);
    assert.equal(reconciliationRows.rows[0].audit_event_id, reconciliation.auditEventId);

    const auditRows = await admin.query(
      `SELECT count(*)::int AS count
         FROM public.eper_audit_events
        WHERE tenant_id = $1 AND application_id = $2
          AND action = 'workflow.outbox.reconciliation.confirmed_safe_to_retry'
          AND resource_id = $3`,
      [tenantId, applicationId, eventId],
    );
    assert.equal(auditRows.rows[0].count, 1);
  } finally {
    await poolA.end();
    await poolB.end();
    await workflowAdmin.end();
    await admin.end();
  }
});
