# F-017 Asset & Evidence Status

| Asset / evidence | Status | Notes |
|---|---|---|
| Canonical source requirements | Located | `eper/docs/tenant-notification-center-firebase.md` on main |
| Functional specification | Included | Draft, requirements-led; APIs/data entities explicitly illustrative |
| Editable technical workflow | Included | Mermaid source; not a runtime diagram |
| Editable architecture infographic source | Included | SVG; conceptual target architecture |
| Editable UX/UI wireframe source | Included | SVG with desktop overview and mobile inbox concepts |
| UX/UI screen inventory and interaction spec | Included | `UX-UI.md` |
| High-fidelity UI component source | Pending | No production component implementation claimed |
| Infographic PDF/PNG exports | Pending | Source SVG committed; exports not generated/verified |
| Workflow SVG/PDF/PNG exports | Pending | Mermaid source committed; rendered exports not generated/verified |
| API/DB traceability | Pending | Proposed routes/entities require canonical source reconciliation |
| Implementation traceability | Partial review | Original requirements found; campaign scheduler wake migration observed; no FCM runtime identified in targeted search |
| Migration application status | Not checked | No database access or migration execution performed |
| Automated tests | Not run | 32 proposed scenarios in specification |
| Browser / responsive validation | Not run | No integrated F-017 UI verified |
| Acceptance / UAT | Not accepted | Business UAT HOLD — NOT AUTHORIZED |

## Historical baseline
20% from the controlled 46-functionality tracker. Retained without remeasurement. This is a planning estimate, not a verified current implementation percentage.

## Read-only source review
- Main contains `eper/docs/tenant-notification-center-firebase.md`, a requirements specification that says runtime implementation has not started.
- Main contains `eper/packages/campaign-scheduler/migrations/005_campaign_execution_wake_notifications.sql`. It emits PostgreSQL `NOTIFY` as a post-commit campaign-worker wake hint; durable campaign execution rows remain authoritative. This is not an F-017 Notification Center or Firebase implementation.
- Targeted indexed code searches for FCM/Firebase messaging, Notification Center delivery and device registration returned no matches. Search absence is not proof of absence; a full repository/runtime audit remains open.

## UX/UI status
- Conceptual desktop and mobile wireframe source included.
- Personas, role matrix, screen inventory, interaction states, responsive behavior, accessibility criteria and 12 UX acceptance scenarios included in UX-UI.md.
- High-fidelity visual design, component source, exported image assets and browser evidence remain pending.

## Scope / governance
Documentation and design artifacts only. No application code, DB schema, migration, secrets, Firebase project, provider activation, test send, external notification, deployment or cloud resource was changed. No tests are represented as passed. No production readiness or Business UAT claim.


## Responsive design source update — 18-Dec-2026

Added editable SVG wireframes for desktop, tablet and mobile under `wireframes/`. These supplement the existing conceptual UX/UI specification and original wireframe source. They are not production components or high-fidelity approved screens. Rendered visual inspection, native design project, PNG/PDF exports, browser/accessibility validation and design-owner approval remain outstanding.

FCM remains disabled by default; this update does not enable Firebase, create credentials, send test notifications or activate a provider.
