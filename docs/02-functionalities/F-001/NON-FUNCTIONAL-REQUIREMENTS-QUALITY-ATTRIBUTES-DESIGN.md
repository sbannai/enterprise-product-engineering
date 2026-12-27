# F-001 — Non-Functional Requirements and Quality Attribute Engineering Design

**Status:** Source-reconciled NFR baseline and proposed acceptance framework; business service levels are not approved and performance targets are not measured guarantees.  
**Source baseline:** EPER main branch inspected 18-Dec-2026.  
**Purpose:** Define measurable quality attributes and engineering controls across API, UI, database, workers, events, integrations, data, operations and release.

## 1. Executive summary

EPER already implements several useful engineering safeguards:
- Bounded PostgreSQL connection pools and validated connection, statement, query, lock and idle-transaction timeouts.
- A loopback-only, `_bench`-database API capacity probe, restricted to GET/HEAD and bounded concurrency/duration.
- A PostgreSQL capacity/load-testing plan with proposed p95/p99 thresholds and tenant-skew, audit-contention, burst, soak and failure-injection scenarios.
- Bounded worker batches, retry attempts, leases, polling intervals and fencing; separate database roles for selected workers.
- Fail-closed behavior for missing durable database configuration and selected identity/persistence dependencies.
- Tenant/application isolation, audited mutations, idempotency and transaction/outbox patterns in multiple domains.
- CI build/typecheck and broad unit/integration tests, plus separate release-candidate artifact workflow.

These are implementation controls and test plans, not measured production service levels. There is no verified production traffic profile, capacity ceiling, SLO dashboard, global rate-limit policy, accessibility certification, or approved service availability commitment in this review.

**Decision:** Use this document as the NFR engineering baseline. Product, architecture, security, operations and business owners must approve target values before treating them as contractual SLOs or release gates.

## 2. NFR governance and measurement model

Every NFR must have:
- Stable ID, quality attribute, user/business impact and applicable component.
- Requirement statement with measurable threshold and measurement window.
- Load profile, data volume, tenant distribution and failure assumptions.
- Measurement source, environment and test method.
- Owner, approver, review cadence and risk if unmet.
- Status: `PROPOSED`, `APPROVED`, `IMPLEMENTED`, `MEASURED_PASS`, `MEASURED_FAIL`, `WAIVED`.
- Exact commit, build artifact, environment, test run, raw result and reviewer evidence.

A source constant, configuration default, unit test or CI pass is not a measured service level. A performance target is not approved until the expected workload, environment and measurement method are agreed.

## 3. Performance and latency

### Current controls/source evidence
- PostgreSQL pool default maximum 10 connections per API process; configurable 1–50.
- Connection timeout default 5,000 ms; allowed 500–30,000.
- Idle timeout default 30,000 ms; allowed 1,000–300,000.
- Statement timeout default 15,000 ms; allowed 500–120,000.
- Query timeout default 20,000 ms; allowed 500–120,000.
- Lock timeout default 5,000 ms; allowed 100–60,000.
- Idle-in-transaction timeout default 10,000 ms; allowed 500–120,000.
- Invalid startup configuration fails rather than silently selecting unsafe values.
- API capacity probe measures latency samples, throughput and status/error counts; uses closed-loop concurrency, request timeout, warmup/ramp/duration and writes result JSON.
- Probe refuses non-loopback API/DB targets, requires a database ending `_bench`, and supports only GET/HEAD. It is not a write-load or production benchmark.

### Proposed initial acceptance targets (not approved or measured)
The existing capacity plan proposes ordinary tenant-scoped API reads/writes at p95 under 300 ms and p99 under 1 second at agreed peak load, excluding external provider calls. Treat these as candidate targets only; approve or replace them after representative workload definition.

Measure:
- p50, p95, p99 and maximum latency by route and operation class.
- Throughput, concurrent requests, error/timeout/rejection rate.
- Database pool wait, active/idle connections, query/lock duration and slow-query count.
- External provider latency separately from EPER internal processing.
- Cold-start, warm-cache and read-after-write behavior.
- Tenant-specific latency and noisy-neighbor impact.

Do not combine external provider time with internal API latency without reporting both. Do not claim an SLA from a local closed-loop probe.

## 4. Scalability and capacity

- Pool budget must be calculated across all API replicas, worker pools, migrations/admin reserve and monitoring: `(API replicas × per-process pool max) + worker pools + reserve <= usable PostgreSQL connections`.
- Do not add replicas until the total database connection budget and headroom are validated.
- Prefer short transactions and durable asynchronous workers for slow work; never hold DB transactions while waiting on providers.
- Use bounded pagination, batches, payload sizes, worker concurrency and context counts.
- Test one large tenant alongside many small tenants to prevent noisy-neighbor starvation.
- Consider poolers, read replicas, partitioning or sharding only after measured evidence and architecture approval. Do not introduce a second transactional database or sharding by assumption.
- Capacity tests must use representative schema, indexes, row volumes, tenant skew, audit enabled and realistic read/write mix.

