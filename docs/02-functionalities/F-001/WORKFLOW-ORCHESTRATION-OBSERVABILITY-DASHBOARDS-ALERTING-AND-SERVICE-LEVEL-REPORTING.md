# Workflow observability, operational dashboards, monitoring, alerting and service-level reporting

**Functionality:** F-001 — Workflow Orchestration, Business Process Lifecycle, Approvals, SLA Management and Exception Handling  
**Status:** Proposed operational design contract — owner ratification and implementation evidence pending  
**Date:** 18-Dec-2026

## 1. Purpose and non-negotiable principles

This supplement defines how workflow health, execution progress, business outcomes and operational risk are measured and presented to business users, service owners, support teams and auditors.

Observability must answer four distinct questions:
1. **Is the platform healthy?** Availability, saturation, dependency health and processing capacity.
2. **Are workflows progressing?** Queue age, active/stuck instances, task wait, timer lag, retries and reconciliation.
3. **Are business outcomes healthy?** Completion, rejection, abandonment, SLA attainment, exception and approval cycle metrics.
4. **Can a reported state be trusted?** Data freshness, source coverage, scope, lineage, completeness and evidence integrity.

A green infrastructure dashboard does not prove business-process success. A completed command receipt does not prove the downstream workflow or provider action completed. A missing metric is not zero. A dashboard/report must disclose freshness and coverage and must never turn unknown or incomplete data into a healthy result.

## 2. Telemetry model and event sources

The observability contract consumes structured, versioned signals from workflow commands, instance transitions, task lifecycle, approvals, SLA/timer services, exceptions/reconciliation, compensation, outbox delivery, workers, provider adapters and administrative operations.

Required signal classes:

- **Metrics:** counters, gauges and histograms for rates, current state, queue age, duration distributions, retries, failures, saturation and SLO consumption.
- **Traces:** correlated spans across command acceptance, orchestration, task/approval dispatch, timer scheduling, provider interaction, outbox delivery and reconciliation.
- **Structured logs:** bounded diagnostic events with stable error codes, severity, actor/service identity and correlation references; no unrestricted process payloads.
- **Business events:** durable lifecycle transitions used for business reporting, distinct from best-effort diagnostic telemetry.
- **Audit evidence:** authoritative attributable records governed by the F-001 audit/evidence contract. Telemetry is not a substitute for immutable audit evidence.

Every signal envelope should carry schema version, event/observation time, ingestion time, source component, environment, service/version, tenant/application scope where authorized, workflow definition ID/version/digest, instance/task/command/event correlation IDs as appropriate, outcome and stable error classification. Missing scope or correlation must be visible as a quality defect rather than silently filled with guessed values.

## 3. Metric definitions and measurement rules

Metric definitions must be centrally catalogued with owner, description, unit, type, allowed dimensions, aggregation, source, freshness expectation and version. Avoid ambiguous names such as "success" without defining the denominator and terminal states.

Recommended metric families:

| Family | Example measures | Measurement guardrail |
|---|---|---|
| Command ingress | accepted/rejected commands, idempotent duplicates, conflict rate | Acceptance is not completion |
| Instance lifecycle | starts, active, completed, cancelled, failed, suspended | State transitions deduplicated by durable identity |
| Progress | oldest active age, no-progress age, node/task wait, queue age | State age is not automatically a fault |
| Tasks/approvals | pending count, assignment delay, decision duration, quorum wait | Distinguish business wait from system processing |
| SLA | at-risk, breached, paused, remaining business time | Use pinned policy/calendar and explicit timezone |
| Timers | due count, firing lag, duplicate delivery, overdue timer age | One logical timer despite redelivery |
| Exceptions | classified failures, retry attempts, exhausted budgets, quarantine | Unknown provider outcome is separate category |
| Recovery | reconciliation age, unresolved outcomes, replay/compensation status | Never count queued replay as recovered |
| Events/outbox | pending age, delivery attempts, consumer lag, dead letters | Published is not consumer-acknowledged |
| Workers/dependencies | utilization, concurrency, lease expiry, provider latency/errors | Include dependency and worker identity |
| Data quality | missing correlation/scope, late events, duplicates, invalid schemas | Defects are not silently dropped |
| Platform saturation | CPU/memory/thread/connection/queue capacity | Alert thresholds require measured baselines |

