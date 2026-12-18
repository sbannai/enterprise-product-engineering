# FUN-023 — Navigation across eight wireframe screens UX/UI

**Historical baseline:** 20% — prototype representation.  
**Current design evidence:** existing static clickable wireframe source on main; detailed native design source and review evidence remain pending.

## User journey

1. User opens the EPER wireframe workspace.
2. Overview is selected by default.
3. User selects a destination from the navigation.
4. The corresponding screen becomes visible; selected navigation item, title and breadcrumb update together.
5. User can navigate from in-screen cross-links, such as overview shortcuts to capabilities, payments, workflow and UAT.
6. At tablet/mobile widths, navigation adapts without hiding destinations.
7. User can collapse/expand the desktop sidebar and use keyboard focus to navigate.
8. Preview/sample-data notices remain visible; navigation does not imply server persistence.

## Screen and navigation inventory

| Key | Destination | Key interaction |
|---|---|---|
| dashboard | Product overview | Entry screen and shortcut cards |
| capabilities | Capability families | Explore capability family cards and requirement path |
| payments | Payment desk | Sample payment preview only; no live gateway |
| receipt | Receipt preview | Preview/print layout; not a legal invoice |
| workflow | Workflow studio | Draft step preview; no production execution |
| access | Roles & access | Illustrative role matrix and role preview |
| reports | Reports & audit | Sample audit/report exploration |
| uat | Business UAT readiness | Entry-gate visibility; not authorization |
| support | Feedback & Ticketing | Additional ninth route; separately scope/reconcile |

## Responsive behavior observed/documented

- Desktop: full sidebar with text labels, active state, title and breadcrumb.
- Tablet: compact sidebar/icon navigation; content cards reflow.
- Mobile: app shell becomes a single-column layout; navigation is sticky and horizontally scrollable; screen content uses available width.
- Navigation remains one shared control surface across all screen sections.

## Accessibility and interaction requirements

- All navigation items must be keyboard reachable and activatable.
- Focus indicator must remain visible against sidebar and active states.
- Active destination must be exposed semantically (for example, `aria-current="page"` or equivalent).
- Icon-only responsive navigation must have accessible names/tooltips.
- Maintain logical focus order and announce screen changes where required.
- Avoid conveying active/blocked state through color alone.
- Support reduced motion and sufficient contrast.
- Cross-links must use the same navigation handler rather than duplicating screen-switch logic.

## Exceptions and edge states

- Unknown navigation key: no transition; current screen remains stable.
- Target screen missing: fail safely and retain current view with a clear non-sensitive message.
- Duplicate screen key: validation error during build/test.
- Screen title or breadcrumb mapping missing: fail validation.
- Mobile nav overflow: contained horizontal scroll with keyboard access.
- Viewport resize during navigation: selected screen remains selected.
- Browser back/forward: behavior must be explicitly designed; current source does not establish URL/history synchronization.
- Refresh/deep link: persistence of selected screen is not established.
- API unavailable: local navigation remains available; optional support API interaction reports its own access/network state.

## Design evidence still required

The current HTML prototype is a useful clickable implementation reference, not a substitute for a complete editable design package. Native editable Figma/equivalent source, detailed high-fidelity screen/state coverage, exported PDF and high-resolution PNGs, browser/device screenshots, accessibility review and design sign-off remain pending.
