import { DEFAULT_WORKFLOW_OUTBOX_MAX_ATTEMPTS } from "./workflow-outbox-retry-policy.js";
import { WorkflowOutboxDispatchNotApprovedError } from "./workflow-outbox-errors.js";
import {
  PostgresWorkflowOutboxStore,
  type WorkflowOutboxContext,
  type WorkflowOutboxEvent,
} from "./postgres-workflow-outbox-store.js";

export interface WorkflowOutboxDispatcher {
  /** Dispatchers must treat eventId as an idempotency key (delivery is at-least-once). */
  dispatch(event: WorkflowOutboxEvent, signal?: AbortSignal): Promise<void>;
}

export interface WorkflowOutboxWorkerOptions {
  workerId: string;
  maxAttempts?: number;
  baseRetryDelaySeconds?: number;
  maxRetryDelaySeconds?: number;
  leaseSeconds?: number;
}

export interface WorkflowOutboxRunResult {
  claimed: number;
  delivered: number;
  retried: number;
  deadLettered: number;
  needsAttention: number;
  leaseLost: number;
  interrupted: number;
}

export class WorkflowOutboxRunError extends AggregateError {
  constructor(errors: unknown[], readonly result: WorkflowOutboxRunResult) {
    super(errors, "WORKFLOW_OUTBOX_CLAIM_PROCESSING_FAILED");
    this.name = "WorkflowOutboxRunError";
  }
}

class WorkflowOutboxLeaseLostError extends Error {
  constructor() {
    super("WORKFLOW_OUTBOX_LEASE_LOST");
    this.name = "WorkflowOutboxLeaseLostError";
  }
}

/** One bounded worker pass; scheduling/lifecycle is owned by the host worker process. */
function awaitDispatchOrAbort(dispatch: Promise<void>, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    // The dispatcher may be non-cooperative; observe any eventual rejection without
    // keeping the worker pass blocked after the host has requested shutdown.
    void dispatch.catch(() => undefined);
    return Promise.reject(signal.reason ?? new Error("WORKFLOW_OUTBOX_DISPATCH_ABORTED"));
  }
  let onAbort: (() => void) | undefined;
  const aborted = new Promise<never>((_resolve, reject) => {
    onAbort = () => reject(signal.reason ?? new Error("WORKFLOW_OUTBOX_DISPATCH_ABORTED"));
    signal.addEventListener("abort", onAbort, { once: true });
    if (signal.aborted) onAbort();
  });
  return Promise.race([dispatch, aborted]).finally(() => {
    if (onAbort) signal.removeEventListener("abort", onAbort);
  });
}

export class WorkflowOutboxWorker {
  private readonly maxAttempts: number;
  private readonly baseRetryDelaySeconds: number;
  private readonly maxRetryDelaySeconds: number;
  private readonly leaseSeconds: number;

  constructor(
    private readonly store: PostgresWorkflowOutboxStore,
    private readonly dispatcher: WorkflowOutboxDispatcher,
    private readonly options: WorkflowOutboxWorkerOptions,
  ) {
    if (typeof options.workerId !== "string" || !/^[a-zA-Z0-9._-]{2,128}$/.test(options.workerId)) {
      throw new Error("WORKFLOW_OUTBOX_WORKER_ID_INVALID");
    }
    this.maxAttempts = options.maxAttempts ?? DEFAULT_WORKFLOW_OUTBOX_MAX_ATTEMPTS;
    this.baseRetryDelaySeconds = options.baseRetryDelaySeconds ?? 5;
    this.maxRetryDelaySeconds = options.maxRetryDelaySeconds ?? 3600;
    this.leaseSeconds = options.leaseSeconds ?? 60;
    if (!Number.isSafeInteger(this.maxAttempts) || this.maxAttempts < 1 || this.maxAttempts > 100 ||
        !Number.isSafeInteger(this.baseRetryDelaySeconds) || this.baseRetryDelaySeconds < 0 || this.baseRetryDelaySeconds > 86_400 ||
        !Number.isSafeInteger(this.maxRetryDelaySeconds) || this.maxRetryDelaySeconds < this.baseRetryDelaySeconds || this.maxRetryDelaySeconds > 86_400 ||
        !Number.isSafeInteger(this.leaseSeconds) || this.leaseSeconds < 10 || this.leaseSeconds > 3600) {
      throw new Error("WORKFLOW_OUTBOX_WORKER_OPTIONS_INVALID");
    }
  }

  async runOnce(context: WorkflowOutboxContext, limit = 20, signal?: AbortSignal): Promise<WorkflowOutboxRunResult> {
    const events = await this.store.claim(context, {
      workerId: this.options.workerId, limit, leaseSeconds: this.leaseSeconds,
      maxAttempts: this.maxAttempts,
    });
    const result: WorkflowOutboxRunResult = {
      claimed: events.length, delivered: 0, retried: 0, deadLettered: events.deadLettered ?? 0,
      needsAttention: 0, leaseLost: 0, interrupted: 0,
    };
    // Start every claim immediately, but do not let one bookkeeping failure detach sibling work.
    const settled = await Promise.allSettled(
      events.map(event => this.processClaim(context, event, result, signal)),
    );
    const failures = settled.filter(
      (item): item is PromiseRejectedResult => item.status === "rejected",
    );
    if (failures.length > 0) {
      throw new WorkflowOutboxRunError(failures.map(item => item.reason), { ...result });
    }
    return result;
  }

