# F-001 — Operational Monitoring, Observability and Administration Design

**Status:** Source-mapped operational capability inventory and target design. Not a production monitoring or operations-readiness certification.  
**Evidence baseline:** Mainline source inspected on 18-Dec-2026.  
**Scope:** Runtime health/readiness, API and worker telemetry, audit evidence, outbox operations, admin access, operational dashboards, alerting and runbooks.

## 1. Executive summary

EPER has several concrete operational building blocks:
- `GET /health` reports API service identity and a validated 40-character commit build ID. It is a build-identity health check, not a dependency readiness probe.
- `GET /readyz/payments` separately evaluates payment persistence, trusted invoice/transaction authorities, receipt numbering, schema and configuration blockers. It explicitly keeps production payment enablement behind an authorized readiness review.
- Workflow outbox worker emits structured JSON lifecycle logs and per-pass counters: claimed, delivered, retried, deadLettered, leaseLost, interrupted and contextsVisited.
- A local-only PostgreSQL capacity observer samples aggregate `pg_stat_activity` and `pg_stat_database` counters, without query text or row data, and refuses remote hosts or non-`_bench` database names.
- An opt-in Delivery Operations UI and API provide tenant/application-scoped dead-letter inspection and audited replay, gated by workflow:admin.
- Audit events capture actor, source, environment, outcome, correlation/request references and service version, with integrity hashing and chain verification.

These are useful foundations, not a complete centralized observability platform. The reviewed source does not establish a unified metrics backend, distributed tracing collector, dashboard deployment, alert routing, SLO/SLI catalogue, on-call schedule, or a complete cross-service readiness endpoint.

## 2. Runtime health and readiness

### Existing API endpoints

| Endpoint | Observed behavior | What it does not prove |
|---|---|---|
| `GET /health` | Returns 200 only when `RENDER_GIT_COMMIT` or `EPER_BUILD_ID` is a 40-character hexadecimal commit; otherwise 503. Identifies service as `eper-api`. | Does not test DB connectivity, migrations, providers, queues, or user-facing workflows. |
| `GET /readyz/payments` | Evaluates durable Postgres payment store and connectivity, trusted invoice/transaction sources, receipt numbering, schema checks, non-production tenant/gateway configuration; production is blocked pending authorized readiness review. | Does not establish readiness of all EPER modules or approve payment production enablement. |

### Target probe model

Keep probe semantics distinct:
- **Liveness:** process can continue running; should not fail merely because a downstream dependency is temporarily unavailable.
- **Readiness:** this instance can safely accept the specific class of work it advertises.
- **Dependency status:** database/provider/queue diagnostics with bounded, safe details.
- **Build identity:** immutable commit SHA, service name, version and environment.

Do not make a single green health endpoint imply all modules are ready. Each module needs explicit dependency requirements and safe degradation behavior. Probe responses must never reveal secrets, connection strings, internal stack traces or tenant data.

## 3. Existing worker telemetry

The workflow outbox process aggregates per-pass counters:
- `claimed`
- `delivered`
- `retried`
- `deadLettered`
- `leaseLost`
- `interrupted`
- `contextsVisited`

The worker host writes structured JSON lifecycle records:
- `workflow_outbox_worker_started` with worker ID, database role, batch size and max contexts.
- `workflow_outbox_pass` with the counters above.
- `workflow_outbox_error` with a sanitized stable error code.
- `workflow_outbox_shutdown_requested` with the signal.
- `workflow_outbox_worker_fatal` with a sanitized stable error code.

Observability callbacks are isolated so a logging callback failure does not stop event delivery. This is a useful resilience property, but callback output is not evidence that metrics are exported to a time-series backend or that alerts are configured.

### Required worker metrics

| Metric | Suggested dimensions | Operational use |
|---|---|---|
| Events claimed/delivered/retried/dead-lettered | worker, environment, application scope (bounded labels) | Throughput and failure trends |
| Oldest pending event age | environment, application | Backlog health |
| Lease renewal failures / takeovers | worker class | Stuck or competing workers |
| Stale acknowledgement rejected | worker class | Fencing/concurrency signals |
| Dispatch duration and outcome | approved provider class, outcome | Dependency performance |
| Worker heartbeat / last successful pass | worker ID | Detect silent worker loss |
| Active contexts and pass duration | worker class | Capacity and saturation |
| Database pool active/idle/wait | service, database role | Pool pressure |

Avoid high-cardinality labels such as event IDs, request IDs, actor IDs, tenant IDs or raw provider names in metric labels. Put exact identifiers in access-controlled logs/traces instead.

## 4. Database capacity observation

The local PostgreSQL capacity observer:
- Requires an explicit disposable benchmark database.
- Refuses non-loopback database hosts and names not ending in `_bench`.
- Uses a single-connection pool and bounded sample interval/duration.
- Samples active/idle connections, lock waiters, total activity, commits, rollbacks, buffer hits/reads, deadlocks, temp bytes and backend count.
- Writes aggregate observations with restrictive file mode.
- Does not read query text, bind values, tenant identifiers or row data.
- Notes that database counters are cumulative and should be compared as deltas.

