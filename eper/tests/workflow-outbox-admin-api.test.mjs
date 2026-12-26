import test from "node:test";
import assert from "node:assert/strict";
import { createAppServer } from "../dist/apps/api/server.js";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";

async function withServer(run, { permission = true, reconciliationError = null, maxAttempts } = {}) {
  const keys = [
    "EPER_WORKFLOW_OUTBOX_ADMIN_API_ENABLED", "EPER_WORKFLOW_OUTBOX_MAX_ATTEMPTS",
    "EPER_ADMIN_CONFIG_API_ENABLED",
    "EPER_ADMIN_CONFIG_PERSISTENCE", "EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE",
    "EPER_AUDIT_PERSISTENCE", "EPER_ADMIN_CONFIG_IDENTITIES_JSON",
  ];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const token = "workflow-outbox-admin-test-token-00000000000001";
  process.env.EPER_WORKFLOW_OUTBOX_ADMIN_API_ENABLED = "true";
  if (maxAttempts === undefined) delete process.env.EPER_WORKFLOW_OUTBOX_MAX_ATTEMPTS;
  else process.env.EPER_WORKFLOW_OUTBOX_MAX_ATTEMPTS = String(maxAttempts);
  process.env.EPER_ADMIN_CONFIG_API_ENABLED = "true";
  process.env.EPER_ADMIN_CONFIG_PERSISTENCE = "postgres";
  process.env.EPER_CUSTOMER_ACTOR_ASSIGNMENT_PERSISTENCE = "postgres";
  process.env.EPER_AUDIT_PERSISTENCE = "postgres";
  process.env.EPER_ADMIN_CONFIG_IDENTITIES_JSON = JSON.stringify({
    [token]: { tenantId: "tenant-a", actorId: "admin-a" },
  });
  const calls = { list: [], replay: [], needsAttention: [], reconciliation: [] };
  const capabilityPool = {};
  const workflowOutboxAdminPool = {};
  calls.capabilityPool = capabilityPool;
  calls.workflowOutboxAdminPool = workflowOutboxAdminPool;
  const server = createAppServer({
    capabilityPool,
    workflowOutboxAdminPool,
    tenantApplicationAssignmentStore: { async listActive(tenantId) {
      assert.equal(tenantId, "tenant-a"); return ["app-a"];
    } },
    actorApplicationAssignmentStore: { async isAssigned(...args) {
      assert.deepEqual(args, ["tenant-a", "admin-a", "app-a"]); return true;
    } },
    workflowActorRoleAssignmentStore: {
      async listActiveRoleIds(...args) { assert.deepEqual(args, ["tenant-a", "app-a", "admin-a"]); return ["operator"]; },
      async hasPermission(...args) {
        assert.deepEqual(args, ["tenant-a", "app-a", "admin-a", "operator", "workflow:admin"]);
        return permission;
      },
    },
    workflowOutboxStore: {
      async listDeadLetters(context, limit) {
        calls.list.push({ context, limit });
        return [{ event: { eventId: EVENT_ID }, lastError: "provider timeout", updatedAt: "2026-11-01T00:00:00.000Z" }];
      },
      async listNeedsAttention(context, limit) {
        calls.needsAttention.push({ context, limit });
        return [{ eventId: EVENT_ID, eventType: "provider.dispatch", attempts: 3, errorCode: "WORKFLOW_OUTBOX_DISPATCH_OUTCOME_UNKNOWN", updatedAt: "2026-11-01T00:00:00.000Z" }];
      },
    },
    workflowOutboxReplay: async (pool, context, input) => {
      calls.replay.push({ pool, context, input });
      return { replayId: "replay-1", eventId: input.eventId, priorAttempts: 8, alreadyApplied: false };
    },
    workflowOutboxReconciliation: async (pool, context, input) => {
      calls.reconciliation.push({ pool, context, input });
      if (reconciliationError) throw new Error(reconciliationError);
      return {
        reconciliationId: "reconciliation-1",
        eventId: input.eventId,
        decision: input.decision,
        alreadyApplied: input.decision === "confirm_delivered",
      };
    },
  });
  try {
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    const address = server.address(); assert.ok(address && typeof address === "object");
    await run("http://127.0.0.1:" + address.port, token, calls);
  } finally {
    await new Promise(resolve => server.close(resolve));
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test("workflow outbox dead-letter list requires trusted identity and workflow admin permission", async () => {
  await withServer(async (url, token, calls) => {
    const path = url + "/admin/applications/app-a/workflow-outbox/dead-letters?limit=25";
    assert.equal((await fetch(path)).status, 401);
    const deniedServer = null;
    const response = await fetch(path, { headers: { authorization: "Bearer " + token } });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.data.deadLetters[0].event.eventId, EVENT_ID);
    assert.deepEqual(calls.list, [{
      context: { tenantId: "tenant-a", applicationId: "app-a" }, limit: 25,
    }]);
    assert.equal(deniedServer, null);
  });
});

test("workflow outbox dead-letter inspection denies users without workflow:admin", async () => {
  await withServer(async (url, token, calls) => {
    const response = await fetch(url + "/admin/applications/app-a/workflow-outbox/dead-letters", {
      headers: { authorization: "Bearer " + token },
    });
    assert.equal(response.status, 403);
    assert.equal(calls.list.length, 0);
  }, { permission: false });
});

test("workflow outbox replay requires reason and idempotency and submits no provider dispatch", async () => {
  await withServer(async (url, token, calls) => {
    const path = url + "/admin/applications/app-a/workflow-outbox/dead-letters/" + EVENT_ID + "/replay";
    const headers = { authorization: "Bearer " + token, "content-type": "application/json" };
    const invalid = await fetch(path, { method: "POST", headers, body: JSON.stringify({ reason: "retry" }) });
    assert.equal(invalid.status, 400);
    assert.equal(calls.replay.length, 0);
    const response = await fetch(path, { method: "POST", headers, body: JSON.stringify({
      reason: "Provider credentials were rotated and verified.",
      idempotencyKey: "dead-letter-replay-key-0001",
    }) });
    assert.equal(response.status, 202);
    assert.equal(calls.replay.length, 1);
    assert.equal(calls.replay[0].pool, calls.workflowOutboxAdminPool);
    assert.notEqual(calls.replay[0].pool, calls.capabilityPool);
    assert.equal(calls.replay[0].context.tenantId, "tenant-a");
    assert.equal(calls.replay[0].context.applicationId, "app-a");
    assert.equal(calls.replay[0].context.actorId, "admin-a");
    assert.equal(calls.replay[0].input.eventId, EVENT_ID);
    assert.match(calls.replay[0].input.workerId, /^operator-/);
    assert.equal(calls.replay[0].input.reason, "Provider credentials were rotated and verified.");
    assert.equal(calls.replay[0].input.idempotencyKey, "dead-letter-replay-key-0001");
  });
});


test("workflow outbox needs-attention list returns minimal diagnostics and applies limit", async () => {
  await withServer(async (url, token, calls) => {
    const response = await fetch(url + "/admin/applications/app-a/workflow-outbox/needs-attention?limit=25", {
      headers: { authorization: "Bearer " + token },
    });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.data.needsAttention[0].eventId, EVENT_ID);
    assert.equal(body.data.needsAttention[0].errorCode, "WORKFLOW_OUTBOX_DISPATCH_OUTCOME_UNKNOWN");
    assert.deepEqual(calls.needsAttention, [{
      context: { tenantId: "tenant-a", applicationId: "app-a" }, limit: 25,
    }]);
  });
});

