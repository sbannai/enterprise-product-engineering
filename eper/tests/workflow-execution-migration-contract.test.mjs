import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migrationUrl = new URL("../packages/workflows/migrations/001_workflow_execution.sql", import.meta.url);

test("workflow execution migration defines application-scoped immutable definition versions", async () => {
  const sql = await readFile(migrationUrl, "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS eper_workflow_definition_versions/);
  assert.match(sql, /PRIMARY KEY \(tenant_id, application_id, workflow_id, definition_version\)/);
  assert.match(sql, /definition_digest char\(64\) NOT NULL CHECK/);
  assert.match(sql, /FOREIGN KEY \(tenant_id, application_id, workflow_id, definition_version, definition_digest\)/);
});

test("workflow execution migration defines durable instances, transition history and idempotency", async () => {
  const sql = await readFile(migrationUrl, "utf8");
  for (const table of ["eper_workflow_instances", "eper_workflow_transitions", "eper_workflow_idempotency"]) {
    assert.match(sql, new RegExp("CREATE TABLE IF NOT EXISTS " + table));
  }
  assert.match(sql, /UNIQUE \(tenant_id, application_id, instance_id, idempotency_key\)/);
  assert.match(sql, /request_fingerprint char\(64\) NOT NULL CHECK/);
  assert.match(sql, /FOREIGN KEY \(tenant_id, application_id, instance_id\)/);
  assert.match(sql, /FOREIGN KEY \(tenant_id, application_id, instance_id, transition_id\)/);
  assert.match(sql, /resulting_version bigint NOT NULL CHECK \(resulting_version > expected_version\)/);
});

test("workflow execution migration enforces tenant/application row-level security and uses its own ledger", async () => {
  const sql = await readFile(migrationUrl, "utf8");
  assert.match(sql, /ALTER TABLE %I ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /ALTER TABLE %I FORCE ROW LEVEL SECURITY/);
  assert.match(sql, /current_setting\(''eper\.tenant_id'', true\)/);
  assert.match(sql, /current_setting\(''eper\.application_id'', true\)/);
  assert.match(sql, /WITH CHECK/);
  assert.match(sql, /EPER_WORKFLOW_LEDGER_APPEND_ONLY/);
  assert.match(sql, /BEFORE UPDATE OR DELETE ON eper_workflow_definition_versions/);
  assert.match(sql, /BEFORE UPDATE OR DELETE ON eper_workflow_transitions/);
  assert.match(sql, /BEFORE UPDATE OR DELETE ON eper_workflow_idempotency/);
  const lifecycle = await readFile(new URL("../packages/workflows/migrations/002_workflow_publication_events.sql", import.meta.url), "utf8");
  for (const table of ["eper_workflow_definition_versions", "eper_workflow_transitions", "eper_workflow_idempotency"]) {
    assert.match(lifecycle, new RegExp("BEFORE TRUNCATE ON " + table));
  }
  assert.doesNotMatch(sql, /eper_schema_migrations/);
  const runner = await readFile(new URL("../scripts/migrate-workflows.mjs", import.meta.url), "utf8");
  assert.match(runner, /eper_workflow_schema_migrations/);
  assert.match(runner, /packages.*workflows.*migrations/);
});


test("workflow publication lifecycle is append-only, application-scoped and concurrency-safe", async () => {
  const sql = await readFile(new URL("../packages/workflows/migrations/002_workflow_publication_events.sql", import.meta.url), "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS eper_workflow_publication_events/);
  assert.match(sql, /event_type varchar\(16\) NOT NULL CHECK \(event_type IN \('published','retired'\)\)/);
  assert.match(sql, /FOREIGN KEY \(tenant_id, application_id, workflow_id, definition_version\)/);
  assert.match(sql, /BEFORE UPDATE OR DELETE ON eper_workflow_publication_events/);
  assert.match(sql, /BEFORE TRUNCATE ON eper_workflow_publication_events/);
  assert.match(sql, /current_setting\('eper\.tenant_id', true\)/);
  assert.match(sql, /current_setting\('eper\.application_id', true\)/);
  const publisher = await readFile(new URL("../packages/workflows/workflow-definition-publisher.ts", import.meta.url), "utf8");
  assert.match(publisher, /pg_advisory_xact_lock\(hashtextextended\(\$1, 0\)\)/);
  assert.match(publisher, /INSERT INTO eper_workflow_publication_events/);
});


test("workflow actor role assignments are application-scoped and forced through RLS", async () => {
  const sql = await readFile(new URL("../packages/workflows/migrations/003_workflow_actor_role_assignments.sql", import.meta.url), "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS eper_workflow_actor_role_assignment/);
  assert.match(sql, /PRIMARY KEY \(tenant_id, application_id, actor_id, role_id\)/);
  assert.match(sql, /FOREIGN KEY \(tenant_id, application_id\)/);
  assert.match(sql, /FOREIGN KEY \(tenant_id, actor_id, application_id\)/);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /FORCE ROW LEVEL SECURITY/);
  assert.match(sql, /current_setting\('eper\.tenant_id', true\)/);
  assert.match(sql, /current_setting\('eper\.application_id', true\)/);
});


test("workflow role catalogue stores application-scoped permission grants", async () => {
  const sql = await readFile(new URL("../packages/workflows/migrations/004_workflow_role_definitions.sql", import.meta.url), "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS eper_workflow_role_definition/);
  assert.match(sql, /PRIMARY KEY \(tenant_id, application_id, role_id\)/);
  assert.match(sql, /permissions jsonb NOT NULL CHECK/);
  assert.match(sql, /role_status varchar\(16\) NOT NULL/);
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /FORCE ROW LEVEL SECURITY/);
  assert.match(sql, /current_setting\('eper\.tenant_id', true\)/);
  assert.match(sql, /current_setting\('eper\.application_id', true\)/);
  assert.match(sql, /eper_workflow_actor_role_assignment_role_fk/);
});


test("workflow instance starts have a unique, fingerprinted idempotency key", async () => {
  const sql = await readFile(new URL("../packages/workflows/migrations/005_workflow_start_idempotency.sql", import.meta.url), "utf8");
  assert.match(sql, /ADD COLUMN IF NOT EXISTS start_idempotency_key/);
  assert.match(sql, /ADD COLUMN IF NOT EXISTS start_request_fingerprint/);
  assert.match(sql, /start_request_fingerprint ~ '\^\[a-f0-9\]\{64\}\$'/);
  assert.match(sql, /CREATE UNIQUE INDEX IF NOT EXISTS eper_workflow_instances_start_idempotency_idx/);
  assert.match(sql, /WHERE start_idempotency_key IS NOT NULL/);
});


test("workflow outbox is append-only, tenant-scoped and has a separate delivery projection", async () => {
  const sql = await readFile(new URL("../packages/workflows/migrations/006_workflow_outbox.sql", import.meta.url), "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS eper_workflow_outbox_events/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS eper_workflow_outbox_delivery/);
  assert.match(sql, /UNIQUE \(tenant_id, application_id, transition_id, event_type\)/);
  assert.match(sql, /FOREIGN KEY \(tenant_id, application_id, instance_id, transition_id\)/);
  assert.match(sql, /BEFORE UPDATE OR DELETE ON eper_workflow_outbox_events/);
  assert.match(sql, /BEFORE TRUNCATE ON eper_workflow_outbox_events/);
  assert.match(sql, /FORCE ROW LEVEL SECURITY/);
  assert.match(sql, /current_setting\('eper\.tenant_id', true\)/);
  assert.match(sql, /current_setting\('eper\.application_id', true\)/);
  assert.match(sql, /delivery_status IN \('pending','processing','delivered','dead_letter'\)/);
});


test("outbox claim sweep dead-letters crash-expired claims at the finite attempt budget", async () => {
  const store = await readFile(new URL("../packages/workflows/postgres-workflow-outbox-store.ts", import.meta.url), "utf8");
  assert.match(store, /Maximum claim attempts, including attempts lost to worker crashes/);
  assert.match(store, /WORKFLOW_OUTBOX_LEASE_EXPIRED_MAX_ATTEMPTS/);
  assert.match(store, /WORKFLOW_OUTBOX_MAX_ATTEMPTS_EXHAUSTED/);
  assert.match(store, /attempts >= \$4::int/);
  assert.match(store, /attempts < \$6::int/);
  assert.match(store, /delivery_status = 'dead_letter'/);
  const worker = await readFile(new URL("../packages/workflows/workflow-outbox-worker.ts", import.meta.url), "utf8");
  assert.match(worker, /maxAttempts: this\.maxAttempts/);
});


test("workflow role permission schema accepts the complete API permission catalogue", async () => {
  const sql = await readFile(new URL("../packages/workflows/migrations/017_workflow_role_permission_catalogue.sql", import.meta.url), "utf8");
  const store = await readFile(new URL("../packages/workflows/postgres-workflow-actor-role-assignment-store.ts", import.meta.url), "utf8");
  assert.match(sql, /DROP CONSTRAINT IF EXISTS eper_workflow_role_definition_permissions_check/);
  assert.match(sql, /ADD CONSTRAINT eper_workflow_role_definition_permissions_check/);
  assert.match(sql, /jsonb_array_length\(permissions\) BETWEEN 1 AND 24/);
  const permissions = [...store.matchAll(/"([a-z][a-z0-9._:-]+)"/g)].map(match => match[1]);
  const expected = [
    "workflow:view", "workflow:act", "workflow:approve", "workflow:admin", "role:assign", "access:manage",
    "provider.connection.create", "provider.connection.read", "provider.connection.bind",
    "provider.connection.validate", "provider.connection.rotate", "provider.connection.revoke",
    "customer.asset.upload", "peripheral.register", "peripheral.configure", "peripheral.read",
    "peripheral.activate", "peripheral.suspend", "remote_desktop.session.request",
    "remote_desktop.consent.accept", "remote_desktop.control.grant", "remote_desktop.consent.revoke",
    "remote_desktop.session.start", "remote_desktop.session.stop",
  ];
  for (const permission of expected) {
    assert.ok(sql.includes('"' + permission + '"'), "database permission constraint must include " + permission);
    assert.ok(permissions.includes(permission), "API authorization catalogue must include " + permission);
  }
  assert.equal(new Set(expected).size, 24);
});

test("workflow publication manifest migration preserves legacy rows and requires complete verified metadata", async () => {
  const sql = await readFile(
    new URL("../packages/workflows/migrations/029_workflow_publication_manifest.sql", import.meta.url),
    "utf8",
  );

  assert.match(sql, /ADD COLUMN publication_manifest_status varchar\(24\) NOT NULL\s+DEFAULT 'legacy_unverified'/);
  assert.match(sql, /ADD COLUMN publication_manifest jsonb/);
  assert.match(sql, /ADD COLUMN publication_manifest_digest char\(64\)/);
  assert.match(sql, /publication_manifest_status IN \('legacy_unverified', 'verified'\)/);
  assert.match(sql, /publication_manifest_digest ~ '\^\[a-f0-9\]\{64\}\$'/);
  assert.match(sql, /publication_manifest_status = 'legacy_unverified'[\s\S]*publication_manifest IS NULL[\s\S]*publication_manifest_digest IS NULL/);
  assert.match(sql, /publication_manifest_status = 'verified'[\s\S]*publication_manifest IS NOT NULL[\s\S]*jsonb_typeof\(publication_manifest\) = 'object'[\s\S]*publication_manifest_digest IS NOT NULL/);
  assert.doesNotMatch(sql, /\bUPDATE\s+public?\.?eper_workflow_definition_versions\b/i);
  assert.doesNotMatch(sql, /\bDELETE\s+FROM\s+public?\.?eper_workflow_definition_versions\b/i);
});
