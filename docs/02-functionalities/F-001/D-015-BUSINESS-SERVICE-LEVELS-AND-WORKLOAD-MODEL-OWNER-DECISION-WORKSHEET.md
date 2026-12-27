# D-015 — Business Service Levels and Workload Model: Owner Decision Worksheet

**Functionality:** F-001 — Workflow Orchestration  
**Level 3 criterion:** L3-11 — Non-functional requirements  
**Accountable roles:** Business Owner / Operations Owner / Product Owner  
**Priority:** P0  
**Status:** PENDING — no service level or workload profile is approved  
**Prepared:** 2026-12-20  
**Boundary:** Level 3 decision preparation only. No production traffic, load testing, deployment, cloud resources or Business UAT are authorized.

## 1. Purpose

Approve the business workload model and measurable service-level contract for F-001: what service is promised, to whom, during which operating windows, under what demand and dependency assumptions, how success is measured, and what happens when a target is at risk or missed.

This is distinct from D-016 (RTO/RPO and accessibility), D-005 (SLA calendars and durable timers), D-010 (report lineage/freshness), D-013 (audit evidence) and D-014 (recovery authority).

## 2. Source-reconciled baseline

The NFR design identifies bounded database pools/timeouts, a loopback-only _bench API capacity probe restricted to GET/HEAD, bounded worker batches/retries/leases/fencing and selected fail-closed behavior. These are implementation controls or test facilities, not production service-level evidence.

The reviewed baseline explicitly has no verified production traffic profile, capacity ceiling, approved availability commitment, SLO dashboard, global rate-limit policy or measured production capacity. Candidate latency and database recovery values in source documents are proposals only.

The observability design distinguishes command acceptance from workflow completion, and infrastructure health from business progression. It requires metric definitions, source coverage, freshness, scope and missing-data disclosure. Diagnostic telemetry is not authoritative audit evidence (D-013).

The load strategy calls for average, peak, burst, recovery and adversarial-but-valid profiles, including tenant skew, timer catch-up, provider degradation, audit contention and dependency failures. Proposed multipliers/durations are not approved demand or completed tests.

## 3. Decisions required

### D15.1 Service catalogue and boundaries
Approve the catalogue and accountable owner for API admission/durable acceptance, workflow execution/progression, task/approval routing, timers/SLA processing, event/outbox delivery, provider integrations/callbacks, reconciliation/recovery, reporting/dashboard freshness, and administration/support. State user groups, criticality, dependencies, operating mode and whether each needs an independent SLI/SLO. Platform uptime alone is insufficient.

**Owner disposition:** TBD.

### D15.2 Availability and support windows
Approve availability commitment and measurement window; supported days/hours/timezone/holiday treatment; planned and emergency maintenance; notice policy; support coverage/escalation window; exclusions and dependency treatment; and any tier/cohort differences. No percentage, hours or exclusion is assumed.

**Owner disposition:** TBD.

### D15.3 Workload profile and demand envelope
Approve a versioned profile recording active tenants/applications and skew; active instances/tasks/approvals; starts/transitions/completions/cancellations; concurrency and burst shape; graph complexity; payload/data growth; timer population and catch-up; webhook/event rates and duplicate/late callbacks; provider latency/throttling/quotas; audit/report/export demand; seasonality and business peaks.

Separate average, sustained peak, burst, recovery and adversarial-but-valid profiles. Record assumptions, confidence, source, owner, approval date and review trigger. Do not replace tenant/application skew with a global average.

**Owner disposition:** TBD.

### D15.4 Latency and completion objectives
For each operation class approve start/end event, eligible population/exclusions, percentile and threshold, measurement window/sample minimum, low-volume/missing-telemetry treatment, and separation of internal processing from provider time. Keep admission, durable acceptance, queue wait, execution, task dispatch, timer firing, event delivery and business completion distinct. Candidate p95/p99 values in source remain unapproved.

**Owner disposition:** TBD.

### D15.5 SLI catalogue and source authority
Each versioned SLI must define stable ID, service/outcome, numerator/denominator, good/bad event, boundary/clock, aggregation/percentile, permitted dimensions, exclusions/late-event correction, authoritative source/coverage, owner and version.

Candidate families: availability, admission and durable-acceptance latency, workflow progression, task dispatch, timer lag, event delivery, provider completion, unresolved reconciliation age and reporting freshness. A metric is not an SLI until its semantics/source are approved.

**Owner disposition:** TBD.

### D15.6 SLO targets and error budgets
For each approved SLI record target, measurement window, error-budget calculation, burn-rate policy, reset/review cadence and consequence of exhaustion. Identify internal engineering vs business vs customer-contract commitment. Define fast/slow burn only after target and source reliability are agreed. Missing/incomplete telemetry is not a good event. No numeric target is approved here.

**Owner disposition:** TBD.

### D15.7 Alerts, severity and routing
Approve alert thresholds/windows, severity, deduplication/suppression, accountable owner, escalation route, acknowledgement expectation, runbook, customer impact and closure condition for: availability/rejection; latency/error-budget burn; queue depth/age; workflow no-progress; task/approval delay; timer lag; outbox/consumer lag; provider degradation; worker lease/fencing; DB pool saturation; unknown outcomes/reconciliation backlog; stale dashboards and telemetry/scope/correlation gaps.

Thresholds must derive from approved objectives and measured baselines; none are invented here.

**Owner disposition:** TBD.

### D15.8 Capacity, fairness and backpressure
Approve tenant/application quotas and fairness, admission/overload behavior, worker/provider concurrency ceilings, queue priority/max age, retry/recovery budgets, noisy-neighbor isolation, reserve for critical/audit work, degraded/read-only behavior and restoration criteria. Capacity must account for the slowest protected dependency, DB connection budget, audit/outbox amplification, timer catch-up and provider quotas. Production limit changes require separate approval.

