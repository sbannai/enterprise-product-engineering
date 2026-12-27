# F-001 — Database Backup, Restore, Point-in-Time Recovery and Disaster Recovery Verification

**Status:** Source review and recovery-governance assessment. No backup, restore, failover or infrastructure action executed in this increment.  
**Review date:** 18-Dec-2026.  
**Target database:** PostgreSQL 16 for local development and integration; production platform is not selected.

## 1. Executive finding

EPER has a meaningful **local disposable PostgreSQL logical backup/restore smoke** and a checked-in CI workflow configured to run it. This is a useful engineering control, but it is not a production backup service or disaster-recovery certification.

The repository's own runbook explicitly says no production backup destination, encryption-key custody, retention schedule, approved RPO/RTO or restore certification is established. The failover checklist is explicitly **NOT RUN**. The platform decision record remains **DECISION REQUIRED — NO PLATFORM SELECTED**.

**Current disposition:** local backup/restore smoke is implemented in source; production backup, PITR, HA/failover, off-host retention, key custody, measured recovery objectives and DR certification remain OPEN / NOT VERIFIED.

## 2. Source inventory and evidence matrix

The companion `BACKUP-RESTORE-DR-EVIDENCE-MATRIX.csv` captures 15 controls with source references, mechanism/requirement, evidence status and scope gaps.

| Area | Source-backed status |
|---|---|
| Local logical backup and isolated restore | Script implemented |
| CI restore smoke | Workflow configured; this review did not verify a passing run |
| Data validation | Partial: table counts, ledger-table counts and one sentinel |
| Backup archive validation | Partial: `pg_restore --list`; no recorded independent digest |
| Production schedule/destination | Not established |
| Off-host failure-domain separation | Not established |
| Encryption and key custody | Not established |
| Retention/legal hold | Not established |
| WAL archiving / PITR | Not established |
| HA standby and provider failover | Checklist NOT RUN |
| RPO/RTO | Proposed, not approved or measured |
| Deployment/rollback target | Blocked; platform not selected |

## 3. Implemented local backup/restore smoke

Source: `eper/scripts/postgres-backup-restore-smoke.sh`.

The script:
1. Requires source and restore connection URLs.
2. Refuses non-loopback hosts.
3. Requires disposable source/target database naming and distinct names.
4. Requires `pg_dump`, `pg_restore` and `psql`.
5. Writes a deterministic, non-sensitive sentinel to the source.
6. Creates a custom-format logical backup using `pg_dump --format=custom --no-owner --no-acl`.
7. Checks that the archive is non-empty and can be listed by `pg_restore --list`.
8. Creates a separate restore database and restores using `pg_restore --exit-on-error`.
9. Compares public base-table counts and migration-ledger table counts, and checks the sentinel.
10. Emits `EPER_POSTGRES_BACKUP_RESTORE_SMOKE=PASS` on success.

Safety controls prevent non-loopback use and restrict database names to disposable patterns. The script deliberately does not drop the restored database. The source SQL and script were inspected only; the smoke was not run in this documentation increment.

### Important validation limitations

- Matching table counts do not prove row-level completeness or data correctness.
- Matching the number of migration-ledger tables does not prove every ledger row/version/checksum matches.
- The sentinel proves one known row is present, not that every critical business record is recoverable.
- The command uses `--no-owner --no-acl`; object ownership and ACLs are not restored by this smoke. A separate controlled privilege/RLS/grant validation is required.
- `pg_restore --list` validates that the archive directory can be read, not that an independently stored checksum matches.
- The script does not verify the audit hash chain, tenant/application isolation, payment/receipt reconciliation, extension inventory, sequence state, triggers, functions, grants, or application customer journeys.
- It does not exercise WAL archiving or point-in-time recovery.
- The source script creates the restore database through the source connection. The operator must ensure the restore URL identifies the intended same isolated PostgreSQL cluster and target database; this relationship is not independently asserted by the script.

These are coverage gaps, not claims that the existing smoke is broken. They define what a stronger recovery certification must add.

## 4. CI evidence boundary

The workflow `.github/workflows/eper-local-developer-setup.yml` is named **EPER Fresh-Clone Developer Setup**. It provisions an ephemeral PostgreSQL 16 service, runs `npm run dev:verify`, then runs the backup/restore smoke in a matching `postgres:16` utility container with source `eper_test` and restore target `eper_restore_test`.

A passing CI execution would demonstrate that the exact tested commit can logically dump and restore that ephemeral local-style schema/data set. This review inspected the workflow definition but did not retrieve a specific Actions run or its output, so no PASS is asserted here.

The CI job is ephemeral. It does not prove:
- an off-host production backup exists;
- a backup survives loss of the primary host/account/failure domain;
- backup encryption and key recovery work;
- a configured retention policy is enforced;
- WAL/PITR can recover to a requested timestamp;
- an HA standby can be promoted safely;
- the product can meet an approved RPO/RTO.

## 5. Recovery objectives and HA posture

The source policy `eper/docs/database-resilience-and-failover.md` proposes:
- RPO 0 for acknowledged financial and audit transactions, only if the chosen HA configuration guarantees it within its documented failure model.
- RTO 15 minutes for database service restoration, subject to timed rehearsal.

These are **proposed objectives, not approved targets, measured results or service guarantees**. The platform and replication mode are not selected. Do not advertise RPO 0 or RTO 15 minutes as current EPER capability.

The policy correctly requires a single writable primary, fencing of the old primary before promotion, fail-closed behavior when no verified database is writable, and reconciliation of unknown payment/receipt commit outcomes by durable idempotency key. It prohibits fallback to memory, files, SQLite, MySQL or stale replicas for transactional truth.

## 6. Required recovery architecture

The approved design should distinguish four separate mechanisms:

1. **Logical backup:** consistent PostgreSQL-native backup for portability and selected restore workflows.
2. **Physical base backup plus WAL archive/PITR:** recovery to a specific point in time, where supported by the selected PostgreSQL service/platform.
3. **HA standby/failover:** availability recovery with replication, fencing and single-writer proof. HA is not a substitute for backups.
4. **Independent retention copy:** encrypted, access-controlled copy in a separate failure domain, with immutable/retention-locked storage where policy requires it.

No particular vendor, cloud service, bucket, region, managed database or paid tier is selected by this document. Provisioning chargeable resources is prohibited without explicit authorization.

## 7. Recovery drill governance

Use the existing `eper/docs/database-failover-drill-checklist.md` for the operator drill. Its entry gates require explicit authorization, isolated target, verified backup/PITR recovery point, standby/replication status, schema versions, provider procedure, least-privilege access, baseline payment/receipt state and audit verification.

A recovery exercise must capture:
- drill ID, source commit/build and database identity (never credentials);
- backup ID, type, creation timestamp, checksum and retention expiry;
- WAL/archive continuity and requested recovery timestamp where PITR is claimed;
- restore target identity, start/end times and operator;
- schema, migration ledger, extensions, indexes, constraints, triggers, functions, RLS policies, grants and ownership;
- audit-chain integrity and tenant/application isolation results;
- payment/receipt idempotency reconciliation and workflow/outbox state;
- API readiness, critical customer journey smoke and worker recovery;
- observed data boundary/loss and elapsed recovery time;
- independent reviewer and PASS/FAIL disposition.

A runbook or a green CI restore smoke is not a provider-level failover or PITR drill.

## 8. Production acceptance gates

| Gate | Required evidence | Current disposition |
|---|---|---|
| DR-01 Owner-approved RPO/RTO by critical capability | Signed decision and risk acceptance | OPEN |
| DR-02 Platform/provider and recovery target | Approved platform decision and target owner | BLOCKED |
| DR-03 Backup schedule and consistency model | Configured job/service and observed successful runs | OPEN |
| DR-04 Independent encrypted storage | Destination, access policy, encryption and key recovery evidence | OPEN |
| DR-05 Retention/legal hold/deletion | Approved policy and enforcement evidence | OPEN |
| DR-06 WAL/PITR | Archive health, restore point and timestamped restore drill | OPEN |
| DR-07 Restore completeness | Row-level/business validation plus schema/security/catalog checks | OPEN |
| DR-08 HA fencing and promotion | Provider evidence, old-primary write rejection, single-writer proof | NOT RUN |
| DR-09 Application recovery | API, worker, tenant, audit, payments and workflow tests on restored target | NOT RUN |
| DR-10 Timed RPO/RTO | Measured drill result vs approved target | NOT RUN |
| DR-11 Operations ownership | Primary/secondary operators, escalation and incident command | OPEN |
| DR-12 Independent review | Signed drill evidence and remediation disposition | OPEN |

## 9. Priority remediation backlog

| ID | Action | Priority | Owner | Status |
|---|---|---|---|---|
| DR-001 | Select platform/recovery target and accountable service owner | P0 | Design authority / service owner | BLOCKED |
| DR-002 | Approve RPO/RTO per financial, audit, workflow and general data classes | P0 | Business owner / operations | OPEN |
| DR-003 | Define off-host backup and WAL/PITR architecture without provisioning until authorized | P0 | Database/operations owner | OPEN |
| DR-004 | Define backup encryption, key escrow/recovery and separation of duties | P0 | Security / operations | OPEN |
| DR-005 | Define retention, immutability, legal hold and secure deletion | P1 | Security / compliance / owner | OPEN |
| DR-006 | Strengthen smoke validation: row counts/checksums, ledger contents, catalog, RLS/ACL, audit and tenant tests | P1 | Engineering / QA | OPEN |
| DR-007 | Add backup artifact digest and signed, immutable evidence metadata | P1 | Engineering / operations | OPEN |
| DR-008 | Reconcile and retain CI Actions run evidence for the exact source commit | P1 | CI owner | OPEN |
| DR-009 | Execute authorized isolated PITR restore and timed DR exercise | P0 | Operations / independent reviewer | NOT AUTHORIZED / NOT RUN |
| DR-010 | Execute provider-level failover/fencing drill after target selection | P0 | Database operator / reviewer | NOT AUTHORIZED / NOT RUN |

## 10. UI/UX evidence requirements

A future recovery operations view must separate:
- last successful backup, backup age, backup type and source commit;
- destination/failure-domain identity, encryption/key status and retention expiry;
- WAL archive health, replication lag and available PITR window;
- restore drill history, restore target, elapsed time and validation result;
- approved vs observed RPO/RTO;
- HA writer identity, standby status and fencing evidence;
- open exceptions, owner, escalation and approval status.

Every status must link to timestamped evidence. Do not show “protected”, “recoverable” or “DR-ready” from configuration alone. Use explicit states: **Configured**, **Observed**, **Restore-tested**, **Failover-tested**, **Certified**. Do not display secrets or raw connection strings.

The accompanying Mermaid diagram is an editable workflow source; no production recovery dashboard or visual design package is claimed to exist.

## 11. Explicit non-actions and final disposition

No database backup or restore was executed. No CI run was triggered or asserted. No provider-level failover, PITR, recovery target provisioning, cloud spend, secret change, deployment, database migration or Business UAT was initiated.

**Disposition:** local logical backup/restore smoke exists in source and CI is configured to run it. Production backup schedule, independent storage, encryption/key custody, retention, PITR, HA failover, approved/measured RPO/RTO and disaster-recovery certification remain OPEN / NOT VERIFIED. Deployment platform remains unselected. Business UAT remains **HOLD — NOT AUTHORIZED**.
