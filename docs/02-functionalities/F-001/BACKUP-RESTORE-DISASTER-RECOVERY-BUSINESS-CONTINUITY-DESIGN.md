# F-001 — Backup, Restore, Disaster Recovery and Business Continuity Design

**Status:** Operational design and source reconciliation; production recovery capability is not certified.  
**Source baseline:** Main branch inspected 18-Dec-2026.  
**Related existing runbook:** `eper/docs/POSTGRES_BACKUP_RESTORE_RUNBOOK.md`.  
**Scope:** EPER PostgreSQL transactional state, audit evidence, immutable payment/receipt records, workflow and application-data queues, encrypted provider payloads, runtime artifacts/configuration and operational continuity.

## 1. Executive summary and decision

EPER already contains a local/disposable PostgreSQL logical backup-and-restore smoke test and a CI workflow that invokes it against an ephemeral PostgreSQL 16 service. The test creates a custom-format `pg_dump`, restores into a separately named database, compares public table and migration-ledger counts, and checks a sentinel record. It deliberately refuses non-loopback hosts and non-disposable database names.

This is useful recovery-test automation, but it is not production disaster recovery. The existing PostgreSQL runbook explicitly records that no production backup destination, encryption-key custody, retention schedule, RPO/RTO or restore certification is established. It also lists the missing operational controls.

**Current decision:** Local/CI logical restore smoke is implemented in source. Production backup, point-in-time recovery, off-host durability, recovery objectives, restore certification, failover/cutover and business continuity remain **NOT ESTABLISHED / NOT CERTIFIED**.

No RPO, RTO, backup frequency, retention duration, failover time, availability target or recovery priority is invented by this design. Those are service-owner and business-continuity decisions.

## 2. Recovery scope and data classification

| Data/service | Source evidence and recovery concern | Required recovery treatment |
|---|---|---|
| PostgreSQL transactional state | Payments, capabilities, identity, audit, ticketing, workflows, campaign scheduler and application-data use versioned migrations/ledgers | Consistent database recovery, schema/ledger verification and application compatibility |
| Audit events and chain head | Append-only events, SHA-256 event hash chain and a persisted global chain head | Preserve events and chain head from one consistent recovery point; independently verify continuity |
| Payment orders and receipts | Tenant-scoped records; immutable receipt identity, issued PDF/digest and transaction/commercial snapshots | Preserve records and document bytes; verify immutable fields and digests |
| Workflow instances/transitions/outbox | Tenant/application-scoped state; at-least-once outbox delivery, leases, claim generations and dead letters | Recover rows consistently; reconcile uncertain external delivery; retain idempotency |
| Application-data intents | Reconciliation process advances pending/complete intents under worker lease | Resume safely, identify stale intents, verify idempotent side effects |
| Encrypted provider payloads | Versioned AES-256-GCM envelope and key identifiers; tombstones preserve references/digests | Restore ciphertext plus compatible keyring versions and policy metadata; never restore without key availability checks |
| Customer asset files | Database metadata and external storage/provider references may be separate | Recover object bytes and metadata as a coordinated set; current DB smoke does not establish object-store backup |
| Container/release artifacts | Candidate artifact identity, digest and build metadata | Preserve immutable artifacts and provenance independently of live runtime |
| Configuration and secrets | Runtime configuration and provider/DB credentials | Recreate from approved secret/configuration control plane; never place secrets in database backup documentation or evidence |
| External providers/integrations | Remote payment, messaging, storage and other provider side effects are outside the PostgreSQL transaction | Reconcile by provider reference/idempotency; do not blindly replay |

The actual deployment topology and authoritative storage inventory must be completed before a production recovery plan is approved. This design does not assume all files, databases, keys or provider state live on one host.

## 3. Existing implementation and evidence boundary

### 3.1 PostgreSQL smoke script

`eper/scripts/postgres-backup-restore-smoke.sh`:
1. Requires separate `DATABASE_URL` and `RESTORE_DATABASE_URL`.
2. Restricts both hosts to loopback.
3. Requires source name to identify test/CI/sandbox and target name to identify restore/test/sandbox; names must be distinct and target identifier safe.
4. Requires `pg_dump`, `pg_restore` and `psql`.
5. Writes a deterministic, non-sensitive sentinel into the disposable source database.
6. Creates a custom-format logical backup.
7. Lists archive contents, creates a separate restore database and restores the archive.
8. Compares public base-table counts and migration-ledger table counts and verifies the sentinel.
9. Emits `EPER_POSTGRES_BACKUP_RESTORE_SMOKE=PASS` only when those checks pass.

