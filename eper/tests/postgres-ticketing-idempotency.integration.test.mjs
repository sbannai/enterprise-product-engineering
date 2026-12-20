import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { PostgresTicketStore } from "../dist/packages/ticketing/postgres-ticket-store.js";
import { validateTicketingIntegrationDatabase } from "./ticketing-integration-db-guard.mjs";

const { Pool } = pg;
const databaseConfig = process.env.EPER_TICKETING_TEST_DATABASE_URL
  ? validateTicketingIntegrationDatabase(process.env)
  : null;

test("live PostgreSQL ticket creation idempotency: concurrency, conflict, tenant scope, and one audit", {
  skip: !databaseConfig ? "Set the dedicated Ticketing test database URL and explicit mutation opt-in" : false,
}, async (t) => {
  const pool = new Pool({
    connectionString: databaseConfig.connectionString,
    max: 8,
    connectionTimeoutMillis: 5000,
  });
  const tenant = "ticket-idem-" + randomUUID();
  const app = "app-" + randomUUID();
  const actor = "actor-" + randomUUID();
  const correlationId = "corr-" + randomUUID();
  const auditTable = "eper_ticketing_idempotency_test_audit_" + randomUUID().replaceAll("-", "");

  const auditWriter = async (event, client) => {
    await client.query(
      `INSERT INTO ${auditTable} (tenant_id, application_id, actor_id, ticket_id, action)
       VALUES ($1,$2,$3,$4,$5)`,
      [event.tenantId, event.applicationId, event.actorId, event.ticketId, event.action],
    );
  };
  const store = new PostgresTicketStore(pool, auditWriter);
  const identity = { tenantId: tenant, applicationId: app, actorId: actor, correlationId };
  const input = {
    type: "defect",
    title: "Ticket retry regression " + randomUUID(),
    description: "A customer retries after a network timeout.",
    businessImpact: "Avoid duplicate support tickets.",
  };
  const key = "ticket-idem-key-" + randomUUID();

  let databaseIdentityVerified = false;

  try {
    const databaseIdentity = await pool.query(
      "SELECT current_database() AS database_name",
    );
    assert.equal(
      databaseIdentity.rows[0]?.database_name,
      databaseConfig.databaseName,
      "Connected PostgreSQL database identity does not match the explicitly approved test database",
    );
    databaseIdentityVerified = true;

    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${auditTable} (
        tenant_id varchar(128) NOT NULL,
        application_id varchar(128) NOT NULL,
        actor_id varchar(128) NOT NULL,
        ticket_id uuid NOT NULL,
        action varchar(64) NOT NULL
      )
    `);
    await store.assertReady();

    await t.test("parallel identical retries return the same ticket and append one audit event", async () => {
      const [first, retry] = await Promise.all([
        store.create(identity, input, key),
        store.create(identity, input, key),
      ]);
      assert.equal(first.id, retry.id);
      assert.equal(first.createdAt, retry.createdAt);
      const tickets = await pool.query(
        "SELECT count(*)::int AS count FROM eper_support_tickets WHERE tenant_id=$1 AND application_id=$2 AND created_by=$3 AND idempotency_key=$4",
        [tenant, app, actor, key],
      );
      const audits = await pool.query(
        `SELECT count(*)::int AS count FROM ${auditTable} WHERE tenant_id=$1 AND application_id=$2 AND actor_id=$3 AND ticket_id=$4 AND action='ticket.created'`,
        [tenant, app, actor, first.id],
      );
      assert.equal(tickets.rows[0].count, 1);
      assert.equal(audits.rows[0].count, 1);
    });

    await t.test("reusing a key with a different payload fails with conflict and creates no second ticket", async () => {
      await assert.rejects(
        store.create(identity, { ...input, title: input.title + " changed" }, key),
        error => error instanceof Error && error.message === "IDEMPOTENCY_KEY_CONFLICT",
      );
      const tickets = await pool.query(
        "SELECT count(*)::int AS count FROM eper_support_tickets WHERE tenant_id=$1 AND application_id=$2 AND created_by=$3 AND idempotency_key=$4",
        [tenant, app, actor, key],
      );
      const audits = await pool.query(
        `SELECT count(*)::int AS count FROM ${auditTable} WHERE tenant_id=$1 AND application_id=$2 AND actor_id=$3 AND action='ticket.created'`,
        [tenant, app, actor],
      );
      assert.equal(tickets.rows[0].count, 1);
      assert.equal(audits.rows[0].count, 1);
    });

    await t.test("same key is isolated across tenant identities", async () => {
      const otherIdentity = { ...identity, tenantId: tenant + "-other" };
      const [firstTenant, otherTenant] = await Promise.all([
        store.create(identity, input, key),
        store.create(otherIdentity, input, key),
      ]);
      assert.notEqual(firstTenant.id, otherTenant.id);
      const count = await pool.query(
        "SELECT count(*)::int AS count FROM eper_support_tickets WHERE idempotency_key=$1 AND application_id=$2 AND created_by=$3 AND tenant_id IN ($4,$5)",
        [key, app, actor, tenant, otherIdentity.tenantId],
      );
      assert.equal(count.rows[0].count, 2);
    });

    await t.test("customer ticket listing binds pagination and keeps tenant/application filters", async () => {
      const prefix = "ticket-page-" + randomUUID();
      await store.create(identity, { ...input, title: prefix + "-first" }, "ticket-page-first-" + randomUUID());
      await store.create(identity, { ...input, title: prefix + "-second" }, "ticket-page-second-" + randomUUID());
      const otherIdentity = { ...identity, tenantId: tenant + "-other" };
      await store.create(otherIdentity, { ...input, title: prefix + "-foreign" }, "ticket-page-foreign-" + randomUUID());

      const firstPage = await store.list({ tenantId: tenant }, { applicationId: app, search: prefix, limit: 1, offset: 0 });
      const secondPage = await store.list({ tenantId: tenant }, { applicationId: app, search: prefix, limit: 1, offset: 1 });
      const allOwned = await store.list({ tenantId: tenant }, { applicationId: app, search: prefix, limit: 10, offset: 0 });

      assert.equal(firstPage.length, 1);
      assert.equal(secondPage.length, 1);
      assert.notEqual(firstPage[0].id, secondPage[0].id);
      assert.equal(allOwned.length, 2);
      assert.ok(allOwned.every(ticket => ticket.title.startsWith(prefix)));
    });

    await t.test("missing ticket mutations do not append lifecycle audit events", async () => {
      const missingId = randomUUID();
      assert.equal(await store.changeStatus(identity, missingId, "resolved"), null);
      assert.equal(await store.assign(identity, missingId, "support-agent"), null);

      const audits = await pool.query(
        `SELECT count(*)::int AS count FROM ${auditTable} WHERE tenant_id=$1 AND ticket_id=$2 AND action IN ('ticket.status_changed','ticket.assigned')`,
        [tenant, missingId],
      );
      assert.equal(audits.rows[0].count, 0);
    });

    await t.test("successful status and assignment mutations persist one audit event each", async () => {
      const ticket = await store.create(identity, {
        ...input,
        title: "Successful lifecycle audit test " + randomUUID(),
      }, "ticket-lifecycle-key-" + randomUUID());

      const statusUpdated = await store.changeStatus(identity, ticket.id, "triaged");
      assert.equal(statusUpdated?.status, "triaged");
      const assigned = await store.assign(identity, ticket.id, "support-agent");
      assert.equal(assigned?.assignedTo, "support-agent");

      const persisted = await pool.query(
        "SELECT status, assigned_to FROM eper_support_tickets WHERE tenant_id=$1 AND id=$2",
        [tenant, ticket.id],
      );
      // Assignment intentionally advances a ticket into the assigned lifecycle state.
      assert.equal(persisted.rows[0].status, "assigned");
      assert.equal(persisted.rows[0].assigned_to, "support-agent");

      const audits = await pool.query(
        `SELECT action, actor_id, application_id FROM ${auditTable} WHERE tenant_id=$1 AND ticket_id=$2 AND action IN ('ticket.status_changed','ticket.assigned') ORDER BY action`,
        [tenant, ticket.id],
      );
      assert.deepEqual(audits.rows.map(row => row.action), ["ticket.assigned", "ticket.status_changed"]);
      assert.ok(audits.rows.every(row => row.actor_id === actor));
      assert.ok(audits.rows.every(row => row.application_id === app));
    });

    await t.test("status and assignment mutations cannot cross tenant boundaries", async () => {
      const ownedTicket = await store.create(identity, {
        ...input,
        title: "Cross-tenant mutation guard " + randomUUID(),
      }, "ticket-cross-tenant-key-" + randomUUID());
      const foreignIdentity = { ...identity, tenantId: tenant + "-other" };

      assert.equal(await store.changeStatus(foreignIdentity, ownedTicket.id, "resolved"), null);
      assert.equal(await store.assign(foreignIdentity, ownedTicket.id, "foreign-agent"), null);

      const persisted = await pool.query(
        "SELECT status, assigned_to FROM eper_support_tickets WHERE tenant_id=$1 AND id=$2",
        [tenant, ownedTicket.id],
      );
      assert.equal(persisted.rows[0].status, "new");
      assert.equal(persisted.rows[0].assigned_to, null);
      const audits = await pool.query(
        `SELECT count(*)::int AS count FROM ${auditTable} WHERE tenant_id=$1 AND ticket_id=$2 AND action IN ('ticket.status_changed','ticket.assigned')`,
        [tenant, ownedTicket.id],
      );
      assert.equal(audits.rows[0].count, 0);
    });

    await t.test("status and assignment mutations roll back when audit persistence fails", async () => {
      const mutationTicket = await store.create(identity, {
        ...input,
        title: "Audit rollback mutation test " + randomUUID(),
      }, "ticket-mutation-key-" + randomUUID());
      const failingAuditStore = new PostgresTicketStore(pool, async () => {
        throw new Error("injected_ticket_audit_failure");
      });

      await assert.rejects(
        failingAuditStore.changeStatus(identity, mutationTicket.id, "resolved"),
        error => error instanceof Error && error.message === "injected_ticket_audit_failure",
      );
      let persisted = await pool.query(
        "SELECT status, assigned_to FROM eper_support_tickets WHERE tenant_id=$1 AND id=$2",
        [tenant, mutationTicket.id],
      );
      assert.equal(persisted.rows[0].status, "new");
      assert.equal(persisted.rows[0].assigned_to, null);

      await assert.rejects(
        failingAuditStore.assign(identity, mutationTicket.id, "support-agent"),
        error => error instanceof Error && error.message === "injected_ticket_audit_failure",
      );
      persisted = await pool.query(
        "SELECT status, assigned_to FROM eper_support_tickets WHERE tenant_id=$1 AND id=$2",
        [tenant, mutationTicket.id],
      );
      assert.equal(persisted.rows[0].status, "new");
      assert.equal(persisted.rows[0].assigned_to, null);
    });


    await t.test("confirmed distinct P1 defect enters the counter only after evidence, disposition, and assignment", async () => {
      const ticket = await store.create(identity, {
        ...input,
        type: "defect",
        evidenceReference: "evidence://ticketing/p1-lifecycle-" + randomUUID(),
        title: "Confirmed P1 lifecycle " + randomUUID(),
      });

      assert.equal(await store.countDistinctConfirmedP1(tenant), 0);

      const confirmed = await store.classifySeverity(
        identity,
        ticket.id,
        "p1_confirmed",
        "Production impact confirmed with reproducible evidence.",
      );
      assert.equal(confirmed?.severity, "p1_confirmed");
      assert.equal(await store.countDistinctConfirmedP1(tenant), 0);

      await store.setDuplicateDisposition(
        identity,
        ticket.id,
        "distinct",
        null,
        "Reviewed evidence confirms this is a distinct defect.",
      );
      assert.equal(await store.countDistinctConfirmedP1(tenant), 0);

      const assigned = await store.assign(identity, ticket.id, "p1-support-agent");
      assert.equal(assigned?.assignedTo, "p1-support-agent");
      assert.equal(await store.countDistinctConfirmedP1(tenant), 1);

      const persisted = await pool.query(
        `SELECT severity, evidence_reference, duplicate_disposition, assigned_to,
                p1_confirmed_by, p1_confirmed_at
           FROM eper_support_tickets WHERE tenant_id=$1 AND id=$2`,
        [tenant, ticket.id],
      );
      assert.equal(persisted.rows[0].severity, "p1_confirmed");
      assert.ok(persisted.rows[0].evidence_reference);
      assert.equal(persisted.rows[0].duplicate_disposition, "distinct");
      assert.equal(persisted.rows[0].assigned_to, "p1-support-agent");
      assert.equal(persisted.rows[0].p1_confirmed_by, actor);
      assert.ok(persisted.rows[0].p1_confirmed_at);
    });

    await t.test("duplicate confirmed P1 defect is excluded from the distinct P1 counter", async () => {
      const baselineCount = await store.countDistinctConfirmedP1(tenant);
      const canonical = await store.create(identity, {
        ...input,
        type: "defect",
        evidenceReference: "evidence://ticketing/p1-canonical-" + randomUUID(),
        title: "Canonical P1 defect " + randomUUID(),
      });
      const duplicate = await store.create(identity, {
        ...input,
        type: "defect",
        evidenceReference: "evidence://ticketing/p1-duplicate-" + randomUUID(),
        title: "Duplicate P1 defect " + randomUUID(),
      });

      for (const ticket of [canonical, duplicate]) {
        await store.classifySeverity(
          identity,
          ticket.id,
          "p1_confirmed",
          "Confirmed production defect with supporting evidence.",
        );
        await store.assign(identity, ticket.id, "p1-support-agent");
      }

      await store.setDuplicateDisposition(
        identity,
        canonical.id,
        "distinct",
        null,
        "Canonical record retained as the distinct defect.",
      );
      assert.equal(await store.countDistinctConfirmedP1(tenant), baselineCount + 1);

      await store.setDuplicateDisposition(
        identity,
        duplicate.id,
        "duplicate",
        canonical.id,
        "Same underlying defect as the canonical ticket.",
      );

      assert.equal(await store.countDistinctConfirmedP1(tenant), baselineCount + 1);

      const persisted = await pool.query(
        `SELECT duplicate_disposition, canonical_ticket_id
           FROM eper_support_tickets WHERE tenant_id=$1 AND id=$2`,
        [tenant, duplicate.id],
      );
      assert.equal(persisted.rows[0].duplicate_disposition, "duplicate");
      assert.equal(persisted.rows[0].canonical_ticket_id, canonical.id);
    });

    await t.test("P1 confirmation requires evidence and duplicate canonical must share application scope", async () => {
      const noEvidence = await store.create(identity, {
        ...input,
        type: "defect",
        title: "P1 evidence rejection " + randomUUID(),
      });

      await assert.rejects(
        store.classifySeverity(
          identity,
          noEvidence.id,
          "p1_confirmed",
          "Rationale is sufficiently detailed for this test.",
        ),
        error => error instanceof Error && error.message === "ticket_p1_evidence_required",
      );

      const foreignApplicationIdentity = {
        ...identity,
        applicationId: app + "-other",
      };
      const foreignApplicationCanonical = await store.create(
        foreignApplicationIdentity,
        {
          ...input,
          type: "defect",
          evidenceReference: "evidence://ticketing/foreign-app-" + randomUUID(),
          title: "Foreign application canonical " + randomUUID(),
        },
      );
      const target = await store.create(identity, {
        ...input,
        type: "defect",
        evidenceReference: "evidence://ticketing/target-" + randomUUID(),
        title: "Duplicate scope target " + randomUUID(),
      });

      await assert.rejects(
        store.setDuplicateDisposition(
          identity,
          target.id,
          "duplicate",
          foreignApplicationCanonical.id,
          "This must not accept a canonical ticket from another application.",
        ),
        error => error instanceof Error && error.message === "ticket_duplicate_canonical_invalid",
      );

      const persisted = await pool.query(
        "SELECT duplicate_disposition, canonical_ticket_id FROM eper_support_tickets WHERE tenant_id=$1 AND id=$2",
        [tenant, target.id],
      );
      assert.equal(persisted.rows[0].duplicate_disposition, "needs_review");
      assert.equal(persisted.rows[0].canonical_ticket_id, null);
    });

    await t.test("reply visibility separates customer-visible and internal notes and enforces tenant scope", async () => {
      const ticket = await store.create(identity, {
        ...input,
        title: "Reply visibility " + randomUUID(),
      });

      const customerReply = await store.addReply(
        identity,
        ticket.id,
        "Customer-visible update for the ticket.",
        "customer",
        "customer_visible",
      );
      const internalReply = await store.addReply(
        identity,
        ticket.id,
        "Internal support investigation note.",
        "support",
        "internal",
      );

      assert.ok(customerReply);
      assert.ok(internalReply);

      await assert.rejects(
        store.addReply(
          identity,
          ticket.id,
          "Customer cannot create an internal note.",
          "customer",
          "internal",
        ),
        error => error instanceof Error && error.message === "customer_internal_note_forbidden",
      );

      const customerThread = await store.listReplies(identity, ticket.id, "customer");
      const adminThread = await store.listReplies(identity, ticket.id, "admin");
      const foreignThread = await store.listReplies(
        { ...identity, tenantId: tenant + "-other" },
        ticket.id,
        "admin",
      );

      assert.equal(customerThread?.length, 1);
      assert.equal(customerThread?.[0].visibility, "customer_visible");
      assert.equal(adminThread?.length, 2);
      assert.deepEqual(
        adminThread?.map(reply => reply.visibility).sort(),
        ["customer_visible", "internal"],
      );
      assert.equal(foreignThread, null);
    });

  } finally {
    const cleanupErrors = [];

    if (databaseIdentityVerified) {
      const cleanupOperations = [
        () => pool.query(
          "DELETE FROM eper_support_tickets WHERE tenant_id = ANY($1::varchar[])",
          [[tenant, tenant + "-other"]],
        ),
        () => pool.query(
          `DELETE FROM ${auditTable} WHERE tenant_id = ANY($1::varchar[])`,
          [[tenant, tenant + "-other"]],
        ),
        () => pool.query(`DROP TABLE IF EXISTS ${auditTable}`),
      ];

      for (const cleanup of cleanupOperations) {
        try {
          await cleanup();
        } catch (error) {
          cleanupErrors.push(error);
        }
      }
    }

    try {
      await pool.end();
    } catch (error) {
      cleanupErrors.push(error);
    }

    if (cleanupErrors.length > 0) {
      throw new AggregateError(
        cleanupErrors,
        "Ticketing integration fixture cleanup failed",
      );
    }
  }
});
