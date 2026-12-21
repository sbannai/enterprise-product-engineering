# D-010 — Reporting Ownership, Lineage, Freshness and Publication Decision Worksheet

**Decision ID:** D-010  
**Applies to:** L3-06 — Data model and persistence; related L3-07 Events, L3-09 Audit Evidence, L3-11 NFR, L3-12 UX/UI and L3-15 Acceptance Design  
**Decision owners:** Reporting Owner / Data Owner (role labels from the owner register; named appointments/delegations remain to be evidenced)  
**Priority:** P1  
**Status:** PENDING — no reporting policy or owner approval recorded  
**Evidence baseline:** F-001 data contract, physical data model, data-model review and workflow observability/reporting design on 20-Dec-2026.  
**Purpose:** Establish report catalogue and ownership, source authority, requirement/data lineage, metric semantics, freshness, publication, access, export, retention and correction governance. This worksheet does not approve KPI values, targets, report access, retention periods or a production reporting service.

## 1. Executive finding and source baseline

The inspected source establishes a limited governed-report persistence shape, not a complete reporting product:

- XX06 `governed_reports` has a tenant-scoped composite primary key `(tenant_id, report_id, publication_id)`.
- The table stores JSON report values, a non-empty JSON array of `source_requirement_ids`, and `generated_at`.
- The inspected table does not define a complete report-definition catalogue, report owner, query/definition version, access-control model, retention policy or refresh-job ledger.
- The data-model review records report definition ownership, publication lineage, freshness, retention and export authority as unapproved.
- The workflow observability design requires reports/dashboards to disclose source, freshness, scope, coverage and partial-data warnings; missing metrics must not be represented as zero or healthy.
- That observability design is a target design, not proof that a production reporting pipeline, dashboard, scheduler or alert route is deployed.
- Capability `governed_reports` is tenant-scoped in the inspected capability migration. D-009 must separately determine entity scope and application visibility; D-010 must not silently decide D-009.
- Reporting snapshots and workflow operational telemetry are not interchangeable. Business outcome reports require authoritative business events/data; diagnostic telemetry must be labelled non-authoritative unless explicitly bound to authoritative evidence.

**Non-inference rule:** Do not invent KPI formulas, targets, denominators, owners, refresh intervals, report audiences, data sources, retention periods, legal obligations or cross-tenant reporting privileges.

## 2. Owner decision matrix

For each row record **APPROVE / REJECT / DEFER / NOT_APPLICABLE**, rationale, alternatives, affected reports/domains, accountable owner/reviewer, effective date and evidence links. Blank remains pending.

