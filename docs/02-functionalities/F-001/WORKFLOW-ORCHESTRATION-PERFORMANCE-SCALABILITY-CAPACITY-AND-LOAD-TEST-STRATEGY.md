# F-001 — Performance, Scalability, Capacity Engineering and Load-Test Strategy

**Status:** Proposed engineering design and validation strategy  
**Date:** 2026-12-18  
**Scope:** Workflow orchestration lifecycle, graph execution, task/approval routing, SLA timers, events, integrations, audit/evidence and administrative operations.  
**Authority:** This document proposes measurable methods and acceptance gates. It does not set production SLOs, authorize load against live systems, or claim measured capacity.

## 1. Purpose and governing principles

Define how F-001 performance is modelled, measured, capacity-planned and safely validated before release. Performance must be evaluated end-to-end across API admission, durable command acceptance, queueing, workers, workflow state transitions, persistence, timers, external providers, event delivery, audit evidence and user-visible completion.

Principles:
1. **Measure the user/business outcome**, not only HTTP latency or worker throughput.
2. Separate admission, durable acceptance, dispatch, provider acceptance, business completion and reconciliation timestamps.
3. Report latency distributions (p50/p90/p95/p99 and maximum where meaningful), throughput, saturation, queue age, error rates and resource consumption together.
4. Keep tenant and application isolation intact under load; fairness must not become cross-scope data access.
5. Prefer bounded queues, explicit concurrency, backpressure and fail-closed admission over unbounded buffering.
6. Preserve correctness, idempotency, auditability and authorization before optimizing speed.
7. Use representative, versioned workload profiles and reproducible test data.
8. Never infer production capacity from a local microbenchmark or a single happy-path test.
9. No numeric SLO or capacity commitment becomes binding until service owners and business owners approve the workload, environment, target and error budget.

## 2. System boundary and critical paths

Performance scope includes:
- API/request authentication, authorization, scope resolution and rate limiting.
- Command validation, idempotency lookup and durable acceptance.
- Workflow/graph definition resolution, version pinning and expression evaluation.
- State transition, optimistic concurrency, persistence and outbox writes.
- Queue publication, scheduling, worker leasing/fencing and retry.
- Human task creation, inbox filtering, assignment, approval and completion.
- Durable timers, business calendars, SLA warning/escalation and timer recovery.
- Provider connector calls, webhook ingress, callback processing and reconciliation.
- Audit events, evidence manifests, search/report projections and exports.
- Tenant/application administration, bulk operations and operational dashboards.

For every path, record timestamps at ingress, authorization complete, durable commit, queue enqueue, worker start, external request/response, state commit, event publish, projection update and business terminal state. Use trace/correlation/causation identifiers consistently without placing secrets or sensitive payloads in telemetry.

## 3. Workload model and demand drivers

A workload model must describe, at minimum:
- Active tenants and applications; tenant/application size distribution and skew.
- Concurrent workflow instances, active tasks, approvals and subprocess depth.
- Starts per second/minute, transitions per second, completion rate and burst shape.
- Graph shape: nodes per instance, conditional fan-out, parallel branches, joins, loops and subprocesses.
- Expression complexity: AST node count/depth, function calls, data size and evaluation budget.
- Timer population: active timers, due-time clustering, business-calendar calculations and catch-up after outage.
- Event load: inbound webhook rate, callback duplicates/late arrivals, outbox publication and consumer lag.
- Provider profile: latency distribution, throttling, failure rate, timeout behavior and concurrency quota.
- Audit/evidence volume, retention, query patterns and report/export size.
- Read/write mix, hot keys, large tenants, large applications and administrative bulk actions.
- Daily/weekly seasonality, planned business peaks, month-end and campaign/event-driven bursts.

Maintain separate **average**, **peak**, **burst**, **recovery** and **adversarial-but-valid** profiles. Record assumptions and confidence; do not hide skew behind a single global average.

### 3.1 Workload profile catalogue

