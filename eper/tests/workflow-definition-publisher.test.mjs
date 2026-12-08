import test from "node:test";
import assert from "node:assert/strict";
import { WorkflowDefinitionPublisher } from "../dist/packages/workflows/workflow-definition-publisher.js";

const definition = {
  id: "expense-approval",
  name: "Expense approval",
  status: "ACTIVE",
  activities: [{
    id: "review",
    title: "Review expense",
    type: "APPROVAL",
    roleId: "finance-approver",
    permission: "workflow:approve",
    nextActivityIds: [],
    fields: [],
  }],
};

function fixture({ tenantStatus = "active", actorStatus = "active", roleStatus = "active", rolePermissions = ["workflow:approve"], failTenantLookup = false, draftVersion = 1, draftDefinition = { ...definition, status: "DRAFT" } } = {}) {
  const calls = [];
  const client = {
    async query(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes("eper_tenant_application_assignment")) {
        if (failTenantLookup) throw new Error("database unavailable");
        return { rows: tenantStatus ? [{ assignment_status: tenantStatus }] : [], rowCount: 1 };
      }
      if (sql.includes("eper_actor_application_assignment")) {
        return { rows: actorStatus ? [{ assignment_status: actorStatus }] : [], rowCount: 1 };
      }
      if (sql.includes("eper_workflow_role_definition")) {
        return { rows: roleStatus ? [{ role_status: roleStatus, permissions: rolePermissions }] : [], rowCount: roleStatus ? 1 : 0 };
      }
      if (sql.includes("eper_workflow_definition_drafts")) {
        return { rows: [{ draft_version: draftVersion, definition: draftDefinition }], rowCount: 1 };
      }
      if (sql.includes("ORDER BY definition_version DESC")) return { rows: [{ definition_version: 3 }], rowCount: 1 };
      if (sql.includes("INSERT INTO eper_workflow_definition_versions")) {
        return { rows: [{
          definition_version: 4,
          definition_digest: values[5],
          definition,
          publication_manifest: JSON.parse(values[7]),
          publication_manifest_digest: values[8],
          published_by: "actor-01",
          published_at: "2026-10-31T11:50:00.000Z",
        }], rowCount: 1 };
      }
      if (sql.includes("SELECT last_event_hash")) return { rows: [{ last_event_hash: null }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    },
    release() { calls.push({ sql: "RELEASE" }); },
  };
  return { calls, pool: { async connect() { return client; } } };
}

const context = {
  tenantId: "tenant-01",
  applicationId: "app-01",
  principalId: "actor-01",
  correlationId: "corr-01",
  environment: "sandbox",
};

test("publisher checks both assignments under lock and commits immutable version with audit", async () => {
  const { calls, pool } = fixture();
  const result = await new WorkflowDefinitionPublisher(pool).publish(context, definition);
  assert.equal(result.definitionVersion, 4);
  assert.equal(result.workflowId, "expense-approval");
  assert.match(result.definitionDigest, /^[a-f0-9]{64}$/);
  assert.equal(result.publicationManifest.tenantId, context.tenantId);
  assert.equal(result.publicationManifest.applicationId, context.applicationId);
  assert.equal(result.publicationManifest.workflowId, definition.id);
  assert.equal(result.publicationManifest.definitionVersion, 4);
  assert.equal(result.publicationManifest.definitionDigest, result.definitionDigest);
  assert.match(result.publicationManifestDigest, /^[a-f0-9]{64}$/);
  const publicationInsert = calls.find(call => call.sql.includes("INSERT INTO eper_workflow_definition_versions"));
  assert.ok(publicationInsert.sql.includes("publication_manifest_status"));
  assert.equal(publicationInsert.values[5], result.definitionDigest);
  assert.deepEqual(JSON.parse(publicationInsert.values[7]), result.publicationManifest);
  assert.equal(publicationInsert.values[8], result.publicationManifestDigest);
  assert.ok(calls.some(call => call.sql.includes("FOR SHARE") && call.sql.includes("eper_tenant_application_assignment")));
  assert.ok(calls.some(call => call.sql.includes("FOR SHARE") && call.sql.includes("eper_actor_application_assignment")));
  assert.ok(calls.some(call => call.sql.includes("pg_advisory_xact_lock(hashtextextended")));
  assert.ok(calls.some(call => call.sql.includes("INSERT INTO eper_workflow_definition_versions")));
  assert.ok(calls.some(call => call.sql.includes("INSERT INTO eper_workflow_publication_events")));
  assert.ok(calls.some(call => call.sql.includes("INSERT INTO eper_audit_events")));
  assert.equal(calls.at(-2).sql, "COMMIT");
});

test("publisher rejects a tenant/application mismatch and rolls back", async () => {
  const { calls, pool } = fixture({ tenantStatus: "revoked" });
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(context, definition),
    error => error.code === "WORKFLOW_PUBLISH_TENANT_APPLICATION_NOT_ASSIGNED" && error.statusCode === 403,
  );
  assert.ok(calls.some(call => call.sql === "ROLLBACK"));
  assert.equal(calls.some(call => call.sql.includes("INSERT INTO eper_workflow_definition_versions")), false);
});

