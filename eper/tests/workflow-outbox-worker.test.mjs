import test from "node:test";
import assert from "node:assert/strict";
import { WorkflowOutboxWorker } from "../dist/packages/workflows/workflow-outbox-worker.js";
import { WorkflowOutboxDispatchNotApprovedError } from "../dist/packages/workflows/workflow-outbox-errors.js";

const events = [
  { eventId: "11111111-1111-4111-8111-111111111111", eventType: "workflow.instance.started", attempts: 1 },
  { eventId: "22222222-2222-4222-8222-222222222222", eventType: "workflow.instance.submitted", attempts: 1 },
  { eventId: "33333333-3333-4333-8333-333333333333", eventType: "workflow.instance.completed", attempts: 2 },
].map(event => ({
  ...event, tenantId: "tenant-01", applicationId: "app-01", claimGeneration: 1,
  instanceId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  transitionId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  eventVersion: 1, payload: {}, occurredAt: "2026-10-31T12:00:00.000Z",
}));

test("outbox worker dispatches, retries transient failures and dead-letters exhausted events", async () => {
  const calls = [];
  const store = {
    async claim(context, options) { calls.push({ method: "claim", context, options }); return events; },
    async renewLease(context, eventId, workerId, leaseSeconds, claimGeneration) { calls.push({ method: "renew", eventId, workerId, leaseSeconds, claimGeneration }); return true; },
    async markDelivered(context, eventId, workerId, leaseSeconds, claimGeneration) {
      calls.push({ method: "delivered", eventId, workerId, leaseSeconds, claimGeneration });
    },
    async markFailed(context, eventId, options) {
      calls.push({ method: "failed", eventId, options });
      return { status: options.maxAttempts <= events.find(event => event.eventId === eventId).attempts ? "dead_letter" : "pending",
        attempts: events.find(event => event.eventId === eventId).attempts };
    },
  };
  const dispatched = [];
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch(event) {
      dispatched.push(event.eventId);
      if (event.eventType !== "workflow.instance.started") {
        throw Object.assign(new Error("synthetic receiver failure"), {
          disposition: "retryable",
          code: "SYNTHETIC_RECEIVER_RETRYABLE",
        });
      }
    },
  }, { workerId: "worker-01", maxAttempts: 2, baseRetryDelaySeconds: 3, maxRetryDelaySeconds: 30 });

  const result = await worker.runOnce({ tenantId: "tenant-01", applicationId: "app-01" }, 10);
  assert.deepEqual(result, { claimed: 3, delivered: 1, retried: 1, deadLettered: 1, needsAttention: 0, leaseLost: 0, interrupted: 0 });
  assert.equal(dispatched.length, 3);
  assert.equal(calls.filter(call => call.method === "delivered").length, 1);
  assert.equal(calls.find(call => call.method === "delivered").claimGeneration, 1);
  assert.equal(calls.find(call => call.method === "delivered").leaseSeconds, 60);
  assert.equal(calls.filter(call => call.method === "renew").every(call => call.claimGeneration === 1), true);
  const failures = calls.filter(call => call.method === "failed");
  assert.equal(failures.length, 2);
  assert.equal(failures[0].options.retryDelaySeconds, 3);
  assert.equal(failures[1].options.retryDelaySeconds, 6);
  assert.equal(failures.every(call => call.options.workerId === "worker-01"), true);
  assert.equal(calls.find(call => call.method === "claim").options.maxAttempts, 2);
});

test("outbox worker includes claim-time dead-letter sweep in pass metrics", async () => {
  const claimed = [];
  Object.defineProperty(claimed, "deadLettered", {
    value: 3, enumerable: false, configurable: false, writable: false,
  });
  assert.deepEqual(Object.keys(claimed), [], "sweep metadata must not enumerate as an event");
  assert.equal(claimed.deadLettered, 3);
  const store = { async claim() { return claimed; } };
  const worker = new WorkflowOutboxWorker(store, { async dispatch() {} }, { workerId: "worker-01" });
  const result = await worker.runOnce({ tenantId: "tenant-01", applicationId: "app-01" }, 1);
  assert.deepEqual(result, {
    claimed: 0, delivered: 0, retried: 0, deadLettered: 3, needsAttention: 0, leaseLost: 0, interrupted: 0,
  });
});