### Required load profiles
1. Baseline at agreed expected peak for 30 minutes.
2. Ramp to 2× and 3× expected peak for 15 minutes each.
3. Burst at 5× baseline for 60 seconds.
4. Soak at expected peak for 4 hours.
5. Tenant skew with one large and many small tenants.
6. Audit contention with concurrent audited mutations.
7. Failure injection: DB pause/restart, connection exhaustion, query delay and worker retries.
8. Worker separation: provider/AI latency must not retain DB transactions.

These durations and multipliers are an existing proposed test plan, not completed load evidence.

## 5. Availability, reliability and fault tolerance

### Current source design
- API requires valid configured PostgreSQL and fails startup when absent/invalid.
- Database resilience guidance explicitly rejects silent fallback to SQLite, MySQL, local memory/files or stale replica for durable financial/audit state.
- Unknown payment/receipt commit outcomes require idempotency reconciliation before retry.
- Single-writer fencing is required before failover promotion.
- Workflow outbox uses bounded batches, at-least-once delivery, event ID idempotency, leases, fencing, retry and dead-letter.
- Selected worker shutdown preserves claimed rows for lease-expiry recovery when provider outcome may be ambiguous.
- Health endpoint verifies build identity; it is not comprehensive dependency readiness.

### Candidate objectives (not approved or configured guarantees)
The database resilience document proposes initial RPO 0 for acknowledged financial/audit transactions and RTO 15 minutes for database service restoration, subject to an HA mode that actually guarantees the RPO and a timed rehearsal. These objectives must be approved by business/operations and validated against the selected platform. No standby, promotion automation, backup schedule or restore rehearsal is established by this source review.

### Required reliability controls
- Explicit dependency health and readiness per critical dependency.
- Bounded retry with backoff/jitter and retry budgets; no retry of non-idempotent side effects without idempotency.
- Circuit breakers and bulkheads for provider dependencies, once designed and implemented.
- Single-writer protection and split-brain prevention.
- Durable outbox and idempotent consumers.
- Recovery of expired leases, poison messages and ambiguous provider outcomes.
- Graceful shutdown and bounded drain; no acknowledgement before durable commit.
- Fault-injection and restore/failover rehearsal with observed recovery evidence.

No overall uptime percentage is specified here. Product/operations must define availability SLO, measurement window, exclusions and support hours.

## 6. Security and privacy quality attributes

Mandatory:
- Tenant and application isolation enforced server-side and at persistence boundaries where supported.
- Authentication, authorization and permission checks before side effects; fail closed on identity/policy store failure.
- Least-privilege database and worker roles; no shared application/worker credential where separation is required.
- Secret and payload isolation; no credentials or sensitive payload plaintext in API responses, events, logs or audit.
- Input schema validation, bounded body size, safe error responses, CSRF protection for browser mutations.
- Encryption and key lifecycle controls for sensitive stored provider payloads.
- Append-only audit evidence for high-risk state changes and controlled replay.
- Dependency and supply-chain checks, vulnerability response and security review before production activation.

Current controls are domain-specific. This design does not claim universal route coverage, penetration-test completion, production key-management certification or regulatory compliance.

## 7. Accessibility, usability and responsive behavior

### Proposed conformance target
Adopt WCAG 2.2 AA as the proposed product accessibility target, subject to product/design authority approval and independent testing. This is a target, not a claim of current compliance.

Requirements:
- All workflows operable with keyboard alone; visible focus and logical focus order.
- Semantic landmarks, headings, labels, accessible names and descriptive error associations.
- Sufficient text/non-text contrast; information not conveyed by color alone.
- Screen-reader announcements for status changes, validation, asynchronous progress and errors.
- Scalable text/reflow without loss of function; responsive desktop, tablet and mobile layouts.
- Touch targets and spacing suitable for mobile interaction.
- Accessible authentication, timeout extension/notification and session recovery.
- Tables, charts and diagrams have text alternatives or equivalent data summaries.
- Reduced-motion support; avoid flashing and unnecessary animation.
- Localization and date/number/currency formatting do not break layout or meaning.

### Evidence required
- Automated accessibility scans are advisory, not sufficient alone.
- Manual keyboard, screen-reader, zoom/reflow and contrast checks.
- Representative role-based journeys and critical forms tested on desktop/tablet/mobile.
- Defects classified by severity with owner and retest evidence.
- UX design review and accessibility sign-off separate from documentation presence.

