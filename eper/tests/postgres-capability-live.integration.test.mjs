import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { randomUUID } from "node:crypto";
import {
  withTenantTransaction,
} from "../dist/packages/capabilities/postgres-transaction.js";
import {
  PostgresAuthoritativeRecordStore,
  PostgresAuditEvidenceStore,
  PostgresAuthorizationPolicyStore,
  PostgresExceptionStore,
  PostgresGovernedReportingStore,
} from "../dist/packages/capabilities/postgres-stores.js";

import { validateCapabilityLiveDatabase } from "./capability-live-db-guard.mjs";

const { Pool } = pg;
const liveDatabaseConfigured = Boolean(process.env.EPER_CAPABILITY_TEST_DATABASE_URL);
const mutationOptIn = process.env.EPER_CAPABILITY_TEST_ALLOW_MUTATIONS === "1";

test("live PostgreSQL capability conformance: RLS, append-only audit, rollback", {
  skip: !liveDatabaseConfigured && !mutationOptIn,
}, async t => {
  const { connectionString, databaseName } = validateCapabilityLiveDatabase();
  const admin = new Pool({ connectionString, max: 2 });
  const role = `eper_capability_test_${randomUUID().replaceAll("-", "")}`;
  const tenantA = `cap-a-${randomUUID()}`;
  const tenantB = `cap-b-${randomUUID()}`;
  let app;
  let roleCreated = false;
  const temporaryObjects = [];
  const cleanupErrors = [];

  try {
    const identity = await admin.query("SELECT current_database() AS database_name");
    assert.equal(identity.rows[0]?.database_name, databaseName,
      "connected PostgreSQL database must match the dedicated test URL");

    // Use a per-run role so the test never changes a shared role's attributes.
    await admin.query(`CREATE ROLE ${role} NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS`);
    roleCreated = true;
    await admin.query(`GRANT USAGE ON SCHEMA public TO ${role}`);
    await admin.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON authoritative_records, authorization_policies, audit_evidence, workflow_exceptions, governed_reports, transactional_outbox TO ${role}`);

    app = new Pool({ connectionString, max: 3, options: `-c role=${role}` });
    const records = new PostgresAuthoritativeRecordStore(app);
    const audit = new PostgresAuditEvidenceStore(app);
    const policies = new PostgresAuthorizationPolicyStore(app);
    const reports = new PostgresGovernedReportingStore(app);
    const recordId = `rec-${randomUUID()}`;
    const evidenceId = `audit-${randomUUID()}`;

    await t.test("tenant RLS hides another tenant and rejects cross-tenant writes", async () => {
      await withTenantTransaction(app, tenantA, async ({ client }) => {
        await client.query(
          "INSERT INTO authoritative_records(tenant_id,record_id,version,state,data) VALUES($1,$2,1,'OPEN','{}'::jsonb)",
          [tenantA, recordId],
        );
      });

      const fromB = await withTenantTransaction(app, tenantB, async ({ client }) => {
        const result = await client.query(
          "SELECT record_id FROM authoritative_records WHERE tenant_id=$1 AND record_id=$2",
          [tenantA, recordId],
        );
        assert.equal(result.rowCount, 0);
        await assert.rejects(
          client.query(
            "INSERT INTO authoritative_records(tenant_id,record_id,version,state,data) VALUES($1,$2,1,'OPEN','{}'::jsonb)",
            [tenantA, `cross-${randomUUID()}`],
          ),
          error => error && error.code === "42501",
        );
        return true;
      });
      assert.equal(fromB, true);
      assert.equal(await records.get(tenantB, recordId), undefined);
      assert.ok(await records.get(tenantA, recordId));
    });

    await t.test("audit UPDATE and DELETE are blocked by the database", async () => {
      const entry = await audit.append({
        id: evidenceId, tenantId: tenantA, requirementId: "LIVE-POSTGRES-TEST",
        action: "CONFORMANCE", principalId: "ci-test", correlationId: randomUUID(),
        occurredAt: "2026-10-27T12:34:56.123456+05:30",
        payload: { source: "live-db", nested: { b: 2, a: 1 } },
      });
      assert.equal(audit.verify(entry), true, "offset timestamps must hash in canonical UTC form");
      await assert.rejects(
        withTenantTransaction(app, tenantA, ({ client }) =>
          client.query("UPDATE audit_evidence SET action='ALTERED' WHERE tenant_id=$1 AND evidence_id=$2", [tenantA, evidenceId])),
        error => error && error.code === "42501",
      );
      await assert.rejects(
        withTenantTransaction(app, tenantA, ({ client }) =>
          client.query("DELETE FROM audit_evidence WHERE tenant_id=$1 AND evidence_id=$2", [tenantA, evidenceId])),
        error => error && error.code === "42501",
      );
      const roundTrip = await audit.get(tenantA, evidenceId);
      assert.ok(roundTrip);
      assert.equal(roundTrip.occurredAt, "2026-10-27T07:04:56.123Z", "PostgreSQL normalizes the offset and fractional precision");
      assert.equal(audit.verify(roundTrip), true, "the integrity hash must survive timestamp and JSONB normalization");
      assert.equal(await audit.get(tenantB, evidenceId), undefined);
    });

    await t.test("PG-D019-01: PostgreSQL policy decisions apply explicit DENY precedence and default deny", async () => {
      const action = `read-${randomUUID()}`, resource = `report-${randomUUID()}`, principalId = `principal-${randomUUID()}`;
      await policies.addPolicy({ tenantId: tenantA, principalId, actions: [action], resources: [resource], effect: "ALLOW" });
      const allowOnly = await policies.decide({ tenantId: tenantA, principalId, action, resource });
      assert.equal(allowOnly.effect, "ALLOW");
      await policies.addPolicy({ tenantId: tenantA, principalId, actions: [action], resources: [resource], effect: "DENY" });
      const denyOverridesAllow = await policies.decide({ tenantId: tenantA, principalId, action, resource });
      assert.equal(denyOverridesAllow.effect, "DENY");
      assert.equal(denyOverridesAllow.reason, "EXPLICIT_DENY_POLICY");
      const noMatch = await policies.decide({ tenantId: tenantA, principalId, action: `${action}-unmatched`, resource });
      assert.equal(noMatch.effect, "DENY");
      assert.equal(noMatch.reason, "NO_ALLOW_POLICY");
    });

    await t.test("PG-D019-02: PostgreSQL authorization policies remain tenant-scoped", async () => {
      const action = `tenant-action-${randomUUID()}`, resource = `tenant-resource-${randomUUID()}`, principalId = `principal-${randomUUID()}`;
      await policies.addPolicy({ tenantId: tenantA, principalId, actions: [action], resources: [resource], effect: "ALLOW" });
      assert.equal((await policies.decide({ tenantId: tenantA, principalId, action, resource })).effect, "ALLOW");
      const tenantBResult = await policies.decide({ tenantId: tenantB, principalId, action, resource });
      assert.equal(tenantBResult.effect, "DENY");
      assert.equal(tenantBResult.reason, "NO_ALLOW_POLICY");
      assert.deepEqual(await policies.snapshot(tenantB), []);
      const tenantAPolicies = await policies.snapshot(tenantA);
      const matchingTenantAPolicies = tenantAPolicies.filter(policy =>
        policy.principalId === principalId && policy.actions.includes(action) && policy.resources.includes(resource));
      assert.equal(matchingTenantAPolicies.length, 1);
    });

    await t.test("PG-D019-03: audit verifier rejects a tampered local copy", async () => {
      const entry = await audit.append({
        id: `audit-tamper-${randomUUID()}`, tenantId: tenantA, requirementId: "LIVE-POSTGRES-TEST",
        action: "CONFORMANCE", principalId: "ci-test", correlationId: randomUUID(),
        occurredAt: new Date().toISOString(), payload: { protected: true },
      });
      assert.equal(audit.verify(entry), true);
      assert.equal(audit.verify({ ...entry, payload: { ...entry.payload, protected: false } }), false);
      assert.equal(audit.verify({ ...entry, integrityHash: "0".repeat(64) }), false);
    });

    await t.test("PG-D019-05: changed request fingerprint is rejected without replacing the original exception", async () => {
      const exceptions = new PostgresExceptionStore(app);
      const id = `exception-conflict-${randomUUID()}`;
      const input = { id, tenantId: tenantA, requirementId: "LIVE-POSTGRES-TEST", code: "IDEMPOTENCY",
        message: "original request", idempotencyKey: `idem-conflict-${randomUUID()}`, createdAt: new Date().toISOString() };
      const original = await exceptions.create(input, "corr-live-idempotency", "ci-test");
      await assert.rejects(exceptions.create({ ...input, message: "changed request" }, "corr-live-idempotency", "ci-test"),
        /IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_REQUEST/);
      const persisted = await exceptions.get(tenantA, id);
      assert.ok(persisted);
      assert.equal(persisted.message, original.message);
      const counts = await withTenantTransaction(app, tenantA, async ({ client }) => {
        const auditRows = await client.query("SELECT count(*)::int AS count FROM audit_evidence WHERE tenant_id=$1 AND action='EXCEPTION_CREATED' AND payload @> $2::jsonb",
          [tenantA, JSON.stringify({ exceptionId: id })]);
        const outboxRows = await client.query("SELECT count(*)::int AS count FROM transactional_outbox WHERE tenant_id=$1 AND aggregate_id=$2 AND event_type='EXCEPTION_CREATED'", [tenantA, id]);
        return { audit: auditRows.rows[0].count, outbox: outboxRows.rows[0].count };
      });
      assert.deepEqual(counts, { audit: 1, outbox: 1 });
    });

    await t.test("PG-D019-06: the same idempotency key is independently usable across tenants", async () => {
      const exceptions = new PostgresExceptionStore(app), key = `idem-cross-tenant-${randomUUID()}`, createdAt = new Date().toISOString();
      const [a, b] = await Promise.all([
        exceptions.create({ id: `exception-a-${randomUUID()}`, tenantId: tenantA, requirementId: "LIVE-POSTGRES-TEST",
          code: "TENANT-A", message: "tenant A request", idempotencyKey: key, createdAt }, "corr-live-tenant-a", "ci-test"),
        exceptions.create({ id: `exception-b-${randomUUID()}`, tenantId: tenantB, requirementId: "LIVE-POSTGRES-TEST",
          code: "TENANT-B", message: "tenant B request", idempotencyKey: key, createdAt }, "corr-live-tenant-b", "ci-test"),
      ]);
      assert.notEqual(a.id, b.id);
      assert.equal(a.tenantId, tenantA);
      assert.equal(b.tenantId, tenantB);
      assert.equal((await exceptions.get(tenantA, a.id))?.id, a.id);
      assert.equal((await exceptions.get(tenantB, b.id))?.id, b.id);
    });

    await t.test("PG-D019-07: governed report queries return only the requesting tenant publication", async () => {
      const reportId = `report-${randomUUID()}`, publicationId = `publication-${randomUUID()}`, generatedAt = new Date().toISOString();
      await reports.publish({ tenantId: tenantA, reportId, values: { marker: "tenant-a" },
        sourceRequirementIds: ["LIVE-POSTGRES-TEST"], generatedAt }, publicationId, "ci-test", "corr-live-report-a");
      await reports.publish({ tenantId: tenantB, reportId, values: { marker: "tenant-b" },
        sourceRequirementIds: ["LIVE-POSTGRES-TEST"], generatedAt }, publicationId, "ci-test", "corr-live-report-b");
      const fromA = await reports.query({ tenantId: tenantA, reportId });
      const fromB = await reports.query({ tenantId: tenantB, reportId });
      assert.equal(fromA.length, 1);
      assert.equal(fromA[0].values.marker, "tenant-a");
      assert.equal(fromB.length, 1);
      assert.equal(fromB[0].values.marker, "tenant-b");
    });

    await t.test("concurrent exception creates replay one committed result per tenant/idempotency key", async () => {
      const exceptions = new PostgresExceptionStore(app);
      const id = `exception-${randomUUID()}`;
      const createdAt = new Date().toISOString();
      const input = {
        id, tenantId: tenantA, requirementId: "LIVE-POSTGRES-TEST", code: "CONCURRENT",
        message: "same idempotent request", idempotencyKey: `idem-${randomUUID()}`, createdAt,
      };
      const [first, second] = await Promise.all([
        exceptions.create(input, "corr-live-concurrent", "ci-test"),
        exceptions.create(input, "corr-live-concurrent", "ci-test"),
      ]);
      assert.equal(first.id, second.id);
      assert.equal(first.state, second.state);
      const counts = await withTenantTransaction(app, tenantA, async ({ client }) => {
        const domain = await client.query(
          "SELECT count(*)::int AS count FROM workflow_exceptions WHERE tenant_id=$1 AND exception_id=$2",
          [tenantA, id],
        );
        const auditRows = await client.query(
          "SELECT count(*)::int AS count FROM audit_evidence WHERE tenant_id=$1 AND action='EXCEPTION_CREATED' AND payload @> $2::jsonb",
          [tenantA, JSON.stringify({ exceptionId: id })],
        );
        const outboxRows = await client.query(
          "SELECT count(*)::int AS count FROM transactional_outbox WHERE tenant_id=$1 AND aggregate_type='workflow_exception' AND aggregate_id=$2 AND event_type='EXCEPTION_CREATED'",
          [tenantA, id],
        );
        return { domain: domain.rows[0].count, audit: auditRows.rows[0].count, outbox: outboxRows.rows[0].count };
      });
      assert.deepEqual(counts, { domain: 1, audit: 1, outbox: 1 });
    });

    await t.test("outbox insert failure rolls back exception and audit state", async () => {
      const exceptions = new PostgresExceptionStore(app);
      const id = `outbox-fail-${randomUUID()}`;
      const suffix = randomUUID().replaceAll("-", "");
      const functionName = `eper_test_outbox_fail_${suffix}`;
      const triggerName = `eper_test_outbox_trigger_${suffix}`;
      await admin.query(`
        CREATE FUNCTION ${functionName}() RETURNS trigger LANGUAGE plpgsql AS $inject$
        BEGIN
          IF NEW.aggregate_id = '${id}' THEN
            RAISE EXCEPTION 'INJECTED_OUTBOX_FAILURE' USING ERRCODE = 'P0001';
          END IF;
          RETURN NEW;
        END
        $inject$;
      `);
      temporaryObjects.push({ table: "transactional_outbox", triggerName, functionName });
      await admin.query(`CREATE TRIGGER ${triggerName} BEFORE INSERT ON transactional_outbox FOR EACH ROW EXECUTE FUNCTION ${functionName}()`);
      try {
        await assert.rejects(exceptions.create({
          id, tenantId: tenantA, requirementId: "LIVE-POSTGRES-TEST", code: "OUTBOX-FAIL",
          message: "outbox failure injection", idempotencyKey: `idem-${randomUUID()}`,
          createdAt: new Date().toISOString(),
        }, "corr-live-outbox-failure", "ci-test"), /INJECTED_OUTBOX_FAILURE/);
        const counts = await withTenantTransaction(app, tenantA, async ({ client }) => {
          const domain = await client.query("SELECT count(*)::int AS count FROM workflow_exceptions WHERE tenant_id=$1 AND exception_id=$2", [tenantA, id]);
          const auditRows = await client.query("SELECT count(*)::int AS count FROM audit_evidence WHERE tenant_id=$1 AND action='EXCEPTION_CREATED' AND payload @> $2::jsonb", [tenantA, JSON.stringify({ exceptionId: id })]);
          const outboxRows = await client.query("SELECT count(*)::int AS count FROM transactional_outbox WHERE tenant_id=$1 AND aggregate_id=$2", [tenantA, id]);
          return { domain: domain.rows[0].count, audit: auditRows.rows[0].count, outbox: outboxRows.rows[0].count };
        });
        assert.deepEqual(counts, { domain: 0, audit: 0, outbox: 0 });
      } finally {
        await admin.query(`DROP TRIGGER IF EXISTS ${triggerName} ON transactional_outbox`);
        await admin.query(`DROP FUNCTION IF EXISTS ${functionName}()`);
      }
    });

    await t.test("audit insert failure rolls back exception state before outbox publication", async () => {
      const exceptions = new PostgresExceptionStore(app);
      const id = `audit-fail-${randomUUID()}`;
      const suffix = randomUUID().replaceAll("-", "");
      const functionName = `eper_test_audit_fail_${suffix}`;
      const triggerName = `eper_test_audit_trigger_${suffix}`;
      await admin.query(`
        CREATE FUNCTION ${functionName}() RETURNS trigger LANGUAGE plpgsql AS $inject$
        BEGIN
          IF NEW.payload->>'exceptionId' = '${id}' THEN
            RAISE EXCEPTION 'INJECTED_AUDIT_FAILURE' USING ERRCODE = 'P0001';
          END IF;
          RETURN NEW;
        END
        $inject$;
      `);
      temporaryObjects.push({ table: "audit_evidence", triggerName, functionName });
      await admin.query(`CREATE TRIGGER ${triggerName} BEFORE INSERT ON audit_evidence FOR EACH ROW EXECUTE FUNCTION ${functionName}()`);
      try {
        await assert.rejects(exceptions.create({
          id, tenantId: tenantA, requirementId: "LIVE-POSTGRES-TEST", code: "AUDIT-FAIL",
          message: "audit failure injection", idempotencyKey: `idem-${randomUUID()}`,
          createdAt: new Date().toISOString(),
        }, "corr-live-audit-failure", "ci-test"), /INJECTED_AUDIT_FAILURE/);
        const counts = await withTenantTransaction(app, tenantA, async ({ client }) => {
          const domain = await client.query("SELECT count(*)::int AS count FROM workflow_exceptions WHERE tenant_id=$1 AND exception_id=$2", [tenantA, id]);
          const auditRows = await client.query("SELECT count(*)::int AS count FROM audit_evidence WHERE tenant_id=$1 AND action='EXCEPTION_CREATED' AND payload @> $2::jsonb", [tenantA, JSON.stringify({ exceptionId: id })]);
          const outboxRows = await client.query("SELECT count(*)::int AS count FROM transactional_outbox WHERE tenant_id=$1 AND aggregate_id=$2", [tenantA, id]);
          return { domain: domain.rows[0].count, audit: auditRows.rows[0].count, outbox: outboxRows.rows[0].count };
        });
        assert.deepEqual(counts, { domain: 0, audit: 0, outbox: 0 });
      } finally {
        await admin.query(`DROP TRIGGER IF EXISTS ${triggerName} ON audit_evidence`);
        await admin.query(`DROP FUNCTION IF EXISTS ${functionName}()`);
      }
    });

    await t.test("a failed unit of work rolls back its database writes", async () => {
      const rollbackId = `rollback-${randomUUID()}`;
      await assert.rejects(
        withTenantTransaction(app, tenantA, async ({ client }) => {
          await client.query(
            "INSERT INTO authoritative_records(tenant_id,record_id,version,state,data) VALUES($1,$2,1,'OPEN','{}'::jsonb)",
            [tenantA, rollbackId],
          );
          throw new Error("INJECTED_LIVE_ROLLBACK");
        }),
        /INJECTED_LIVE_ROLLBACK/,
      );
      const check = await withTenantTransaction(app, tenantA, ({ client }) =>
        client.query("SELECT 1 FROM authoritative_records WHERE tenant_id=$1 AND record_id=$2", [tenantA, rollbackId]));
      assert.equal(check.rowCount, 0);
    });
  } finally {
    const attemptCleanup = async (label, operation) => {
      try {
        await operation();
      } catch (error) {
        cleanupErrors.push(new Error(`D-019 cleanup failed: ${label}`, { cause: error }));
      }
    };

    if (app) await attemptCleanup("close application pool", () => app.end());

    // Remove test-only trigger objects even when a trigger-creation assertion failed.
    for (const item of temporaryObjects) {
      await attemptCleanup(`drop trigger ${item.triggerName}`, () =>
        admin.query(`DROP TRIGGER IF EXISTS ${item.triggerName} ON ${item.table}`));
      await attemptCleanup(`drop function ${item.functionName}`, () =>
        admin.query(`DROP FUNCTION IF EXISTS ${item.functionName}()`));
    }

    // Fixture cleanup is tenant-scoped and every failure is surfaced.
    // Audit evidence is intentionally retained: the database enforces append-only
    // semantics with a BEFORE UPDATE OR DELETE trigger. Each run uses unique
    // tenant/evidence IDs in this dedicated test database.
    const fixtureTenants = [[tenantA, tenantB]];
    for (const [label, sql] of [
      ["transactional outbox", "DELETE FROM transactional_outbox WHERE tenant_id = ANY($1::text[])"],
      ["governed reports", "DELETE FROM governed_reports WHERE tenant_id = ANY($1::text[])"],
      ["workflow exceptions", "DELETE FROM workflow_exceptions WHERE tenant_id = ANY($1::text[])"],
      ["authorization policies", "DELETE FROM authorization_policies WHERE tenant_id = ANY($1::text[])"],
      ["authoritative records", "DELETE FROM authoritative_records WHERE tenant_id = ANY($1::text[])"],
    ]) {
      await attemptCleanup(`delete ${label} fixtures`, () => admin.query(sql, fixtureTenants));
    }

    if (roleCreated) {
      await attemptCleanup("revoke test role privileges", () => admin.query(`
        REVOKE ALL PRIVILEGES ON TABLE authoritative_records, authorization_policies, audit_evidence,
          workflow_exceptions, governed_reports, transactional_outbox FROM ${role}
      `));
      await attemptCleanup("revoke test role schema privilege", () =>
        admin.query(`REVOKE ALL PRIVILEGES ON SCHEMA public FROM ${role}`));
      await attemptCleanup("drop per-run test role", () => admin.query(`DROP ROLE IF EXISTS ${role}`));
    }

    await attemptCleanup("close admin pool", () => admin.end());
    if (cleanupErrors.length) {
      throw new AggregateError(cleanupErrors, "D-019 PostgreSQL integration cleanup failed");
    }
  }
});