| Profile | Purpose | Shape | Required observations |
|---|---|---|---|
| Baseline | Normal operating behavior | Stable representative mix | Latency, throughput, resource use, queue age |
| Peak sustained | Expected busy period | Elevated steady rate over an agreed duration | Saturation, tail latency, error budget consumption |
| Burst | Sudden arrival spike | Short high-rate ramp/step | Admission, backpressure, queue growth and recovery |
| Soak | Long-running stability | Moderate sustained load over hours | Leaks, drift, timer accuracy, backlog trend |
| Scale-up | Capacity response | Gradual concurrency/demand increase | Scaling delay, warm-up, rebalance and stability |
| Scale-down | Resource efficiency | Controlled demand reduction | Safe drain, lease completion, no work loss |
| Recovery | Outage backlog | Accumulated timers/events/commands released safely | Catch-up rate, fairness, no retry storm |
| Tenant skew | Noisy-neighbor protection | One or few tenants dominate arrivals | Per-scope latency, quotas, fairness and isolation |
| Dependency degradation | Provider/database/queue slowdown | Latency/failure injection in non-production | Bulkheads, circuit breakers, bounded queues |
| Large-object | Large but valid payloads/reports | Upper-bound schema-valid data | Memory, CPU, serialization and limits |

Numerical arrival rates, durations, tenant counts and data sizes are inputs to be approved and populated in a controlled workload profile; this document does not invent production targets.

## 4. Capacity model

### 4.1 Arrival rate and concurrency

For each operation class, define arrival rate (λ), mean service time (W), in-flight concurrency (L), completion throughput (X), and queue wait. Use Little's Law (L = λ × W) only where the system is stable and measurements share the same boundary. Do not use it to justify unbounded concurrency or to conceal queue growth.

Model separately:
- command/API admission;
- workflow transition and expression execution;
- human task/approval operations;
- timer scheduling and due-timer firing;
- event/outbox publication and consumption;
- provider actions and callbacks;
- audit writes and read/report workloads.

### 4.2 Worker and queue capacity

For each queue, define owner, message class, scope key, priority policy, max in-flight work, lease duration, visibility/renewal policy, retry budget, dead-letter/quarantine policy, maximum age and drain behavior. Set worker concurrency from measured service-time distributions and downstream capacity, not CPU count alone.

Capacity calculation must account for:
- worker count × safe concurrency per worker;
- CPU/memory/connection-pool ceilings;
- database transaction duration and lock contention;
- queue partition/shard distribution and hot partitions;
- external provider quotas and per-tenant fairness;
- timer due-time clustering and recovery backlog;
- audit/outbox write amplification;
- safety reserve for retries, failover and rolling maintenance.

Never increase worker concurrency beyond the slowest protected dependency's safe capacity. Backlog growth is a saturation signal, not evidence of healthy throughput.

### 4.3 Persistence and storage

Measure query plans, index selectivity, transaction size, lock waits, deadlocks, connection-pool wait, WAL/log growth, storage IOPS/latency, cache hit ratio, vacuum/compaction effects, retention and backup/restore impact. Test realistic tenant/application cardinality and hot-key skew. Do not add indexes, change schemas, partition tables or tune production settings under this strategy without a separately reviewed change and approval.

### 4.4 Timer and recovery capacity

Model both normal timer firing and catch-up after downtime. Use deterministic due-time fixtures and business-calendar edge cases. Define a bounded catch-up rate, priority between fresh and overdue work, fairness across tenants, duplicate suppression, lease fencing and observable timer lag. Recovery must not starve new work or flood downstream providers.

## 5. Performance budgets and SLI/SLO governance

Candidate service indicators:
- admission latency and rejection rate;
- durable command-acceptance latency;
- queue wait and oldest-message age by queue and scope;
- workflow transition and task/approval completion latency;
- timer lateness (actual fire time minus due time);
- provider action latency and reconciled outcome latency;
- event/outbox publication lag and consumer lag;
- audit write latency and evidence projection freshness;
- availability, correctness failures, duplicate effects and lost-work count;
- resource saturation, connection-pool wait and cost per completed business outcome.

For every indicator specify numerator/denominator, start/end boundary, aggregation window, scope, exclusions, data source, missing-data behavior and owner. Percentiles must be computed from suitable histograms or raw observations; do not average percentiles. Distinguish user-visible latency from internal stage latency.

SLO values, measurement windows, burn-rate thresholds and error budgets are **owner decisions**. Until approved, dashboards show measured values and explicitly label target as “not set”; they must not display fabricated green status.