The script deletes its temporary backup file on exit and deliberately does not drop the restored database. Its checks do not prove row-by-row equality, object storage recovery, role/grant parity, secret recovery, WAL/PITR, off-host durability, encryption, production RPO/RTO or full application behavior.

### 3.2 CI execution

`.github/workflows/eper-local-developer-setup.yml` runs the smoke script in the fresh-clone developer verification workflow, using an ephemeral PostgreSQL 16 service and PostgreSQL 16 client utilities. The source and restore databases are CI-scoped.

A passing CI job proves the tested commit can perform this logical backup/restore smoke on that ephemeral dataset. It is not a production backup job, scheduled backup, DR exercise or restore certification.

### 3.3 Existing runbook boundary

`eper/docs/POSTGRES_BACKUP_RESTORE_RUNBOOK.md` already documents local restore steps and enumerates production requirements: RPO/RTO, backup schedule, encryption and key custody, off-host storage, retention, monitoring, restore verification, incident command, least privilege and immutable evidence. This F-001 design extends that runbook with cross-component recovery, business continuity, release gates and acceptance evidence; it does not claim the production controls have been implemented.

## 4. Recovery objectives and service tiers — owner decisions required

The service owner and business continuity authority must approve, per environment and business capability:

- **RPO (Recovery Point Objective):** maximum acceptable data loss measured in time.
- **RTO (Recovery Time Objective):** maximum acceptable time to restore service to the agreed operating level.
- **MTPD/maximum tolerable disruption:** business-approved maximum interruption before unacceptable impact.
- **Recovery priority:** ordering of critical business capabilities and dependencies.
- **Backup cadence and archive lag:** based on approved RPO.
- **Restore-test cadence:** based on risk, RTO and policy.
- **Retention and legal hold:** by data class, tenant/application and legal/regulatory obligation.

Do not fill these values with engineering guesses. A single global RPO/RTO may be inappropriate if payments, identity, audit, workflow and reporting have different business criticality.

Suggested service-tier template (values deliberately blank):

| Service/data tier | Business owner | Approved RPO | Approved RTO | MTPD | Priority | Approval reference |
|---|---|---|---|---|---|---|
| Identity and tenant access | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Payments and receipts | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Audit and compliance evidence | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Workflow and outbox | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Application data and integrations | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Customer assets and documents | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |

## 5. Target backup architecture

The approved production design should define and test the following controls:

1. **Database backup:** consistent full logical or physical base backups, with a continuous WAL archive/PITR strategy if the approved RPO requires it. Select method after actual topology, scale and operational platform are known.
2. **Independent failure domain:** backup copies must not depend solely on the database host, its disk, or the same administrative failure domain.
3. **Encryption:** encryption in transit and at rest; approved key ownership, rotation, escrow/recovery and separation of duties.
4. **Integrity:** checksum each backup object, verify archive readability and retain manifest, source identity, start/end time, size and backup tool version.
5. **Immutability and access:** restricted write/read/delete roles, retention lock where required, audit logging and separation between backup operator and destructive deletion authority.
6. **Retention:** approved daily/weekly/monthly or policy-specific schedule, legal holds, deletion approval and secure disposal.
7. **Monitoring:** backup freshness, last successful backup, duration, size anomalies, archive/WAL lag, failed jobs, storage capacity, checksum failures and last successful restore drill.
8. **Restore isolation:** restore into a new isolated target, not over a live/shared database; validate before any controlled cutover.
9. **Configuration recovery:** retain versioned non-secret config and infrastructure definitions; rehydrate secrets from approved secret manager and verify key availability without exposing values.
10. **Artifact recovery:** preserve release artifacts, image digests, source commits, SBOMs and migration baseline references independently of the runtime host.

No backup destination, storage product, cloud service or paid infrastructure is selected by this document. No resources are provisioned.

## 6. Database consistency and integrity verification

A recovery point must represent a transactionally consistent database state. If EPER data spans multiple database instances or external stores, the recovery plan must define a coordinated recovery point and reconciliation strategy.

Post-restore verification must include:

- Database identity, server version, encoding, extensions and required schemas.
- Expected tables, indexes, constraints, triggers, sequences, functions and migration ledgers for every migration family.
- RLS enabled/forced status, policies, grants, restricted worker roles and role attributes; never solve a restore issue by casually granting superuser or BYPASSRLS.
- Row counts and business-level invariants for critical tables; checksums/digests for immutable documents and encrypted payloads.
- Tenant and application isolation probes using representative restricted identities.
- Audit chain verification: event hashes, predecessor links and persisted chain head must agree. A restored chain must not be silently reset or rewritten.
- Payment order/receipt consistency, immutable snapshots and receipt PDF SHA-256 values.
- Workflow instances, transitions, pending/processing/dead-letter delivery rows, leases and claim-generation state.
- Application-data intent status and reconciliation eligibility.
- Foreign-key/orphan checks and provider-operation references.
- Application startup/readiness and critical read/write smoke tests against the restored target.

The existing smoke script compares table and migration-ledger counts plus a sentinel. It does not implement this complete verification suite.

## 7. Cross-component recovery and replay controls

### 7.1 Workflow outbox

The workflow outbox is at-least-once. A provider may have accepted an event before the worker records its acknowledgement. After restore, some rows may therefore represent an uncertain external outcome.

- Preserve original event IDs, payloads, attempts, delivery state and idempotency keys.
- Do not reset attempt counters or bulk requeue all processing rows without analysis.
- Reconcile provider-side outcomes by immutable event/operation reference before replay.
- Reuse eventId as the provider idempotency key.
- Recover expired leases using the existing claim/lease/fencing semantics.
- Dead-letter replay requires tenant/application-scoped operator authorization, a reason and idempotency key, and an audited transactional replay record.
- A replay request is not proof of delivery; monitor the worker result and provider acknowledgement.

### 7.2 Application-data reconciliation

The reconciliation worker tracks contexts visited, advanced, idle, stale and errors. It is continuously running and uses bounded polling and database leases. After restore:
- Verify the restricted worker role, RLS, migration state and worker configuration.
- Identify intents with stale/expired leases and inspect external activity before retry.
- Use idempotent activity/provider references to prevent duplicate business effects.
- Preserve audit context and record recovery actions.

### 7.3 Payments and provider side effects

Payment order creation can enter reconciliation-required state when remote provider outcome is uncertain. Payment orders, idempotency keys, provider references, immutable transaction snapshots and receipts must be recovered together. Do not issue a second provider order or duplicate capture simply because local state was restored to an earlier point. Reconcile against the provider using approved read-only/status mechanisms and authorized finance operations.

### 7.4 Encrypted provider payloads and key lifecycle

Encrypted payload recovery requires the ciphertext, envelope version, key identifier, AAD scope and compatible historical key material. The key lifecycle document requires v1 compatibility while retained rows exist and a versioned keyring for v2. Restoring ciphertext without the correct keyring does not constitute a successful restore. Key material must be recovered only through the approved secret/key custody process; never place it in the backup archive manifest or operator logs.

### 7.5 Customer assets and external object storage

Database metadata restoration alone may leave missing or mismatched object bytes. The platform owner must identify storage providers, object versioning, deletion/retention behavior, checksum metadata and restore mechanism. Verify object bytes against stored digest and reconcile upload/scan state before exposing assets. Scanner worker recovery is not an excuse to initiate scanning before the POS deployment use case is actually enabled.

## 8. Disaster scenarios and continuity response

| Scenario | Immediate control | Recovery approach | Evidence required |
|---|---|---|---|
| Single process/worker crash | Supervise and restart under approved host policy | Graceful restart; lease expiry/fencing and idempotent retry | Worker logs, lease and duplicate-side-effect check |
| Database instance unavailable | Stop unsafe writes and declare incident | Restore/fail over to approved recovery point | DB health, recovery point and integrity report |
| Host/storage loss | Isolate affected host; preserve evidence | Rebuild approved runtime and restore independent backup | Backup digest, host replacement and restore record |
| Corruption discovered after backup | Stop propagation/retention overwrite where possible | Select last known clean recovery point; replay/repair with approval | Corruption timeline, recovery-point decision, reconciliation |
| Accidental destructive change | Freeze further writes and preserve logs | Restore isolated copy; assess point-in-time recovery and data reconciliation | Change/audit evidence and before/after checks |
| Credential/key compromise | Revoke/rotate compromised material | Restore secrets through clean trust path; re-encrypt if policy requires | Rotation, revocation, key-version and access audit |
| Provider outage/uncertain outcome | Pause dispatch/retries as authorized | Restore local state, reconcile provider outcomes, resume idempotently | Provider references, outbox and payment reconciliation |
| Regional/platform outage | Incident command and status communication | Activate approved alternate failure domain if one exists | Failover approval, target readiness and measured RTO |
| Audit chain inconsistency | Preserve original backup and logs; stop compliance claims | Investigate exact recovery point and chain continuity; no silent reset | Hash verification and independent audit disposition |

