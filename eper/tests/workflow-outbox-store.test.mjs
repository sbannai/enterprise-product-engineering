import test from "node:test";
import assert from "node:assert/strict";
import { PostgresWorkflowOutboxStore } from "../dist/packages/workflows/postgres-workflow-outbox-store.js";

function poolFactory(rows = []) {
  const calls = [];
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("SELECT e.event_id")) return { rows, rowCount: rows.length };
      return { rows: [], rowCount: 1 };
    },
    release() { calls.push({ sql: "RELEASE", values: [] }); },
  };
  return { calls, pool: { async connect() { return client; } } };
}

const row = {
  event_id: "11111111-1111-4111-8111-111111111111",
  tenant_id: "tenant-a",
  application_id: "app-a",
  instance_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  transition_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  event_type: "workflow.instance.completed",
  event_version: 3,
  payload: { status: "complete" },
  occurred_at: "2026-11-01T03:00:00.000Z",
  attempts: 8,
  claim_generation: 7,
  last_error: "receiver unavailable",
  updated_at: "2026-11-01T03:10:00.000Z",
};


test("needs-attention inspection is tenant/application scoped and returns minimal diagnostics", async () => {
  const calls = [];
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("FROM eper_workflow_outbox_delivery")) {
        return {
          rows: [{
            event_id: row.event_id,
            event_type: row.event_type,
            attempts: 3,
            error_code: "PROVIDER_OUTCOME_UNKNOWN",
            updated_at: "2026-11-01T03:10:00.000Z",
          }],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 1 };
    },
    release() { calls.push({ sql: "RELEASE", values: [] }); },
  };

  const store = new PostgresWorkflowOutboxStore({
    async connect() { return client; },
  });

  const result = await store.listNeedsAttention(
    { tenantId: "tenant-a", applicationId: "app-a" }, 25,
  );

  assert.deepEqual(result, [{
    eventId: row.event_id,
    eventType: row.event_type,
    attempts: 3,
    errorCode: "PROVIDER_OUTCOME_UNKNOWN",
    updatedAt: "2026-11-01T03:10:00.000Z",
  }]);

  assert.equal(Object.hasOwn(result[0], "payload"), false);
  assert.equal(Object.hasOwn(result[0], "lastError"), false);

  assert.ok(calls.some(call =>
    call.sql.includes("set_config('eper.tenant_id'") &&
    call.values[0] === "tenant-a"));
  assert.ok(calls.some(call =>
    call.sql.includes("set_config('eper.application_id'") &&
    call.values[0] === "app-a"));

  const query = calls.find(call =>
    call.sql.includes("FROM eper_workflow_outbox_delivery"));
  assert.match(query.sql, /delivery_status = 'needs_attention'/);
  assert.match(query.sql, /ORDER BY d.updated_at ASC, d.event_id ASC/);
  assert.doesNotMatch(query.sql, /d\.payload|e\.payload/);
  assert.deepEqual(query.values, ["tenant-a", "app-a", 25]);
  assert.ok(calls.some(call => call.sql === "COMMIT"));
  assert.equal(calls.at(-1).sql, "RELEASE");
});

test("needs-attention inspection rejects unsafe limits before connecting", async () => {
  const { pool, calls } = poolFactory();
  const store = new PostgresWorkflowOutboxStore(pool);

  for (const limit of [0, -1, 201, 1.5, Number.NaN]) {
    await assert.rejects(
      () => store.listNeedsAttention(
        { tenantId: "tenant-a", applicationId: "app-a" }, limit,
      ),
      /WORKFLOW_OUTBOX_INVALID_LIMIT/,
    );
  }

  assert.equal(calls.length, 0);
});

test("needs-attention inspection rolls back on query failure", async () => {
  const calls = [];
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("FROM eper_workflow_outbox_delivery")) {
        throw new Error("database unavailable");
      }
      return { rows: [], rowCount: 1 };
    },
    release() { calls.push({ sql: "RELEASE", values: [] }); },
  };

  const pool = { async connect() { return client; } };

  await assert.rejects(
    () => new PostgresWorkflowOutboxStore(pool).listNeedsAttention(
      { tenantId: "tenant-a", applicationId: "app-a" },
    ),
    /database unavailable/,
  );

  assert.ok(calls.some(call => call.sql === "ROLLBACK"));
  assert.equal(calls.at(-1).sql, "RELEASE");
});

