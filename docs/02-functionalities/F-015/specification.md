# F-015 — Application KPI Monitoring

**Priority:** Proposed P1; confirm against the controlled functionality inventory.  
**Historical planning baseline:** 0% — historical tracker status; not independently remeasured.  
**Package status:** Documentation draft for product, architecture, data and security review.  
**Implementation status:** Not verified by this documentation check-in.  
**Acceptance status:** Not accepted; no Business UAT authorization.

## Purpose

Provide authorized customer and operational roles with trustworthy, application-scoped key performance indicators (KPIs), trends, freshness information and threshold alerts. KPI values must be reproducible from governed definitions and traceable to their source data and calculation run.

The KPI capability consumes data owned by other EPER modules. It does not replace payment, workflow, ticketing, asset, integration or audit source-of-truth services.

## Business outcomes

- Give each customer an accurate view of the applications assigned to its tenant.
- Show agreed business and operational outcomes with clear definitions and provenance.
- Support time-series analysis, drill-down and controlled export.
- Detect threshold breaches and stale/missing source data.
- Prevent cross-tenant, cross-application and role-based data disclosure.
- Preserve reproducible historical results when KPI definitions evolve.

## Actors and permissions

- **Platform Admin / Product Admin:** govern shared KPI catalogue entries, publication state and platform-level monitoring policy.
- **Customer Admin:** view KPIs for authorized tenant applications; manage customer-level dashboard preferences where permitted.
- **Application Manager:** view and configure permitted application-specific KPI settings and alert subscriptions.
- **Department Manager / Analyst:** view only assigned applications and permitted KPI dimensions.
- **Operations / Support:** inspect operational freshness and calculation health within an explicitly authorized support scope.
- **Worker / Scheduler:** collect, normalize and calculate KPI values using service identity and scoped permissions.
- **Auditor:** inspect KPI definitions, version history, calculation provenance, alert changes and exports within granted scope.

Exact role grants must be reconciled with the canonical F-004 RBAC matrix. UI visibility is not an authorization control.

## Scope

1. Governed KPI catalogue with stable KPI IDs, names, descriptions, units, formula versions, source mappings, dimensions, aggregation rules and ownership.
2. Shared platform KPIs and application-specific KPIs, subject to an approved catalogue and ownership model.
3. Tenant- and application-scoped collection and calculation.
4. Periodic and event-triggered refresh, with explicit freshness timestamps and job status.
5. Current values, historical time series, trend comparisons and authorized drill-down.
6. Configurable threshold rules, notification routing, deduplication, cooldown and recovery.
7. Data quality indicators for missing, delayed, duplicated or invalid source events.
8. Controlled report export with authorization and audit.
9. Definition versioning and reproducible historical calculations.
10. Operational observability for refresh jobs, calculation failures and alert delivery.

## KPI taxonomy — proposed, not approved

| Category | Example measures | Candidate source domain |
|---|---|---|
| Adoption | Active users, enabled features, application activation | Identity, entitlements, application registry |
| Engagement | Sessions, completed user journeys, repeat usage | Application event telemetry |
| Workflow operations | Workflow volume, completion rate, cycle time, failure rate | Workflow execution |
| Customer support | Open tickets, first response time, resolution time, backlog age | Ticketing |
| Payments | Payment success rate, failed payments, reconciliation exceptions | Payments |
| Asset operations | Upload success, quarantine backlog, authorized download activity | Asset repository |
| Integration health | Provider success rate, latency, retry/dead-letter counts | Integration and worker runtime |
| Customer outcomes | Customer-defined outcome measures | Approved application-specific source |

These examples are candidate measures only. Do not publish a KPI until its formula, source, owner, unit, aggregation, access policy and acceptance criteria are approved.

## KPI definition contract

Every published KPI definition must include:

- Stable identifier and human-readable name/description.
- Owning domain and accountable business owner (owner remains TBD until assigned).
- Definition version, lifecycle state, effective-from/to dates and change reason.
- Formula or deterministic calculation specification, including numerator/denominator where applicable.
- Unit, precision, valid range and null/zero/empty semantics.
- Source event/table/API mapping and source data ownership.
- Tenant, application and any permitted dimension keys.
- Event-time versus processing-time policy, timezone and reporting-period boundaries.
- Aggregation window, late-arriving event policy, deduplication key and correction/replay policy.
- Refresh mode/frequency, freshness objective and stale-data behavior.
- Access classification, role/entitlement policy and export restrictions.
- Quality checks, expected volume/performance envelope and acceptance tests.