The actual alternate region/platform and failover topology are not selected in the repository. Regional failover is a target requirement, not a currently proven capability.

## 9. Recovery execution runbook

### Phase A — Declare and authorize
1. Incident commander opens an incident and records severity, scope and start time.
2. Identify affected environments, tenants/applications and business capabilities.
3. Preserve logs, audit references, artifact IDs and current database state where safe.
4. Name recovery decision owner, DB operator, application operator, security/key custodian and business communications owner.
5. Confirm the approved RPO/RTO tier and recovery point selection authority.

### Phase B — Select and verify recovery source
1. Identify candidate backup/WAL chain and backup manifest.
2. Verify backup checksum, archive readability, provenance, encryption and key availability.
3. Confirm backup is outside the affected failure domain and meets retention/legal-hold requirements.
4. Record chosen recovery point and expected data-loss window.
5. Obtain independent approval before restore.

### Phase C — Restore in isolation
1. Provision or identify the approved isolated restore target under the selected platform decision.
2. Restore database and any required object/document data.
3. Apply only the documented platform-specific restore procedure; do not improvise production commands from the local smoke script.
4. Restore roles/grants/policies and verify RLS without broadening privileges.
5. Restore compatible configuration and keys through approved secret custody.
6. Do not direct customer traffic to the target yet.

### Phase D — Verify and reconcile
1. Verify schema, migration ledgers, constraints, RLS, grants and audit chain.
2. Verify payment/receipt records, snapshots and document digests.
3. Verify workflow outbox and application-data intent states.
4. Reconcile uncertain external provider operations before replay.
5. Run tenant/application isolation and critical business journey checks.
6. Measure actual recovery time and recovered data point against approved RTO/RPO.

### Phase E — Controlled cutover and communications
1. Obtain service owner, security and business owner approval.
2. Record traffic cutover/connection change as a separate authorized action.
3. Monitor health, error rates, queue age, retries, dead letters, provider outcomes and data integrity.
4. Communicate service restoration and residual limitations.
5. Retain incident evidence and schedule post-incident review.

### Phase F — Return to normal
1. Re-establish approved backup schedule and confirm first successful backup from recovered service.
2. Confirm alerting, secret rotation and operational ownership.
3. Keep affected backup copies and incident records under approved retention/legal hold.
4. Document root cause, recovery gaps, measured RPO/RTO and corrective actions.
5. Do not close incident until business owner and incident commander accept the recovery record.

## 10. Business continuity, ownership and communications

A continuity plan must name primary and deputy owners for:
- Incident command and severity declaration.
- Database backup/restore and recovery-point selection.
- Application/container rebuild and release promotion.
- Secret and encryption-key custody.
- Security incident response and evidence preservation.
- Payment/provider reconciliation.
- Workflow/outbox and application-data worker recovery.
- Customer/business communications and support escalation.
- Business validation and return-to-service approval.

The continuity contact tree, escalation channel, vendor support contacts, communication templates and alternate work procedures must be maintained outside the failed environment and tested periodically. Do not store personal contact secrets or credentials in this document.

## 11. Proposed monitoring and recovery dashboard

Show operational state without exposing payloads, secrets or sensitive customer data:

- Last successful backup time, backup age and policy compliance.
- Backup job outcome, duration, size trend, checksum and archive verification.
- WAL/archive lag and oldest recoverable point (if PITR is selected).
- Last successful restore drill, drill age and validation result.
- RPO/RTO target versus measured recovery point/time.
- Database migration/ledger verification and RLS/grant check outcome.
- Audit chain verification result and last verified event/hash reference.
- Tenant/application restore verification counts and exceptions.
- Pending/processing/dead-letter outbox counts, oldest queue age, retries, lease loss and interrupted dispatch.
- Application-data intents: pending, advanced, stale, error and oldest age.
- Provider/payment reconciliation-required counts and unresolved external outcomes.
- Keyring version availability and missing-key alerts, without displaying key material.
- Object/document inventory and digest mismatch counts.

The dashboard and alert integrations are target requirements. Existing worker callbacks/counters do not prove a deployed metrics backend, dashboard or alert route.

## 12. Retention, legal hold and secure disposal