## 6. Admission control, backpressure and overload behavior

- Enforce request/body limits and per-tenant/application quotas at trusted scope boundaries.
- Use bounded queues and bounded in-memory buffers.
- Apply queue-aware admission and explicit retry-after/rejection semantics.
- Shed optional/reporting/bulk work before correctness-critical lifecycle, audit or security work, according to an approved priority policy.
- Use per-tenant concurrency caps and fair scheduling; prevent one tenant from consuming all worker slots.
- Apply circuit breakers, timeouts, bulkheads and provider-specific rate limits.
- Avoid retry amplification: bounded attempts, exponential backoff with jitter, retry budgets and idempotency.
- Do not silently drop accepted durable commands. If admission cannot be durably committed, return an explicit failure.
- When a dependency is degraded, preserve the known state and expose delayed/pending status rather than claiming completion.
- Define safe drain and shutdown behavior; stop admitting new work before terminating workers, then finish or safely release leases.

## 7. Multi-tenant fairness and noisy-neighbor protection

Measure every material SLI by tenant and application where authorized. Define weighted/fair scheduling, per-scope quotas, concurrency ceilings, rate limits and burst allowances. The policy must specify whether limits are hard or soft, who may override them, audit requirements and behavior when a tenant exceeds its allocation.

Global averages must not conceal a badly degraded tenant. Conversely, per-tenant telemetry must not expose another tenant's identifiers or data. Administrative cross-scope reports require explicit privilege and aggregation/privacy rules.

## 8. Load, stress, soak and resilience test strategy

### 8.1 Test layers

1. **Microbenchmarks:** isolated expression evaluation, graph routing, serialization and pure functions. Useful for regression detection, not capacity claims.
2. **Component load tests:** queue consumers, timer scheduler, task queries, outbox publisher, audit writes and provider adapters against controlled dependencies.
3. **Integrated load tests:** representative end-to-end journeys across API, persistence, queue, worker, timer, event and audit boundaries.
4. **Stress tests:** increase demand until a documented limit is reached; verify graceful degradation and recovery.
5. **Soak tests:** sustained representative load to reveal leaks, drift, queue creep and timer inaccuracies.
6. **Spike tests:** abrupt burst and rapid return to baseline.
7. **Failover/recovery tests:** worker loss, queue interruption, database failover simulation, provider outage and delayed callbacks in an isolated environment.
8. **Fairness tests:** mixed tenants, skew, noisy-neighbor and quota boundary behavior.
9. **Capacity/rebalance tests:** controlled scale-up/down, shard/partition rebalance and drain.
10. **Security under load:** ensure authz, isolation, signature validation, replay protection and audit guarantees remain intact under pressure.

### 8.2 Representative end-to-end journeys

- Start workflow → validate input → resolve immutable definition version → persist command → enqueue → execute deterministic graph → create task → approve → complete → publish event → update audit/evidence.
- Start workflow with parallel branches → join under success, timeout, cancellation and partial failure.
- Due SLA timer → warning/escalation → task reassignment/notification → audit record.
- Inbound webhook → verify signature/timestamp/replay → deduplicate → route using trusted registration → enqueue workflow command.
- Outbound provider action → persist intent → dispatch under quota → handle timeout/unknown outcome → reconcile before any replay.
- Tenant/application admin bulk operation → bounded batch → partial progress and resumability.
- Recovery from accumulated due timers/outbox records → controlled catch-up with tenant fairness and no retry storm.

## 9. Correctness invariants under load

Performance tests must assert:
- no duplicate business effect from duplicate command/event delivery;
- idempotency key is bound to stable request/payload identity;
- no lost durable command after successful acceptance;
- optimistic concurrency and worker fencing prevent stale writers;
- tenant/application isolation is maintained on reads, writes, queues, caches and reports;
- authorization is checked at action time, not only at enqueue;
- unknown provider outcome is reconciled before replay;
- timers do not fire early due to clock skew and overdue timers are not silently lost;
- audit/outbox durability matches the committed business transition;
- cancellation, suspension, compensation and retry remain bounded and deterministic;
- accepted work reaches a terminal or explicitly quarantined/exception state with traceable reason.

A faster system that violates any invariant fails.