Latency measures should use histograms/quantiles with defined start/end events and clock source. Publish p50/p90/p95/p99 only when sample volume and aggregation method support them. Do not average percentiles or combine incompatible populations. Count rates use explicit time windows and denominator definitions.

## 4. SLI/SLO and error-budget governance

Service-level indicators (SLIs) should be selected for user-visible and business-critical outcomes, not only infrastructure uptime. Candidate SLIs include:

- command endpoint availability and bounded acceptance latency;
- durable command receipt latency;
- time from eligible event to workflow transition;
- timer firing delay relative to due instant;
- task/approval dispatch delay;
- outbox delivery and consumer acknowledgement delay;
- workflow progress freshness;
- successful reconciliation within an approved recovery window.

Each SLI needs an explicit eligible population, good-event definition, bad-event definition, exclusion policy, measurement window, source and owner. SLO targets and error-budget policy are owner decisions; no numeric target is approved by this document. A service may meet command availability while business workflows are stalled, so command, processing and business progression SLIs must remain separate.

SLOs must specify maintenance handling, dependency failures, tenant/application segmentation, low-volume treatment, missing telemetry behavior and late-arriving event correction. Error-budget burn alerts should distinguish fast-burn and slow-burn conditions and link to an operational playbook. Do not declare compliance with an SLO until the measurement source and coverage are validated.

## 5. Dashboards and role-based views

### 5.1 Executive/business operations
Show starts, completions, pending work, cycle-time distribution, SLA attainment/breaches, exception exposure, unresolved external outcomes and trend versus a defined comparison period. Include definitions, data freshness, scope and exclusions. Do not imply causation from correlation.

### 5.2 Workflow/process owner
Show version adoption, instance state distribution, node bottlenecks, task and approval queues, aging cohorts, SLA clocks, rejection/withdrawal, exception classes and migration state. Allow drill-down only within authorized tenant/application scope.

### 5.3 Platform operations
Show command and event throughput, worker health, queue depth/age, timer lag, outbox/consumer lag, dependency latency/errors, lease expiry/fencing conflicts, database connection saturation and capacity. Include deployment/version markers and dependency status.

### 5.4 Support and recovery
Show unresolved exceptions, unknown external outcomes, oldest reconciliation age, retry budget, dead-letter/quarantine, failed compensation and operator actions. Expose safe identifiers and evidence links; sensitive payloads require separate permission and redaction.

### 5.5 Audit/compliance
Show event coverage, missing/late signals, source lineage, evidence verification, export status and retention/hold metadata. Diagnostic telemetry must be clearly labeled as non-authoritative unless independently bound to the audit evidence record.

All dashboards must display the selected time range, timezone, environment, tenant/application scope, filters, last successful refresh, source coverage and partial-data warnings. Counts must be scoped before aggregation; no unauthorized cross-application totals or existence disclosure.

## 6. Alert design and routing

Alerts should be actionable, owned, deduplicated and linked to a playbook. Each alert definition records severity, condition, evaluation window, persistence/hysteresis, owner, routing, escalation, suppression policy, maintenance behavior and closure criteria.

Proposed severity semantics:
- **SEV-1:** broad critical workflow unavailability, integrity/security breach or widespread loss of durable processing; immediate incident process.
- **SEV-2:** material degradation or sustained backlog affecting critical business processing; urgent response.
- **SEV-3:** localized degradation with workaround or bounded impact; normal on-call response.
- **SEV-4:** informational condition or trend requiring review, not immediate paging.

Severity thresholds, paging windows, recipients and escalation authority require owner ratification. Avoid paging on a single transient event when a sustained rate/impact condition is more appropriate. Use deduplication, grouping, inhibition and bounded notification retries, but never suppress a distinct security/integrity incident merely because it shares a correlation ID.

Alert classes should cover: availability, processing lag, stuck/no-progress cohorts, SLA breach risk, timer lag, worker loss, queue saturation, outbox/consumer lag, retry exhaustion, unknown provider outcomes, reconciliation age, audit/evidence gaps, telemetry pipeline loss, scope leakage and capacity thresholds.

## 7. Stuck workflow and business-progress detection

A workflow is not "stuck" solely because it is old. Detection uses explicit expected-progress policy: current state, eligible next action, task assignment, SLA clock, scheduled timer, business wait, external dependency and approved suspension.