  private async processClaim(
    context: WorkflowOutboxContext,
    event: WorkflowOutboxEvent,
    result: WorkflowOutboxRunResult,
    shutdownSignal?: AbortSignal,
  ): Promise<void> {
    const controller = new AbortController();
    let leaseLost = false;
    let shutdownRequested = shutdownSignal?.aborted ?? false;
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    const requestShutdown = () => {
      shutdownRequested = true;
      if (heartbeat) clearInterval(heartbeat);
      controller.abort(shutdownSignal?.reason ?? new Error("WORKFLOW_OUTBOX_SHUTDOWN"));
    };
    if (shutdownSignal) {
      shutdownSignal.addEventListener("abort", requestShutdown, { once: true });
      // Close the race between the initial aborted read and listener registration.
      if (shutdownSignal.aborted) requestShutdown();
    }
    let renewalInFlight: Promise<void> | null = null;
    const heartbeatMs = Math.max(1_000, Math.floor(this.leaseSeconds * 1_000 / 3));
    if (!shutdownRequested) heartbeat = setInterval(() => {
      if (shutdownRequested || renewalInFlight || leaseLost) return;
      renewalInFlight = (async () => {
        try {
          const renewed = await this.store.renewLease(
            context, event.eventId, this.options.workerId, this.leaseSeconds, event.claimGeneration,
          );
          if (!renewed) {
            leaseLost = true;
            controller.abort(new WorkflowOutboxLeaseLostError());
          }
        } catch (error) {
          leaseLost = true;
          controller.abort(error);
        }
      })().finally(() => { renewalInFlight = null; });
    }, heartbeatMs);

    try {
      if (shutdownRequested) {
        result.interrupted += 1;
        return;
      }
      const dispatch = this.dispatcher.dispatch(event, controller.signal);
      await awaitDispatchOrAbort(dispatch, controller.signal);
      if (shutdownRequested) {
        result.interrupted += 1;
        return;
      }
      // Stop scheduling renewals before acknowledging; an interval tick must not race markDelivered.
      if (heartbeat) clearInterval(heartbeat);
      if (renewalInFlight) await renewalInFlight;
      if (leaseLost) throw new WorkflowOutboxLeaseLostError();
      try {
        await this.store.markDelivered(
          context, event.eventId, this.options.workerId, this.leaseSeconds, event.claimGeneration,
        );
      } catch (acknowledgementError) {
        if (acknowledgementError instanceof Error &&
            acknowledgementError.message === "WORKFLOW_OUTBOX_LEASE_NOT_HELD") {
          result.leaseLost += 1;
          return;
        }
        throw acknowledgementError;
      }
      result.delivered += 1;
    } catch (error) {
      if (heartbeat) clearInterval(heartbeat);
      if (renewalInFlight) await renewalInFlight;
      if (shutdownRequested) {
        // Preserve the claimed row for lease-expiry recovery; cancellation may leave provider outcome ambiguous.
        result.interrupted += 1;
        return;
      }
      if (leaseLost || error instanceof WorkflowOutboxLeaseLostError) {
        // The database is authoritative: an expired or replaced claim must not be mutated.
        result.leaseLost += 1;
        return;
      }
      const approvalDenied = error instanceof WorkflowOutboxDispatchNotApprovedError;
      const outcome = error && typeof error === "object"
        ? error as { disposition?: unknown; code?: unknown }
        : undefined;
      const safeCode = typeof outcome?.code === "string" &&
        /^[A-Z0-9_]{3,100}$/.test(outcome.code)
        ? outcome.code
        : undefined;

      // Unknown and malformed outcomes are ambiguous by default.
      const retryable = !approvalDenied &&
        outcome?.disposition === "retryable" && Boolean(safeCode);
      const errorCode = approvalDenied
        ? error.code
        : safeCode ?? "WORKFLOW_OUTBOX_DISPATCH_OUTCOME_UNKNOWN";

      try {
        if (!approvalDenied && !retryable) {
          await this.store.markNeedsAttention(context, event.eventId, {
            workerId: this.options.workerId,
            claimGeneration: event.claimGeneration,
            leaseSeconds: this.leaseSeconds,
            errorCode,
          });
          result.needsAttention += 1;
          return;
        }

        const delay = approvalDenied ? 0 : Math.min(
          this.baseRetryDelaySeconds * (2 ** Math.max(0, event.attempts - 1)),
          this.maxRetryDelaySeconds,
        );
        const failure = await this.store.markFailed(context, event.eventId, {
          workerId: this.options.workerId,
          claimGeneration: event.claimGeneration,
          leaseSeconds: this.leaseSeconds,
          maxAttempts: approvalDenied ? event.attempts : this.maxAttempts,
          retryDelaySeconds: delay,
          error: errorCode,
        });
        if (failure.status === "dead_letter") result.deadLettered += 1;
        else result.retried += 1;
      } catch (failureError) {
        if (failureError instanceof Error &&
            failureError.message === "WORKFLOW_OUTBOX_LEASE_NOT_HELD") {
          result.leaseLost += 1;
          return;
        }
        throw failureError;
      }
    } finally {
      if (heartbeat) clearInterval(heartbeat);
      if (renewalInFlight) await renewalInFlight;
      shutdownSignal?.removeEventListener("abort", requestShutdown);
    }
  }
}