## 10. Observability and diagnostic requirements

Every test run emits a manifest containing code commit, configuration digest, workload profile version, environment, dataset seed, test harness version, start/end timestamps, load-generator topology, dependency profile and operator. Capture:
- request rate, completion rate, in-flight work, latency histograms and errors;
- queue depth, enqueue/dequeue rate, oldest age, retries and dead letters;
- worker utilization, lease expiry, fencing conflicts, CPU, memory and event-loop delay;
- database query/transaction latency, locks, pool wait, I/O and storage growth;
- timer lag and due-timer backlog;
- provider rate-limit responses, latency, timeout, circuit state and reconciliation backlog;
- outbox age, event delivery lag, audit write failures and evidence projection freshness;
- per-tenant/application fairness and throttling;
- load-generator saturation so the harness is not mistaken for the system bottleneck.

Logs and traces must be structured, correlated and privacy-safe. Avoid high-cardinality labels containing raw tenant/user/resource identifiers; use approved scoped aggregation or controlled diagnostic sampling.

## 11. Test environment and safety controls

- Run only in isolated local or explicitly approved non-production environments with synthetic or sanitized data.
- Never direct stress, spike, soak, chaos or recovery tests at production or an external provider without a separate explicit authorization and provider agreement.
- Use mock/sandbox providers, deterministic fault injection and bounded test credentials.
- Predeclare test owner, window, environment, resource ceiling, abort thresholds, cleanup and evidence location.
- Abort on unexpected external traffic, uncontrolled resource growth, data leakage, queue runaway, persistent correctness failure or impact to shared environments.
- No chargeable cloud provisioning is authorized by this document. Local existing test infrastructure may be used only within its existing approved limits.
- No second deployment is authorized.
- No schema, index, partition, pool, worker or runtime configuration change is implied.

## 12. Proposed acceptance scenarios

The following 40 scenarios are **proposed acceptance criteria**, not executed tests. Populate approved workload rates, durations and thresholds before execution.

| ID | Scenario | Expected result |
|---|---|---|
| PERF-001 | Baseline representative workflow mix | Stage and end-to-end latency, throughput and resource profile recorded |
| PERF-002 | Sustained peak profile | Approved latency/error/resource budgets met without growing backlog |
| PERF-003 | Burst arrival profile | Bounded queues and explicit admission/backpressure; no lost accepted work |
| PERF-004 | Long-duration soak | No unbounded memory, connection, timer or queue growth |
| PERF-005 | Gradual scale-up | Throughput increases predictably; no correctness regression |
| PERF-006 | Controlled scale-down | Workers drain safely; in-flight work is completed or safely released |
| PERF-007 | Maximum supported graph complexity | Explicit complexity limit enforced; bounded execution cost |
| PERF-008 | Parallel fan-out and join | Bounded concurrency; deterministic join and cancellation semantics |
| PERF-009 | Loop and subprocess workload | Loop bounds and pinned subprocess versions remain enforced |
| PERF-010 | Expression complexity boundary | AST depth/node/function/time budgets enforced |
| PERF-011 | Large valid process input | Request limits enforced; memory and latency remain within approved budget |
| PERF-012 | High task-inbox read load | Correct pagination, scope filtering and bounded query cost |
| PERF-013 | Approval completion under contention | No lost update; concurrency conflicts handled deterministically |
| PERF-014 | Timer due-time burst | Timer lag measured; bounded catch-up and no early firing |
| PERF-015 | Timer backlog recovery | Fair catch-up without starving new lifecycle work |
| PERF-016 | Business-calendar calculation load | Calendar/DST correctness retained under concurrent calculation |
| PERF-017 | Outbox publication backlog | Delivery lag bounded and recoverable; no committed event loss |
| PERF-018 | Duplicate event delivery | Idempotent consumer behavior; no duplicate business effect |
| PERF-019 | Delayed/out-of-order callbacks | Correct correlation and reconciliation; no premature completion |
| PERF-020 | Provider throttling | Rate limits respected; bounded backoff and no retry storm |
| PERF-021 | Provider timeout/unknown outcome | Reconciliation before replay; no blind retry |
| PERF-022 | Provider outage | Circuit breaker/bulkhead isolates dependency failure |
| PERF-023 | Database latency degradation | Pool and queue bounds respected; explicit delayed/failure state |
| PERF-024 | Database connection exhaustion | Graceful rejection/defer behavior; no unbounded waiting |
| PERF-025 | Queue partition skew | Hot partition detected; fairness and backlog alerts operate |
| PERF-026 | Worker crash during lease | Fencing prevents stale completion; safe redelivery |
| PERF-027 | Worker restart/rebalance | No lost accepted command; idempotent recovery |
| PERF-028 | Tenant noisy-neighbor profile | Per-tenant caps/fair scheduling protect other tenants |
| PERF-029 | Application-level fairness | Application boundary enforced independently within tenant |
| PERF-030 | Mixed priority workload | Approved priority policy prevents starvation |
| PERF-031 | Bulk administration operation | Bounded batches, resumability and audit evidence maintained |
| PERF-032 | Audit/evidence write load | Required evidence durability retained; lag/failure visible |
| PERF-033 | Reporting/export workload | Heavy reads isolated from critical lifecycle capacity |
| PERF-034 | Telemetry backend degradation | Core workflow remains safe; telemetry loss is detectable |
| PERF-035 | Load-generator saturation | Harness bottleneck identified; run invalidated if generator is saturated |
| PERF-036 | Rolling maintenance/drain | No work loss or duplicate side effects during controlled drain |
| PERF-037 | Recovery after extended interruption | Backlog catch-up bounded, fair and observable |
| PERF-038 | Security checks under peak load | Authorization, isolation, signature and replay controls remain effective |
| PERF-039 | Capacity boundary/overload | System rejects/degrades explicitly before correctness or isolation fails |
| PERF-040 | Reproducibility and evidence manifest | Run can be reproduced from commit, config, workload and environment manifest |

