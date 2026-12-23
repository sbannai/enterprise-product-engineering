# FUN-007 — Application KPI dashboard

**Series:** FUN-001–FUN-023, distinct from F-007.  
**Historical baseline:** **20% — Partial / wireframe** (27-Nov-2026 inventory; preserved, not remeasured).  
**Prior prototype assessment:** Prototype only. KPI values are illustrative and export is a prototype action.  
**Current source assessment:** Generic tenant-scoped governed-reporting and report-generation utilities exist. A connected application KPI analytics source or KPI metrics API was not established.

## 1. Purpose and ownership

Provide an authenticated, application-scoped analytics dashboard for approved KPIs, trends, comparisons and authorized drill-downs, with explicit definitions, provenance and freshness.

**FUN-001 boundary:** FUN-001 is the overview/landing aggregation and navigation surface. FUN-007 owns detailed application KPI definitions, metric semantics, formula governance, source ownership, aggregation/query behavior, filters, trends, exports and KPI-specific acceptance. FUN-001 may consume a small approved summary from FUN-007; it must not duplicate KPI definitions or calculations.

## 2. Baseline and mainline evidence

The historical inventory records 20% / Partial — wireframe. Prior review records:
- KPI screen is prototype only; values are illustrative.
- Export is a prototype interaction, not verified generation from live data.
- No connected analytics source, tenant/application-scoped KPI metrics API, authoritative source timestamps or verified export flow was established.

| Mainline source | Observed capability | Evidence boundary |
|---|---|---|
| eper/packages/capabilities/governed-reporting.ts | Generic report rows carry tenant ID, report ID, values, source requirement IDs and generated timestamp; queries filter by tenant/report and support filters/limits | Not KPI definitions, live aggregation, application authorization, analytics integration or source freshness |
| eper/packages/capabilities/json-file-governed-reporting-store.ts | Local JSON-file report adapter validates provenance, isolates tenant queries and clones data | Explicitly local; not safe for concurrent multi-process writers |
| eper/packages/reporting/index.ts | Deterministic JSON, CSV and branded HTML generation; CSV formula-like strings are guarded | Not a live KPI query or dashboard export endpoint |
| eper/packages/reporting/pdf.ts | Branded PDF generation with provenance and controlled rendering | Not proof of KPI dashboard-connected PDF export |
| eper/tests/governed-reporting.test.mjs | Test source covers tenant isolation, provenance, filters, validation and adapter parity | Not executed for this documentation update; not KPI acceptance |
| eper/tests/report-generation.test.mjs | Test source covers JSON/CSV/HTML generation, theme validation and safe output | Not verified dashboard export |
| eper/tests/persistent-audit-reporting.test.mjs | Test source covers persistence/recreation and tenant-scoped report reads | Not production analytics pipeline |

Generic reporting is reusable infrastructure, not a live KPI data plane. A report generated timestamp is not a source metric timestamp. A tenant-scoped report row is not automatically an application-scoped KPI authorization decision.

## 3. Goals

1. Publish only business-approved KPI definitions and formulas.
2. Display value, unit, period, scope, source, source timestamp, calculation timestamp, freshness and definition version.
3. Support authorized application-level filters and time windows.
4. Present trends/comparisons only where definitions and sources support them.
5. Provide explainable drill-down to authorized source records.
6. Export the exact authorized, filtered snapshot requested.
7. Preserve tenant/application isolation, privacy and audit provenance.
8. Make unavailable, stale, partial and delayed source data explicit; never substitute fabricated values or zero.
9. Keep calculation/query ownership in analytics services, not browser code.
10. Supply a small approved summary contract for FUN-001.

## 4. Out of scope

- FUN-001 overview dashboard navigation and cross-capability attention summaries.
- Inventing or pre-approving KPI names, targets, formulas, thresholds or interpretations.
- Treating wireframe values as operational data.
- Treating generic report generation/storage as a live analytics pipeline.
- Tenant-wide/platform-wide aggregates for application users without explicit authorization.
- Automatic business actions from KPI thresholds.
- Production activation, deployment, Business UAT or chargeable cloud resources.

## 5. KPI catalogue governance — mandatory before implementation

No KPI names, formulas, targets, thresholds or source systems were supplied in the retrieved FUN-007 inventory. Do not invent them. Each proposed KPI requires approval and this minimum contract:

| Field | Required decision |
|---|---|
| KPI ID/name | Stable identifier and approved business label |
| Business owner | Accountable approver/steward |
| Definition | Exact meaning and inclusion/exclusion rules |
| Formula | Numerator, denominator, aggregation, rounding and null/zero semantics |
| Unit | Typed unit: count, percentage, duration, currency, rate, etc. |
| Grain | Event, transaction, day, week, month or approved grain |
| Scope | Tenant, application, module and permitted roles |
| Source | Authoritative capability/table/event/API and owner |
| Time semantics | Event/processing time, timezone and reporting period |
| Freshness | Source timestamp, refresh cadence and stale threshold |
| Target/threshold | Optional; explicit owner approval and effective dates |
| Dimensions | Approved filters/group-by fields and cardinality limits |
| Drill-down | Authorized detail source and row-level access rule |
| Privacy | Classification, aggregation floor, suppression and retention |
| Version | Definition version, effective date and change approval |
| Reconciliation | Source-of-truth checks and accepted variance |

A KPI is not enabled until definition, source, scope, privacy, freshness and acceptance oracle are approved. Version formula changes; do not silently rewrite historical values.

## 6. Personas and access

- Application Owner: approved KPIs for applications they administer.
- Application Analyst: permitted KPI panels and authorized drill-down.
- Tenant Administrator: tenant-owned applications and approved summaries.
- Finance/Operations role: KPI families explicitly assigned by permission.
- Auditor: read-only definitions, provenance, exports and audit evidence.
- Platform Analyst: platform aggregates only under distinct platform permission and approved aggregation policy.