test("outbox worker rejects unsafe retry and lease settings", () => {
  const store = { async claim() { return []; } };
  assert.throws(
    () => new WorkflowOutboxWorker(store, { async dispatch() {} }, { workerId: "worker-01", maxAttempts: 0 }),
    /WORKFLOW_OUTBOX_WORKER_OPTIONS_INVALID/,
  );
  assert.throws(
    () => new WorkflowOutboxWorker(store, { async dispatch() {} }, { workerId: "worker-01", leaseSeconds: 5 }),
    /WORKFLOW_OUTBOX_WORKER_OPTIONS_INVALID/,
  );
});


test("outbox worker renews a lease while a slow dispatch is running", async () => {
  const calls = [];
  const event = events[0];
  const store = {
    async claim() { return [event]; },
    async renewLease(context, eventId, workerId, leaseSeconds) {
      calls.push({ eventId, workerId, leaseSeconds });
      return true;
    },
    async markDelivered() { calls.push("delivered"); },
    async markFailed() { throw new Error("unexpected failure"); },
  };
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch(_event, signal) {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, 3_800);
        signal?.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(signal.reason);
        }, { once: true });
      });
    },
  }, { workerId: "worker-01", leaseSeconds: 10 });
  const result = await worker.runOnce({ tenantId: "tenant-01", applicationId: "app-01" }, 1);
  assert.equal(calls.length >= 1, true, "long dispatch must renew its lease");
  assert.deepEqual(calls[0], {
    eventId: event.eventId, workerId: "worker-01", leaseSeconds: 10,
  });
  assert.deepEqual(result, { claimed: 1, delivered: 1, retried: 0, deadLettered: 0, needsAttention: 0, leaseLost: 0, interrupted: 0 });
});

test("outbox worker aborts dispatch and avoids acknowledging after lease ownership is lost", async () => {
  const event = events[0];
  const calls = [];
  const store = {
    async claim() { return [event]; },
    async renewLease() { return false; },
    async markDelivered() { calls.push("delivered"); },
    async markFailed() { calls.push("failed"); throw new Error("must not mutate another worker's lease"); },
  };
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch(_event, signal) {
      await new Promise((resolve, reject) => {
        signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
      });
    },
  }, { workerId: "worker-01", leaseSeconds: 10 });
  const result = await worker.runOnce({ tenantId: "tenant-01", applicationId: "app-01" }, 1);
  assert.deepEqual(calls, []);
  assert.deepEqual(result, { claimed: 1, delivered: 0, retried: 0, deadLettered: 0, needsAttention: 0, leaseLost: 1, interrupted: 0 });
});


test("outbox worker counts an expired delivery acknowledgement as lease loss", async () => {
  const event = events[0];
  const calls = [];
  const store = {
    async claim() { return [event]; },
    async renewLease() { return true; },
    async markDelivered(_context, _eventId, _workerId, leaseSeconds, claimGeneration) {
      calls.push({ method: "delivered", leaseSeconds, claimGeneration });
      throw new Error("WORKFLOW_OUTBOX_LEASE_NOT_HELD");
    },
    async markFailed() {
      calls.push({ method: "failed" });
      throw new Error("markFailed must not run after delivery lease loss");
    },
  };
  const worker = new WorkflowOutboxWorker(store, { async dispatch() {} }, {
    workerId: "worker-01", leaseSeconds: 10,
  });

  const result = await worker.runOnce(
    { tenantId: event.tenantId, applicationId: event.applicationId }, 1,
  );

  assert.deepEqual(calls, [{ method: "delivered", leaseSeconds: 10, claimGeneration: event.claimGeneration }]);
  assert.deepEqual(result, {
    claimed: 1, delivered: 0, retried: 0, deadLettered: 0, needsAttention: 0, leaseLost: 1, interrupted: 0,
  });
});

test("outbox worker parks a generic dispatcher error, even if its text matches the lease-loss sentinel", async () => {
  const event = events[0];
  const calls = [];
  const store = {
    async claim() { return [event]; },
    async renewLease() { return true; },
    async markDelivered() { throw new Error("must not acknowledge failed dispatch"); },
    async markFailed() { calls.push("failed"); },
    async markNeedsAttention(_context, _eventId, options) {
      calls.push({ method: "needsAttention", options });
    },
  };
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch() {
      throw new Error("WORKFLOW_OUTBOX_LEASE_NOT_HELD");
    },
  }, { workerId: "worker-01", leaseSeconds: 10 });

  const result = await worker.runOnce(
    { tenantId: event.tenantId, applicationId: event.applicationId }, 1,
  );

  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "needsAttention");
  assert.equal(calls[0].options.errorCode, "WORKFLOW_OUTBOX_DISPATCH_OUTCOME_UNKNOWN");
  assert.equal(calls[0].options.leaseSeconds, 10);
  assert.deepEqual(result, {
    claimed: 1, delivered: 0, retried: 0, deadLettered: 0,
    needsAttention: 1, leaseLost: 0, interrupted: 0,
  });
});

