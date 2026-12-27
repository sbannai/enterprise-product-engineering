# F-001 — Business Continuity, Operational Resilience and Incident Recovery

**Assessment date:** 18-Dec-2026  
**Source:** Read-only review of EPER `main`  
**Status:** Engineering recovery patterns and runbooks exist; end-to-end operational resilience is not certified  
**Authority:** Documentation only. No incident was declared, service interrupted, database promoted/restored, worker enabled, deployment changed or cloud resource provisioned.

## 1. Executive position

EPER has a meaningful set of resilience designs and scoped recovery implementations:
- PostgreSQL is the intended durable system of record; application behavior is designed to fail closed when durable persistence is unavailable.
- Database resilience design rejects silent engine fallback, stale replica writes, split-brain and retrying unknown payment commits without idempotency reconciliation.
- A local disposable PostgreSQL logical backup/restore smoke exists, with a corresponding ephemeral CI workflow. This is not production backup/PITR certification.
- A detailed database failover drill checklist exists, but explicitly remains NOT RUN; no provider standby promotion, fencing, PITR restore or measured RPO/RTO is evidenced.
- Workflow outbox has bounded claims, leases, lease renewal/fencing, exponential retry, dead-letter handling, graceful SIGINT/SIGTERM cancellation, and audited tenant/application-scoped replay. External dispatcher, restricted runtime login, host supervision, metrics and alerting are deployment responsibilities and remain unconfigured/not evidenced.
- Customer asset upload-expiry and scan-recovery workers have scoped role designs, readiness gates, bounded work and recovery logic. Asset expiry worker is disabled by default; scan recovery requires explicit enablement and dedicated identities. Their existence does not prove they are deployed or supervised.
- API health endpoint reports build identity configuration; payment readiness is a separate dependency check. Health/build identity is not a full platform readiness or business journey check.
- Capacity/load testing has proposed scenarios and targets, but no measured capacity guarantee or production load result is established by the reviewed plan.
- Release checklists distinguish artifact integrity from deployment authorization; the RC4 gate is HOLD, deployment/rollback rehearsal not executed, Business UAT/G9 not approved.

**Conclusion:** EPER has recoverability building blocks, not demonstrated business continuity. No complete enterprise incident command, on-call coverage, communications plan, service dependency map, tested service recovery exercise, alternate operating procedure or business continuity certification was evidenced.

## 2. Scope and continuity objectives

This assessment covers:
1. Availability and dependency failure.
2. PostgreSQL outage, corruption, failover and point-in-time recovery.
3. API and worker process failure, graceful shutdown and restart.
4. Durable asynchronous work, retries, leases, dead letters and replay.
5. Customer asset upload/scan recovery.
6. Capacity exhaustion and degraded operation.
7. Deployment failure, rollback and release integrity.
8. Incident command, communications, evidence preservation and post-incident improvement.
9. Business workarounds and service restoration acceptance.

It does not authorize any deployment, infrastructure purchase, production access, customer communication or Business UAT.

## 3. Service criticality and dependency map — initial proposal

The following is a proposed service impact classification for owner review, not an approved business impact analysis.

| Service capability | Critical data/dependencies | Failure consequence | Safe degraded behavior |
|---|---|---|---|
| Identity and authorization | OIDC issuer, subject binding, browser sessions, tenant/app assignments, PostgreSQL | Customer cannot authenticate or authorization cannot be trusted | Fail closed; no anonymous or stale role fallback |
| Core API | PostgreSQL, migration/schema compatibility, build identity | Requests unavailable or unsafe | Fail readiness/startup when required persistence unavailable |
| Payments and receipts | PostgreSQL durable state, idempotency, trusted provider authority, audit | Financial uncertainty, duplicate or unaccounted transaction risk | Do not acknowledge unknown commit; reconcile by durable key |
| Workflow engine/outbox | PostgreSQL, worker identity, approved dispatcher, external provider | Delayed business events and integrations | Persist work; bounded retry; dead-letter and audited replay |
| Customer assets | PostgreSQL metadata, external object storage, scan worker and supervisor | Upload/download/scan unavailable or stuck | Keep quarantined/unavailable; never bypass scanning/authorization |
| Audit evidence | PostgreSQL event ledger and chain head | Cannot prove integrity or record governed mutations | Fail closed for protected writes when audit prerequisites fail |
| Support/ticketing | PostgreSQL and tenant/app access | Support case handling unavailable | Preserve records; no cross-tenant manual workaround |
| Admin/configuration | PostgreSQL, privileged identity, approval/audit | Configuration changes unavailable or unsafe | Keep prior validated configuration; no direct DB edits |
| Reporting/analytics | Durable source data and governed read paths | Delayed management insight | Clearly mark stale/unavailable; do not use stale data for authorization/finance |

