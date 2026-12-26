import test from "node:test";
import assert from "node:assert/strict";
import { reconcileWorkflowOutboxNeedsAttention } from "../dist/packages/workflows/workflow-outbox-reconciliation.js";

const context = {
  tenantId: "tenant-a",
  applicationId: "app-a",
  actorId: "operator-1",
  correlationId: "corr-001",
  environment: "sandbox",
};

const input = {
  eventId: "123e4567-e89b-42d3-a456-426614174000",
  decision: "confirm_delivered",
  reason: "Provider confirmed successful delivery during incident review",
  idempotencyKey: "reconciliation-request-0001",
};

function mockPool({
  authorized = true,
  needsAttention = true,
  attempts = 3,
  prior = null,
} = {}) {
  const calls = [];

  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });

      if (sql.includes("eper_assert_workflow_outbox_admin_authorized")) {
        if (!authorized) {
          throw new Error("EPER_WORKFLOW_OUTBOX_ADMIN_PERMISSION_DENIED");
        }
        return { rows: [{ role_id: "workflow-admin" }], rowCount: 1 };
      }

      if (sql.includes("FROM eper_workflow_outbox_reconciliation_audit")) {
        return { rows: prior ? [prior] : [], rowCount: prior ? 1 : 0 };
      }

      if (
        sql.includes("FROM eper_workflow_outbox_delivery") &&
        sql.includes("FOR UPDATE")
      ) {
        return {
          rows: needsAttention
            ? [{ attempts, last_error: "PROVIDER_OUTCOME_AMBIGUOUS" }]
            : [],
          rowCount: needsAttention ? 1 : 0,
        };
      }

      if (sql.includes("SELECT last_event_hash")) {
        return { rows: [{ last_event_hash: null }], rowCount: 1 };
      }

      if (sql.includes("INSERT INTO eper_audit_events")) {
        return { rows: [], rowCount: 1 };
      }

      if (sql.includes("INSERT INTO eper_workflow_outbox_reconciliation_audit")) {
        return { rows: [], rowCount: 1 };
      }

      if (sql.includes("UPDATE eper_workflow_outbox_delivery")) {
        return { rows: [{ event_id: input.eventId }], rowCount: 1 };
      }

      return { rows: [], rowCount: 1 };
    },

    release() {
      calls.push({ sql: "RELEASE", values: [] });
    },
  };

  return {
    calls,
    pool: {
      async connect() {
        return client;
      },
    },
  };
}

test("confirm delivered requires admin authorization and app-scoped RLS", async () => {
  const { pool, calls } = mockPool();
  const result = await reconcileWorkflowOutboxNeedsAttention(pool, context, input);

  assert.equal(result.eventId, input.eventId);
  assert.equal(result.decision, "confirm_delivered");
  assert.equal(result.priorAttempts, 3);
  assert.equal(result.alreadyApplied, false);
  assert.match(result.reconciliationId, /^[0-9a-f-]{36}$/i);
  assert.match(result.auditEventId, /^[0-9a-f-]{36}$/i);

  assert.ok(calls.some(c => c.sql.includes("set_config('eper.tenant_id'")));
  assert.ok(calls.some(c => c.sql.includes("set_config('eper.application_id'")));
  const authorizationCall = calls.find(
    c => c.sql.includes("eper_assert_workflow_outbox_admin_authorized"),
  );
  assert.ok(authorizationCall, "database authorization function must be called");
  assert.deepEqual(authorizationCall.values, [
    context.tenantId, context.applicationId, context.actorId,
  ]);
  assert.ok(calls.some(c => c.sql.includes("pg_advisory_xact_lock(hashtextextended($1, 0))")));

  const auditInsert = calls.find(c => c.sql.includes("INSERT INTO eper_audit_events"));
  assert.ok(auditInsert, "hash-chained audit event must be appended");

  const reconciliationInsert = calls.find(
    c => c.sql.includes("INSERT INTO eper_workflow_outbox_reconciliation_audit"),
  );
  assert.ok(reconciliationInsert, "dedicated reconciliation record must be appended");
  assert.equal(reconciliationInsert.values[10], result.auditEventId);

  const update = calls.find(c => c.sql.includes("UPDATE eper_workflow_outbox_delivery"));
  assert.match(update.sql, /delivery_status = 'delivered'/);
  assert.match(update.sql, /delivered_at = clock_timestamp\(\)/);

  assert.ok(calls.some(c => c.sql === "COMMIT"));
  assert.equal(calls.at(-1).sql, "RELEASE");
});