A definition change creates a new version. Historical values must retain the definition version and calculation provenance used to produce them.

## Calculation and refresh workflow

1. Resolve trusted service identity, tenant, application, permitted KPI definitions and source scope.
2. Select source records/events using a documented watermark and bounded time window.
3. Validate source completeness, schema, timestamps, tenant/application ownership and deduplication keys.
4. Normalize source records without changing source-of-truth ownership.
5. Calculate KPI values using the pinned definition version and deterministic rules.
6. Validate ranges, denominator conditions, missing data and calculation invariants.
7. Persist calculation-run metadata and metric values transactionally with provenance.
8. Advance watermarks only after durable success; make retries idempotent.
9. Update freshness/quality status and emit operational events.
10. Evaluate alert rules against committed values; deduplicate and apply cooldown/recovery behavior.
11. Expose only authorized dashboard, history, drill-down and export results.
12. Audit definition changes, alert configuration changes, privileged access and exports.

A failed or partial run must not advance its watermark or present an uncommitted value as current. Recovery must be safe after process restart.

## Dashboard and interaction requirements

- Application selector lists only applications authorized for the authenticated actor.
- KPI cards show value, unit, reporting period, comparison context and last successful refresh.
- Clearly distinguish zero, unavailable, not applicable, stale and calculation-error states.
- Trends support approved time ranges and consistent timezone boundaries.
- Drill-down preserves tenant/application scope and enforces source-domain permissions.
- Filters and pagination are bounded and validated server-side.
- Alert configuration exposes threshold, direction, evaluation window, recipients/subscribers, cooldown and enabled state only to authorized roles.
- Exports apply the same scope and access rules as on-screen data and create audit evidence.
- Provide loading, empty, stale, partial, error and permission-denied states.
- Responsive acceptance must cover 320, 375, 390, 768, 1024 and 1440 px, keyboard navigation, focus behavior and accessible chart alternatives.

## Security, privacy and integrity

- Derive tenant, actor, role and application access from trusted server-side identity.
- Enforce tenant and application predicates in the query/service layer and, where applicable, database row-level controls.
- Reject caller-supplied tenant/application IDs that do not match authorized context.
- Reauthorize every drill-down, export and alert mutation.
- Workers must use narrowly scoped service identities and must not bypass tenant/application boundaries.
- Do not expose personal or sensitive source attributes in aggregate dashboards unless explicitly approved and necessary.
- Apply minimum cohort/aggregation rules where small groups could reveal individual-level information; thresholds require product/privacy review.
- Do not log secrets or unnecessary source payloads.
- Audit catalogue publication, definition versioning, alert mutations, exports and privileged access.
- Fail closed when identity, authorization, source provenance or required persistence/audit dependencies are unavailable.

## Illustrative API surface — not existing or approved routes

- `GET /customer/applications/{applicationId}/kpis`
- `GET /customer/applications/{applicationId}/kpis/{kpiId}`
- `GET /customer/applications/{applicationId}/kpis/{kpiId}/history`
- `GET /customer/applications/{applicationId}/kpi-alerts`
- `PUT /customer/applications/{applicationId}/kpi-alerts/{alertId}`
- `GET /customer/applications/{applicationId}/kpi-reports`

These route shapes are proposals only. Reconcile with the canonical API response contract, existing route families, pagination, identity context and audit conventions before implementation.

## Proposed data concepts — not approved migrations

- `kpi_definitions` and `kpi_definition_versions`
- `kpi_source_mappings`
- `kpi_calculation_runs`
- `kpi_metric_values`
- `kpi_refresh_jobs` and source watermarks
- `kpi_alert_rules` and `kpi_alert_events`
- `kpi_dashboard_preferences`
- `kpi_audit_events`

Each persisted record must carry sufficient tenant/application scope and provenance. Define uniqueness, retention, partitioning, indexes, foreign keys, transaction boundaries and row-level security only after reviewing actual volume and source ownership. This package authorizes no schema or migration change.

