# F-001 — NFR and Operational Service-Level Design Review

**Review date:** 20-Dec-2026  
**Criterion:** L3-11 — Non-functional requirements and operational design  
**Review type:** Source-reconciled cross-artifact design review  
**Disposition:** READY FOR REVIEW — BUSINESS / PRODUCT / OPERATIONS / ARCHITECTURE OWNER REVIEW REQUIRED  
**Authority boundary:** Candidate values below are not approved service commitments, measured performance, recovery guarantees or release gates.

## 1. Sources inspected

- `NON-FUNCTIONAL-REQUIREMENTS-QUALITY-ATTRIBUTES-DESIGN.md`
- `WORKFLOW-ORCHESTRATION-PERFORMANCE-SCALABILITY-CAPACITY-AND-LOAD-TEST-STRATEGY.md`
- `WORKFLOW-ORCHESTRATION-DISASTER-RECOVERY-HA-FAULT-TOLERANCE-BACKUP-AND-RESTORE.md`
- `WORKFLOW-ORCHESTRATION-OBSERVABILITY-DASHBOARDS-ALERTING-AND-SERVICE-LEVEL-REPORTING.md`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`
- `LEVEL-3-DESIGN-GAP-AND-EVIDENCE-TRACKER.csv`

## 2. Executive assessment

The F-001 NFR package covers performance, scalability, availability, resilience, observability, accessibility, capacity, disaster recovery and restoration. The design appropriately distinguishes:
- candidate targets from approved SLOs;
- local benchmark results from representative capacity;
- command acceptance from business completion;
- infrastructure health from workflow/business progress;
- RTO/RPO proposals from measured recovery outcomes;
- telemetry absence from zero/healthy;
- proposed acceptance scenarios from executed evidence.

The core measurement and safety framework is implementation-oriented. However, no approved production workload profile, business availability/support commitment, SLI/SLO/error-budget target, capacity ceiling, alert threshold, RTO/RPO by data class, HA mode or recovery rehearsal is established by this source review. The design documents explicitly disclaim measured capacity and operational guarantees.

## 3. Performance and latency

The NFR baseline proposes route/operation-class p50, p95, p99 and maximum latency, throughput, concurrency, error/timeout/rejection rates, database pool/query/lock measures, provider latency and tenant-specific fairness.

The NFR document contains candidate ordinary tenant-scoped API read/write thresholds of p95 under 300 ms and p99 under 1 second at agreed peak load, excluding external provider calls. These are expressly **not approved or measured**. They must not be copied into a contractual SLO or CI release gate without workload, environment, measurement boundary and owner approval.

The dedicated capacity strategy correctly requires end-to-end stage measurements across API admission, durable command acceptance, queueing, worker execution, workflow transitions, persistence, timers, providers, event delivery, audit and user-visible completion. It cautions against averaging percentiles or inferring capacity from local microbenchmarks.

A loopback-only GET/HEAD API capacity probe and a PostgreSQL capacity/load plan are source-present. The API probe is restricted to loopback targets, a `_bench` database and bounded concurrency/duration; it is not production benchmarking or write-load evidence.

Open:
- Approved workload mix, arrival rates, peak and growth assumptions.
- Route and operation-class latency budgets and measurement boundaries.
- External-provider latency separation and provider quotas.
- Representative tenant/application cardinality and skew.
- Agreed baseline, peak, burst, soak, stress and recovery profiles.
- Test environment, resource ceilings, abort criteria, cleanup and evidence owner.

## 4. Scalability and capacity

The capacity design uses arrival rate, service time, in-flight concurrency, completion throughput and queue wait; Little's Law is only applicable when the measured system is stable and boundaries align. It calls for bounded queues, worker concurrency, batches, payloads, pagination, per-tenant fairness, backpressure and explicit overload behavior.

Required measurement domains include database query plans/index selectivity, transaction and lock duration, pool wait, WAL/storage growth, I/O, retention/backup impact, hot-key skew, worker leases, timers, queue age, provider throttling and audit contention.

No production workload numbers, tenant growth assumptions, connection budgets, worker concurrency limits, throughput ceiling or capacity forecast is approved by this review. Candidate 5× burst and four-hour soak scenarios in the NFR package are test-plan inputs, not observed operating capacity or owner-approved contractual targets.

## 5. Availability, reliability and resilience

The design separates availability SLIs for command ingress, durable acceptance, workflow processing, provider action and business progression. A command endpoint can be available while downstream work is stalled; those indicators must not be collapsed into one health percentage.

The observability package defines explicit eligible populations, good/bad event definitions, exclusions, measurement windows, scope, source and missing-data behavior. It requires dashboards to expose freshness, coverage, partial data and environment/tenant/application filters. Missing telemetry must not be rendered as zero or green.

No overall availability percentage, support window, maintenance exclusion, SLO measurement window, error budget, paging threshold or service ownership/on-call roster is approved. Alert severity labels in design are not an approved paging matrix.

## 6. Disaster recovery, backup and restoration

The DR design identifies consistency groups and staged recovery: declare/authorize, contain and establish a trusted base, restore consistency groups, reconcile asynchronous work, resume service progressively, verify and close. It requires isolated restore targets, provenance/integrity checks, key availability, preservation of audit evidence, explicit reconciliation of asynchronous work and measured RTO/RPO.

RTO/RPO are **TBD — OWNER APPROVAL REQUIRED** by data/service class and failure mode. The NFR document mentions candidate database values (RPO 0 for acknowledged financial/audit transactions and RTO 15 minutes) but expressly makes them subject to business/operations approval, HA mode and timed rehearsal. They are not current guarantees and must not be generalized to all services or data.

No HA/standby/promotion capability, backup schedule, restore rehearsal, failover exercise or measured RTO/RPO is established by this documentation review. No destructive or live recovery action is authorized.

## 7. Observability and operational operations

The observability design provides a useful metric and dashboard taxonomy:
- command acceptance/rejection and latency;
- workflow state progression, tasks, approvals and timers;
- exception classification, retries and exhausted budgets;
- unresolved external outcomes and reconciliation age;
- outbox/consumer lag, dead letters and lease/fencing behavior;
- provider latency/errors and dependency saturation;
- audit/evidence coverage and telemetry pipeline health;
- per-tenant/application workload and capacity.

It correctly requires role-scoped dashboards, freshness and coverage labels, source lineage, safe aggregation, redaction, versioned runbooks and action-time authorization for operational mutations. Alerts must not automatically retry, reassign, cancel, approve or compensate business work.

Open: metric/source ownership, service roster, approved SLI/SLO/error-budget policy, alert severity/paging/escalation, legitimate no-progress thresholds, telemetry retention/sampling, dashboard audience/cross-scope authority, runbook approval, notification tooling and capacity baselines.

## 8. Accessibility and usability boundary

The NFR document proposes WCAG 2.2 AA as a product accessibility target, subject to Product/Design Authority approval and independent testing. It is not a current compliance claim. Approval and verification method are captured under D-016; detailed screen/role journey, responsive design and visual/accessibility evidence remain part of L3-12–L3-14.

## 9. Cross-artifact findings

| Domain | Source/design coverage | Remaining closure |
|---|---|---|
| Performance | Percentiles, throughput, stage boundaries and safe local probe | Approved workload, target values and measured representative benchmark |
| Scalability | Queue/worker/DB/tenant fairness and overload model | Real workload inputs, concurrency budgets and capacity evidence |
| Availability | User/business outcome SLIs and SLO governance | Approved availability target, window, exclusions and support hours |
| Resilience | Bounded retry, backpressure, dependency isolation and failure scenarios | Service-specific policy and verified failure behavior |
| Observability | Metric taxonomy, dashboard states, freshness, alert/runbook principles | Owners, tools, thresholds, routes and operational evidence |
| DR/backup | Consistency groups and phased restore/failover procedure | Data-class RTO/RPO, HA/backup architecture, rehearsal and measured results |
| Accessibility | Proposed WCAG 2.2 AA target | Formal target approval, tooling and independent assessment |
| Release gate | Exact-commit tests, approved SLOs and evidence requirements | Approved measurable gates and authorized environment |

## 10. Owner decisions

| Decision | Register ID | Status | Required evidence |
|---|---|---|---|
| Business service levels and workload model | D-015 | PENDING | Approved availability/support windows, workload, latency, SLI/SLO, alert thresholds and measurement method |
| Resilience and accessibility targets | D-016 | PENDING | RTO/RPO by service/data class, HA/failure model and approved accessibility target/tooling |
| SLA/calendar/timer policy | D-005 | PENDING | Business calendar, timezone, pause/breach/escalation policy |
| Service/API/event ownership and measurement sources | D-007 / D-008 / D-011 | PENDING | Approved route/event/consumer ownership and telemetry source mapping |
| Recovery and compensation authority | D-014 | PENDING | Authorized recovery, restore, replay and compensation matrix |
| Independent review and exact-scope sign-off | D-020 | PENDING | Independent review findings and Design Authority disposition |

## 11. Verification plan (not executed)

When separately authorized, use the existing local/integration test bed and approved isolated benchmark/restore environment:
1. Validate benchmark safety guards and reproducibility; capture exact commit, environment, workload, resource ceilings and raw results.
2. Run representative baseline/peak and approved burst profiles; report p50/p95/p99, throughput, errors, saturation, queue age and tenant fairness by operation class.
3. Run sustained soak and controlled degradation/failure tests; verify bounded queues, backpressure, recovery and no correctness/isolation regression.
4. Verify database pool, lock, WAL/storage, audit and outbox behavior under realistic tenant skew and concurrency.
5. Validate SLI denominators, missing/late telemetry, freshness, coverage and dashboard/report states.
6. Execute authorized backup/restore/failover rehearsal in an isolated target; measure actual RPO/RTO by consistency group and verify payment/audit/tenant integrity.
7. Verify alert-to-runbook ownership and escalation only after thresholds and recipients are approved.
8. Conduct independent accessibility assessment against the approved target.

No benchmark, load/soak/failure test, failover, restore, accessibility assessment, deployment or cloud resource provisioning was performed in this review.

## 12. Review disposition and non-actions

L3-11 remains **READY FOR REVIEW**. The NFR and operational design coverage is substantial, but D-015 and D-016 remain PENDING and block approval of measurable service levels, workload assumptions, recovery objectives and accessibility target. Candidate p95/p99 and database RPO/RTO values remain proposals only. No production performance, capacity, availability, HA, backup, restore, accessibility compliance or SLO achievement is claimed.

Documentation-only review. No production or live database was accessed; no load was generated; no benchmark, backup, restore, failover, monitoring configuration, alert route, deployment or cloud resource was executed or provisioned. Business UAT remains **HOLD — NOT AUTHORIZED**.