Required follow-up: map each of the 46 functionalities to service owner, business process, dependencies, criticality, maximum tolerable downtime, manual workaround and recovery order.

## 4. Failure modes and required control behavior

| Failure | Required behavior | Source evidence / status |
|---|---|---|
| PostgreSQL unreachable | Fail closed; no memory/file/SQLite/MySQL fallback | Design documented; runtime behavior source exists; exact-build test not run in this increment |
| Unknown payment commit | Query durable state by idempotency key before retry | Documented resilience requirement; failover drill not run |
| Primary/standby split brain | Fence old primary before promotion; one writer only | Detailed checklist; no live promotion evidence |
| Primary corruption/deletion | Restore isolated target from approved backup/PITR; validate before cutover | Runbook design; production backup/PITR not established |
| Standby unavailable | Continue only if primary healthy and policy allows; alert; no false HA claim | Policy design; no configured HA evidence |
| API process crash | Supervisor restarts; readiness remains false until dependencies pass | Host responsibility; no production supervisor evidence |
| Worker crash during dispatch | Lease expiry/reclaim; provider idempotency; don't infer delivery | Outbox code contract; host supervision not evidenced |
| Worker graceful shutdown | Abort work; leave ambiguous outcome for lease recovery | SIGINT/SIGTERM handling described |
| Stale worker/lease takeover | Fencing token prevents stale mutation | Source contract described; no production recovery exercise |
| Retry storm/dead-letter growth | Bounded exponential retry, alert, operator investigation and audited replay | Counters/replay workflow documented; metrics sink/alerts not evidenced |
| Customer asset scan stuck | Supervisor recovers exhausted lease and dead-letters safely | Recovery worker/source and migrations exist; no live operational evidence |
| Upload-expiry backlog | Bounded tenant-scoped expiry; audit append; alert queue age | Worker disabled by default; thresholds proposed only |
| Capacity exhaustion | Bounded pool/queue, timeout and controlled rejection; protect audit/tenant rules | Capacity plan; no measured throughput ceiling |
| Bad deployment | Stop promotion; restore last-known-good artifact using approved rollback | Gate/runbooks exist; rollback rehearsal not executed |
| Audit chain unavailable | Protected mutations fail closed; preserve evidence | Readiness checks/source; incident exercise not evidenced |
| Provider outage | Preserve durable operation, retry safely, dead-letter for review; no unapproved replay | Outbox operation contracts; real provider dispatch not approved |

## 5. Recovery objectives — proposal vs evidence

The database resilience document proposes:
- RPO 0 for acknowledged financial and audit transactions, subject to a selected HA configuration that actually guarantees it within its documented failure model.
- RTO 15 minutes for database service restoration, subject to a timed rehearsal.

These are **proposed targets, not approved or measured guarantees**. The failover checklist has blank approved RPO/RTO fields and is marked NOT RUN. Production backup destination, encryption/key custody, retention, PITR and restore certification are not established.

Do not publish a platform-wide RPO/RTO until business owners approve service-specific impact tolerances and operations measures them in representative recovery drills. Different capabilities may require different objectives.

## 6. Incident management lifecycle — proposed operating model

### Severity and declaration
Create a severity rubric based on customer impact, data integrity, security/privacy exposure, financial correctness, tenant isolation and recovery scope. The service owner/incident commander declares severity and records UTC start time, affected services/tenants (restricted evidence), incident ID and decision authority. Do not infer severity from HTTP status alone.

### Command roles
Assign named primary and backup roles before production:
- Incident commander: priorities, severity, decisions and coordination.
- Technical lead: diagnosis, containment and recovery plan.
- Service/domain owners: identity, API, database, payments, workflows, assets and audit.
- Security/privacy lead: breach assessment, evidence preservation and required escalation.
- Communications lead: approved internal/customer/status updates.
- Scribe: UTC timeline, actions, decisions, evidence, impact and follow-up.

One person may cover multiple roles only with explicit assignment and backup coverage. No named on-call roster or staffed escalation route was evidenced in reviewed repository scope.

