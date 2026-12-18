# F-001 — Observability, Monitoring, Alerting and Operational Incident Response

**Assessment date:** 18-Dec-2026  
**Assessment type:** Read-only source review  
**Status:** Operational foundations and callback contracts exist; production observability and incident assurance remain OPEN  
**Authority:** Documentation only. No deployment, monitoring agent, cloud resource, database operation, test execution or alert configuration is authorized by this document.

## 1. Executive assessment

EPER has several useful operational building blocks:
- API `GET /health` checks for a configured 40-character build/commit identity.
- Payment-specific `GET /readyz/payments` checks durable PostgreSQL store configuration/connectivity, trusted authorities and schema readiness.
- Workflow outbox workers expose per-pass counters and errors through host callbacks, with lease renewal, fencing, graceful shutdown and at-least-once delivery.
- A tenant/application-scoped delivery-operations API supports dead-letter inspection and audited replay requests.
- Local-only PostgreSQL capacity scripts record API latency/status outcomes and aggregate database activity counters.
- A source-level audit-chain verifier can detect hash mismatches, forks, unreachable events and stored-head mismatch.

These are not equivalent to a complete monitoring platform. The reviewed sources do not establish a production metrics exporter, central log/trace backend, alert manager, on-call integration, SLO/error-budget policy, scheduled audit verifier, deployment-wide worker supervision or incident command process.

**Operational conclusion:** instrumentable components exist, but operational visibility, alert delivery, ownership and response evidence are not yet certified. No production monitoring status is inferred from source presence.

## 2. Health, readiness and dependency semantics

### 2.1 API build-identity health

In `eper/apps/api/server.ts`, `GET /health` returns HTTP 200 only when `RENDER_GIT_COMMIT` or `EPER_BUILD_ID` is a 40-character hexadecimal commit identifier. Otherwise it returns HTTP 503 with an unconfigured state.

This is a build-identity/configuration check. It does not query PostgreSQL, validate all dependencies, prove a worker is running, validate audit-chain integrity or establish end-to-end customer readiness.

### 2.2 Payment-specific readiness

`GET /readyz/payments` is separate from general API health. It evaluates payment persistence mode/store availability, database connectivity, trusted invoice and transaction authorities, receipt-numbering configuration and (where supported) required payment schema. Non-production checks may additionally report tenant identity or gateway configuration blockers.

This endpoint is subsystem-specific. It must not be generalized as whole-platform readiness.

### 2.3 Missing universal readiness contract

The reviewed route source establishes `/health` and `/readyz/payments`; it does not establish a universal `/readyz` covering every capability, worker, audit store, outbox, provider or background dependency. A platform-wide readiness contract requires an explicit dependency inventory, timeout budget, safe diagnostics and service-owner approval.

Health endpoints must never expose secrets, raw connection strings, stack traces, tenant data or sensitive provider details.

## 3. Worker and asynchronous delivery observability

The workflow outbox worker is a separate long-running process, not a cron job or API timer. Its per-pass callback reports:
- `claimed`, `delivered`, `retried`, `deadLettered`
- `leaseLost`, `interrupted`, `contextsVisited`

An error callback receives pass/context failures. Callback failures are isolated so a telemetry sink failure does not stop event delivery.

The worker uses bounded batches, tenant/application context discovery, leases and lease renewal. A lost lease aborts dispatch and prevents stale acknowledgement. Shutdown preserves ambiguous in-flight outcomes for lease-expiry recovery. Delivery is at-least-once; provider-side idempotency on immutable event ID is mandatory.

The host operations guide explicitly assigns the deployment platform responsibility for process supervision, restart backoff, metrics/log export and alerting on process exit, pass errors, backlog age/depth and dead-letter growth. The code's callbacks are not evidence that these sinks or alerts have been configured.

The admin operations surface supports scoped dead-letter inspection and audited replay. Requeue is not delivery confirmation; only the worker dispatches. Replay requires a reason and idempotency key and records a replay ledger/global audit event transactionally.

