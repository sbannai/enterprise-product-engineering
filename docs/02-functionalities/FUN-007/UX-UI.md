# FUN-007 — UX/UI Design Specification
## Application KPI dashboard

**Historical baseline:** 20% — Partial / wireframe. Prototype only; wireframe values illustrative and export action unverified.

## 1. Role journeys

- **Application Owner:** selects an authorized application, reviews approved KPI cards/trends, opens metric definition and permitted drill-down, exports filtered snapshot.
- **Application Analyst:** applies supported period/dimension filters, compares periods only where semantically valid, inspects source freshness and quality warnings.
- **Tenant Administrator:** selects only an application in the tenant's active assignment set and views permitted summaries.
- **Finance/Operations role:** accesses only KPI groups explicitly assigned to that role.
- **Auditor:** reviews definition versions, source provenance, export history and calculation timestamps without changing definitions.

## 2. Screen inventory

| ID | Screen | Content | States |
|---|---|---|---|
| UI-01 | KPI dashboard | Context, filters, cards, trend/breakdown panels | Loading, no definitions, no data, partial, stale, error |
| UI-02 | KPI detail | Definition, formula, owner, trend and period | Unavailable, changed definition, no history |
| UI-03 | Filter panel | Date range, grain, approved dimensions | Invalid range, unsupported filter, too many values |
| UI-04 | Breakdown | Approved dimension chart/table | Empty, suppressed, cardinality limit |
| UI-05 | Drill-down | Authorized source rows, pagination, provenance | Denied, expired, no records, source timeout |
| UI-06 | Definition drawer | Meaning, formula, source, unit, freshness, version | Draft/unapproved, retired, version mismatch |
| UI-07 | Export configuration | Format, columns, filters, scope and period preview | Invalid selection, too large, permission denied |
| UI-08 | Export status/history | Pending, ready, failed, expired, audit reference | Retryable failure, expired download |
| UI-09 | Data quality/freshness | Source timestamp, compute time, freshness and warnings | Stale, partial, delayed, unavailable |
| UI-10 | KPI catalogue administration | Definition approval/versioning and ownership | Draft, review, approved, retired, conflict |

## 3. Information hierarchy

- Keep tenant and selected application visible in a persistent context bar.
- Label every card with approved KPI name, unit, period, source-as-of timestamp and freshness.
- Use trend arrows only when comparison periods and formulas are comparable.
- Show No data, Not configured, Stale and Unavailable as distinct states.
- Do not display fake zeroes or prototype sample values as operational metrics.
- Make definition/formula and source details accessible from every KPI.
- Charts have equivalent data tables and text summaries.
- Export preview shows scope, filters, time range, columns, definition version and data-as-of timestamp.

## 4. Interaction and exception states

- **Not connected/prototype:** persistent “ILLUSTRATIVE DATA — NOT CONNECTED” banner; disable or clearly label simulated export.
- **No KPI catalogue:** explain no approved metrics are configured; do not populate sample cards.
- **No application assignment:** deny access without leaking other application identifiers.
- **Stale data:** retain value only with prominent as-of time and stale label, under approved policy.
- **Partial source:** show which sources are missing and affected cards.
- **Unavailable source:** show retry guidance and correlation reference; never substitute zero.
- **Definition changed:** show version and period boundary; do not silently compare incompatible series.
- **No drill-down permission:** keep aggregate only if allowed; deny details clearly.
- **Export too large:** request narrower range/approved filters; do not silently truncate.
- **Export expired:** explain expiry and require a new authorized request.
- **Unauthorized scope switch:** reject and restore last authorized application.
- **Source outage:** preserve filters but mark results unavailable; do not present stale cache as current.

## 5. Responsive behavior

**Desktop (1440px):** 4-column KPI cards, 2-column trend/breakdown panels, persistent filter/context row, right-side definition drawer, full-width drill-down table.

**Tablet (768–1024px):** 2-column cards, stacked trend and breakdown, filter drawer, definition drawer as overlay, compact table with controlled horizontal scroll.

**Mobile (320–430px):** single-column cards/charts; filters in full-width sheet; definition/export as stacked panels; tables become labelled records/cards; chart summary precedes chart; application context and freshness remain visible; no page-level horizontal overflow.

## 6. Accessibility

Semantic headings and labelled filters; keyboard-operable chart alternatives; table equivalents; text and icon labels for freshness; no color-only trend signals; sufficient contrast; visible focus; 44×44 CSS px touch targets; screen-reader announcements for filter/refresh/export status; support zoom/reduced motion. Test 320, 375, 390, 768, 1024 and 1440 CSS px.

## 7. Design review checklist

- [ ] KPI catalogue and labels approved by named business owners.
- [ ] UI-01–UI-10 detailed designs and interaction states complete.
- [ ] No illustrative value can be mistaken for live data.
- [ ] Tenant/application scope visible and enforced in every view.
- [ ] Definition, formula, unit, source, timestamps and freshness discoverable.
- [ ] Partial/stale/unavailable/no-data/permission-denied states designed.
- [ ] Chart alternatives and responsive table states complete.
- [ ] Export preview, pending/ready/failed/expired states designed.
- [ ] Desktop/tablet/mobile designs reviewed.
- [ ] Editable native source and SVG/PDF/high-resolution PNG exports committed.
- [ ] Accessibility/security/product review and browser evidence attached.

**Evidence boundary:** this document defines target design; prior KPI screen remains a prototype, not a completed analytics UI.