This observer is a local capacity-test utility, not a production telemetry agent. It must not be repurposed to connect to a production database without a separately approved design and security review.

## 5. Audit and request correlation

Audit event source supports:
- Environment: production, UAT or sandbox.
- Actor type: human, service or system.
- Outcome: success, denied or failure.
- Source: API, UI, job, integration or platform.
- Correlation ID, request ID, operation ID, service version and operation name.
- Sanitization of sensitive-key values.
- Hash-linked event chain, append-only database controls, readiness check and chain verification.

API response helpers expose request IDs in response metadata and headers. Operational design should propagate the same correlation identifier across API → service → transaction → outbox event → worker → provider adapter → audit event. The F-001 source review previously identified cases where execution correlation and response request IDs are generated separately; this remains a trace continuity gap until explicitly reconciled.

Audit is a durable governance record, not a replacement for diagnostic logs or metrics. Never store secrets, full credentials, raw payment data or unrestricted provider payloads in audit details.

## 6. Existing administration surface

### Delivery Operations

The opt-in `/admin/workflow-outbox-ui` console supports:
- Application-scoped dead-letter listing.
- Display of event type/ID, attempt count, instance, update time and last safe error.
- Operator reason entry and replay action.
- Refresh after replay.

The backing API requires a trusted identity, active tenant/application assignment and `workflow:admin`. Replay requires reason and idempotency key, returns accepted/queued status, and does not dispatch the provider directly from the UI. The page is served with restrictive browser headers and hidden unless explicitly enabled.

### Other admin modules

Mainline includes dedicated admin surfaces and routes for workflow configuration, role/access configuration, pricing, support tickets, actor/application assignment, AI integrations, platform admin credentials and customer provisioning. Their existence does not imply a unified operations console, common authorization policy for every admin route, or a central audit/monitoring dashboard.

## 7. Target operational dashboards

### A. Executive service pulse
- API availability and readiness by subsystem.
- Candidate build SHA and deployed environment.
- Critical open incidents and blocker count.
- Current backlog and oldest pending age.
- Last successful worker pass and last successful audit verification.
- Clearly separated test/UAT/production views.

### B. Platform operations
- API request rate, error rate and latency percentiles.
- Health/readiness state by subsystem.
- Database connection pool, lock waits, deadlocks, rollback rate and storage pressure.
- Worker heartbeat, active contexts, throughput and restart count.
- Dependency latency/error rate and circuit-breaker state only where implemented.
- Correlation search with access-controlled drill-through.

### C. Workflow delivery operations
- Pending, processing, delivered and dead-letter counts.
- Oldest pending age, attempt distribution and retry schedule.
- Lease renewal failures, lease expiry and claim takeover.
- Dead-letter reasons and replay history.
- Application/tenant scope filters enforced server-side.
- Explicit distinction between event delivery and downstream business completion.

### D. Audit and security operations
- Audit append failures and chain verification status.
- Denied/failed admin operations by stable code.
- Privileged actions, replay operations and role/assignment changes.
- Suspicious authentication and authorization patterns.
- Retention and access review status.

Dashboard queries must respect tenant/application authorization and avoid cross-tenant aggregation unless the viewer has an explicitly approved platform-level role and purpose.

## 8. Alert catalogue — proposed, thresholds require approval

| Alert | Trigger concept | Response |
|---|---|---|
| API liveness/build identity failure | Health endpoint unavailable or unconfigured | Verify process and candidate build |
| Subsystem readiness blocked | Required dependency or schema unavailable | Route to subsystem owner; do not accept unsafe traffic |
| Worker heartbeat stale | No pass/heartbeat within approved window | Inspect process, DB role and shutdown/restart logs |
| Outbox backlog age high | Oldest pending age exceeds approved SLO | Check dispatcher, dependency and worker saturation |
| Dead-letter rate elevated | Dead letters exceed approved baseline | Triage root cause; replay only after cause fixed |
| Lease loss/takeover spike | Fencing/renewal failures rise | Check worker contention and database latency |
| Audit append/chain verification failure | Append failure or integrity mismatch | Escalate as security/governance incident |
| Database saturation | Pool pressure, lock waits, deadlocks or storage threshold | Capacity/DB runbook |
| Authentication/authorization anomaly | Denial/failure pattern crosses approved threshold | Security review; avoid exposing actor data broadly |
| Dependency timeout/error spike | Provider-specific rate/latency crosses approved threshold | Dependency runbook and safe degradation |

No numeric thresholds, paging schedule or SLO values are asserted here. Owners, severity, evaluation windows, maintenance windows and notification channels need explicit operational approval.

## 9. Operational runbooks required