test("confirm safe to retry preserves attempts and only requeues within budget", async () => {
  const { pool, calls } = mockPool({ attempts: 4 });

  const result = await reconcileWorkflowOutboxNeedsAttention(pool, context, {
    ...input,
    decision: "confirm_safe_to_retry",
    idempotencyKey: "reconciliation-retry-0001",
  });

  assert.equal(result.priorAttempts, 4);

  const update = calls.find(c => c.sql.includes("UPDATE eper_workflow_outbox_delivery"));
  assert.match(update.sql, /delivery_status = 'pending'/);
  assert.match(update.sql, /attempts < \$4::int/);
  assert.doesNotMatch(update.sql, /SET[^;]*attempts\s*=/i);
  assert.equal(update.values[3], 8);
});

test("reconciliation applies the configured retry budget", async () => {
  const { pool, calls } = mockPool({ attempts: 4 });

  await reconcileWorkflowOutboxNeedsAttention(pool, context, {
    ...input,
    decision: "confirm_safe_to_retry",
    idempotencyKey: "reconciliation-configured-budget-0001",
    maxAttempts: 5,
  });

  const update = calls.find(c => c.sql.includes("UPDATE eper_workflow_outbox_delivery"));
  assert.equal(update.values[3], 5);
});

test("reconciliation rejects an event at the configured retry budget", async () => {
  const { pool, calls } = mockPool({ attempts: 4 });

  await assert.rejects(
    () => reconcileWorkflowOutboxNeedsAttention(pool, context, {
      ...input,
      decision: "confirm_safe_to_retry",
      idempotencyKey: "reconciliation-configured-exhausted-0001",
      maxAttempts: 4,
    }),
    /WORKFLOW_OUTBOX_RECONCILIATION_RETRY_BUDGET_EXHAUSTED/,
  );

  assert.ok(!calls.some(c => c.sql.includes("INSERT INTO eper_audit_events")));
  assert.ok(!calls.some(c => c.sql.includes("UPDATE eper_workflow_outbox_delivery")));
});

test("confirm safe to retry rejects exhausted retry budget without audit", async () => {
  const { pool, calls } = mockPool({ attempts: 8 });

  await assert.rejects(
    () => reconcileWorkflowOutboxNeedsAttention(pool, context, {
      ...input,
      decision: "confirm_safe_to_retry",
      idempotencyKey: "reconciliation-exhausted-0001",
    }),
    /WORKFLOW_OUTBOX_RECONCILIATION_RETRY_BUDGET_EXHAUSTED/,
  );

  assert.ok(!calls.some(c => c.sql.includes("INSERT INTO eper_audit_events")));
  assert.ok(!calls.some(c => c.sql.includes("UPDATE eper_workflow_outbox_delivery")));
  assert.ok(calls.some(c => c.sql === "ROLLBACK"));
});

test("reconciliation denies actors without workflow admin", async () => {
  const { pool, calls } = mockPool({ authorized: false });

  await assert.rejects(
    () => reconcileWorkflowOutboxNeedsAttention(pool, context, input),
    /EPER_WORKFLOW_OUTBOX_ADMIN_PERMISSION_DENIED/,
  );

  assert.ok(!calls.some(c => c.sql.includes("INSERT INTO eper_audit_events")));
  assert.ok(calls.some(c => c.sql === "ROLLBACK"));
});