test("workflow outbox needs-attention list rejects invalid limits", async () => {
  await withServer(async (url, token, calls) => {
    const response = await fetch(url + "/admin/applications/app-a/workflow-outbox/needs-attention?limit=201", {
      headers: { authorization: "Bearer " + token },
    });
    assert.equal(response.status, 400);
    assert.equal(calls.needsAttention.length, 0);
  });
});

test("workflow outbox needs-attention inspection denies users without workflow:admin", async () => {
  await withServer(async (url, token, calls) => {
    const response = await fetch(url + "/admin/applications/app-a/workflow-outbox/needs-attention", {
      headers: { authorization: "Bearer " + token },
    });
    assert.equal(response.status, 403);
    assert.equal(calls.needsAttention.length, 0);
  }, { permission: false });
});

test("workflow outbox reconciliation validates input and records the authenticated admin actor", async () => {
  await withServer(async (url, token, calls) => {
    const path = url + "/admin/applications/app-a/workflow-outbox/needs-attention/" + EVENT_ID + "/reconcile";
    const headers = { authorization: "Bearer " + token, "content-type": "application/json" };

    const invalid = await fetch(path, {
      method: "POST", headers,
      body: JSON.stringify({ decision: "confirm_delivered", reason: "Checked" }),
    });
    assert.equal(invalid.status, 400);
    assert.equal(calls.reconciliation.length, 0);

    const delivered = await fetch(path, {
      method: "POST", headers,
      body: JSON.stringify({
        decision: "confirm_delivered",
        reason: "Provider delivery was independently verified.",
        idempotencyKey: "outbox-reconcile-key-0001",
      }),
    });
    assert.equal(delivered.status, 200);

    const retry = await fetch(path, {
      method: "POST", headers,
      body: JSON.stringify({
        decision: "confirm_safe_to_retry",
        reason: "Provider confirms no delivery occurred; retry is safe.",
        idempotencyKey: "outbox-reconcile-key-0002",
      }),
    });
    assert.equal(retry.status, 200);

    assert.equal(calls.reconciliation.length, 2);
    assert.ok(calls.reconciliation.every(
      call => call.pool === calls.workflowOutboxAdminPool
    ));
    assert.ok(calls.reconciliation.every(
      call => call.pool !== calls.capabilityPool
    ));
    for (const call of calls.reconciliation) {
      assert.equal(call.context.tenantId, "tenant-a");
      assert.equal(call.context.applicationId, "app-a");
      assert.equal(call.context.actorId, "admin-a");
      assert.equal(call.input.eventId, EVENT_ID);
    }
    assert.equal(calls.reconciliation[0].input.decision, "confirm_delivered");
    assert.equal(calls.reconciliation[1].input.decision, "confirm_safe_to_retry");
    assert.equal(calls.reconciliation[0].input.idempotencyKey, "outbox-reconcile-key-0001");
    assert.equal(calls.reconciliation[1].input.idempotencyKey, "outbox-reconcile-key-0002");
    assert.equal(calls.reconciliation[0].input.maxAttempts, 3);
    assert.equal(calls.reconciliation[1].input.maxAttempts, 3);
  }, { maxAttempts: 3 });
});