| ID | Decision area | Required owner decision | Status |
|---|---|---|---|
| D010-01 | Reporting authority | Name the accountable business/reporting owner and technical/data owner for the catalogue, definitions, publication and operational service. | PENDING |
| D010-02 | Report catalogue | Approve catalogue taxonomy, report IDs, purpose, audience, sensitivity, scope, owner, status and lifecycle for each report. | PENDING |
| D010-03 | Report definition | Define the authoritative definition artifact, versioning, change approval, effective dates, retirement and reproducibility. | PENDING |
| D010-04 | Source-of-truth hierarchy | For every metric/field, identify authoritative source system, table/event/API, owner, source version and fallback rules. | PENDING |
| D010-05 | Requirement lineage | Define how source_requirement_ids map to canonical registry requirements, including exact requirement version, applicable source facts and approved N/A. | PENDING |
| D010-06 | Data lineage | Define field-level lineage from report value through transformation/query to source entity, table/column/event and source version. | PENDING |
| D010-07 | Transformation governance | Approve query/model ownership, transformation version, code commit, dependencies, calculation order and review evidence. | PENDING |
| D010-08 | Metric semantics | Define each metric's numerator, denominator, unit, population, inclusion/exclusion, aggregation, time window and terminal-state semantics. | PENDING |
| D010-09 | KPI targets and thresholds | Assign the business authority for targets, thresholds and comparison periods. No numeric targets are approved by this worksheet. | PENDING |
| D010-10 | Time semantics | Define event time vs ingestion time, timezone, business calendar, period close, late-arriving data and restatement rules. | PENDING |
| D010-11 | Freshness contract | Define freshness expectation per source/report, watermark, last successful refresh, stale threshold and clock semantics. | PENDING |
| D010-12 | Completeness and quality | Define completeness, coverage, reconciliation, null/unknown handling, source outage and partial-data classification. | PENDING |
| D010-13 | Publication lifecycle | Define draft, validated, approved, published, superseded, withdrawn and corrected states, including immutable publication identity. | PENDING |
| D010-14 | Snapshot/reproducibility | Decide whether each report is snapshot, live query or hybrid; bind published outputs to definition version and source watermark/snapshot. | PENDING |
| D010-15 | Refresh orchestration | Define triggers, cadence, manual refresh authority, concurrency, retry, cancellation, timeout and refresh-job evidence. | PENDING |
| D010-16 | Access and audience | Approve reader roles, resource scope, tenant/application visibility, field-level restrictions and support/auditor access. | PENDING |
| D010-17 | Cross-scope aggregation | Decide whether cross-application or cross-tenant reporting is permitted, by whom, for what purpose, with what approval and disclosure controls. Coordinate with D-009. | PENDING |
| D010-18 | Export and distribution | Define export formats, requester/approver, exact scope, destination, expiry, watermark, manifest, audit and recipient controls. | PENDING |
| D010-19 | Data classification/privacy | Approve field allowlists, minimization, masking, aggregation, cohort disclosure controls and prohibited sensitive content. | PENDING |
| D010-20 | Retention and legal hold | Define retention for definitions, source snapshots, publications, refresh logs, exports and audit records; coordinate with D-013. | PENDING |
| D010-21 | Corrections and restatements | Define correction authority, historical restatement, superseding publication, reason, affected consumers and immutable history. | PENDING |
| D010-22 | Reconciliation and dispute | Define authoritative reconciliation process, tolerances, dispute ownership and correction evidence for inconsistent source systems. | PENDING |
| D010-23 | Operational monitoring | Define freshness/lag/backlog/failure thresholds, service ownership, alert routing, runbooks and recovery objectives. | PENDING |
| D010-24 | Security and isolation | Define tenant/application scoping before aggregation, RLS/grants, query authorization, service identities and denial behavior. | PENDING |
| D010-25 | Schema and compatibility | Define report schema/version, JSONB validation, compatibility, consumer migration and export schema guarantees. | PENDING |
| D010-26 | Accessibility and UX | Approve accessible tables/charts, keyboard interaction, responsive layouts, text alternatives, filters and partial/stale states. | PENDING |
| D010-27 | Acceptance evidence | Approve requirement-specific report oracles, lineage/freshness/access tests and exact-head evidence. Coordinate with D-019. | PENDING |

## 3. Report catalogue — required template

Each report must have a catalogue record. The table below is a blank template; no report is implicitly approved by listing it.

| Field | Required content |
|---|---|
| reportId | Stable canonical identifier |
| reportName / purpose | Business question answered and intended decision/use |
| reportOwner | Accountable business owner and authority evidence |
| technicalOwner | Data/reporting service owner and operational contact |
| audience | Named role classes and approved purpose |
| scopeClass | Tenant-wide, tenant+application, explicitly shared, service-only or other D-009-approved class |
| sensitivity | Approved data classification and handling |
| definitionVersion | Immutable report/query/model definition version |
| sourceSystems | Authoritative sources and source owners |
| requirementIds | Exact canonical registry requirement IDs and versions |
| lineage | Field/metric source-to-output lineage |
| metricDefinitions | Formula, numerator, denominator, unit, population and exclusions |
| timeSemantics | Event/ingestion time, timezone, calendar and period-close rule |
| freshness | Expected freshness, watermark and stale classification |
| completeness | Coverage/reconciliation and partial-data behavior |
| publicationMode | Snapshot, live query or hybrid |
| refreshPolicy | Trigger, cadence, retries, concurrency and manual authority |
| accessPolicy | Reader, export and cross-scope permissions |
| retention | Publication, source snapshot, export and audit retention policy |
| correctionPolicy | Restatement, supersession and consumer notification |
| acceptanceEvidence | Approved oracle, test IDs, exact commit and execution references |
| lifecycleStatus | Draft / reviewed / approved / published / superseded / retired |

