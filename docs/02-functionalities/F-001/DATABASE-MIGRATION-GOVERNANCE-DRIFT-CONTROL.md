# F-001 — Database Migration Governance, Ordering, Checksums and Drift Control

**Status:** Repository source inventory and governance design. No live database migration state inspected in this increment.  
**Source baseline:** Main branch migration tree and `eper/scripts/migration-checksums.baseline.json`.  
**Inventory date:** 18-Dec-2026.

## 1. Executive summary

The main branch contains **116 numbered SQL migration files across eight families**. The approved checksum baseline also contains 116 entries. A source-tree comparison found every file represented in the baseline and no extra baseline entries in the inspected tree.

| Family | Files | Runner | Ledger |
|---|---:|---|---|
| Audit | 62 | `migrate:audit` | `eper_audit_schema_migrations` |
| Workflows | 29 | `migrate:workflows` | `eper_workflow_schema_migrations` |
| Payments | 8 | `migrate:payments` | `eper_payment_schema_migrations` |
| Ticketing | 6 | `migrate:ticketing` | `eper_ticketing_schema_migrations` |
| Campaign scheduler | 6 | `migrate:campaign-scheduler` | `eper_campaign_scheduler_schema_migrations` |
| Capabilities | 3 | `migrate:capabilities` | `eper_schema_migrations` (conditional lookup in custom runner) |
| Identity | 1 | `migrate:identity` | `eper_identity_schema_migrations` |
| Application data | 1 | `migrate:application-data` | No migration ledger in standalone custom runner |

The baseline declares version 1, algorithm `eper-sql-aware-sha256-v1`, status `approved`, and repository-owner approval purpose “PR #529 migration checksum validation”. The baseline is a source integrity control, not evidence that a target database has applied the corresponding migrations.

## 2. Source inventory and checksum register

The companion `MIGRATION-REGISTER-CHECKSUM-LEDGER.csv` contains all 116 migration files, family, lexical filename order, repository path, Git blob SHA, approved canonical SHA-256, baseline match, runner, ledger, runner control model, rollback classification and execution-evidence status.

Family reconciliation against the main branch tree:
- Audit: 62 actual / 62 baseline; no missing or unbaselined files.
- Workflows: 29 / 29; no missing or unbaselined files.
- Payments: 8 / 8; no missing or unbaselined files.
- Ticketing: 6 / 6; no missing or unbaselined files.
- Campaign scheduler: 6 / 6; no missing or unbaselined files.
- Capabilities: 3 / 3; no missing or unbaselined files.
- Identity: 1 / 1; no missing or unbaselined files.
- Application data: 1 / 1; no missing or unbaselined files.

This is a static comparison of repository paths to the checked-in baseline entries. It is not an independent recomputation of every SQL digest in this increment, nor a live schema-drift comparison.

## 3. Migration runner control comparison

### 3.1 Shared runner

`eper/scripts/migrate-payments.mjs` exports `runMigrations` and is reused by payments, audit, identity, ticketing, campaign scheduler and workflows. For canonical migration directories it:
1. Validates the approved baseline and exact migration filename set before opening the database connection.
2. Computes raw, legacy canonical and SQL-aware canonical SHA-256 values.
3. Uses a per-family PostgreSQL advisory lock.
4. Creates a family-specific ledger with migration name, SHA-256 and applied timestamp.
5. Rejects an already-applied migration if its recorded checksum is incompatible.
6. Executes a new migration and ledger insert in one transaction, stripping only the outer BEGIN/COMMIT wrappers.
7. Releases the advisory lock when the session closes.

Line-ending handling is SQL-aware: formatting line endings outside quoted strings and dollar-quoted bodies are normalized; line endings inside literal/dollar-quoted content remain checksum-significant. Existing raw and legacy-compatible digests are accepted to support historical ledgers.

### 3.2 Custom runner exceptions

**Capabilities — `migrate-capabilities.mjs`:**
- Reads numbered files and sorts lexically.
- Checks for `eper_schema_migrations`; if that table exists, it skips versions found there.
- The inspected script does not create this ledger, write checksums, acquire an advisory lock, or validate the approved checksum baseline.
- This is a material governance difference from the shared runner. The custom script also uses `DATABASE_URL` and explicitly states local development/integration scope.

