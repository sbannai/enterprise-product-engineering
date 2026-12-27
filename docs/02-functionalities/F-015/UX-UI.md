# F-015 — UX/UI Design Specification

**Design status:** Initial responsive design source added; KPI catalogue, data ownership, privacy and UI review pending.  
**Historical baseline:** 0% (preserved; not remeasured).  
**Priority:** Proposed P1; controlled inventory confirmation remains open.

## Roles
Platform/Product Admin governs shared KPI definitions. Customer Admin views authorized tenant applications and preferences. Application Manager configures permitted app settings/alerts. Department Manager/Analyst sees assigned dimensions. Operations/Support sees authorized freshness/worker health. Worker calculates using scoped service identity. Auditor reviews definition/provenance/exports.

## Primary journeys
**Explore KPIs:** resolve actor and application scope → load only published, entitled KPI definitions → display value, unit, period, definition version, freshness and quality → open permitted trend/drill-down → audit export.
**Configure alert:** choose approved KPI and scope → set threshold/window/cooldown/route within policy → validate → save version → show active/inactive state. Alert delivery is separately governed and not implicitly enabled.
**Investigate stale data:** identify last successful refresh and source domain → inspect sanitized calculation run → show missing/delayed/invalid data explicitly; never present stale values as current.

## Screen inventory
| Screen | Purpose |
|---|---|
| KPI overview | Application-scoped summary cards and freshness |
| KPI catalogue | Approved definitions, units and ownership |
| KPI detail | Trend, period, formula version and provenance |
| Drill-down | Authorized dimensions and source-domain links |
| Alert rules | Threshold, window, cooldown and routing |
| Data freshness | Refresh status, source delays and quality |
| Export history | Authorized, audited report generation |

## States
Loading, no published KPIs, no permission, stale, source unavailable, delayed events, invalid denominator, partial calculation, definition changed, alert suppressed/cooldown, export queued/failed and historical version unavailable. Null, zero and missing must be visually distinct.

## Responsive behavior
Desktop: KPI grid, filter rail, trend/detail panel. Tablet: compact grid and stacked trend panels. Mobile: single-column KPI cards, concise period/freshness labels, accessible trend summaries and no reliance on chart color alone.

## Accessibility / review
Provide text summaries for charts, labelled units/time windows, keyboard-operable filters, table alternatives, accessible threshold controls, clear UTC/local timezone display, visible stale-data indicators, contrast and screen-reader review. Confirm each KPI formula/source/owner before publication.

## Traceability and assets
Map every displayed measure to approved catalogue version, source domain, calculation run, API and authorization rule. SVGs are editable vector sources, not native design projects. PDF/PNG exports, visual review, approved catalogue and owner sign-off remain pending.
