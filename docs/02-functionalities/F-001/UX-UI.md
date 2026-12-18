# F-001 — UX/UI Design Specification

**Design status:** Initial responsive design source added; design-owner review pending.  
**Evidence boundary:** Conceptual UX for the specified execution-routing capability. This is not a claim that these screens exist in the deployed application.

## Users and access
- **Platform Admin / Architecture Owner:** inspect capability-family registry, operation routes, versions and governance status.
- **Application Admin:** inspect only the routes and operations available to assigned tenant/application scope; no platform-wide mutation.
- **Support / Auditor:** read-only, permission-scoped trace inspection with redaction.

## Primary journey
1. Open the Execution Routing workspace.
2. Review six capability families and the controlled-registry status.
3. Select an operation to inspect its schema/version and owning capability.
4. Inspect route validation, policy decision, dispatch and persistence/outbox outcome.
5. Open a correlated execution trace; review sanitized request/result and audit reference.
6. For an unavailable or denied operation, inspect the stable reason and next authorized action.

## Screen inventory
| Screen | Purpose | Primary actions |
|---|---|---|
| Routing overview | Show six families, registry state and route health | Filter, open family |
| Capability detail | Show owned operations and contract versions | Inspect operation |
| Operation detail | Show schema, policy requirements and destination | View contract, simulate safely |
| Execution trace | Show validation → authorization → dispatch → persistence → response | Inspect sanitized trace |

## Interaction and exception states
- Loading: skeleton rows and explicit loading label.
- Empty: explain that no routes match the selected scope; offer clear filters.
- Registry unavailable: show stale/unavailable state; do not imply route approval.
- Unauthorized: deny detail access and avoid leaking route or tenant metadata.
- Invalid contract: show stable error code and field-level validation without secrets.
- Policy denied: show denied outcome and policy reference to authorized users only.
- Dispatch failure: distinguish retryable from terminal failure; expose correlation ID.
- Partial persistence/outbox failure: show recovery-required state; never display success prematurely.
- Read-only roles: hide mutation affordances and enforce server-side authorization regardless of UI.

## Responsive behavior
- **Desktop (1440):** persistent family navigation, overview cards, operation table and trace detail pane.
- **Tablet (900):** collapsible family navigation; cards become two columns; trace details stack below selection.
- **Mobile (390):** single-column cards, compact family selector, operation rows become stacked summaries; trace steps are vertical and actions remain reachable.

## Accessibility and visual review requirements
Use semantic headings, labelled controls, visible keyboard focus, non-color status text, adequate contrast, 44px minimum touch targets where practical, and accessible names for icon-only controls. Validate keyboard order, screen-reader announcements, zoom/reflow and contrast before sign-off.

## Source assets
Editable SVG sources are in `wireframes/` for desktop, tablet and mobile. These are vector source assets, not a native Figma project. PNG/PDF exports and design-owner approval remain outstanding.


## Failure and recovery interaction design — 18-Dec-2026

The failure catalogue and proposed acceptance scenarios are maintained in `FAILURE-RECOVERY.md`. The UI must distinguish these outcomes rather than using one generic error banner:

- **Rejected:** request did not dispatch or the requested transition was not accepted.
- **Denied:** policy/entitlement prevented dispatch; show only safe reason categories.
- **Retryable failure:** transient failure is known and retry is safe under the operation's idempotency contract.
- **Outcome unknown:** dispatch or commit may have occurred; disable duplicate submission and offer status reconciliation where supported.
- **Pending delivery:** durable work is queued, but provider delivery/completion is not yet confirmed.
- **Recovery required:** automated recovery stopped or evidence is incomplete; show an authorized support reference.
- **Terminal failure:** no further automatic retry; expose only authorized remediation actions.

For each state, show a stable error category, correlation/request reference where safe, last confirmed stage, and a clear next action. Do not expose stack traces, credentials, raw policy rules, SQL errors or unredacted payloads. Retry buttons must be hidden/disabled unless the server contract confirms the operation is safe to retry; UI controls never replace server-side authorization.

Responsive behavior: on mobile, render the stage history as a vertical timeline; keep the state label and next safe action visible without horizontal scrolling. On tablet and desktop, show the stage timeline beside the redacted request summary. Screen-reader announcements must distinguish denied, pending, unknown and completed states.
