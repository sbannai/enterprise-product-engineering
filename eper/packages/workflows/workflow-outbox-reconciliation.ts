import { randomUUID } from "node:crypto";
import { DEFAULT_WORKFLOW_OUTBOX_MAX_ATTEMPTS } from "./workflow-outbox-retry-policy.js";
import {
  appendAuditEventInTransaction,
  type AuditEnvironment,
  type AuditSqlClient,
  type AuditSqlPool,
} from "../audit/audit-event-store.js";

export interface WorkflowOutboxReconciliationContext {
  tenantId: string;
  applicationId: string;
  actorId: string;
  correlationId: string;
  environment: AuditEnvironment;
}

export type WorkflowOutboxReconciliationDecision =
  | "confirm_delivered"
  | "confirm_safe_to_retry";

export interface WorkflowOutboxReconciliationResult {
  reconciliationId: string;
  auditEventId: string;
  eventId: string;
  decision: WorkflowOutboxReconciliationDecision;
  priorAttempts: number;
  alreadyApplied: boolean;
}

function validateId(value: string, name: string): void {
  if (typeof value !== "string" || !/^[a-zA-Z0-9._-]{2,128}$/.test(value)) {
    throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_INVALID_" + name.toUpperCase());
  }
}

function validateUuid(value: string): void {
  if (
    typeof value !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  ) {
    throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_EVENT_ID_INVALID");
  }
}

async function setRls(
  client: AuditSqlClient,
  context: WorkflowOutboxReconciliationContext,
): Promise<void> {
  await client.query("SELECT set_config('eper.tenant_id', $1, true)", [context.tenantId]);
  await client.query("SELECT set_config('eper.application_id', $1, true)", [context.applicationId]);
}

/**
 * Resolves an ambiguous provider outcome through an explicit, audited decision.
 * The original event identity and attempt count are preserved.
 */