test("dead-letter inspection is tenant/application scoped and maps event diagnostics", async () => {
  const { pool, calls } = poolFactory([row]);
  const result = await new PostgresWorkflowOutboxStore(pool).listDeadLetters(
    { tenantId: "tenant-a", applicationId: "app-a" }, 25,
  );
  assert.equal(result.length, 1);
  assert.equal(result[0].event.eventId, row.event_id);
  assert.equal(result[0].event.attempts, 8);
  assert.equal(result[0].event.claimGeneration, 7);
  assert.deepEqual(result[0].event.payload, { status: "complete" });
  assert.equal(result[0].lastError, "receiver unavailable");
  assert.equal(result[0].updatedAt, "2026-11-01T03:10:00.000Z");
  assert.ok(calls.some(call => call.sql.includes("set_config('eper.tenant_id'") &&
    call.values[0] === "tenant-a"));
  assert.ok(calls.some(call => call.sql.includes("set_config('eper.application_id'") &&
    call.values[0] === "app-a"));
  const query = calls.find(call => call.sql.includes("SELECT e.event_id"));
  assert.match(query.sql, /delivery_status = 'dead_letter'/);
  assert.match(query.sql, /ORDER BY d.updated_at ASC, d.event_id ASC/);
  assert.deepEqual(query.values, ["tenant-a", "app-a", 25]);
  assert.ok(calls.some(call => call.sql === "COMMIT"));
  assert.equal(calls.at(-1).sql, "RELEASE");
});

test("dead-letter inspection rejects unsafe limits before opening a database connection", async () => {
  const { pool, calls } = poolFactory();
  const store = new PostgresWorkflowOutboxStore(pool);
  for (const limit of [0, -1, 201, 1.5, Number.NaN]) {
    await assert.rejects(
      () => store.listDeadLetters({ tenantId: "tenant-a", applicationId: "app-a" }, limit),
      /WORKFLOW_OUTBOX_DEAD_LETTER_LIMIT_INVALID/,
    );
  }
  assert.equal(calls.length, 0);
});

test("dead-letter inspection rolls back on query failure", async () => {
  const calls = [];
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("SELECT e.event_id")) throw new Error("database unavailable");
      return { rows: [], rowCount: 1 };
    },
    release() { calls.push({ sql: "RELEASE", values: [] }); },
  };
  const pool = { async connect() { return client; } };
  await assert.rejects(
    () => new PostgresWorkflowOutboxStore(pool).listDeadLetters(
      { tenantId: "tenant-a", applicationId: "app-a" },
    ),
    /database unavailable/,
  );
  assert.ok(calls.some(call => call.sql === "ROLLBACK"));
  assert.equal(calls.at(-1).sql, "RELEASE");
});


test("claim increments and returns a monotonic generation token", async () => {
  const calls = [];
  const claimedRow = {
    ...row,
    attempts: 2,
    claim_generation: 9,
  };
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("RETURNING e.event_id")) return { rows: [claimedRow], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    },
    release() {},
  };
  const store = new PostgresWorkflowOutboxStore({ async connect() { return client; } });
  const events = await store.claim(
    { tenantId: "tenant-a", applicationId: "app-a" },
    { workerId: "worker-a", limit: 1 },
  );
  assert.equal(events[0].claimGeneration, 9);
  const claim = calls.find(call => call.sql.includes("RETURNING e.event_id"));
  assert.match(claim.sql, /claim_generation = d\.claim_generation \+ 1/);
  assert.match(claim.sql, /d\.claim_generation/);
  assert.equal(claim.values[4], "worker-a");
});

test("lease renewal and acknowledgements are fenced by the exact claim generation", async () => {
  const calls = [];
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      return { rows: [], rowCount: 0 };
    },
    release() {},
  };
  const store = new PostgresWorkflowOutboxStore({ async connect() { return client; } });
  const context = { tenantId: "tenant-a", applicationId: "app-a" };
  const eventId = row.event_id;
  assert.equal(await store.renewLease(context, eventId, "worker-a", 60, 7), false);
  await assert.rejects(() => store.markDelivered(context, eventId, "worker-a", 60, 7), /WORKFLOW_OUTBOX_LEASE_NOT_HELD/);
  await assert.rejects(() => store.markFailed(context, eventId, {
    workerId: "worker-a", claimGeneration: 7, leaseSeconds: 60,
    maxAttempts: 8, retryDelaySeconds: 5, error: "failed",
  }), /WORKFLOW_OUTBOX_LEASE_NOT_HELD/);
  const fenced = calls.filter(call => /claim_generation = \$[0-9]+::bigint/.test(call.sql));
  assert.equal(fenced.length, 3);
  assert.equal(fenced[0].values.at(-1), 7); // renewLease generation
  assert.equal(fenced[1].values.at(-1), 7); // markDelivered generation
  assert.equal(fenced[1].values[4], 60);    // markDelivered lease duration
  assert.equal(fenced[2].values[7], 7);     // markFailed generation
  assert.equal(fenced[2].values[8], 60);    // markFailed lease duration
  assert.match(fenced[1].sql, /locked_at > clock_timestamp\(\) - \(\$5::int \* INTERVAL '1 second'\)/);
  assert.match(fenced[2].sql, /locked_at > clock_timestamp\(\) - \(\$9::int \* INTERVAL '1 second'\)/);
});