## Validation catalogue — proposed, not executed

| ID | Scenario | Expected result |
|---|---|---|
| KPI-001 | Deterministic calculation from a fixed fixture | Exact expected value and provenance |
| KPI-002 | Zero, empty and null denominators | Defined zero/not-applicable behavior; no divide-by-zero |
| KPI-003 | Duplicate source event | No duplicate contribution |
| KPI-004 | Late-arriving source event | Correct bounded correction/recalculation |
| KPI-005 | Historical query after definition change | Original result remains reproducible by definition version |
| KPI-006 | Refresh retry and worker restart | Idempotent recovery; watermark advances only after success |
| KPI-007 | Cross-tenant query attempt | Denied with no metadata leakage |
| KPI-008 | Cross-application query attempt | Denied unless actor is assigned to that application |
| KPI-009 | Role/entitlement matrix | Only approved roles can view or mutate each resource |
| KPI-010 | Threshold crossing | One correctly scoped alert event |
| KPI-011 | Repeated threshold breach | Deduplication and cooldown enforced |
| KPI-012 | Metric returns within threshold | Recovery event and alert lifecycle updated |
| KPI-013 | Timezone and DST boundary | Correct reporting-period boundaries |
| KPI-014 | Concurrent calculation runs | No duplicate or conflicting committed values |
| KPI-015 | Export authorization and audit | Export scope enforced and durable audit recorded |
| KPI-016 | Responsive and accessible dashboard | Viewport, keyboard, focus and chart alternatives pass |
| KPI-017 | Missing or stale source data | Freshness/quality state visible; no false current value |
| KPI-018 | Representative high-volume dataset | Agreed latency/resource budgets met with recorded evidence |

All cases remain NOT RUN until executed on the approved local test bed or CI against an exact commit with retained evidence.

## Dependencies and sequencing

- F-002 tenant/application administration and trusted application assignments.
- F-004 RBAC and actor/application authorization.
- F-009 audit and evidence retrieval.
- F-003 workflow execution, F-005/F-006/F-008 payment sources, F-010/F-011 engagement sources, F-012 assets, F-013 worker runtime and F-014 integrations as relevant to selected KPI categories.
- Shared API response, persistence, event/outbox, observability and pagination contracts.

The existing sequential build plan places reporting/KPIs after the relevant data-producing workflows. KPI work may define the catalogue and contracts in parallel, but production-like calculations must not claim completeness while upstream source flows are unverified.

## Open product decisions

1. Which KPIs are mandatory shared platform measures, and which are application-specific?
2. Can customers define custom KPIs, or can they only select from a governed catalogue?
3. Who approves KPI formulas, source mappings and publication?
4. What refresh objectives apply to each category?
5. Are historical values recalculated after a definition correction, or preserved with an explicit restatement/version?
6. Which notification channels are in scope? No external dispatch is authorized by this package.
7. What are the retention, export, minimum-cohort and privacy policies?
8. Which numerical freshness, latency and volume SLOs should be adopted?

## Acceptance criteria

F-015 may be accepted only when:
1. Canonical functionality and requirement IDs are reconciled to the controlled inventory.
2. KPI taxonomy, formula catalogue, owners, sources and refresh expectations are approved.
3. Tenant/application/RBAC rules are implemented and negative isolation tests pass.
4. Definition versioning, deterministic calculations, provenance and historical reproducibility are demonstrated.
5. Refresh/retry/restart and late-event behavior are verified.
6. Alert threshold, deduplication, cooldown, recovery and notification policy are tested.
7. Dashboard, drill-down and export are authorized, audited, accessible and responsive.
8. Focused tests and regression CI pass on the exact current commit; evidence is linked.
9. UI, API, domain, persistence, audit and documentation maturity are reconciled.
10. Product, architecture, security/privacy and UI/UX reviews are recorded.

## Governance and evidence boundary

This package is a documentation proposal. It does not certify current implementation, route availability, schema existence, tests, dashboard screens, source integrations or acceptance. No code, database schema, migration, deployment, provider activation, external notification, chargeable cloud resource or Business UAT is authorized. Business UAT remains **HOLD — NOT AUTHORIZED**.