1. API health/build identity failure.
2. Subsystem readiness blocked.
3. Database connectivity, pool saturation and lock contention.
4. Workflow outbox worker stopped or stale.
5. Growing pending backlog.
6. Dead-letter triage and audited replay.
7. Lease loss and competing worker investigation.
8. Audit append failure or hash-chain verification failure.
9. Provider outage and ambiguous side-effect reconciliation.
10. Privileged account/role/assignment incident.
11. Data exposure or suspected tenant-boundary breach.
12. Backup restore and disaster recovery verification.

Every runbook must include detection, impact, authority, preconditions, safe diagnostics, prohibited actions, rollback/recovery, evidence capture, escalation, communications and closure criteria.

## 10. Access and governance

- Tenant/application operational views must be scope-filtered on the server, not only hidden in the UI.
- Dead-letter inspection and replay require `workflow:admin` in the target tenant/application and active assignment.
- Platform-level visibility requires a separately defined platform authority; do not infer it from customer administrator status.
- Read-only monitoring and privileged mutation/replay must be separate permissions.
- Every replay, configuration change, role/assignment change and privileged intervention must produce an audit record with actor, reason, scope and correlation.
- Secrets and raw provider payloads must never be exposed in general dashboards.
- Production operational actions require a change/incident record and explicit authority.

## 11. Proposed acceptance scenarios — not executed

1. `/health` reports the exact configured commit and returns unconfigured when absent/invalid.
2. Payment readiness distinguishes connectivity, schema, authority and configuration blockers.
3. A payment subsystem readiness failure does not get misreported as generic process liveness failure.
4. Worker startup, pass, error, shutdown and fatal events are structured and sanitized.
5. Per-pass counters reconcile with durable outbox delivery state.
6. Metrics export (when implemented) avoids high-cardinality or sensitive labels.
7. Oldest pending age and dead-letter counts reconcile with database queries.
8. Tenant/application admin cannot inspect another scope's queue.
9. User without workflow:admin receives denial and causes no list/replay operation.
10. Replay is audited, idempotent, reasoned and visible in the operations history.
11. Audit chain verification detects tampering and alert is routed to the approved owner.
12. Correlation ID is continuous from API request through audit and worker dispatch.
13. Database observer refuses remote hosts and non-disposable database names.
14. Observer output contains aggregate counters only and no credentials/query text/row data.
15. Alerts fire within approved windows and recover/resolve without duplicate notifications.
16. Runbooks are exercised in a non-production environment and evidence reviewed.

## 12. Open gates and evidence status

| Gate | Status | Closure evidence |
|---|---|---|
| API health/build identity | Implemented, narrow scope | Runtime probe on candidate deployment |
| Payment readiness | Implemented, subsystem-specific | Probe evidence against intended local/UAT environment |
| Generic subsystem readiness | OPEN | Per-module dependency contracts and probes |
| Worker structured lifecycle logs/counters | Implemented in source | Candidate worker run and output reconciliation |
| Central metrics backend/export | NOT EVIDENCED | Instrumentation, backend and dashboard |
| Distributed tracing | PARTIAL / NOT EVIDENCED | End-to-end propagation and trace backend |
| PostgreSQL local observer | Implemented utility | Approved local benchmark evidence |
| Outbox dead-letter admin UI/API | Implemented in source | Candidate runtime, authorization and replay evidence |
| Unified operations dashboard | NOT EVIDENCED | Approved design, implementation and access tests |
| Alert routing and thresholds | NOT EVIDENCED | Approved SLOs, alert rules and delivery drill |
| On-call ownership and runbooks | OPEN | Named owners and exercised procedures |
| Cross-tenant operational access model | PARTIAL | Platform authority model and negative tests |
| Audit chain monitoring | Verification capability present; alerting not evidenced | Scheduled verification and alert evidence |
| End-to-end correlation continuity | OPEN | Trace contract and integration test |
| Business UAT | HOLD — NOT AUTHORIZED | All independent entry gates and owner approval |

## 13. Source files inspected

- `eper/apps/api/server.ts`
- `eper/apps/api/workflow-outbox-admin-ui.ts`
- `eper/apps/worker/workflow-outbox-main.ts`
- `eper/packages/workflows/workflow-outbox-process.ts`
- `eper/packages/workflows/workflow-outbox-worker.ts`
- `eper/packages/audit/audit-event-store.ts`
- `eper/scripts/postgres-capacity-db-observer.mjs`
- `eper/tests/runtime-health.test.mjs`
- `eper/tests/postgres-capacity-db-observer.test.mjs`
- `eper/tests/workflow-outbox-admin-api.test.mjs`

## 14. Explicit non-actions

No monitoring agent, metrics exporter, dashboard, alert rule, pager, worker, database observer, provider, scheduled audit verification or deployment was started or changed. No production or chargeable cloud resources were provisioned. This document is not an operational readiness approval. Business UAT remains **HOLD — NOT AUTHORIZED**.