## 4. Source-to-report lineage contract

Every published metric/value must be traceable across the following chain:

1. **Business definition:** report catalogue entry, report ID and immutable definition version.
2. **Requirement origin:** exact requirement registry ID and version where applicable; do not use a broad pattern label as if it were requirement-level lineage.
3. **Source authority:** owning service/domain, source table/entity/event/API, schema version and source owner.
4. **Transformation:** query/model identifier, code commit, calculation, joins, filters, aggregation and exclusion rules.
5. **Scope:** trusted tenant/application context and the approved scope class; aggregation occurs only after authorization and scope filtering.
6. **Time:** source event time, ingestion time, timezone, report period and watermark.
7. **Publication:** publication ID, generated time, source snapshot/watermark, definition version and validation outcome.
8. **Evidence:** source counts/digests, reconciliation results, validation evidence and publication audit record.
9. **Consumption:** audience, access decision, export/distribution references and any correction/restatement notices.

The `source_requirement_ids` JSON array in `governed_reports` is a useful provenance field, but by itself does not establish field-level lineage, exact source snapshots, transformation version, approval, freshness or complete report correctness.

## 5. Metric semantics and correctness

A metric definition must record:
- Name, business meaning, owner and version.
- Numerator and denominator, or explicit non-ratio measure.
- Eligible population and scope.
- Inclusion/exclusion rules and terminal states.
- Unit, aggregation function and rounding.
- Time window, timezone and calendar.
- Source authority and data quality constraints.
- Missing, null, delayed, duplicated and unknown behavior.
- Restatement/correction rules and historical comparability.
- Minimum sample/coverage conditions where relevant.

Do not average incompatible percentiles, mix different populations or treat a missing metric as zero. Do not infer causal relationships from correlated metrics. Distinguish command accepted, workflow processed, business outcome completed and external provider outcome confirmed.

## 6. Freshness, completeness and publication states

Candidate report states from the observability design are **CURRENT**, **STALE**, **PARTIAL**, **INCOMPLETE** and **UNVERIFIABLE**. Their exact thresholds and semantics require owner approval.

For every report, decide:
- Last successful refresh timestamp and timezone.
- Source event-time watermark and ingestion-time watermark.
- Expected freshness and stale threshold.
- Source coverage and completeness measure.
- Late-arriving event correction and historical restatement.
- Source outage, timeout, schema mismatch and partial source behavior.
- Whether publication is blocked, marked partial or explicitly approved with caveats.

Never show a healthy/green state when freshness or source coverage is unknown. A missing metric is not zero. A cached dashboard does not prove its underlying source is current.

## 7. Publication and reproducibility

Owners must decide:
- Whether a publication is immutable and identified by `publication_id`.
- Whether it binds to report definition version, query/model commit, source snapshot/watermark and calculation timestamp.
- Validation and approval gates before publication.
- Whether superseded publications remain retrievable and under what access.
- How a correction creates a new publication and links to the previous one.
- How report consumers are notified when a publication is withdrawn or restated.
- Whether source snapshot storage is required and how its scope, encryption, integrity and retention are controlled.
- Whether manual refresh is permitted, who can request/approve it and how concurrent refreshes are fenced.

No publication approval or immutable snapshot guarantee is inferred from the current table shape.

## 8. Security, tenant/application isolation and privacy