test("outbox worker counts an expired failure acknowledgement as lease loss", async () => {
  const event = events[0];
  const calls = [];
  const store = {
    async claim() { return [event]; },
    async renewLease() { return true; },
    async markDelivered() {
      calls.push({ method: "delivered" });
      throw new Error("markDelivered must not run after dispatch failure");
    },
    async markNeedsAttention(_context, _eventId, options) {
      calls.push({ method: "needsAttention", options });
      throw new Error("WORKFLOW_OUTBOX_LEASE_NOT_HELD");
    },
  };
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch() { throw new Error("provider unavailable"); },
  }, { workerId: "worker-01", leaseSeconds: 10 });

  const result = await worker.runOnce(
    { tenantId: event.tenantId, applicationId: event.applicationId }, 1,
  );

  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "needsAttention");
  assert.equal(calls[0].options.leaseSeconds, 10);
  assert.equal(calls[0].options.claimGeneration, event.claimGeneration);
  assert.deepEqual(result, {
    claimed: 1, delivered: 0, retried: 0, deadLettered: 0, needsAttention: 0, leaseLost: 1, interrupted: 0,
  });
});

test("outbox worker starts heartbeats for every claimed event without a serial local queue", async () => {
  const renewals = [];
  const batch = events.slice(0, 2);
  const store = {
    async claim() { return batch; },
    async renewLease(_context, eventId, _workerId, _leaseSeconds, claimGeneration) { renewals.push({ eventId, claimGeneration }); return true; },
    async markDelivered() {},
    async markFailed() { throw new Error("unexpected failure"); },
  };
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch(_event, signal) {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, 3_800);
        signal?.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(signal.reason);
        }, { once: true });
      });
    },
  }, { workerId: "worker-01", leaseSeconds: 10 });
  const result = await worker.runOnce({ tenantId: "tenant-01", applicationId: "app-01" }, 2);
  assert.equal(renewals.some(item => item.eventId === batch[0].eventId && item.claimGeneration === 1), true);
  assert.equal(renewals.some(item => item.eventId === batch[1].eventId && item.claimGeneration === 1), true, "later claimed events must not wait behind serial dispatch");
  assert.deepEqual(result, { claimed: 2, delivered: 2, retried: 0, deadLettered: 0, needsAttention: 0, leaseLost: 0, interrupted: 0 });
});


test("outbox worker propagates shutdown cancellation and leaves ambiguous claims for lease recovery", async () => {
  const event = events[0];
  const calls = [];
  const store = {
    async claim() { return [event]; },
    async renewLease() { return true; },
    async markDelivered() { calls.push("delivered"); },
    async markFailed() { calls.push("failed"); },
  };
  const shutdown = new AbortController();
  let dispatchStarted;
  const started = new Promise(resolve => { dispatchStarted = resolve; });
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch(_event, signal) {
      dispatchStarted();
      await new Promise((resolve, reject) => {
        signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
      });
    },
  }, { workerId: "worker-01", leaseSeconds: 10 });
  const running = worker.runOnce({ tenantId: "tenant-01", applicationId: "app-01" }, 1, shutdown.signal);
  await started;
  shutdown.abort(new Error("host shutdown"));
  const result = await running;
  assert.deepEqual(calls, []);
  assert.deepEqual(result, { claimed: 1, delivered: 0, retried: 0, deadLettered: 0, needsAttention: 0, leaseLost: 0, interrupted: 1 });
});