export async function reconcileWorkflowOutboxNeedsAttention(
  pool: AuditSqlPool,
  context: WorkflowOutboxReconciliationContext,
  input: {
    eventId: string;
    decision: WorkflowOutboxReconciliationDecision;
    reason: string;
    idempotencyKey: string;
    maxAttempts?: number;
  },
): Promise<WorkflowOutboxReconciliationResult> {
  validateId(context.tenantId, "tenantId");
  validateId(context.applicationId, "applicationId");
  validateId(context.actorId, "actorId");
  validateId(context.correlationId, "correlationId");

  if (!["production", "uat", "sandbox"].includes(context.environment)) {
    throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_ENVIRONMENT_INVALID");
  }

  validateUuid(input.eventId);

  if (
    input.decision !== "confirm_delivered" &&
    input.decision !== "confirm_safe_to_retry"
  ) {
    throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_DECISION_INVALID");
  }

  if (
    typeof input.reason !== "string" ||
    !input.reason.trim() ||
    input.reason.length > 2000
  ) {
    throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_REASON_REQUIRED");
  }

  if (
    typeof input.idempotencyKey !== "string" ||
    input.idempotencyKey !== input.idempotencyKey.trim() ||
    input.idempotencyKey.trim().length < 16 ||
    input.idempotencyKey.length > 128
  ) {
    throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_IDEMPOTENCY_KEY_INVALID");
  }

  const maxAttempts = input.maxAttempts ?? DEFAULT_WORKFLOW_OUTBOX_MAX_ATTEMPTS;
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 100) {
    throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_MAX_ATTEMPTS_INVALID");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await setRls(client, context);

    const authorization = await client.query<{ role_id: string }>(
      `SELECT public.eper_assert_workflow_outbox_admin_authorized($1, $2, $3) AS role_id`,
      [context.tenantId, context.applicationId, context.actorId],
    );

    await client.query(
      "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
      [context.tenantId + ":" + context.applicationId + ":" + input.idempotencyKey],
    );

    const prior = await client.query<{
      reconciliation_id: string;
      audit_event_id: string;
      event_id: string;
      decision: WorkflowOutboxReconciliationDecision;
      prior_attempts: number | string;
    }>(
      `SELECT reconciliation_id, audit_event_id, event_id, decision, prior_attempts
         FROM eper_workflow_outbox_reconciliation_audit
        WHERE tenant_id = $1
          AND application_id = $2
          AND idempotency_key = $3`,
      [context.tenantId, context.applicationId, input.idempotencyKey],
    );

    if (prior.rows[0]) {
      if (
        prior.rows[0].event_id !== input.eventId ||
        prior.rows[0].decision !== input.decision
      ) {
        throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_IDEMPOTENCY_CONFLICT");
      }

      await client.query("COMMIT");

      return {
        reconciliationId: prior.rows[0].reconciliation_id,
        auditEventId: prior.rows[0].audit_event_id,
        eventId: prior.rows[0].event_id,
        decision: prior.rows[0].decision,
        priorAttempts: Number(prior.rows[0].prior_attempts),
        alreadyApplied: true,
      };
    }

    const delivery = await client.query<{
      attempts: number | string;
      last_error: string | null;
    }>(
      `SELECT attempts, last_error
         FROM eper_workflow_outbox_delivery
        WHERE tenant_id = $1
          AND application_id = $2
          AND event_id = $3
          AND delivery_status = 'needs_attention'
        FOR UPDATE`,
      [context.tenantId, context.applicationId, input.eventId],
    );

    if (!delivery.rows[0]) {
      throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_NOT_NEEDS_ATTENTION");
    }

    const priorAttempts = Number(delivery.rows[0].attempts);
    const priorLastError = delivery.rows[0].last_error;

    if (
      input.decision === "confirm_safe_to_retry" &&
      priorAttempts >= maxAttempts
    ) {
      throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_RETRY_BUDGET_EXHAUSTED");
    }

    const reconciliationId = randomUUID();
    const action = input.decision === "confirm_delivered"
      ? "workflow.outbox.reconciliation.confirmed_delivered"
      : "workflow.outbox.reconciliation.confirmed_safe_to_retry";

    const audit = await appendAuditEventInTransaction(client, {
      tenantId: context.tenantId,
      applicationId: context.applicationId,
      environment: context.environment,
      actorType: "human",
      actorId: context.actorId,
      effectiveRoles: [authorization.rows[0].role_id],
      action,
      outcome: "success",
      reasonCode: "OPERATOR_RECONCILIATION",
      resourceType: "workflow_outbox_event",
      resourceId: input.eventId,
      operationId: reconciliationId,
      correlationId: context.correlationId,
      source: "api",
      operationName: "workflow-outbox-reconciliation",
      idempotencyKey: input.idempotencyKey,
      payload: {
        reconciliationId,
        eventId: input.eventId,
        decision: input.decision,
        priorAttempts,
        grantedPermission: "workflow:admin",
        reason: input.reason.trim(),
      },
    });

    await client.query(
      `INSERT INTO eper_workflow_outbox_reconciliation_audit (
         tenant_id, application_id, reconciliation_id, event_id, actor_id,
         decision, reason, idempotency_key, prior_attempts, prior_last_error,
         audit_event_id
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        context.tenantId,
        context.applicationId,
        reconciliationId,
        input.eventId,
        context.actorId,
        input.decision,
        input.reason.trim(),
        input.idempotencyKey,
        priorAttempts,
        priorLastError,
        audit.eventId,
      ],
    );

    const updated = await client.query<{ event_id: string }>(
      input.decision === "confirm_delivered"
        ? `UPDATE eper_workflow_outbox_delivery
              SET delivery_status = 'delivered',
                  delivered_at = clock_timestamp(),
                  locked_at = NULL,
                  locked_by = NULL,
                  last_error = NULL,
                  updated_at = clock_timestamp()
            WHERE tenant_id = $1
              AND application_id = $2
              AND event_id = $3
              AND delivery_status = 'needs_attention'
            RETURNING event_id`
        : `UPDATE eper_workflow_outbox_delivery
              SET delivery_status = 'pending',
                  available_at = clock_timestamp(),
                  locked_at = NULL,
                  locked_by = NULL,
                  updated_at = clock_timestamp()
            WHERE tenant_id = $1
              AND application_id = $2
              AND event_id = $3
              AND delivery_status = 'needs_attention'
              AND attempts < $4::int
            RETURNING event_id`,
      input.decision === "confirm_delivered"
        ? [context.tenantId, context.applicationId, input.eventId]
        : [context.tenantId, context.applicationId, input.eventId, maxAttempts],
    );

    if (!updated.rows[0]) {
      throw new Error("WORKFLOW_OUTBOX_RECONCILIATION_STATE_CONFLICT");
    }

    await client.query("COMMIT");

    return {
      reconciliationId,
      auditEventId: audit.eventId,
      eventId: input.eventId,
      decision: input.decision,
      priorAttempts,
      alreadyApplied: false,
    };
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Preserve the original error.
    }
    throw error;
  } finally {
    client.release();
  }
}