1. Resolve tenant/application from trusted server-side identity and assignment stores.
2. Apply scope filters before aggregation, grouping, counts, exports or cache-key creation.
3. Treat report filters and IDs supplied by a browser as untrusted.
4. Enforce access at API/query/service and database boundaries; UI hiding is not authorization.
5. Cross-application or cross-tenant aggregation requires explicit D-009-aligned authority, business purpose and disclosure controls.
6. Restrict drill-down to the same authorized scope as the aggregate.
7. Use allowlisted dimensions; avoid raw tenant/user identifiers, emails, phone numbers, tokens, secrets, payment details and free-form payloads in telemetry labels or broad report dimensions.
8. Decide whether minimum cohort or suppression controls are required for aggregate disclosure.
9. Audit report definition changes, access, refresh, publication, export, distribution, correction and retention/disposition actions.
10. Keep operational diagnostic telemetry distinct from authoritative business evidence.

## 9. Retention, export and correction governance

For each report class, owners must define:
- Definition/version retention.
- Published snapshot and source snapshot retention.
- Refresh execution and failure-log retention.
- Export manifest, recipient and access-log retention.
- Legal hold and suspension of disposition.
- Backup, replica, cache and downstream export treatment.
- Authorized deletion/disposition and post-disposition verification.
- Export encryption, destination allowlist, expiry and recipient access.
- Correction and restatement history, reason and notification.

No retention period, legal interpretation, export destination or purge authority is assumed. D-013 remains the principal audit-custody dependency.

## 10. Operations and service-level reporting

The workflow observability design provides useful candidate principles:
- Display selected time range, timezone, environment, scope, filters, last successful refresh, source coverage and partial-data warnings.
- Distinguish authoritative business events from diagnostic telemetry.
- Track late events, source coverage, freshness, report lineage and corrections.
- Do not combine incompatible populations or report SLO compliance without validated measurement sources.
- Distinguish command availability from business-process success.
- Define thresholds from measured baselines and approved service objectives, not invented fixed numbers.

Owners must approve operational service ownership, refresh backlog/age, source lag, failure rates, reconciliation failures, alert severity, escalation, capacity and recovery objectives. No dashboard, alert route, monitoring platform or numeric SLO is configured by this worksheet.

## 11. Proposed acceptance scenarios — not executed

| ID | Scenario | Expected result to approve |
|---|---|---|
| D010-AT-01 | Published value has no source requirement or source locator | Publication is blocked or explicitly marked untraceable under approved policy. |
| D010-AT-02 | Requirement ID refers to unknown/retired registry version | Validation rejects or flags the lineage defect; no silent remapping. |
| D010-AT-03 | Source data is delayed beyond approved freshness threshold | Report displays STALE or approved equivalent and last successful refresh. |
| D010-AT-04 | One source is unavailable during refresh | Report is PARTIAL/INCOMPLETE or publication is blocked; missing values are not zero. |
| D010-AT-05 | A late event changes a previously published metric | Versioned correction/restatement is created with lineage and consumer notice. |
| D010-AT-06 | Query definition changes | New immutable definition version and approval evidence are required. |
| D010-AT-07 | Same report is regenerated from same definition and source watermark | Reproducibility behavior matches approved deterministic/snapshot policy. |
| D010-AT-08 | User from Application A requests restricted Application B report | Denied before aggregation and export. |
| D010-AT-09 | Tenant-wide aggregate is requested without cross-scope authority | Denied or safely limited according to D-009 policy. |
| D010-AT-10 | Unauthorized user guesses publication ID | No existence or metadata disclosure. |
| D010-AT-11 | Export is requested without required approval | Export is denied and request is audited. |
| D010-AT-12 | Export destination or recipient is outside approved scope | Distribution is blocked and evidence retained. |
| D010-AT-13 | Report contains prohibited sensitive field | Validation/masking blocks disclosure before publication. |
| D010-AT-14 | Metric denominator is zero or population is insufficient | Report shows undefined/insufficient data, not a misleading zero or pass. |
| D010-AT-15 | Percentile aggregation mixes incompatible populations | Metric/query validation rejects the aggregation. |
| D010-AT-16 | Report source count fails reconciliation | Publication is blocked or explicitly marked incomplete with discrepancy evidence. |
| D010-AT-17 | Refresh workers race for one report definition/version | Concurrency policy prevents conflicting or duplicate publication. |
| D010-AT-18 | Source schema version is incompatible | Refresh fails safely with schema/lineage diagnostic. |
| D010-AT-19 | Report is superseded or withdrawn | Prior publication state and authorized retrieval behavior follow approved lifecycle. |
| D010-AT-20 | Legal hold applies to a report/export | Destructive disposition is blocked pending authorized resolution. |
| D010-AT-21 | Dashboard cache is fresh but underlying source is stale | UI reports source staleness; cache freshness cannot mask it. |
| D010-AT-22 | User views report on mobile or with keyboard only | Responsive and accessible data/filters/status are available. |
| D010-AT-23 | Diagnostic telemetry suggests success but authoritative business event is absent | Report does not claim business completion. |
| D010-AT-24 | Report is regenerated after source correction | New publication links to prior version and records reason, source watermark and affected metrics. |