### Response phases
1. Detect and validate signal; distinguish monitoring failure from service failure.
2. Declare incident and assign commander/roles.
3. Contain safely: disable risky dispatch/feature, stop writes where integrity uncertain, isolate affected path; do not bypass authorization, RLS or audit.
4. Preserve evidence: exact build SHA, workflow/run IDs, sanitized logs, metrics, DB identity/schema, correlation IDs and UTC timeline.
5. Diagnose with read-only inspection first; record hypotheses and evidence.
6. Approve recovery action and rollback/abort criteria; high-risk DB promotion/restoration requires explicit operator authorization.
7. Recover in isolation or controlled target; verify data, tenant boundaries, audit chain, payment reconciliation, worker queues and customer journeys.
8. Restore service gradually; monitor stabilization.
9. Communicate resolution and residual risk.
10. Conduct blameless post-incident review; assign corrective actions with owners, ETAs and evidence.

### Communication
Prepare internal, customer and regulator/legal communication templates with approval paths. Messages should state confirmed impact, affected capability, current mitigation, next update time and safe user action. Do not speculate about data loss or breach; do not expose tenant IDs, personal data, credentials or security-sensitive topology.

## 7. Recovery runbooks and evidence requirements

| Runbook | Preconditions | Recovery proof |
|---|---|---|
| PostgreSQL outage/failover | Approved isolated target, current backup/PITR, replication/fencing evidence, named operator/reviewer, abort criteria | Old primary fenced; single writer; schema/migrations/RLS/grants; audit integrity; tenant isolation; payment reconciliation; measured RPO/RTO |
| Backup/PITR restore | Approved recovery point and isolated target; never restore over active primary | Backup checksum, requested/actual data boundary, restore logs, schema/migration/RLS/trigger/grant checks, critical journey tests, owner sign-off |
| API recovery | Exact artifact/build identity, required dependencies and secrets via approved channel | Liveness/readiness, build ID, API contract checks, critical customer journeys, error/latency stabilization |
| Workflow outbox recovery | Approved dispatcher, restricted worker identity, role checks, provider idempotency, external supervision | Backlog/age, lease ownership, delivery outcomes, dead-letter reason, replay audit and provider acknowledgement |
| Customer asset scan recovery | Approved dedicated worker/supervisor roles, tenant scope, audit readiness | Expired lease recovery, terminal job state, asset status, audit append, no unauthorized byte exposure |
| Upload expiry recovery | Dedicated expiry worker identity, protected tenant registry, thresholds | Expired count/queue age, readiness, tenant-scope negative test and audit evidence |
| Deployment rollback | Last-known-good immutable artifact, compatible schema/data plan, approved authority/window | Before/after build IDs, trigger, rollback time, health, data integrity and post-rollback journey evidence |
| Security/privacy incident | Preserve logs/chain, isolate safely, restricted access | Incident timeline, scope assessment, evidence custody, approved notifications and remediation validation |

A runbook is not proof of a successful drill. Each exercise must include source SHA, environment, operator, independent reviewer, authorization reference, start/end timestamps, raw evidence location and PASS/FAIL disposition.

## 8. Worker and asynchronous continuity

Workflow outbox source describes:
- Continuously running process, bounded per-scope claim batches, lease ownership/renewal and stale-worker fencing.
- Exponential retry with configured cap and attempt budget.
- Dead-letter transition for exhausted attempts, including expired processing rows.
- SIGINT/SIGTERM cancellation; ambiguous dispatch remains eligible for lease-expiry recovery rather than falsely marked delivered/failed.
- Pass counters: claimed, delivered, retried, deadLettered, leaseLost, interrupted and contextsVisited.

Operational dependencies still required: restricted PostgreSQL worker login, approved dispatcher and approval checks, provider idempotency, process supervisor/restart/grace period, metrics/log export, alert thresholds, capacity limits and staffed operator replay. Requeue is not proof of delivery.

Customer asset scan recovery has a separate supervisor identity and exhausted-lease recovery. Upload-expiry worker is explicitly disabled by default until DB role, tenant registry, process supervision and owner-approved alert thresholds exist. Do not combine these distinct workers or grant a shared broad role.

## 9. Capacity, monitoring and service degradation

Capacity plan requires load against dedicated UAT/staging with production-like schema, indexes, data and audit enabled. Scenarios include steady state, burst (5× baseline for 60 seconds), concurrency, slow queries, connection exhaustion, database pause/restart and worker retry. Proposed API targets include p95 under 300 ms and p99 under 1 second at agreed peak load, excluding external provider calls; these are not measured results.