Proposed states for progress monitoring:
- **ON_TRACK:** expected progress or valid business wait.
- **AT_RISK:** nearing a configured business or operational threshold.
- **NO_PROGRESS:** no expected transition within a defined state-specific window.
- **BLOCKED:** explicit dependency, authorization, data or operator blocker.
- **UNKNOWN:** telemetry/source coverage is insufficient to classify.

The classifier must be explainable and versioned. It must not auto-retry, reassign, cancel, approve, compensate or mutate business state. Operational intervention remains a separately authorized command with audit evidence. Business owners must define legitimate waiting states and thresholds.

## 8. Data quality, freshness and report correctness

Every dashboard/report declares:
- source systems and source versions;
- event-time and ingestion-time semantics;
- last successful ingestion/refresh;
- expected versus observed coverage;
- late, duplicate, rejected and quarantined record counts;
- filters, timezone and population denominator;
- completeness and verification state.

Suggested report states: **CURRENT**, **STALE**, **PARTIAL**, **INCOMPLETE**, **UNVERIFIABLE**. Missing or delayed data must not be rendered as zero or green. Corrections to late-arriving business events must preserve report lineage and show whether historical aggregates were restated. Reproducible reports bind to a query/definition version and source snapshot or watermark.

## 9. Privacy, security and tenant/application isolation

Use allowlisted metric dimensions and structured log fields. Never use raw tenant IDs, application IDs, user IDs, emails, phone numbers, tokens, secrets, payment data, unrestricted payload values or free-form user text as high-cardinality labels. Use scoped opaque identifiers only where authorized and necessary; apply access-controlled drill-down rather than broad labels.

Dashboards, alert payloads, traces, logs and exports enforce the same tenant/application boundaries as workflow records. Aggregate views require explicit cross-scope reporting authority and safe minimum cohort rules where disclosure risk exists. Trace baggage and propagated headers are untrusted input and cannot establish authorization. Redaction must occur before telemetry leaves the trusted boundary. Audit access and exports separately.

## 10. Reliability of the observability pipeline

Telemetry must not become a critical-path dependency for ordinary workflow transitions unless explicitly designed and approved. Diagnostic telemetry may use bounded asynchronous buffering, but loss, backpressure and dropped-signal counts must be visible. Authoritative business/audit events must use the durable transactional/outbox/evidence guarantees defined elsewhere in F-001.

Define retention, sampling, aggregation, backfill and outage behavior by signal class. Never sample away mandatory audit evidence. Trace sampling must preserve error/slow-path diagnostics and maintain representative denominators. A telemetry outage must not cause workflow command duplication or silently block/approve business work. If observability is insufficient to safely operate a privileged recovery action, that action may fail closed pending evidence.

## 11. Incident response and operational runbooks

Every actionable alert links to a versioned runbook with symptoms, scope assessment, safe diagnostics, owner, escalation, containment authority, recovery steps, verification and closure evidence. Incident lifecycle: detect, acknowledge, triage, declare, contain, mitigate, recover, verify, communicate, close and review.

Runbooks must distinguish read-only inspection from mutating actions. Retry, replay, reassignment, cancellation, compensation, timer changes, policy changes and tenant/application containment require action-time authorization, reason, idempotency/concurrency safeguards and audit evidence. Unknown external outcomes require reconciliation before replay. Post-incident review records impact window, affected scope, root/contributing causes, detection gaps, recovery evidence and tracked corrective actions.

## 12. Capacity, trend and operational reporting

Operational reports should include throughput, concurrency, queue age, worker utilization, timer population, event backlog, provider dependency limits, database connection use, storage/retention growth and per-scope workload distribution. Forecasts state assumptions and confidence; they are not guarantees. Establish capacity thresholds from measured baselines and load/failure tests, not invented fixed numbers.

Report unit economics only with approved cost attribution and trustworthy usage denominators. This design does not authorize new paid observability products, cloud resources or deployments. Prefer existing approved telemetry infrastructure and local/synthetic validation where available.

## 13. Owner decisions and implementation blockers

Open decisions include: service ownership and on-call roster; metric catalogue and source-of-truth events; SLI/SLO targets and error-budget policy; legitimate wait/no-progress thresholds; alert severity/paging/escalation; dashboard audiences and cross-scope reporting authority; telemetry retention and sampling; privacy/cardinality policy; report restatement rules; runbook approval and incident communication; capacity baselines; and approved observability tooling.

No monitoring platform, agent, exporter, dashboard, alert route, SLO target, retention setting or operational authority is configured by this design. Existing code and operational evidence must be inspected before claiming implementation or effectiveness.