**Application data — `migrate-application-data.mjs`:**
- Reads and applies the single SQL file directly.
- The inspected script does not create or consult a migration ledger, compute checksums, acquire an advisory lock, or skip an already-applied migration.
- The file contains schema creation statements, so repeat application behavior must be validated against the exact SQL and database state. Do not assume standalone repeatability from the script.
- The shared workflow runner does apply application-data migrations through `runMigrations` as a prerequisite to workflow migrations, but the standalone command and CI invocation use the custom script.

These two custom runners are priority standardization candidates. This document does not change them.

## 4. Ordering and dependency graph

### 4.1 Explicit cross-family prerequisites in source

The workflow runner deliberately applies:
1. Capability migrations first — the application-data workflow mutations append to capability-owned `audit_evidence` and `transactional_outbox`.
2. Application-data migration second — workflow migration 023 grants the executor access to application-data tables.
3. Workflow migrations third.

The developer verification script orders capability migration before workflow migration. The CI workflow likewise applies capability schema before workflow grants; it also separately applies application-data through the custom command in its later application-data test lane.

### 4.2 Family-local order

The shared runner sorts matching migration filenames lexically. Migration sequence is therefore determined by filename, not by a separately declared dependency graph. Two families contain duplicate numeric prefixes:
- Audit: `003_ai_integration_admin_config.sql` and `003_customer_application_settings.sql`.
- Ticketing: `002_support_ticket_replies.sql` and `002_ticket_creation_idempotency.sql`.

Lexical sort provides deterministic order but the numeric prefix is not unique. Future migration naming should use unique, monotonically increasing versions within each family. Existing filenames must not be renamed or renumbered after application; use a new forward migration to correct any issue.

### 4.3 CI and local verification ordering observations

The `dev:verify` script validates loopback host and a database name containing local/dev/test/sandbox, typechecks/builds, applies seven migration commands, repeats the same seven commands, then runs the test suite with selected live integration flags. The list does not include standalone `migrate:application-data`; workflow migration itself runs application-data through the shared runner. The CI workflow uses its own staged order and invokes the standalone application-data runner separately.

Do not infer that a green workflow or a local developer run proves production migration state.

## 5. Rollback and forward-only governance

No migration in the CSV is automatically labelled reversible. Rollback classification is deliberately `NOT CLASSIFIED — DBA review required` until the exact SQL, data transformations, dependencies, lock behavior, and application compatibility are reviewed.

Use these classifications during review:
- **TRANSACTIONAL_REVERSIBLE:** exact inverse exists, no lossy data transformation, tested rollback on disposable database.
- **FORWARD_ONLY_COMPENSATING:** schema/data history or external effects make reversal unsafe; a new forward migration is required.
- **IRREVERSIBLE_DATA_CHANGE:** destructive or lossy data operation; requires explicit data-retention approval, backup/restore strategy and named sign-off.
- **NONTRANSACTIONAL_OPERATION:** PostgreSQL operation cannot safely run inside ordinary transaction or requires special orchestration.
- **REVIEW_REQUIRED:** default until evidence supports a classification.

A migration's SQL BEGIN/COMMIT wrapper does not mean its business effect is reversible. A rollback script must never be improvised from the migration source. Production changes require an approved recovery/compensation plan and a tested backup restore path.

## 6. Checksum and baseline controls

- Never edit a migration already applied to any shared environment.
- Create a new sequential migration for corrections.
- Baseline changes must be reviewed as source integrity changes, not regenerated automatically to silence mismatch.
- Require exact migration filename-set match and canonical SHA-256 match before migration runner opens a DB connection.
- Preserve the old recorded digest and investigate mismatch; do not update the ledger hash by hand.
- Record Git commit, tree/blob SHA, canonical checksum, migration filename and baseline approval reference.
- Protect baseline changes with CODEOWNERS/review rules and a CI test that rejects missing, unexpected or altered files.
- Keep source checksum, migration-ledger checksum and live catalog drift as three distinct controls.