## 8. Maintainability, testability and operability

- Enforce TypeScript build and typecheck; keep module/service contracts explicit.
- Maintain unit, contract, integration, migration, security, concurrency and failure-recovery tests.
- Test tenant isolation and negative authorization paths, not only happy paths.
- Keep migrations forward-only, checksummed and reproducible; preserve migration ledger integrity.
- Maintain source-controlled operational runbooks, configuration schemas and architecture decisions.
- Use structured logs with safe fields, correlation IDs, service version and operation references.
- Define metrics and traces for latency, errors, saturation, worker queue age, retries, dead letters, DB pool and audit integrity.
- Avoid unbounded cardinality and sensitive labels in metrics.
- Require reviewer and evidence traceability for changes; no orphaned docs/assets.
- Keep API, UI and database maturity aligned; do not mark a capability complete when only one layer exists.

Existing CI workflows run build/typecheck, broad tests and selected PostgreSQL-backed migration/integration checks. CI passing does not establish production observability, load capacity or accessibility compliance.

## 9. Compatibility, portability and deployment constraints

- Support the pinned Node runtime and declared PostgreSQL major versions used by CI/local validation; runtime upgrade requires tested compatibility.
- API and event schema versioning must preserve consumers or provide a migration plan.
- Persisted payload envelopes, migrations and release artifacts require independent compatibility controls.
- Deployment platform, region, TLS termination, HA database, backup storage, secret manager and observability services must be explicitly selected and reviewed.
- Do not provision chargeable cloud resources without explicit authorization.
- Do not create a second deployment while one deployment exists.
- A release candidate artifact or local Docker image is not deployment evidence.
- Scanner integration remains a deployment-dependent use case for POS; do not count it as production functionality before approved POS deployment.

## 10. Capacity and operational observability

Minimum measurement catalogue:
- API requests/sec and route latency percentiles.
- 4xx/5xx, timeout, rate-limit and dependency error rates.
- DB pool size, wait, utilization, query/lock timeouts, connection churn.
- Worker claimed/delivered/retried/dead-lettered/interrupted/lease-lost counts.
- Queue depth/oldest age and processing duration.
- Event delivery lag, duplicate rate and consumer failure.
- Memory, CPU, process restarts, disk and DB storage growth.
- Audit-chain verification and payment reconciliation exceptions.
- Availability and readiness by dependency.

Dashboard and alert thresholds must be derived from approved SLOs and baseline measurements. Do not invent paging thresholds or label an unimplemented dashboard as deployed.

## 11. NFR verification matrix

| ID | Attribute | Acceptance evidence | Current state |
|---|---|---|---|
| NFR-PERF-01 | API latency | Route-level p50/p95/p99 under approved load profile | Proposed; no measured baseline in this task |
| NFR-PERF-02 | DB timeout safety | Startup config validation and controlled timeout tests | Config/code/test assets exist; current run not performed |
| NFR-SCALE-01 | Connection budget | Replica/worker pool calculation with DB limit evidence | Design documented; deployment sizing not established |
| NFR-SCALE-02 | Tenant fairness | Skewed tenant load test and isolation evidence | Proposed; not executed here |
| NFR-AVAIL-01 | Availability SLO | Approved target and monitored measurement window | Pending owner approval |
| NFR-REL-01 | Retry/idempotency | Duplicate, timeout and ambiguous-commit integration tests | Domain-specific implementations; full evidence matrix required |
| NFR-REL-02 | Recovery | Timed failover/restore drill with measured RPO/RTO | Not run/certified |
| NFR-SEC-01 | Tenant isolation | Negative cross-tenant/application tests | Domain-specific tests exist; full route/data estate proof required |
| NFR-SEC-02 | Secret isolation | Adversarial response/log/event redaction tests | Partial domain controls; full coverage open |
| NFR-A11Y-01 | Accessibility | WCAG 2.2 AA automated + manual review evidence | Proposed; not assessed in this task |
| NFR-UX-01 | Responsive usability | Role-based desktop/tablet/mobile test and review | UX design requirements; full high-fidelity assets/review pending |
| NFR-MAINT-01 | Build/test quality | Exact commit CI typecheck/build/test results | CI workflows exist; no test run performed for this document |
| NFR-OBS-01 | Observability | Metrics/logs/traces, dashboards and alert tests | Partial operational instrumentation; unified platform not established |
| NFR-COMP-01 | Compatibility | API/event/payload schema compatibility tests | Component contracts exist; full producer/consumer matrix open |

## 12. Proposed quality gates