## 14. Proposed acceptance scenarios

These are design acceptance criteria, not executed tests.

| ID | Scenario | Expected outcome |
|---|---|---|
| OBS-001 | Command is durably accepted but workflow processing has not completed | Dashboard shows accepted/pending, not business completion |
| OBS-002 | Duplicate command or transition is observed | Metric counts logical operation according to dedupe rule |
| OBS-003 | Event arrives late after report watermark | Report shows freshness/late-event impact and lineage |
| OBS-004 | Telemetry signal lacks required schema version | Quarantined/rejected with quality metric; not silently parsed |
| OBS-005 | Tenant/application scope is absent or forged in telemetry | Trusted scope is not inferred from caller fields |
| OBS-006 | Dashboard aggregates inaccessible application data | Query denied or safely scoped before aggregation |
| OBS-007 | Metric label contains email, token or raw payload | Redaction/validation blocks emission |
| OBS-008 | High-cardinality identifier is proposed as metric label | Catalogue validation rejects or transforms it to approved bounded dimension |
| OBS-009 | Metrics pipeline is unavailable | Workflow behavior follows bounded telemetry-failure policy; loss is visible |
| OBS-010 | Authoritative audit event cannot be durably recorded | Protected transition fails according to audit contract; diagnostic log is not substituted |
| OBS-011 | Trace spans cross asynchronous worker/provider boundary | Correlation and causation remain linked without granting authority |
| OBS-012 | Percentile dashboard combines incompatible populations | Query/metric definition rejects invalid aggregation |
| OBS-013 | Low-volume SLI has insufficient sample | Report marks insufficient data; no false SLO pass |
| OBS-014 | SLO denominator excludes failed/missing telemetry | Coverage defect is surfaced; no misleading success rate |
| OBS-015 | Fast-burn error-budget condition is sustained | One deduplicated actionable alert with playbook |
| OBS-016 | Transient single failure resolves within configured persistence window | No unnecessary page; event remains observable |
| OBS-017 | Alert recipient is unavailable | Approved escalation path used; no authority bypass |
| OBS-018 | Alert condition recovers | Resolution is recorded with recovery window and owner |
| OBS-019 | Workflow is waiting on an approved external business response | Progress classifier does not label it stuck without policy basis |
| OBS-020 | Workflow exceeds state-specific no-progress threshold | Explainable NO_PROGRESS alert; no automatic business mutation |
| OBS-021 | Workflow is suspended by authorized policy | Dashboard distinguishes suspended from stalled |
| OBS-022 | Timer fires late or is delivered twice | Timer lag and deduplication visible; one logical transition |
| OBS-023 | Outbox publishes but consumer has not acknowledged | Dashboard distinguishes published from consumed |
| OBS-024 | Provider outcome is unknown | Dedicated unresolved-outcome metric and reconciliation age |
| OBS-025 | Retry budget is exhausted | Exception/quarantine exposure visible; no automatic infinite retry |
| OBS-026 | Reconciliation queue grows beyond approved threshold | Owned alert with oldest-age and affected-scope summary |
| OBS-027 | Compensation is proposed or queued but not completed | Dashboard does not report compensation complete |
| OBS-028 | Telemetry source stops reporting while dashboard cache is healthy | Freshness/coverage warning prevents green status |
| OBS-029 | Report is generated with partial source coverage | State PARTIAL/INCOMPLETE and exclusions disclosed |
| OBS-030 | Historical late events restate a business metric | Versioned report lineage and correction indicator retained |
| OBS-031 | Operator opens a recovery action from an alert | Action-time authorization, reason and audit required |
| OBS-032 | Incident runbook includes retry of ambiguous provider operation | Runbook requires reconciliation before replay |
| OBS-033 | Capacity forecast is generated from incomplete sample | Limitations and confidence disclosed; no guarantee implied |
| OBS-034 | Dashboard is viewed on tablet/mobile or by keyboard | Responsive, accessible status and drill-down retained |
| OBS-035 | Cross-tenant or cross-application report is requested | Explicit reporting authority and safe aggregation enforced |

## 15. Traceability and status

- Control IDs: WF-292–WF-326.
- Scenario IDs: OBS-001–OBS-035.
- Status: PROPOSED.
- Execution evidence: none.
- Owner approval: pending.
- Runtime implementation and operational effectiveness: not asserted.