## 13. Reporting and release gate

A load-test report must include:
- executive result: pass/fail/invalidated and tested scope;
- exact commit and build artifact;
- workload profile and assumptions;
- environment and dependency topology;
- test window, generator configuration and saturation evidence;
- latency distributions, throughput, errors and queue/backlog curves;
- resource utilization, database and provider constraints;
- tenant/application fairness;
- correctness invariant results and defects;
- deviations, exclusions, residual risks and rerun references;
- owner sign-off and any approved SLO/capacity decisions.

Release readiness requires all critical correctness invariants to pass, approved SLOs to be met for the agreed workload, recovery and overload behavior to be acceptable, tenant/application isolation to remain intact, and material bottlenecks to have owned remediation. Missing thresholds, unrepresentative workloads, invalid load generators, unapproved environments or absent evidence produce **NOT DEMONSTRATED**, not PASS.

## 14. Open decisions and ownership

| Decision | Required owner | Current status |
|---|---|---|
| Supported tenant/application and active-instance envelope | Product + architecture | OPEN |
| Baseline/peak/burst/recovery workload rates and mix | Product + operations | OPEN |
| User-visible and internal latency SLOs | Service owners + business owner | OPEN |
| Queue age, timer lag and recovery objectives | Workflow operations | OPEN |
| Per-tenant/application quotas and fairness policy | Architecture + product/security | OPEN |
| Worker concurrency and database connection budgets | Engineering + DBA/platform | OPEN |
| Provider quotas and test/sandbox agreements | Integration owner | OPEN |
| Retention, audit and reporting load assumptions | Data/security/compliance owners | OPEN |
| Approved non-production test environment and resource ceiling | Environment owner | OPEN |
| Abort thresholds, test window and sign-off | Test lead + environment owner | OPEN |

## 15. Explicit non-actions and status

- Design and test strategy only; no benchmark or load test has been executed.
- No measured throughput, latency, capacity, SLO compliance or production readiness is claimed.
- No runtime code, schema, migration, index, database, queue, worker, provider, credential, network, deployment or cloud resource was changed.
- No chargeable AWS resources or second deployment are authorized.
- F-001 implementation estimate is not changed by this documentation artifact.
- Business UAT remains **HOLD — NOT AUTHORIZED**.

## 16. Traceability

Control catalogue rows WF-437–WF-476 map the proposed performance/capacity scenarios to measurable outcomes and evidence requirements. They remain PROPOSED until translated into approved, executable tests and run against an authorized environment.