Deployment must calculate aggregate connection budget across API replicas, worker pools and admin/migration reserve. Do not raise per-process pool limits or add replicas without a capacity budget. On overload, return bounded controlled errors; never skip audit or tenant policy.

Required telemetry includes API availability/readiness, latency/error rates, DB connection/pool wait/lock/query/replication state, backup age/WAL lag, outbox backlog age/depth/retries/dead letters/lease loss, worker restarts, asset scan backlog, audit verification and payment reconciliation. No central metrics backend, alert manager, on-call paging integration or verified incident dashboard was evidenced in reviewed scope.

## 10. Business continuity and manual workarounds

For each of the 46 functionalities, the business owner must approve:
- Business process and impact if unavailable.
- Maximum tolerable downtime and data loss.
- Manual workaround (if any), authorized roles and transaction capture method.
- Reconciliation procedure when service returns.
- Prohibited workarounds (e.g., spreadsheets that bypass financial controls, direct DB edits, cross-tenant admin access, disabling audit/RLS, duplicate external dispatch).
- Customer communication and escalation.
- Recovery order and dependency on shared services.

No workaround may create a second source of truth. If a manual record is temporarily necessary, use controlled identifiers, dual review where appropriate, secure storage and an auditable reconciliation back into EPER.

## 11. Resilience control register summary

Detailed controls are in `BUSINESS-CONTINUITY-RESILIENCE-CONTROLS.csv`. All controls remain OPEN pending owner assignment and objective evidence. Runbook/source presence is recorded separately from runtime configuration, successful execution and independent review.

Priority P0 includes service criticality/BIA, approved RPO/RTO, production backup/PITR, failover fencing, restore validation, incident commander/on-call, security/privacy escalation, payments/audit integrity, tenant isolation and release rollback. P1 includes worker operations/alerting, capacity/load testing, customer communications, continuity workarounds and post-incident review.

## 12. Acceptance gates

| Gate | Required evidence | Current status |
|---|---|---|
| BC-G01 | Approved business impact analysis and 46-functionality service criticality map | Not evidenced |
| BC-G02 | Named primary/backup incident roles and on-call escalation | Not evidenced |
| BC-G03 | Approved service-specific RPO/RTO and tolerable downtime | Proposed DB targets only |
| BC-G04 | Production backup destination, encryption/key custody, retention and monitoring | Not established |
| BC-G05 | PITR and isolated restore drill | Not run / not certified |
| BC-G06 | HA standby, replication and single-writer fencing | Not configured/evidenced |
| BC-G07 | Measured failover and restore RPO/RTO | Not run |
| BC-G08 | API/worker supervision and restart policy | Deployment responsibility; not evidenced |
| BC-G09 | Outbox dispatcher approval, idempotency, alerts and replay operations | Partial source; runtime not enabled/evidenced |
| BC-G10 | Asset expiry/scan worker operational controls | Source exists; enablement/operations not evidenced |
| BC-G11 | Central dashboards, alert routing and paging test | Not evidenced |
| BC-G12 | Capacity/load/failure-injection test on approved target | Plan only; no measured result |
| BC-G13 | Deployment rollback rehearsal on exact artifact | Not executed |
| BC-G14 | Business manual workarounds and reconciliation per functionality | Not evidenced |
| BC-G15 | Incident communications, security/privacy escalation and postmortem | Not evidenced |
| BC-G16 | Independent recovery exercise and owner sign-off | Not evidenced |

## 13. Priority action plan

1. Assign service owners, business owners, incident commander and backups; build 46-functionality dependency/criticality map.
2. Conduct business impact analysis and approve service-specific RPO/RTO and maximum tolerable downtime.
3. Select and authorize a production backup/HA architecture without assuming a provider or creating resources.
4. Establish backup encryption/key custody, retention/legal hold, monitoring, PITR and isolated restore certification.
5. Configure and test on-call alerting and incident communication templates.
6. Approve worker dispatchers, restricted identities, supervision and telemetry only after operational gates pass.
7. Run isolated failure-injection, failover, restore, queue recovery and rollback rehearsals with independent witnesses.
8. Complete business continuity workarounds and reconciliation for all 46 functionalities.
9. Close findings through owner-assigned GitHub issues/PRs with exact SHA, test/run evidence and acceptance.

## 14. Non-actions and release position

This increment is documentation-only. No incident was declared; no failover, backup/restore, PITR, load test, failure injection, worker enablement, dispatcher approval, alert configuration, deployment or rollback was executed. No chargeable cloud resource was provisioned. No Business UAT or production readiness was authorized.