## 7. Migration ledger and drift model

For each family ledger, capture:
- migration_name/version;
- recorded sha256;
- applied_at timestamp;
- database name/cluster identity;
- runner application_name and migration lock name;
- source commit and baseline version;
- execution run ID and operator;
- success/failure and transaction outcome.

A ledger only proves that the runner recorded an application event. It does not prove the live schema still matches: a manual DDL change can drift without changing the ledger. Drift detection must compare a normalized catalog snapshot (tables, columns, types, defaults, constraints, indexes, triggers, policies, grants, functions, owners) against the expected migration-derived schema or an approved schema snapshot.

## 8. Environment promotion gates

| Environment | Permitted governance posture | Required evidence |
|---|---|---|
| Local development | disposable/local DB only | identity guard, source baseline match, migration ledger, repeatability and test output |
| Integration/CI | ephemeral PostgreSQL | exact commit, migration logs, role/RLS tests, schema catalog, test artifacts |
| UAT | no migration unless authorized by separate gate | signed target identity, backup/restore evidence, exact release commit, migration plan, dry-run/lock analysis, rollback/forward-fix plan, approval |
| Production | not authorized by this document | change ticket, named approvers, backup verified, staged migration, monitoring, operator runbook, post-migration catalog and application smoke evidence |

The existing repository policy remains: no chargeable AWS resources, no second deployment while one deployment exists, and no Business UAT authorization until all entry gates are evidenced.

## 9. Open governance findings

| ID | Finding | Closure evidence | Status |
|---|---|---|---|
| MIG-001 | Capability runner lacks shared baseline/checksum/advisory-lock control | Standardized runner or approved compensating control plus tests | OPEN |
| MIG-002 | Standalone application-data runner lacks ledger/checksum/lock | Use shared runner or implement equivalent guarded runner; repeatability test | OPEN |
| MIG-003 | Duplicate numeric migration prefixes in audit and ticketing | Explicit dependency confirmation; new naming convention and CI uniqueness check for future files | OPEN |
| MIG-004 | No per-migration rollback classification register | DBA-reviewed reversible/forward-only/irreversible classification and recovery plan | OPEN |
| MIG-005 | No live environment ledger reconciliation in this increment | Per-family ledger export and database identity evidence | OPEN |
| MIG-006 | No normalized schema drift snapshot in this increment | Catalog snapshot/diff against approved schema state | OPEN |
| MIG-007 | Baseline approval protection needs ongoing governance | CODEOWNERS/branch protection and baseline change review evidence | OPEN |
| MIG-008 | CI and dev:verify migration sequences differ | One authoritative migration orchestration manifest and conformance test | OPEN |

## 10. Acceptance checklist

- [ ] All 116 source migration files remain exactly represented in the approved baseline.
- [ ] Every migration is applied at most once per family ledger, with checksum compatibility enforced.
- [ ] Every family runner uses advisory lock, checksum and transactional ledger or an approved equivalent.
- [ ] Cross-family prerequisites are declared and validated by CI.
- [ ] Migration version identifiers are unique within each family going forward.
- [ ] Every migration has a reviewed rollback classification.
- [ ] Destructive changes have data backup, restore and forward-compensation plans.
- [ ] Live migration ledgers are exported and reconciled per environment.
- [ ] Catalog drift scan includes RLS, grants, triggers, constraints, functions and ownership.
- [ ] DBA/security/design authority signs migration readiness for each target.

## 11. Explicit non-actions and disposition

This increment inspected repository source and the checked-in checksum baseline only. It did not connect to PostgreSQL, inspect live ledgers or catalog state, recompute all migration digests, run migration or checksum tests, execute migrations, alter SQL/baseline/roles, or provision infrastructure.

**Disposition:** 116-file source register reconciled to 116 baseline entries. Runner standardization, rollback classification, live ledger reconciliation and schema drift evidence remain OPEN. PostgreSQL remains approved for local development/integration scope only. Business UAT remains **HOLD — NOT AUTHORIZED**.