All scenarios are design proposals. None is execution or UAT evidence.

## 12. Dependencies and sequencing

| Decision | Relationship |
|---|---|
| D-007 API contract authority | Report API, export endpoints, authentication, pagination and error contract. |
| D-008 event transport/schema governance | Source business events, event schemas, delivery and late-arriving event behavior. |
| D-009 capability data scope | Tenant/application visibility, ownership and cross-scope aggregation authority. |
| D-011 event applicability | Whether specific requirement patterns require event-driven refresh/notification; not decided here. |
| D-012 security risk method | Privacy, disclosure, threat and access assurance. |
| D-013 audit custody | Access/export audit, retention, legal hold, evidence integrity and disposition. |
| D-019 acceptance mapping | Requirement-specific report oracles and evidence. |
| D-020 independent sign-off | Independent review and exact-scope design authority disposition. |

## 13. Owner disposition record

- Decision outcome: **PENDING**
- Approved report catalogue: **NOT RECORDED**
- Reporting and technical owners: **NOT APPOINTED / AUTHORITY NOT EVIDENCED**
- Source-of-truth and lineage policy: **NOT APPROVED**
- Metric formulas, targets and denominators: **NOT APPROVED**
- Freshness and completeness thresholds: **NOT APPROVED**
- Publication and correction lifecycle: **NOT APPROVED**
- Access, cross-scope and export policy: **NOT APPROVED**
- Retention/legal-hold policy: **NOT APPROVED**
- Operational thresholds and service ownership: **NOT APPROVED**
- Reporting Owner (name and authority evidence): **PENDING**
- Data Owner (name and authority evidence): **PENDING**
- Security/Privacy/Audit reviewers (where required): **PENDING**
- Decision date/effective version: **PENDING**
- Supporting evidence and conditions: **PENDING**

## 14. Explicit non-actions and closure rule

No KPI, formula, target, report audience, freshness interval, access role, export destination, retention period or legal policy was approved. No report was generated or published; no source database was queried; no report service, refresh worker, dashboard, export or alert was configured; no migration, code, test, deployment or cloud resource was changed or executed.

D-010 remains **PENDING** until accountable owners approve the report catalogue, definition and source authority, requirement/data lineage, metric semantics, freshness/completeness, publication/correction lifecycle, scope/access/export, retention and operational ownership. This worksheet does not close L3-06 or establish report correctness.

**Business UAT remains HOLD — NOT AUTHORIZED. Level 4 remains deferred until after UAT.**

## User design input captured — 21-Dec-2026

See [`USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md`](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md) Section 3.3 for user direction that exported audit reports carry a unique reference and digital integrity verification information, and can be independently verified by an external recipient. This informs report/export provenance and verification design; report ownership, lineage, publication, freshness and retention remain subject to D-010 owner disposition. D-010 remains **PENDING**.
