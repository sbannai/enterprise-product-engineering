# FUN-004 — UX/UI Design Specification
## Run history and execution status

**Historical baseline:** 20% — Partial / simulation.  
**Design maturity:** Target screen specification; no completed run-history UI was established in the inspected mainline source.

## 1. Personas and journeys

### Customer Admin / operations user
1. Select an authorized application.
2. Open Workflow Runs.
3. Filter by workflow, status, date range, business reference or permitted actor.
4. Open a run and inspect canonical status, current activity, version and timestamps.
5. Review chronological actions and traceable errors.
6. Refresh the run state and see the last successful refresh.
7. Follow permitted support/escalation links without changing the historical record.

### Workflow actor / approver
1. Open runs visible to the actor's role and application permissions.
2. Review current activity and permitted action state.
3. Inspect the prior activity/approval trail.
4. Distinguish waiting-for-data from active work and terminal states.

### Auditor / support
Read-only inspection of transition metadata, correlation IDs, version/digest and authorized diagnostics. Sensitive payloads remain redacted by default.

## 2. Screen inventory

| ID | Screen | Main elements | Required states |
|---|---|---|---|
| UI-01 | Application / run landing | Application context, Workflow Runs entry, permission scope | Loading, unauthorized, no assigned apps |
| UI-02 | Run list | Run ID, workflow, business ref, status, current activity, updated time | Loading, empty, no results, service error |
| UI-03 | Filter and search | Status, workflow, date range, business ref, actor, clear filters | Invalid range, unsupported filter, no results |
| UI-04 | Run detail summary | Canonical status, workflow/version/digest, current activity, timestamps, actor | Loading, not found, access denied, stale refresh |
| UI-05 | Transition timeline | Ordered action events, actor, from/to activity, version, timestamp | Empty history, integrity warning, partial read |
| UI-06 | Event diagnostics | Correlation IDs, safe error codes, outbox delivery status separated from run status | Pending, processing, delivered, dead-letter, redacted |
| UI-07 | Refresh / stale state | Last successful refresh, refreshed-at, retry affordance | Network unavailable, stale data, refresh failure |
| UI-08 | Export / audit access (conditional) | Redaction summary, purpose, permission and audit notice | Disabled, denied, export pending/failed |

## 3. Information hierarchy

### Run list
- Primary: workflow name and run ID.
- Secondary: business reference and current activity.
- Status: canonical instance state, rendered as text plus icon/semantic label.
- Time: last update and creation timestamp, consistently localized with timezone disclosure.
- Avoid status-only color cues; preserve readable labels and filters.

### Run detail
- Header: status, workflow name, run ID, business reference.
- Definition: pinned version and digest.
- Current state: activity, optimistic version, created/updated/completed times.
- Timeline: chronological transitions, action, actor, prior/resulting version, correlation reference.
- Diagnostics: separate panel for event-delivery and safe error metadata.
- Sensitive payloads are hidden/redacted by default.

## 4. Exception and interaction states

- **Empty:** no workflow runs exist for the selected application; provide clear next step without implying execution has been enabled.
- **No results:** filters return no runs; preserve filter context and offer clear filters.
- **Unauthorized:** explain insufficient access without disclosing whether a specific run exists.
- **Not found:** use for missing or cross-scope run identifiers.
- **Waiting for data:** explain what dependency is outstanding; do not show as ordinary running.
- **Terminal:** completed, rejected, cancelled and failed states are visibly distinct and read-only.
- **Stale:** show last successful refresh and stale indicator; do not silently show stale data as live.
- **Integrity warning:** history is incomplete or inconsistent; do not invent missing events.
- **Service failure:** show safe error code/correlation ID and retry guidance; never display stack traces.
- **Outbox state:** label as event delivery diagnostics, not workflow completion.
- **Idempotent replay:** indicate original result; do not duplicate timeline item.
- **Redaction:** explicitly mark omitted sensitive fields.

## 5. Responsive behavior

### Desktop (1440px)
- Filter rail across top or left; full-width paginated run table.
- Run detail uses summary panel and chronological timeline with separate diagnostics side panel.
- Sticky context header with application and scope.
- Table columns can be resized/hidden without losing run ID or status.

### Tablet (768–1024px)
- Compact filter row with collapsible advanced filters.
- Run table shifts to key columns and horizontally scrolls within the table container only.
- Detail and timeline stack; diagnostics collapse to a drawer.

### Mobile (320–430px)
- Run list becomes stacked cards with workflow, run ID, status, current activity and updated time.
- Filters open in a full-screen sheet; selected filter chips remain visible.
- Detail summary and timeline become a single-column sequence.
- Long UUIDs and correlation IDs wrap or use copy controls; no page-level horizontal overflow.
- Status and timestamps remain visible without color dependence.

## 6. Accessibility requirements

- Semantic table on desktop with a card/list alternative for mobile.
- Keyboard-operable filters, pagination, timeline and detail navigation.
- Status conveyed by text and icon, never color alone.
- Live region announces refresh outcome and newly loaded data without excessive announcements.
- Logical heading structure, visible focus, accessible names and error summary.
- Respect reduced motion and browser zoom.
- Minimum touch target 44×44 CSS px.
- Verify 320, 375, 390, 768, 1024 and 1440 CSS px.

## 7. Design review checklist

- [ ] Customer Admin, actor, approver and auditor journeys reviewed.
- [ ] Run list, filters, detail, timeline and diagnostics screens designed.
- [ ] All loading/empty/denied/not-found/stale/error/integrity states illustrated.
- [ ] waiting_for_data and all terminal states distinguished.
- [ ] Instance status and outbox delivery status are separate.
- [ ] Payload redaction and audit-access rules approved.
- [ ] Desktop/tablet/mobile variants reviewed.
- [ ] Keyboard and screen-reader timeline alternative reviewed.
- [ ] API → PostgreSQL instance/transition → audit traceability mapped.
- [ ] Editable design source and SVG/PDF/high-resolution PNG exports committed.
- [ ] Browser evidence captured on exact candidate commit.

**Evidence boundary:** This is a target UX/UI specification, not proof that the run-history UI currently exists or has been browser-verified.