## 4. Database capacity and performance signals

The local PostgreSQL observer:
- Refuses non-loopback hosts and database names not ending in `_bench`.
- Uses bounded sampling interval/duration and a single connection.
- Captures aggregate active/idle sessions, lock waiters, total sessions, transaction counters, buffer hits/reads, deadlocks, temporary bytes and backend count.
- Does not collect query text, bind values, tenant identifiers or row data.
- Writes a local JSON artifact with restrictive file mode.

The API capacity probe:
- Restricts both database and API target to loopback and a disposable `_bench` database.
- Supports only GET/HEAD; rejects health-only/root routes.
- Records request throughput, latency percentiles, HTTP status counts and coarse error categories.
- Explicitly states it is not a standalone database or production-capacity certification.

The PostgreSQL capacity plan defines proposed load scenarios and candidate p95/p99 targets, but states that they are targets to validate, not measured results. CI passing or the existence of a local observer is not capacity evidence.

## 5. Audit integrity and security telemetry

The audit writer/verifier and audit control matrix are documented in `AUDIT-LOGGING-CHAIN-INTEGRITY-RETENTION-VERIFICATION.md`. Operational monitoring must eventually include:
- Last successful chain verification, verified event count and covered time/range.
- Computed versus stored head, fork/orphan/hash mismatch counts.
- Audit write failures and latency for critical mutation paths.
- Missing expected events for critical route/job classes.
- Privileged changes to audit schema, triggers, role grants and verification configuration.
- Unauthorized audit search/export, legal-hold and retention operations.

No scheduled verifier, alert rules, independent checkpoint monitor or on-call workflow was evidenced in the reviewed sources. A readiness probe that sees trigger names is not a chain verification result.

## 6. Minimum signal catalogue

The companion `OBSERVABILITY-ALERTING-CONTROLS-MATRIX.csv` defines controls, owners, priorities and required evidence. The minimum operational signal catalogue is:

| Domain | Signals | Operational interpretation |
|---|---|---|
| API | Build ID, request count, status/error category, latency, request ID | Separate process/build identity from dependency readiness |
| Readiness | Dependency result, blocker code, probe time, timeout | Subsystem-specific readiness; never expose secrets |
| PostgreSQL | Pool usage/wait, connection count, lock waits, deadlocks, transaction/rollback deltas, storage/IO | Capacity and saturation, not tenant-level query payloads |
| Worker | Process heartbeat, last pass, contexts visited, claimed/delivered/retried/dead-lettered, lease loss/interruption | Distinguish running process from successful delivery |
| Outbox | Pending age/depth, processing lease age, retry growth, dead-letter age/depth | Queue health and recovery backlog |
| Audit | Append failures, chain verifier result/range/head, last verification, expected-vs-observed coverage | Evidence integrity and capture health |
| Security | Auth/permission denials, privilege changes, break-glass, export/replay/retention actions | Security signal with safe aggregation and audit linkage |
| Release | Build SHA, artifact SHA, migration baseline, environment identity, promotion/rollback result | Trace operations to immutable release identity |

Avoid high-cardinality or sensitive metric labels such as raw tenant IDs, user IDs, event payloads, tokens, email addresses or resource IDs. Put protected detail in access-controlled logs/traces with retention and redaction policy; metrics should remain aggregate and low-cardinality.

## 7. Alert design and severity model

The matrix uses proposed severities only; numeric thresholds and paging policy require owner approval and measured baselines.