test("publisher rejects an unassigned actor and rolls back", async () => {
  const { calls, pool } = fixture({ actorStatus: null });
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(context, definition),
    error => error.code === "WORKFLOW_PUBLISH_ACTOR_APPLICATION_NOT_ASSIGNED" && error.statusCode === 403,
  );
  assert.ok(calls.some(call => call.sql === "ROLLBACK"));
});

test("assignment lookup failures fail closed", async () => {
  const { calls, pool } = fixture({ failTenantLookup: true });
  await assert.rejects(new WorkflowDefinitionPublisher(pool).publish(context, definition), /database unavailable/);
  assert.ok(calls.some(call => call.sql === "ROLLBACK"));
  assert.equal(calls.some(call => call.sql.includes("INSERT INTO eper_workflow_definition_versions")), false);
});

test("publisher rejects draft definitions and malformed activity graphs before database access", async () => {
  const { calls, pool } = fixture();
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(context, { ...definition, status: "DRAFT" }),
    error => error.code === "WORKFLOW_PUBLISH_ACTIVE_DEFINITION_REQUIRED",
  );
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(context, {
      ...definition,
      activities: [{ ...definition.activities[0], nextActivityIds: ["missing"] }],
    }),
    error => error.code === "WORKFLOW_PUBLISH_UNKNOWN_NEXT_ACTIVITY",
  );
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(context, {
      ...definition,
      activities: [{ ...definition.activities[0], applicationDataBinding: {
        requirementId: "REQ-001", entityType: "Order", operation: "upsert",
      } }],
    }),
    error => error.code === "WORKFLOW_PUBLISH_INVALID_ACTIVITY",
  );
  assert.equal(calls.length, 0);
});


test("publisher rejects missing, disabled or insufficient application role grants", async () => {
  for (const options of [
    { roleStatus: null },
    { roleStatus: "disabled", rolePermissions: ["workflow:approve"] },
    { roleStatus: "active", rolePermissions: ["workflow:view"] },
  ]) {
    const { calls, pool } = fixture(options);
    await assert.rejects(
      new WorkflowDefinitionPublisher(pool).publish(context, definition),
      error => error.code === "WORKFLOW_PUBLISH_ROLE_PERMISSION_NOT_GRANTED" && error.statusCode === 403,
    );
    assert.ok(calls.some(call => call.sql === "ROLLBACK"));
    assert.equal(calls.some(call => call.sql.includes("INSERT INTO eper_workflow_definition_versions")), false);
  }
});


test("publisher rejects activity types whose permissions do not match their action", async () => {
  const { calls, pool } = fixture();
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(context, {
      ...definition,
      activities: [{ ...definition.activities[0], type: "TASK", permission: "workflow:approve" }],
    }),
    error => error.code === "WORKFLOW_PUBLISH_INVALID_ACTIVITY",
  );
  assert.equal(calls.length, 0);
});


