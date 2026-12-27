# FUN-001 — Overview dashboard UX/UI

**Design status:** Functional UX/UI specification; no browser validation claimed.  
**Historical status:** Prototype only (22-Oct-2026 workbook); current-main static proof of concept.

## Information architecture

Overview is the landing surface for the authenticated workspace. It inherits active tenant and selected application context. It is not a replacement for FUN-007 analytics or capability-owned queues.

## Role-based variants

- Customer User: assigned application cards, own permitted workflow activity, support status and navigation.
- Application Admin: selected application's operational summary, pending approvals, workflow health and exceptions.
- Tenant Admin: tenant-wide application overview with authorized application drill-down.
- Platform Admin/Support: explicitly permissioned platform summary; tenant details require separate scope authorization.
- Auditor: read-only summary with evidence/source references and timestamps.

## Screen regions

1. Workspace header: EPER identity, active tenant, authorized application selector, role context and profile/session actions.
2. Page heading: Overview, reporting period and last refreshed time.
3. KPI card grid: 3–6 prioritized metrics with value, unit, period, source timestamp, freshness and drill-down.
4. Attention queue: items needing action, severity, count, owner/capability and authorized destination.
5. Execution/activity trend: bounded trend only after metric definition and real source data exist; no mock chart in live mode.
6. Recent activity: authorized event summaries with timestamp, actor display, action, outcome and safe reference.
7. Quick links: role-aware applications, workflows, support, assets, payments, notifications, audit and reports.

## Primary journeys

### First load
Authenticate → resolve tenant/role server-side → resolve assigned applications → select authorized scope → request overview summary → show loading skeleton → render fresh/partial/empty/error states.

### Change application
Open selector → choose from authorized applications → clear previous scope data immediately → request new scope → server revalidates membership → render new metrics/activity or safe denial.

### Investigate a metric
Open card by keyboard or pointer → navigate to owning capability → owning API reauthorizes scope → show detail or access denied. Dashboard never grants access through a client-supplied tenant ID.

### Source failure
Timeout/unavailable → preserve successful cards → mark failed card unavailable/partial → show last successful timestamp if cache policy allows → safe retry → never replace missing value with zero.

## Visual hierarchy and behavior

Calm, high-contrast workspace shell. Prioritize role-relevant metrics and action queue; progressively disclose detail in owning modules. Labels and units are explicit; status is never color-only. Use timezone-aware timestamps. No illustrative values in live mode; demo mode has persistent DEMO DATA label. Loading placeholders preserve layout.

## Interaction states

Loading; first-use empty; no authorized applications; permission denied; fresh/stale/partial/unavailable/timeout/retrying metrics; application switch pending; empty activity; restricted drill-down; session expired; offline shell with timestamp only if approved cache policy permits.

## Responsive layout

- 1440px: 4-column KPI grid, two-column trend/attention region, activity panel.
- 1024px: 3-column KPI grid, stacked lower panels.
- 768px: 2-column cards and stacked trend/activity.
- 390px and 375px: single-column cards, compact context header, no horizontal scrolling.
- 320px: single-column minimum; labels wrap; no page overflow.

## Accessibility

Semantic landmarks/headings; keyboard selector/cards; visible focus; screen-reader announcements for refresh/errors; chart text summary/table alternative; adequate contrast; no color-only status; reduced motion; accessible loading; practical touch targets.

## Security and privacy

Never render previous tenant's data during scope switch. Avoid raw actor IDs, email addresses, sensitive resource names or secrets in activity. Hidden controls are not authorization. No platform metrics for customer roles.

## UX acceptance

Role-specific browser tests must cover desktop/tablet/mobile, keyboard/screen reader, scope switching, stale/partial/error/empty states and authorized/denied drill-down. Not executed by this package.