- **SEV-1 / critical:** confirmed integrity compromise, cross-tenant exposure, financial/audit evidence corruption, or broad service outage with no safe fallback. Preserve evidence, stop unsafe processing where authorized, invoke incident command and security escalation.
- **SEV-2 / high:** sustained critical dependency unavailability, growing dead-letter backlog affecting customer commitments, repeated worker crashes, audit append failures or inability to verify integrity. Page responsible service owner under approved rota.
- **SEV-3 / moderate:** degraded latency, elevated retries/lock waits, capacity headroom erosion, stale worker heartbeat without confirmed customer impact. Ticket and investigate within approved response window.
- **SEV-4 / informational:** expected restart, planned maintenance, low-volume transient failure or non-impacting configuration warning. Record and trend.

Do not invent universal numeric thresholds. Establish baseline, alert window, persistence, suppression, deduplication and escalation policy per signal. Alerts must include service/environment/build, first-seen time, affected capability, safe correlation reference, runbook, owner and current acknowledgement state.

## 8. Incident response lifecycle

1. **Detect:** alert from monitored signal or verified report; record alert identity and source.
2. **Triage:** validate scope, customer impact, tenant/application boundary and severity; distinguish symptom from confirmed cause.
3. **Contain:** use approved controls only. Do not disable audit, weaken RLS, replay messages blindly, or provision new infrastructure as an improvised fix.
4. **Preserve evidence:** retain logs, metrics, traces, build/artifact identities, database state references, audit verification report and operator actions under legal-hold/retention rules.
5. **Recover:** follow the relevant API, worker, database, backup/restore, payment or provider runbook; reconcile ambiguous external outcomes before retry.
6. **Verify:** check service-specific readiness, worker progress, outbox age/depth, audit chain and business invariants.
7. **Communicate:** provide approved status updates without secrets or unsupported recovery claims.
8. **Close:** record timeline, root cause, contributing factors, customer impact, evidence, approvals and corrective actions.
9. **Learn:** create owned remediation tasks with severity, dependencies, ETA, acceptance criteria and retest evidence; update runbooks and alert rules.

## 9. Operational dashboard and UX requirements

The F-001 dashboard must not display a green “healthy” state based only on process liveness or build identity. It must separate:
- API build/liveness and dependency-specific readiness.
- Per-service and per-worker heartbeat, last successful pass and error state.
- Outbox backlog age/depth, retries, dead letters, lease loss and replay outcomes.
- Database pool pressure, lock waits, deadlocks, latency percentiles and capacity trend.
- Audit-chain last verification, covered range, event count, head/checkpoint match and unresolved incidents.
- Release/environment identity, migration state and deployment/rollback evidence.
- Active incidents, severity, owner, acknowledgement and linked runbook.

Role-specific access is required for platform operations, application operations, security/audit, database operations and read-only business status. Tenant/application filters must be server-enforced. Export, replay, privileged configuration and incident evidence access must be permissioned and audited.

## 10. Acceptance and evidence gates

Before operational acceptance:
1. Approve signal definitions, owners, low-cardinality labels, redaction and retention.
2. Instrument API request outcomes, dependency readiness, worker callbacks and database pool metrics.
3. Connect worker callbacks to durable metrics/log sinks and process supervision.
4. Configure alert routing, deduplication, escalation and tested notifications.
5. Schedule audit verification and independent checkpoint validation; alert on failures and stale verification.
6. Exercise worker crash, lease loss, backlog growth, dead-letter, database saturation, dependency timeout and audit-write failure scenarios.
7. Demonstrate dashboard tenant isolation, access controls and audit-of-audit.
8. Run representative load/soak tests and approve measured SLO/error budgets.
9. Execute incident tabletop and recovery drill with evidence preservation and post-incident actions.
10. Review the complete responsive UI/UX package and exports; keep design approval separate from implementation/test acceptance.

## 11. Explicit non-actions

This increment is documentation-only. No metrics exporter, dashboard, log/trace collector, alert, pager, process supervisor, monitoring agent, worker, database, test, load test, deployment, cloud resource or incident exercise was started or changed. No production thresholds, SLOs, on-call rota or response-time commitments are approved. F-001 acceptance and Business UAT remain HOLD — NOT AUTHORIZED.
