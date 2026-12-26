import type { AuditSqlClient, AuditSqlPool } from "../audit/audit-event-store.js";

export interface WorkflowOutboxContext {
  tenantId: string;
  applicationId: string;
}

export type WorkflowOutboxEventType =
  | "workflow.instance.started" | "workflow.instance.submitted" | "workflow.instance.approved"
  | "workflow.instance.rejected" | "workflow.instance.cancelled" | "workflow.instance.completed";

export interface WorkflowOutboxEvent {
  eventId: string;
  tenantId: string;
  applicationId: string;
  instanceId: string;
  transitionId: string;
  eventType: WorkflowOutboxEventType;
  eventVersion: number;
  payload: Record<string, unknown>;
  occurredAt: string;
  attempts: number;
  /** Monotonic fencing token incremented on every successful claim/takeover. */
  claimGeneration: number;
}

export interface WorkflowOutboxClaimedEvents extends Array<WorkflowOutboxEvent> {
  /** Rows moved to dead-letter state by this claim pass before new claims were selected. */
  deadLettered: number;
}

export interface WorkflowOutboxClaimOptions {
  workerId: string;
  limit?: number;
  leaseSeconds?: number;
  /** Maximum claim attempts, including attempts lost to worker crashes or expired leases. */
  maxAttempts?: number;
}

export interface WorkflowOutboxFailureOptions {
  workerId: string;
  claimGeneration: number;
  leaseSeconds: number;
  maxAttempts: number;
  retryDelaySeconds: number;
  error: string;
}

export interface WorkflowOutboxFailureResult {
  status: "pending" | "dead_letter";
  attempts: number;
}

export interface WorkflowOutboxNeedsAttentionOptions {
  workerId: string;
  claimGeneration: number;
  leaseSeconds: number;
  errorCode: string;
}

export interface WorkflowOutboxNeedsAttentionItem {
  eventId: string;
  eventType: WorkflowOutboxEventType;
  attempts: number;
  errorCode: string | null;
  updatedAt: string;
}

export interface WorkflowOutboxDeadLetter {
  event: WorkflowOutboxEvent;
  lastError: string | null;
  updatedAt: string;
}

type EventRow = {
  event_id: string; tenant_id: string; application_id: string; instance_id: string;
  transition_id: string; event_type: WorkflowOutboxEventType; event_version: number | string;
  payload: Record<string, unknown> | string; occurred_at: string | Date; attempts: number | string;
  claim_generation: number | string;
};

function validateId(value: string, name: string): void {
  if (typeof value !== "string" || !/^[a-zA-Z0-9._-]{2,128}$/.test(value)) {
    throw new Error("WORKFLOW_OUTBOX_INVALID_" + name.toUpperCase());
  }
}
function parsePayload(value: Record<string, unknown> | string): Record<string, unknown> {
  const payload = typeof value === "string" ? JSON.parse(value) : value;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("WORKFLOW_OUTBOX_EVENT_PAYLOAD_INVALID");
  }
  return payload as Record<string, unknown>;
}
function mapEvent(row: EventRow): WorkflowOutboxEvent {
  return {
    eventId: row.event_id, tenantId: row.tenant_id, applicationId: row.application_id,
    instanceId: row.instance_id, transitionId: row.transition_id, eventType: row.event_type,
    eventVersion: Number(row.event_version), payload: parsePayload(row.payload),
    occurredAt: new Date(row.occurred_at).toISOString(), attempts: Number(row.attempts),
    claimGeneration: Number(row.claim_generation),
  };
}
async function setRls(client: AuditSqlClient, context: WorkflowOutboxContext): Promise<void> {
  validateId(context.tenantId, "tenantId");
  validateId(context.applicationId, "applicationId");
  await client.query("SELECT set_config('eper.tenant_id', $1, true)", [context.tenantId]);
  await client.query("SELECT set_config('eper.application_id', $1, true)", [context.applicationId]);
}

/** Tenant/application-scoped at-least-once outbox lease and acknowledgement store. */
export class PostgresWorkflowOutboxStore {
  constructor(private readonly pool: AuditSqlPool) {}