**Owner disposition:** TBD.

### D15.9 Measurement and evidence governance
Approve measurement environment, instrumentation coverage, clock assumptions, raw evidence retention, dashboard publication and independent review. Evidence must bind workload and SLI/SLO versions, exact source commit/build, environment/topology, test method/duration/data shape/tenant skew, raw results and digest, gaps/exclusions/anomalies, reviewer and disposition.

A local _bench probe, CI pass, configuration constant or proposed plan cannot establish production SLO compliance.

**Owner disposition:** TBD.

### D15.10 Review, change and exception control
Define review cadence and triggers: traffic growth, new tenant cohort/workflow, provider or topology change, repeated budget burn, incident, retention change or revised business hours. Define target-change, temporary exception, exclusion and expiry authority. Preserve historical versions/effective dates; do not rewrite prior results under new definitions.

**Owner disposition:** TBD.

## 4. Owner input worksheet

| Decision field | Owner input | Status |
|---|---|---|
| Service catalogue and accountable owners | TBD | PENDING |
| Operating/support windows and timezone | TBD | PENDING |
| Maintenance and exclusions | TBD | PENDING |
| Workload profile and demand envelope | TBD | PENDING |
| Tenant/application distribution and skew | TBD | PENDING |
| Operation boundaries and latency thresholds | TBD | PENDING |
| SLI definitions, sources and coverage | TBD | PENDING |
| SLO targets and measurement windows | TBD | PENDING |
| Error-budget and burn-rate policy | TBD | PENDING |
| Alert thresholds, severity and routing | TBD | PENDING |
| Admission, fairness and backpressure | TBD | PENDING |
| Capacity evidence environment/review | TBD | PENDING |
| Target-change and exception authority | TBD | PENDING |
| Effective date and next review | TBD | PENDING |

## 5. Signal catalogue for review

| Family | Candidate signal | Required distinction |
|---|---|---|
| API | availability, rejection, ingress-to-response | response is not durable acceptance |
| Durable command | acceptance count/commit latency | accepted is not completed |
| Workflow | progression, no-progress age, terminal outcomes | business wait is not system stall |
| Human work | task dispatch and decision latency | user wait vs dispatch delay |
| Timers/SLA | firing lag, overdue age, at-risk/breach | pinned policy/calendar (D-005) |
| Events | outbox age, delivery, consumer lag | published is not consumed |
| Integrations | provider latency, throttling, outcome | separate external time |
| Recovery | unknown outcomes, reconciliation age | queued replay is not recovery (D-014) |
| Reporting | freshness, completeness, coverage | missing is not zero (D-010) |
| Platform | CPU, memory, connections, saturation | infrastructure is not business health |
| Evidence | audit coverage/verification | telemetry is not audit evidence (D-013) |

## 6. Proposed acceptance scenarios — NOT EXECUTED

1. API success is measured against durable acceptance, not merely HTTP response.
2. Command acceptance remains distinct from delayed workflow progression.
3. Legitimate approver wait is not misclassified as platform failure.
4. Timer lag is measured against pinned due instant/calendar.
5. Published-but-unconsumed events are reported separately.
6. Slow provider time is separated from internal API latency.
7. Tenant burst respects approved backpressure/fairness without scope leakage.
8. Recovery catch-up does not starve new work or overwhelm providers.
9. Low-volume SLI follows approved insufficient-sample treatment.
10. Missing telemetry is disclosed, never counted as good.
11. Metric-definition changes preserve historical version binding.
12. Repeated alerts deduplicate while retaining accountable escalation.
13. Threshold changes are authorized, versioned and effective-dated.
14. API availability cannot mask stalled workflow progression.
15. Ambiguous provider outcome remains unresolved pending reconciliation.
16. Local _bench results are not represented as production capacity.
17. Missing scope/correlation is reported as a data-quality defect.
18. Maintenance exclusions are visible and approved.
19. Workload-profile revision preserves reproducibility of earlier evidence.
20. Error-budget exhaustion invokes only the approved governance action.

## 7. Dependencies and boundaries

- D-005: SLA calendars, timezone, pause/resume, escalation and breach semantics.
- D-010: report ownership, lineage, freshness, publication and access.
- D-013: authoritative audit coverage/custody; telemetry is not a substitute.
- D-014: recovery, retry, reconciliation and compensation authority.
- D-016: recovery objectives by service/data class and accessibility target.
- D-007/D-008/D-011: API, event and event-applicability contracts.
- L3-02: requirement-specific NFR and acceptance-oracle mapping remains open.

## 8. Approval record

| Field | Required record |
|---|---|
| Business Owner | name/role and explicit disposition — PENDING |
| Operations Owner | name/role and explicit disposition — PENDING |
| Product Owner | name/role and explicit disposition — PENDING |
| Outcome | APPROVE / QUALIFIED / REJECT / DEFER — PENDING |
| Service/workload profile version | PENDING |
| SLI/SLO catalogue version | PENDING |
| Effective date | PENDING |
| Evidence/review reference | PENDING |
| Exact reviewed commit | PENDING |
| Conditions/follow-up actions | PENDING |

Creating or committing this worksheet does not imply approval. No owner, service window, workload, SLI/SLO value, alert threshold, exception or contractual commitment is invented.

## 9. Explicit non-actions

No production traffic, load/soak/benchmark/failover/recovery test was run. No production monitoring, dashboard, alert route, on-call rota, support window or SLO was configured. No application, database, worker, API, cloud resource or deployment was changed. No UAT was authorized.