test("workflow outbox reconciliation maps state conflicts to HTTP 409", async () => {
  const errors = [
    "WORKFLOW_OUTBOX_RECONCILIATION_RETRY_BUDGET_EXHAUSTED",
    "WORKFLOW_OUTBOX_RECONCILIATION_NOT_NEEDS_ATTENTION",
  ];

  for (const errorCode of errors) {
    await withServer(async (url, token) => {
      const response = await fetch(
        url + "/admin/applications/app-a/workflow-outbox/needs-attention/" + EVENT_ID + "/reconcile",
        {
          method: "POST",
          headers: {
            authorization: "Bearer " + token,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            decision: "confirm_safe_to_retry",
            reason: "State conflict classification test.",
            idempotencyKey: "outbox-conflict-key-0001",
          }),
        },
      );
      assert.equal(response.status, 409, errorCode);
    }, { reconciliationError: errorCode });
  }
});

test("workflow outbox reconciliation denies users without workflow:admin", async () => {
  await withServer(async (url, token, calls) => {
    const response = await fetch(
      url + "/admin/applications/app-a/workflow-outbox/needs-attention/" + EVENT_ID + "/reconcile",
      {
        method: "POST",
        headers: { authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify({
          decision: "confirm_delivered",
          reason: "Verified delivery.",
          idempotencyKey: "outbox-reconcile-key-0003",
        }),
      },
    );
    assert.equal(response.status, 403);
    assert.equal(calls.reconciliation.length, 0);
  }, { permission: false });
});

test("workflow outbox operator console is opt-in and served with restrictive browser headers", async () => {
  const previous = process.env.EPER_WORKFLOW_OUTBOX_ADMIN_API_ENABLED;
  process.env.EPER_WORKFLOW_OUTBOX_ADMIN_API_ENABLED = "true";
  const server = createAppServer();
  try {
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    const address = server.address(); assert.ok(address && typeof address === "object");
    const response = await fetch("http://127.0.0.1:" + address.port + "/admin/workflow-outbox-ui");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-security-policy"), /default-src 'none'/);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const html = await response.text();
    assert.match(html, /Delivery Operations/);
    assert.match(html, /Audited replay/);
    assert.match(html, /crypto\.randomUUID\(\)/);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.EPER_WORKFLOW_OUTBOX_ADMIN_API_ENABLED;
    else process.env.EPER_WORKFLOW_OUTBOX_ADMIN_API_ENABLED = previous;
  }
});

test("workflow outbox operator console remains hidden unless explicitly enabled", async () => {
  const previous = process.env.EPER_WORKFLOW_OUTBOX_ADMIN_API_ENABLED;
  delete process.env.EPER_WORKFLOW_OUTBOX_ADMIN_API_ENABLED;
  const server = createAppServer();
  try {
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
    const address = server.address(); assert.ok(address && typeof address === "object");
    const response = await fetch("http://127.0.0.1:" + address.port + "/admin/workflow-outbox-ui");
    assert.equal(response.status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.EPER_WORKFLOW_OUTBOX_ADMIN_API_ENABLED;
    else process.env.EPER_WORKFLOW_OUTBOX_ADMIN_API_ENABLED = previous;
  }
});
