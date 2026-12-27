# FUN-023 — Navigation across eight wireframe screens

**Canonical historical baseline:** **20% — prototype representation**.  
**Baseline source:** controlled 46-functionality inventory entry retrieved for FUN-023; preserve as historical, not a fresh measurement.  
**Mainline source reviewed:** `4697bf7a4718b1d36c211076b4185c5b590fa273`.  
**Identity:** FUN-023 is distinct from F-023, “Application peripheral management”.

## 1. Purpose

Provide a coherent navigation experience across the eight canonical wireframe screens, keeping the selected screen, navigation highlight, page heading and breadcrumb synchronized. Navigation must remain usable across desktop, tablet and mobile layouts and must not imply that prototype content is authenticated, persisted, or operationally accepted.

## 2. Canonical eight-screen set

The mainline wireframe UI and its existing source-level test identify these eight screens:

| Order | Screen | Internal screen key |
|---:|---|---|
| 1 | Product overview | `dashboard` |
| 2 | Capability families | `capabilities` |
| 3 | Payment desk | `payments` |
| 4 | Receipt preview | `receipt` |
| 5 | Workflow studio | `workflow` |
| 6 | Roles & access | `access` |
| 7 | Reports & audit | `reports` |
| 8 | Business UAT readiness | `uat` |

**Inventory reconciliation note:** the current mainline navigation additionally exposes a ninth screen, **Feedback & Ticketing** (`support`). The existing `wireframes-ui.test.mjs` label assertion enumerates the eight canonical screens above and does not include Feedback & Ticketing. The package preserves the eight-screen historical scope and records the extra support route as an additive navigation item requiring inventory/owner reconciliation; it is not silently counted as one of the original eight.

## 3. Mainline source evidence

Reviewed on main at the stated commit:

- `eper/apps/api/wireframes-ui.ts` — static clickable prototype HTML, navigation markup, screen sections, `go(name)` navigation handler, click listeners, page-title and breadcrumb updates, theme and role preview controls, collapsible sidebar, and responsive breakpoints.
- `eper/tests/wireframes-ui.test.mjs` — source-level test expects the eight screen labels, served `/wireframes` HTML, responsive viewport and tablet/mobile CSS contracts, click-listener presence, theme switcher, role switcher and collapsible navigation markers.
- `eper/apps/api/server.ts` — server implementation inspected as the broader route context; this documentation package does not alter it.
- `eper/docs/releases/2026-10-31/EPER_Wireframe_Specification_v2.html` — dated design specification marked preview/not-live evidence.
- `eper/docs/requirements/EPER_WIREFRAME_V34_REQUIREMENTS_RECONCILIATION.md` — preserves the approved 228 requirements / 38 chapters and classifies v34-derived workspace requirements as additive draft candidates, not approved replacements.

### Navigation behavior observed in source

- `go(name)` validates the screen key against the navigation-name map.
- It toggles the active `.screen` section and active `[data-screen]` navigation item.
- It updates the page title and breadcrumb.
- Navigation click listeners call the shared handler.
- The prototype includes responsive viewport metadata and tablet/mobile breakpoints; the mobile layout collapses the app shell and makes the navigation horizontally scrollable.
- A collapsible sidebar control and theme/role preview controls are present.
- The POC uses illustrative sample data and client-side preview behavior. Payment is not processed and receipt preview is not a legal invoice. The support screen can optionally call its protected API after explicit bearer-token entry; this is a separate guarded support interaction, not proof of operational end-to-end navigation.

## 4. Functional requirements

1. Present all eight canonical destinations with stable labels and unique internal keys.
2. Reject unknown screen keys without leaving the UI in an inconsistent state.
3. Keep active navigation item, visible screen, page title and breadcrumb synchronized.
4. Support navigation from sidebar items and in-screen cross-links.
5. Preserve keyboard-operable controls, visible focus, accessible names and meaningful active-state semantics.
6. Prevent horizontal page overflow at supported viewport widths; contain intentional horizontal navigation scrolling.
7. Collapse or adapt navigation for tablet/mobile while retaining access to all destinations.
8. Ensure navigation remains independent of API availability; a route transition must not require data writes.
9. Keep prototype/sample-data warnings visible and avoid presenting previews as persisted or accepted transactions.
10. Treat Feedback & Ticketing as a separately identified additive route pending scope reconciliation.
11. Maintain distinct labels for preview, authenticated API interaction and operational status.
12. Validate real browser behavior at supported viewport sizes before declaring UI/UX complete.

## 5. Out of scope

- Implementing business workflows, payment processing, legal receipts, production authentication, server-side RBAC, durable persistence or external provider actions.
- Replacing or changing the approved 228-requirement baseline.
- Treating the support API's optional authenticated interaction as evidence that all eight screens are API-integrated.
- Authorizing Business UAT or production deployment.

## 6. Acceptance criteria

- Exactly the eight canonical destinations are documented and traceable to their source keys.
- Every destination is reachable from the intended navigation control and any declared cross-link.
- Selected screen, active nav state, title and breadcrumb remain consistent after every transition.
- Unknown keys and missing screen targets fail safely.
- Keyboard, focus, accessible labels and active-state semantics pass review.
- Desktop, tablet and mobile layouts are validated in real browsers at agreed viewport sizes.
- No unintended horizontal overflow, clipped controls or inaccessible navigation.
- Preview-only data and actions remain clearly labelled; no unsupported claims of persistence or business acceptance.
- The additional Feedback & Ticketing route is explicitly dispositioned by the owner without renumbering FUN-023.
- Test results, screenshots, viewport sizes, browser versions and reviewer sign-off are attached before completion is claimed.

## 7. Status boundary

Historical inventory baseline remains **20% — prototype representation**. Mainline source contains an implemented static navigation prototype and a source-level test definition. This documentation task did not execute that test, conduct browser/device validation, establish accessibility conformance or obtain design review. No operational completion or UAT acceptance is claimed.