test("publisher rejects malformed form fields before persistence", async () => {
  const { calls, pool } = fixture();
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(context, {
      ...definition,
      activities: [{
        ...definition.activities[0],
        fields: [{ id: "bad-field", type: "unsupported", required: true }],
      }],
    }),
    error => error.code === "WORKFLOW_PUBLISH_INVALID_FIELD",
  );
  assert.equal(calls.length, 0);
});


test("publisher rejects dangling and unsafe workflow rule configuration before database access", async () => {
  const { calls, pool } = fixture();
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(context, {
      ...definition,
      activities: [{ ...definition.activities[0], routingRuleIds: ["missing-rule"] }],
      rules: [],
    }),
    error => error.code === "invalid_workflow_activity_rule_reference:review" && error.statusCode === 400,
  );
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(context, {
      ...definition,
      activities: [{ ...definition.activities[0], nextActivityIds: ["review"], routingRuleIds: ["unsafe-rule"] }],
      rules: [{
        id: "unsafe-rule", name: "Unsafe", priority: 1, targetActivityId: "review",
        condition: { kind: "condition", field: "__proto__.constructor", operator: "exists" },
      }],
    }),
    error => error.code.startsWith("invalid_workflow_rule:") && error.statusCode === 400,
  );
  assert.equal(calls.length, 0);
});


test("publisher publishes only the exact locked draft revision", async () => {
  const { calls, pool } = fixture({ draftVersion: 7 });
  const result = await new WorkflowDefinitionPublisher(pool).publish(
    context, definition, { expectedDraftVersion: 7 },
  );
  assert.equal(result.definitionVersion, 4);
  const draftLock = calls.find(call => call.sql.includes("eper_workflow_definition_drafts"));
  assert.ok(draftLock?.sql.includes("FOR UPDATE"));
  assert.deepEqual(draftLock.values, [context.tenantId, context.applicationId, definition.id]);
  assert.ok(calls.some(call => call.sql.includes("INSERT INTO eper_workflow_definition_versions")));
});

test("publisher rejects a stale draft revision before creating an immutable version", async () => {
  const { calls, pool } = fixture({ draftVersion: 7 });
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(
      context, definition, { expectedDraftVersion: 6 },
    ),
    error => error.code === "WORKFLOW_PUBLISH_DRAFT_VERSION_CONFLICT" && error.statusCode === 409,
  );
  assert.ok(calls.some(call => call.sql === "ROLLBACK"));
  assert.equal(calls.some(call => call.sql.includes("INSERT INTO eper_workflow_definition_versions")), false);
});

test("publisher rejects draft content that differs from the locked revision", async () => {
  const { calls, pool } = fixture({
    draftVersion: 7,
    draftDefinition: { ...definition, name: "A newer, different draft", status: "DRAFT" },
  });
  await assert.rejects(
    new WorkflowDefinitionPublisher(pool).publish(
      context, definition, { expectedDraftVersion: 7 },
    ),
    error => error.code === "WORKFLOW_PUBLISH_DRAFT_CONTENT_CONFLICT" && error.statusCode === 409,
  );
  assert.ok(calls.some(call => call.sql === "ROLLBACK"));
  assert.equal(calls.some(call => call.sql.includes("INSERT INTO eper_workflow_definition_versions")), false);
});

test("publisher accepts JSON workflow fields used by governed application-data activities", async () => {
  const { calls, pool } = fixture({ rolePermissions: ["workflow:act"] });
  const jsonFieldDefinition = {
    ...definition,
    id: "order-workflow",
    activities: [{
      id: "create-order",
      title: "Create order",
      type: "TASK",
      roleId: "finance-approver",
      permission: "workflow:act",
      nextActivityIds: [],
      fields: [{ id: "orderData", type: "json", required: true }],
      applicationDataBinding: {
        requirementId: "APP_DATA_WORKFLOW_ORDER_CREATE",
        entityType: "Order",
        operation: "create",
        dataField: "orderData",
      },
    }],
  };
  await new WorkflowDefinitionPublisher(pool).publish(context, jsonFieldDefinition);
  assert.ok(calls.some(call => call.sql.includes("INSERT INTO eper_workflow_definition_versions")));
});