Retention must be data-class-specific and owner-approved. Existing encrypted provider payload design explicitly prohibits inventing a default expiry: unresolved policy means no automatic deletion; legal hold overrides expiry; deletion requires actor-attributed authorization, transactional audit and a tombstone preserving reference/digest/provenance. This design extends the same governance discipline to backups:
- Retention periods and legal holds must be policy-versioned.
- Backup expiry/deletion must be separately authorized and auditable.
- Backup deletion must not destroy the only recoverable copy before the required retention period ends.
- Key retirement must not make retained encrypted data unrecoverable.
- Secure disposal evidence must identify backup object/version and approval, not disclose content or key material.

## 13. Recovery acceptance scenarios — proposed, not executed here

1. Local disposable PostgreSQL backup/restore smoke passes with table, migration-ledger and sentinel checks.
2. Production backup is stored outside the primary failure domain and checksum verified.
3. Backup encryption, key custody and key recovery are demonstrated.
4. Point-in-time restore reaches a selected timestamp within approved RPO.
5. Measured restore and service recovery meet approved RTO.
6. All migration families, schemas, indexes, constraints, triggers, functions and grants are verified.
7. RLS and least-privilege worker roles remain effective after restore.
8. Audit event hash chain and chain head verify without resetting history.
9. Payment orders, immutable snapshots, receipt bytes and SHA-256 digests reconcile.
10. Workflow outbox recovery preserves event identity and uses provider idempotency.
11. Dead-letter replay is authorized, reasoned, idempotent and audited.
12. Application-data reconciliation resumes without duplicate external side effects.
13. Encrypted provider payloads decrypt only with the expected versioned keyring; missing key fails closed.
14. Customer asset metadata and external object bytes reconcile by digest.
15. A partial restore failure is detected and traffic cutover remains blocked.
16. Recovery from credential/key compromise follows revocation and rotation controls.
17. Backup retention/legal hold and secure deletion obey approved policy.
18. Business owner validates critical workflows and signs return-to-service.
19. Incident command, communications, escalation and post-incident review are evidenced.
20. A second restore drill demonstrates repeatability and captures measured RPO/RTO.

These are acceptance criteria, not test results. The current local smoke test and its CI workflow cover only the bounded logical restore behavior described in Section 3.

## 14. Evidence record template

For every backup and restore exercise, retain:
- Incident/change ID and authorization reference.
- Environment, database identity and source/target version (no credentials).
- Source commit, release artifact/build ID and migration baseline.
- Backup identifier, format, checksum, size, encryption/key version reference and timestamps.
- WAL/archive range and selected recovery point where applicable.
- Tool versions, procedure revision and command/run identifiers.
- Operator, independent reviewer and decision owner.
- Restore start/end timestamps and measured RPO/RTO.
- Schema/ledger/RLS/grant/audit-chain verification results.
- Critical business, tenant-isolation and external reconciliation results.
- Exceptions, residual risk, corrective actions and final business acceptance.
- Evidence storage location, integrity metadata and retention/legal-hold classification.

Never place raw database URLs, passwords, access tokens, private keys, decrypted provider payloads or customer-sensitive backup contents in the evidence record.

## 15. Source inventory reviewed

- `eper/docs/POSTGRES_BACKUP_RESTORE_RUNBOOK.md`
- `eper/scripts/postgres-backup-restore-smoke.sh`
- `.github/workflows/eper-local-developer-setup.yml`
- `eper/docs/PROVIDER_PAYLOAD_RETENTION_AND_KEY_LIFECYCLE.md`
- `eper/docs/WORKFLOW_OUTBOX_OPERATIONS.md`
- `eper/docs/WORKFLOW_OUTBOX_ADMIN_OPERATIONS.md`
- `eper/packages/audit/audit-event-store.ts`
- `eper/packages/audit/migrations/001_audit_events.sql`
- `eper/packages/payments/postgres-payment-store.ts`
- `eper/packages/payments/migrations/005_immutable_receipt_records.sql`
- `eper/packages/payments/migrations/006_immutable_receipt_transaction_snapshot.sql`
- `eper/packages/workflows/workflow-outbox-worker.ts`
- `eper/packages/workflows/workflow-outbox-dead-letter-replay.ts`
- `eper/packages/workflows/application-data-reconciliation-process.ts`
- `eper/apps/worker/application-data-reconciliation-main.ts`

## 16. Explicit non-actions and current status

No backup was taken, no restore was executed, no database or migration was changed, no storage/backup destination was selected, no RPO/RTO or retention policy was approved, no encryption keys were accessed, no cloud resource was provisioned and no failover/cutover was attempted.

**Current decision: Production backup/restore and disaster recovery are NOT CERTIFIED. Business UAT remains HOLD — NOT AUTHORIZED.**
