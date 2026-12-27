#!/usr/bin/env node
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runMigrations } from "./migrate-payments.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const connectionString = process.env.EPER_WORKFLOW_DATABASE_URL
  ?? process.env.EPER_AUDIT_DATABASE_URL
  ?? process.env.DATABASE_URL
  ?? "";

if (!connectionString.trim()) {
  console.error("EPER_WORKFLOW_DATABASE_URL_REQUIRED");
  process.exitCode = 1;
} else {
  // Application-data record mutations append to audit_evidence and transactional_outbox.
  // Install their capability-owned schema before worker privilege grants reference it.
  await runMigrations(connectionString, {
    directory: join(here, "..", "packages", "capabilities", "migrations"),
    lockName: "eper:capability-schema-migrations",
    ledgerTable: "eper_capability_schema_migrations",
    applicationName: "eper-capability-migrations",
  });
  // Workflow migration 023 grants the intent executor access to application-data
  // tables. Apply that schema first so a fresh database never reaches the grants
  // migration with missing relations.
  await runMigrations(connectionString, {
    directory: join(here, "..", "packages", "application-data", "migrations"),
    lockName: "eper:application-data-schema-migrations",
    ledgerTable: "eper_application_data_schema_migrations",
    applicationName: "eper-application-data-migrations",
  });

  // Workflow migrations depend on audit-owned tenant/application assignments,
  // audit events, and database access roles.
  await runMigrations(connectionString, {
    directory: join(here, "..", "packages", "audit", "migrations"),
    lockName: "eper:audit-schema-migrations",
    ledgerTable: "eper_audit_schema_migrations",
    applicationName: "eper-audit-migrations",
  });

  await runMigrations(connectionString, {
    directory: join(here, "..", "packages", "workflows", "migrations"),
    lockName: "eper:workflow-schema-migrations",
    ledgerTable: "eper_workflow_schema_migrations",
    applicationName: "eper-workflow-migrations",
  });
}