Before a functionality can be declared NFR-complete:
1. NFR values approved by relevant owner; assumptions and exclusions recorded.
2. Workload model, data volume, tenant distribution and environment frozen.
3. API/UI/DB/worker contracts aligned and versioned.
4. Security/privacy and accessibility review completed.
5. Automated unit, contract, integration, migration, concurrency and negative tests pass on exact commit.
6. Performance/load/soak/failure tests executed in approved non-production environment.
7. SLO dashboards, alerts and runbooks operational where required.
8. Recovery rehearsal completed for critical durable data paths.
9. Defects, waivers and residual risks accepted by named authority.
10. Evidence package reviewed and linked from functionality tracker.

No NFR gate is passed merely because design documents or test source files exist.

## 13. Proposed acceptance scenarios — not executed

1. At agreed peak load, API p95/p99 meet approved thresholds by route class.
2. 2×/3× ramp load remains stable or rejects predictably without unbounded resource growth.
3. 5× burst drains and returns to baseline without manual restart.
4. Four-hour soak shows no pool leak, unbounded memory growth or latency drift.
5. Large-tenant skew does not starve smaller tenants or breach isolation.
6. DB connection exhaustion returns bounded failures and recovers.
7. DB outage fails closed without memory/file/stale-replica fallback.
8. Failover fences old primary and proves one writer.
9. Restore rehearsal records observed RPO/RTO and validates audit/payment/tenant integrity.
10. Provider timeout/unknown result reconciles before retry.
11. Worker duplicate delivery is idempotent and dead-letter replay is authorized/audited.
12. API and worker pool budgets stay within usable PostgreSQL connections.
13. Unauthorized/cross-tenant requests cannot trigger DB writes or provider calls.
14. Secret and sensitive payload values do not appear in logs, errors, events or audit.
15. Keyboard-only user completes critical journeys.
16. Screen-reader user receives labels, instructions, validation and asynchronous state changes.
17. 200% zoom/reflow retains all critical actions without horizontal loss.
18. Responsive variants work across agreed desktop/tablet/mobile viewport set.
19. API/event schema compatibility tests pass for all supported consumers.
20. Operational alerts detect queue age, dependency failure, DB saturation and audit integrity failure.
21. Exact release candidate is traceable to tested commit and artifact digest.
22. Owner reviews and accepts residual risks and NFR exceptions.

## 14. Decisions and open actions

| ID | Action | Owner | Priority | Status |
|---|---|---|---|---|
| NFR-01 | Approve business availability SLO and support window | Business + Operations | Critical | Pending |
| NFR-02 | Approve/revise p95/p99 candidate thresholds | Product + Architecture | High | Pending |
| NFR-03 | Approve peak workload and tenant/data growth model | Product + Data owners | Critical | Pending |
| NFR-04 | Approve RPO/RTO and database HA failure model | Business + Operations | Critical | Pending |
| NFR-05 | Select and evidence observability/alerting platform | Platform + Operations | High | Pending |
| NFR-06 | Approve WCAG 2.2 AA target and test tooling | Product + UX + Accessibility | High | Pending |
| NFR-07 | Execute representative API/DB load and soak tests | QA + Platform | Critical | Not run |
| NFR-08 | Execute failover/restore and failure-injection drills | Platform + DBA + QA | Critical | Not run |
| NFR-09 | Complete route-wide security and tenant isolation evidence | Security + API owners | Critical | Partial |
| NFR-10 | Complete responsive and assistive-technology UX review | UX + QA | High | Not run |
| NFR-11 | Publish service-specific SLI/SLO and alert catalogue | Operations + Service owners | High | Pending |
| NFR-12 | Freeze NFR acceptance evidence per functionality | QA + Design authority | Critical | Pending |

## 15. Source inventory reviewed

- `eper/docs/postgres-capacity-and-load-testing.md`
- `eper/docs/database-resilience-and-failover.md`
- `eper/scripts/postgres-capacity-api-bench.mjs`
- `eper/scripts/postgres-capacity-db-observer.mjs`
- `eper/tests/postgres-capacity-api-bench.test.mjs`
- `eper/tests/postgres-capacity-db-observer.test.mjs`
- `eper/packages/workflows/workflow-outbox-worker-config.ts`
- `eper/packages/workflows/workflow-outbox-worker.ts`
- `eper/docs/api/api-response-standard.md`
- `.github/workflows/ci.yml`
- `.github/workflows/eper-release-candidate.yml`

## 16. Explicit non-actions and status

No load test, soak test, failover, restore, accessibility assessment, deployment, database migration or cloud resource provisioning was performed for this document. No SLO, RPO/RTO or availability commitment was approved.

**Current decision:** NFR design baseline documented; service-level targets and measured evidence remain pending. Business UAT remains HOLD — NOT AUTHORIZED.