Resolve identity, tenant and application scope server-side from trusted session and durable assignments. Client-supplied tenant/application IDs are selectors only and must be checked against active authorization. Every query, drill-down and export must use the same bounded authorization context.

## 7. Dashboard information architecture

1. Context bar: authenticated tenant, selected application, timezone and data-as-of state.
2. Filter bar: approved date range, period/grain and definition-supported dimensions.
3. KPI cards: approved label, typed value/unit, period, comparable trend, source timestamp and freshness.
4. Trend area: time series with definition version, missing intervals and source warnings.
5. Breakdown area: approved dimensions; prevent unauthorized/high-cardinality grouping.
6. Detail table: bounded, paginated, permission-checked records.
7. Definition drawer: meaning, formula, owner, source, freshness, version and caveats.
8. Export action: format, snapshot scope/filters/time range, generation status and audit reference.
9. Data-quality panel: unavailable sources, delayed refresh, partial aggregation and reconciliation status.

No sample values are presented as real. Prototype mode must show “ILLUSTRATIVE DATA — NOT CONNECTED”.

## 8. Proposed API contract — design only, not verified routes

- GET /customer/applications/:applicationId/kpis — approved KPI summaries for selected period/filters.
- GET /customer/applications/:applicationId/kpis/:kpiId — definition and detail contract.
- GET /customer/applications/:applicationId/kpis/:kpiId/series — bounded time series.
- GET /customer/applications/:applicationId/kpis/:kpiId/breakdown — approved dimensions.
- POST /customer/applications/:applicationId/kpi-exports — audited export for authorized query snapshot.
- GET /customer/applications/:applicationId/kpi-exports/:exportId — inspect export under same scope.

These are proposed endpoints, not existing implementation claims. Responses should include server-resolved scope, definition/version, period, value/unit, source timestamp, computed timestamp, freshness, provenance, warnings and safe drill-down capability. Large exports should be asynchronous, idempotent, bounded, expiring and application/tenant scoped.

## 9. Calculation, freshness and resilience

- Calculate from authoritative sources or a governed metric layer; never in browser code.
- Distinguish event time, ingestion time, aggregation time and response generation time.
- Define refresh objectives per KPI with source owners; no global SLA is assumed.
- Return FRESH, STALE, PARTIAL, UNAVAILABLE or NOT_CONFIGURED with timestamps/reasons.
- Missing data is null/unavailable, not numeric zero.
- Cache keys include tenant, application, KPI definition version, period, filters and authorization version.
- Recheck authorization for drill-down/export; prevent cache bleed.
- Bound source fan-out, query range, cardinality, rows and export size.
- Partial source failure must be visible; never silently mix periods or definitions.
- Preserve reproducible export snapshot references and exact definition versions.

## 10. Export contract

JSON/CSV/HTML and PDF report-generation utilities exist, but dashboard-connected exports are not evidenced. Integration must:
- export only selected columns and authorized rows;
- retain tenant/application scope, definition version, filters, period, source timestamps and generated timestamp;
- include provenance, units and timezone;
- protect CSV against formula injection; escape HTML and validate themes;
- generate PDF without uncontrolled remote asset fetching;
- record requester, scope, query fingerprint, format, result and expiry;
- prevent cross-tenant/application retrieval and export URL replay;
- test large files, cancellation, timeout and expiry.

## 11. Proposed acceptance scenarios — NOT RUN

1. Unauthenticated request is denied.
2. Tenant A cannot query tenant B metrics.
3. Application A actor cannot query application B metrics unless assigned.
4. Caller cannot override server-resolved tenant/actor context.
5. KPI without approved definition is not published.
6. Formula/version changes are explicit; historical results retain prior version.
7. Value, unit, period and formula match approved test oracle.
8. Source and calculation timestamps are distinct and visible.
9. Stale, unavailable, partial and not-configured are not rendered as zero.
10. Date range and filters are validated and bounded.
11. Unsupported dimensions and excessive cardinality are rejected.
12. Role restrictions apply to each KPI and drill-down.
13. Cross-application/tenant cache isolation holds.
14. Missing, delayed and partial sources are surfaced.
15. Repeated query/definition/source snapshot produces reproducible results within approved tolerance.
16. Export matches selected scope, filters, period, columns and definition version.
17. CSV formula-like strings are neutralized without corrupting real numeric negatives.
18. HTML is escaped and theme inputs validated.
19. PDF preserves provenance and handles supported text safely.
20. Export status/download is authorized, expiring and audited.
21. Large exports are bounded; failure/cancellation is recoverable.
22. Browser shows source freshness, timezone, definition and quality warnings.
23. Responsive/accessibility tests cover all screen sizes and interactive charts/tables.
24. FUN-001 consumes approved summary metrics without duplicating calculation.
25. Exact-head API, database, export and browser tests pass with reproducible evidence.

## 12. Definition of done

Approved KPI catalogue/formulas/owners; authoritative sources and metric pipeline; tenant/application authorization; source and calculation timestamps; freshness/partial failure behavior; trend and drill-down contracts; audited verified exports; responsive accessible UI; FUN-001 summary contract; exact-head integration/browser/security evidence.

**Disposition:** Historical baseline remains **20% — Partial / wireframe**. Prototype-only status is retained. Generic tenant-scoped governed reporting and JSON/CSV/HTML/PDF utilities are related foundations, not a connected application KPI dashboard. KPI catalogue, source integrations, metric API, freshness, drill-down and verified exports remain open. Business UAT remains **HOLD — NOT AUTHORIZED**.