  async claim(context: WorkflowOutboxContext, options: WorkflowOutboxClaimOptions): Promise<WorkflowOutboxClaimedEvents> {
    await setRlsValidation(context);
    validateId(options.workerId, "workerId");
    const limit = options.limit ?? 20;
    const leaseSeconds = options.leaseSeconds ?? 60;
    const maxAttempts = options.maxAttempts ?? 8;
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      throw new Error("WORKFLOW_OUTBOX_CLAIM_LIMIT_INVALID");
    }
    if (!Number.isSafeInteger(leaseSeconds) || leaseSeconds < 10 || leaseSeconds > 3600) {
      throw new Error("WORKFLOW_OUTBOX_LEASE_SECONDS_INVALID");
    }
    if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 100) {
      throw new Error("WORKFLOW_OUTBOX_MAX_ATTEMPTS_INVALID");
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await setRls(client, context);
      // Crashes before markFailed must still consume the finite attempt budget.
      // Also handle pending rows if the configured budget is lowered.
      const swept = await client.query<{ event_id: string }>(
        `UPDATE eper_workflow_outbox_delivery
            SET delivery_status = 'dead_letter', locked_at = NULL, locked_by = NULL,
                last_error = COALESCE(last_error, CASE WHEN delivery_status = 'processing'
                  THEN 'WORKFLOW_OUTBOX_LEASE_EXPIRED_MAX_ATTEMPTS'
                  ELSE 'WORKFLOW_OUTBOX_MAX_ATTEMPTS_EXHAUSTED' END),
                updated_at = NOW()
          WHERE tenant_id = $1 AND application_id = $2
            AND attempts >= $4::int
            AND (
              delivery_status = 'pending'
              OR (delivery_status = 'processing'
                  AND locked_at <= NOW() - ($3::int * INTERVAL '1 second'))
            )
          RETURNING event_id`,
        [context.tenantId, context.applicationId, leaseSeconds, maxAttempts],
      );
      const result = await client.query<EventRow>(
        `WITH candidates AS (
           SELECT tenant_id, application_id, event_id
             FROM eper_workflow_outbox_delivery
            WHERE tenant_id = $1 AND application_id = $2
              AND (
                (delivery_status = 'pending' AND available_at <= NOW() AND attempts < $6::int)
                OR
                (delivery_status = 'processing' AND locked_at <= NOW() - ($4::int * INTERVAL '1 second') AND attempts < $6::int)
              )
            ORDER BY available_at, event_id
            LIMIT $3
            FOR UPDATE SKIP LOCKED
         )
         UPDATE eper_workflow_outbox_delivery d
            SET delivery_status = 'processing', attempts = d.attempts + 1,
                claim_generation = d.claim_generation + 1,
                locked_at = NOW(), locked_by = $5, updated_at = NOW()
           FROM candidates c
           JOIN eper_workflow_outbox_events e
             ON e.tenant_id = c.tenant_id AND e.application_id = c.application_id
            AND e.event_id = c.event_id
          WHERE d.tenant_id = c.tenant_id AND d.application_id = c.application_id
            AND d.event_id = c.event_id
         RETURNING e.event_id, e.tenant_id, e.application_id, e.instance_id,
                   e.transition_id, e.event_type, e.event_version, e.payload,
                   e.occurred_at, d.attempts, d.claim_generation`,
        [context.tenantId, context.applicationId, limit, leaseSeconds, options.workerId, maxAttempts],
      );
      await client.query("COMMIT");
      const claimed = result.rows.map(mapEvent) as WorkflowOutboxClaimedEvents;
      Object.defineProperty(claimed, "deadLettered", {
        value: swept.rows.length,
        enumerable: false,
        configurable: false,
        writable: false,
      });
      return claimed;
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch { /* preserve original error */ }
      throw error;
    } finally { client.release(); }
  }

  /** Extends only a still-live lease owned by this worker; never resurrects an expired claim. */
  async renewLease(
    context: WorkflowOutboxContext,
    eventId: string,
    workerId: string,
    leaseSeconds: number,
    claimGeneration: number,
  ): Promise<boolean> {
    validateUuid(eventId);
    validateId(workerId, "workerId");
    if (!Number.isSafeInteger(leaseSeconds) || leaseSeconds < 10 || leaseSeconds > 3600) {
      throw new Error("WORKFLOW_OUTBOX_LEASE_SECONDS_INVALID");
    }
    validateClaimGeneration(claimGeneration);
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await setRls(client, context);
      const result = await client.query<{ event_id: string }>(
        `UPDATE eper_workflow_outbox_delivery
            SET locked_at = clock_timestamp(), updated_at = clock_timestamp()
          WHERE tenant_id = $1 AND application_id = $2 AND event_id = $3
            AND delivery_status = 'processing' AND locked_by = $4
            AND locked_at > clock_timestamp() - ($5::int * INTERVAL '1 second')
            AND claim_generation = $6::bigint
          RETURNING event_id`,
        [context.tenantId, context.applicationId, eventId, workerId, leaseSeconds, claimGeneration],
      );
      await client.query("COMMIT");
      return Boolean(result.rows[0]);
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch { /* preserve original error */ }
      throw error;
    } finally { client.release(); }
  }


  /** Read-only, tenant/application-scoped dead-letter inspection for an authorized admin surface. */

  async listNeedsAttention(
    context: WorkflowOutboxContext,
    limit = 50,
  ): Promise<WorkflowOutboxNeedsAttentionItem[]> {
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) {
      throw new Error("WORKFLOW_OUTBOX_INVALID_LIMIT");
    }

    await setRlsValidation(context);

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await setRls(client, context);

      const result = await client.query<{
        event_id: string;
        event_type: WorkflowOutboxEventType;
        attempts: number | string;
        error_code: string | null;
        updated_at: string | Date;
      }>(
        `SELECT
           d.event_id,
           e.event_type,
           d.attempts,
           d.last_error AS error_code,
           d.updated_at
         FROM eper_workflow_outbox_delivery d
         JOIN eper_workflow_outbox_events e
           ON e.tenant_id = d.tenant_id
          AND e.application_id = d.application_id
          AND e.event_id = d.event_id
         WHERE d.tenant_id = $1
           AND d.application_id = $2
           AND d.delivery_status = 'needs_attention'
         ORDER BY d.updated_at ASC, d.event_id ASC
         LIMIT $3`,
        [context.tenantId, context.applicationId, limit],
      );

      await client.query("COMMIT");

      return result.rows.map((row) => ({
        eventId: row.event_id,
        eventType: row.event_type,
        attempts: Number(row.attempts),
        errorCode: row.error_code,
        updatedAt: new Date(row.updated_at).toISOString(),
      }));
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

  async listDeadLetters(
    context: WorkflowOutboxContext,
    limit = 50,
  ): Promise<WorkflowOutboxDeadLetter[]> {
    await setRlsValidation(context);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 200) {
      throw new Error("WORKFLOW_OUTBOX_DEAD_LETTER_LIMIT_INVALID");
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await setRls(client, context);
      const result = await client.query<EventRow & {
        last_error: string | null;
        updated_at: string | Date;
      }>(
        `SELECT e.event_id, e.tenant_id, e.application_id, e.instance_id,
                e.transition_id, e.event_type, e.event_version, e.payload,
                e.occurred_at, d.attempts, d.claim_generation, d.last_error, d.updated_at
           FROM eper_workflow_outbox_delivery d
           JOIN eper_workflow_outbox_events e
             ON e.tenant_id = d.tenant_id
            AND e.application_id = d.application_id
            AND e.event_id = d.event_id
          WHERE d.tenant_id = $1
            AND d.application_id = $2
            AND d.delivery_status = 'dead_letter'
          ORDER BY d.updated_at ASC, d.event_id ASC
          LIMIT $3`,
        [context.tenantId, context.applicationId, limit],
      );
      await client.query("COMMIT");
      return result.rows.map(row => ({
        event: mapEvent(row),
        lastError: row.last_error,
        updatedAt: new Date(row.updated_at).toISOString(),
      }));
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch { /* preserve original error */ }
      throw error;
    } finally {
      client.release();
    }
  }

  async markDelivered(
    context: WorkflowOutboxContext,
    eventId: string,
    workerId: string,
    leaseSeconds: number,
    claimGeneration: number,
  ): Promise<void> {
    validateUuid(eventId);
    validateId(workerId, "workerId");
    if (!Number.isSafeInteger(leaseSeconds) || leaseSeconds < 10 || leaseSeconds > 3600) {
      throw new Error("WORKFLOW_OUTBOX_LEASE_SECONDS_INVALID");
    }
    validateClaimGeneration(claimGeneration);
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await setRls(client, context);
      const result = await client.query<{ event_id: string }>(
        `UPDATE eper_workflow_outbox_delivery
            SET delivery_status = 'delivered', delivered_at = NOW(),
                locked_at = NULL, locked_by = NULL, last_error = NULL, updated_at = NOW()
          WHERE tenant_id = $1 AND application_id = $2 AND event_id = $3
            AND delivery_status = 'processing' AND locked_by = $4
            AND locked_at > clock_timestamp() - ($5::int * INTERVAL '1 second')
            AND claim_generation = $6::bigint
          RETURNING event_id`,
        [context.tenantId, context.applicationId, eventId, workerId, leaseSeconds, claimGeneration],
      );
      if (!result.rows[0]) throw new Error("WORKFLOW_OUTBOX_LEASE_NOT_HELD");
      await client.query("COMMIT");
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch { /* preserve original error */ }
      throw error;
    } finally { client.release(); }
  }

  async markFailed(
    context: WorkflowOutboxContext,
    eventId: string,
    options: WorkflowOutboxFailureOptions,
  ): Promise<WorkflowOutboxFailureResult> {
    validateUuid(eventId);
    validateId(options.workerId, "workerId");
    if (!Number.isSafeInteger(options.leaseSeconds) || options.leaseSeconds < 10 || options.leaseSeconds > 3600) {
      throw new Error("WORKFLOW_OUTBOX_LEASE_SECONDS_INVALID");
    }
    validateClaimGeneration(options.claimGeneration);
    if (!Number.isSafeInteger(options.maxAttempts) || options.maxAttempts < 1 || options.maxAttempts > 100) {
      throw new Error("WORKFLOW_OUTBOX_MAX_ATTEMPTS_INVALID");
    }
    if (!Number.isSafeInteger(options.retryDelaySeconds) ||
        options.retryDelaySeconds < 0 || options.retryDelaySeconds > 86_400) {
      throw new Error("WORKFLOW_OUTBOX_RETRY_DELAY_INVALID");
    }
    if (typeof options.error !== "string" || !options.error.trim()) {
      throw new Error("WORKFLOW_OUTBOX_FAILURE_REASON_REQUIRED");
    }
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await setRls(client, context);
      const result = await client.query<{ delivery_status: "pending" | "dead_letter"; attempts: number | string }>(
        `UPDATE eper_workflow_outbox_delivery
            SET delivery_status = CASE WHEN attempts >= $5::int THEN 'dead_letter' ELSE 'pending' END,
                available_at = CASE WHEN attempts >= $5::int THEN available_at
                                    ELSE NOW() + ($6::int * INTERVAL '1 second') END,
                locked_at = NULL, locked_by = NULL, last_error = $4::varchar(2000),
                updated_at = NOW()
          WHERE tenant_id = $1 AND application_id = $2 AND event_id = $3
            AND delivery_status = 'processing' AND locked_by = $7
            AND locked_at > clock_timestamp() - ($9::int * INTERVAL '1 second')
            AND claim_generation = $8::bigint
          RETURNING delivery_status, attempts`,
        [context.tenantId, context.applicationId, eventId, options.error.slice(0, 2000),
          options.maxAttempts, options.retryDelaySeconds, options.workerId, options.claimGeneration,
          options.leaseSeconds],
      );
      if (!result.rows[0]) throw new Error("WORKFLOW_OUTBOX_LEASE_NOT_HELD");
      await client.query("COMMIT");
      return { status: result.rows[0].delivery_status, attempts: Number(result.rows[0].attempts) };
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch { /* preserve original error */ }
      throw error;
    } finally { client.release(); }
  }

  async markNeedsAttention(
    context: WorkflowOutboxContext,
    eventId: string,
    options: WorkflowOutboxNeedsAttentionOptions,
  ): Promise<void> {
    validateUuid(eventId);
    validateId(options.workerId, "workerId");
    validateClaimGeneration(options.claimGeneration);

    if (!Number.isSafeInteger(options.leaseSeconds) ||
        options.leaseSeconds < 10 || options.leaseSeconds > 3600) {
      throw new Error("WORKFLOW_OUTBOX_LEASE_SECONDS_INVALID");
    }
    if (typeof options.errorCode !== "string" ||
        !/^[A-Z0-9_]{3,100}$/.test(options.errorCode)) {
      throw new Error("WORKFLOW_OUTBOX_ERROR_CODE_INVALID");
    }

    setRlsValidation(context);

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await setRls(client, context);

      const result = await client.query<{ event_id: string }>(
        `UPDATE eper_workflow_outbox_delivery
            SET delivery_status = 'needs_attention',
                locked_at = NULL,
                locked_by = NULL,
                last_error = $4,
                updated_at = NOW()
          WHERE tenant_id = $1
            AND application_id = $2
            AND event_id = $3
            AND delivery_status = 'processing'
            AND locked_by = $5
            AND locked_at > clock_timestamp() - ($6::int * INTERVAL '1 second')
            AND claim_generation = $7::bigint
          RETURNING event_id`,
        [
          context.tenantId,
          context.applicationId,
          eventId,
          options.errorCode,
          options.workerId,
          options.leaseSeconds,
          options.claimGeneration,
        ],
      );

      if (!result.rows[0]) {
        throw new Error("WORKFLOW_OUTBOX_LEASE_NOT_HELD");
      }

      await client.query("COMMIT");
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch { /* preserve original error */ }
      throw error;
    } finally {
      client.release();
    }
  }

}

function validateClaimGeneration(value: number): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error("WORKFLOW_OUTBOX_CLAIM_GENERATION_INVALID");
  }
}
function validateUuid(value: string): void {
  if (typeof value !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw new Error("WORKFLOW_OUTBOX_EVENT_ID_INVALID");
  }
}
function setRlsValidation(context: WorkflowOutboxContext): void {
  validateId(context.tenantId, "tenantId");
  validateId(context.applicationId, "applicationId");
}