test("reconciliation rejects events outside needs_attention without audit side effects", async () => {
  const { pool, calls } = mockPool({ needsAttention: false });

  await assert.rejects(
    () => reconcileWorkflowOutboxNeedsAttention(pool, context, input),
    /WORKFLOW_OUTBOX_RECONCILIATION_NOT_NEEDS_ATTENTION/,
  );

  assert.ok(!calls.some(c => c.sql.includes("INSERT INTO eper_audit_events")));
  assert.ok(calls.some(c => c.sql === "ROLLBACK"));
});

test("reconciliation is idempotent for the same key, event and decision", async () => {
  const prior = {
    reconciliation_id: "223e4567-e89b-42d3-a456-426614174000",
    audit_event_id: "323e4567-e89b-42d3-a456-426614174000",
    event_id: input.eventId,
    decision: "confirm_delivered",
    prior_attempts: 3,
  };

  const { pool, calls } = mockPool({ prior });
  const result = await reconcileWorkflowOutboxNeedsAttention(pool, context, input);

  assert.deepEqual(result, {
    reconciliationId: prior.reconciliation_id,
    auditEventId: prior.audit_event_id,
    eventId: input.eventId,
    decision: "confirm_delivered",
    priorAttempts: 3,
    alreadyApplied: true,
  });

  assert.ok(!calls.some(c => c.sql.includes("UPDATE eper_workflow_outbox_delivery")));
  assert.ok(!calls.some(c => c.sql.includes("INSERT INTO eper_audit_events")));
});

test("reconciliation rejects an idempotency key reused for another event", async () => {
  const prior = {
    reconciliation_id: "223e4567-e89b-42d3-a456-426614174000",
    audit_event_id: "323e4567-e89b-42d3-a456-426614174000",
    event_id: "423e4567-e89b-42d3-a456-426614174000",
    decision: "confirm_delivered",
    prior_attempts: 3,
  };

  const { pool } = mockPool({ prior });

  await assert.rejects(
    () => reconcileWorkflowOutboxNeedsAttention(pool, context, input),
    /WORKFLOW_OUTBOX_RECONCILIATION_IDEMPOTENCY_CONFLICT/,
  );
});

test("reconciliation rejects an idempotency key reused for another decision", async () => {
  const prior = {
    reconciliation_id: "223e4567-e89b-42d3-a456-426614174000",
    audit_event_id: "323e4567-e89b-42d3-a456-426614174000",
    event_id: input.eventId,
    decision: "confirm_safe_to_retry",
    prior_attempts: 3,
  };

  const { pool } = mockPool({ prior });

  await assert.rejects(
    () => reconcileWorkflowOutboxNeedsAttention(pool, context, input),
    /WORKFLOW_OUTBOX_RECONCILIATION_IDEMPOTENCY_CONFLICT/,
  );
});

test("reconciliation validates reason and idempotency key before connecting", async () => {
  const { pool, calls } = mockPool();

  await assert.rejects(
    () => reconcileWorkflowOutboxNeedsAttention(pool, context, {
      ...input,
      reason: " ",
    }),
    /WORKFLOW_OUTBOX_RECONCILIATION_REASON_REQUIRED/,
  );

  await assert.rejects(
    () => reconcileWorkflowOutboxNeedsAttention(pool, context, {
      ...input,
      idempotencyKey: "short",
    }),
    /WORKFLOW_OUTBOX_RECONCILIATION_IDEMPOTENCY_KEY_INVALID/,
  );

  await assert.rejects(
    () => reconcileWorkflowOutboxNeedsAttention(pool, context, {
      ...input,
      idempotencyKey: " reconciliation-request-0001",
    }),
    /WORKFLOW_OUTBOX_RECONCILIATION_IDEMPOTENCY_KEY_INVALID/,
  );

  assert.equal(calls.length, 0);
});