test("outbox worker waits for sibling claims to settle before surfacing bookkeeping failures", async () => {
  const batch = events.slice(0, 2);
  let siblingFinished = false;
  const store = {
    async claim() { return batch; },
    async renewLease() { return true; },
    async markDelivered() {},
    async markNeedsAttention() { throw new Error("database acknowledgement unavailable"); },
  };
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch(event) {
      if (event.eventId === batch[0].eventId) throw new Error("provider rejected event");
      await new Promise(resolve => setTimeout(resolve, 30));
      siblingFinished = true;
    },
  }, { workerId: "worker-01", leaseSeconds: 10 });
  let failure;
  try {
    await worker.runOnce({ tenantId: "tenant-01", applicationId: "app-01" }, 2);
  } catch (error) {
    failure = error;
  }
  assert.match(failure?.message ?? "", /WORKFLOW_OUTBOX_CLAIM_PROCESSING_FAILED/);
  assert.equal(
    failure.errors.some(error => error.message === "database acknowledgement unavailable"),
    true,
    "the original bookkeeping failure must remain available",
  );
  assert.equal(siblingFinished, true, "runOnce must not reject while another claimed dispatch is still active");
});


test("outbox worker attaches partial counters when a sibling claim fails bookkeeping", async () => {
  const batch = events.slice(0, 2);
  const store = {
    async claim() { return batch; },
    async renewLease() { return true; },
    async markDelivered() {},
    async markNeedsAttention() { throw new Error("acknowledgement database unavailable"); },
  };
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch(event) {
      if (event.eventId === batch[0].eventId) throw new Error("provider rejected event");
    },
  }, { workerId: "worker-01", leaseSeconds: 10 });
  let failure;
  try {
    await worker.runOnce({ tenantId: "tenant-01", applicationId: "app-01" }, 2);
  } catch (error) {
    failure = error;
  }
  assert.match(failure?.message ?? "", /WORKFLOW_OUTBOX_CLAIM_PROCESSING_FAILED/);
  assert.deepEqual(failure.result, {
    claimed: 2, delivered: 1, retried: 0, deadLettered: 0, needsAttention: 0, leaseLost: 0, interrupted: 0,
  });
});


test("outbox worker stops renewing a non-cooperative dispatch after shutdown", async () => {
  const event = events[0];
  const renewals = [];
  const store = {
    async claim() { return [event]; },
    async renewLease() { renewals.push(event.eventId); return true; },
    async markDelivered() {},
    async markFailed() {},
  };
  const shutdown = new AbortController();
  let dispatchStarted;
  const started = new Promise(resolve => { dispatchStarted = resolve; });
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch() {
      dispatchStarted();
      await new Promise(() => {});
    },
  }, { workerId: "worker-01", leaseSeconds: 10 });
  const running = worker.runOnce({ tenantId: "tenant-01", applicationId: "app-01" }, 1, shutdown.signal);
  await started;
  shutdown.abort(new Error("host shutdown"));
  const result = await running;
  assert.deepEqual(result, {
    claimed: 1, delivered: 0, retried: 0, deadLettered: 0, needsAttention: 0, leaseLost: 0, interrupted: 1,
  }, "shutdown must release the worker pass even if the dispatcher ignores AbortSignal");
  await new Promise(resolve => setTimeout(resolve, 3_600));
  assert.deepEqual(renewals, [], "a non-cooperative dispatcher must not keep extending its lease after shutdown");
});

test("unapproved workflow outbox dispatch is parked immediately without transient retry", async () => {
  const event = events[0];
  const failures = [];
  const store = {
    async claim() { return [event]; },
    async renewLease() { return true; },
    async markDelivered() { throw new Error("unapproved event must not be delivered"); },
    async markFailed(_context, _eventId, options) {
      failures.push(options);
      return { status: "dead_letter", attempts: event.attempts };
    },
  };
  const worker = new WorkflowOutboxWorker(store, {
    async dispatch() { throw new WorkflowOutboxDispatchNotApprovedError(); },
  }, { workerId: "worker-01", maxAttempts: 8, baseRetryDelaySeconds: 5 });

  const result = await worker.runOnce({ tenantId: event.tenantId, applicationId: event.applicationId }, 1);
  assert.deepEqual(result, {
    claimed: 1, delivered: 0, retried: 0, deadLettered: 1, needsAttention: 0, leaseLost: 0, interrupted: 0,
  });
  assert.equal(failures.length, 1);
  assert.equal(failures[0].maxAttempts, event.attempts);
  assert.equal(failures[0].retryDelaySeconds, 0);
  assert.equal(failures[0].error, "WORKFLOW_OUTBOX_DISPATCH_NOT_APPROVED");
});