test("claim generation must be a positive safe integer for lease mutation", async () => {
  const { pool, calls } = poolFactory();
  const store = new PostgresWorkflowOutboxStore(pool);
  await assert.rejects(
    () => store.renewLease({ tenantId: "tenant-a", applicationId: "app-a" }, row.event_id, "worker-a", 60, 0),
    /WORKFLOW_OUTBOX_CLAIM_GENERATION_INVALID/,
  );
  assert.equal(calls.length, 0);
});


test("needs-attention acknowledgement is tenant-scoped, lease-fenced and stores only a safe error code", async () => {
  const calls = [];
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("UPDATE eper_workflow_outbox_delivery")) {
        return { rows: [{ event_id: row.event_id }], rowCount: 1 };
      }
      return { rows: [], rowCount: 1 };
    },
    release() { calls.push({ sql: "RELEASE", values: [] }); },
  };
  const store = new PostgresWorkflowOutboxStore({
    async connect() { return client; },
  });

  await store.markNeedsAttention(
    { tenantId: "tenant-a", applicationId: "app-a" },
    row.event_id,
    {
      workerId: "worker-a",
      claimGeneration: 7,
      leaseSeconds: 60,
      errorCode: "PROVIDER_OUTCOME_AMBIGUOUS",
    },
  );

  const update = calls.find(call => call.sql.includes("UPDATE eper_workflow_outbox_delivery"));
  assert.ok(update);
  assert.match(update.sql, /tenant_id = \$1/);
  assert.match(update.sql, /application_id = \$2/);
  assert.match(update.sql, /delivery_status = 'processing'/);
  assert.match(update.sql, /locked_by = \$5/);
  assert.match(update.sql, /claim_generation = \$7::bigint/);
  assert.match(update.sql, /locked_at > clock_timestamp\(\)/);
  assert.match(update.sql, /delivery_status = 'needs_attention'/);
  assert.match(update.sql, /locked_at = NULL/);
  assert.match(update.sql, /locked_by = NULL/);
  assert.deepEqual(update.values, [
    "tenant-a", "app-a", row.event_id,
    "PROVIDER_OUTCOME_AMBIGUOUS", "worker-a", 60, 7,
  ]);
  assert.ok(calls.some(call => call.sql === "COMMIT"));
  assert.equal(calls.at(-1).sql, "RELEASE");
});

test("needs-attention acknowledgement rejects unsafe codes and lease settings before connecting", async () => {
  let connects = 0;
  const store = new PostgresWorkflowOutboxStore({
    async connect() { connects += 1; throw new Error("must not connect"); },
  });
  const context = { tenantId: "tenant-a", applicationId: "app-a" };
  const base = {
    workerId: "worker-a",
    claimGeneration: 7,
    leaseSeconds: 60,
    errorCode: "PROVIDER_OUTCOME_AMBIGUOUS",
  };

  for (const errorCode of ["raw provider message", "bad-code", "", "x".repeat(101), null]) {
    await assert.rejects(
      () => store.markNeedsAttention(context, row.event_id, { ...base, errorCode }),
      /WORKFLOW_OUTBOX_ERROR_CODE_INVALID/,
    );
  }
  for (const leaseSeconds of [0, 9, 3601, 1.5, Number.NaN]) {
    await assert.rejects(
      () => store.markNeedsAttention(context, row.event_id, { ...base, leaseSeconds }),
      /WORKFLOW_OUTBOX_LEASE_SECONDS_INVALID/,
    );
  }
  assert.equal(connects, 0);
});

test("needs-attention acknowledgement rolls back when the lease fence does not match", async () => {
  const calls = [];
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("UPDATE eper_workflow_outbox_delivery")) {
        return { rows: [], rowCount: 0 };
      }
      return { rows: [], rowCount: 1 };
    },
    release() { calls.push({ sql: "RELEASE", values: [] }); },
  };
  const store = new PostgresWorkflowOutboxStore({
    async connect() { return client; },
  });

  await assert.rejects(
    () => store.markNeedsAttention(
      { tenantId: "tenant-a", applicationId: "app-a" },
      row.event_id,
      {
        workerId: "worker-a",
        claimGeneration: 7,
        leaseSeconds: 60,
        errorCode: "PROVIDER_OUTCOME_AMBIGUOUS",
      },
    ),
    /WORKFLOW_OUTBOX_LEASE_NOT_HELD/,
  );
  assert.ok(calls.some(call => call.sql === "ROLLBACK"));
  assert.equal(calls.at(-1).sql, "RELEASE");
});
