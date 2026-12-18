# F-003 asset and evidence status

| Deliverable | Status | Notes |
|---|---|---|
| Specification | Updated | 17 essentials, 8 scenarios, 30 proposed tests, 12 closure work items; user-initiated assisted creation and suggestion guardrails added |
| Editable Mermaid workflow | Drafted | Separate configuration and execution lifecycles |
| Editable SVG infographic | Updated | Two-lifecycle architecture overview plus user-initiated assisted-creation rule |
| Supplied infographic | Received | User-provided F-003 visual |
| Full UI/UX screen designs | Pending | Studio, Designer, Rule Builder, Simulation, Publication Review, Task Inbox, Instance Detail, Delivery Operations |
| Role-based user journeys | Specified | Customer Admin, Process Owner, Workflow User, Approver, Platform Admin |
| Desktop/tablet/mobile variants | Pending | Must be produced and reviewed |
| Interaction and exception states | Specified | Loading, empty, validation, unauthorized, conflict, unavailable, success |
| Test catalogue | Updated | F003-T01 through F003-T30; execution evidence not newly produced |
| Historical CI/test evidence | Referenced | Specific existing slices only; not a fresh run |
| User-initiated assisted creation & suggestions | Specified; implementation not verified | Explicit user initiation, advisory-only suggestions, scoped reference retrieval, provenance, editable drafts and separate publish approval |\n| Full Rule Engine | Partial/open | Authoring, versioning, explainability and designer integration |
| Split-store/MongoDB runtime | Open | Cross-store state and authorization consistency |
| Production outbox operations | Open | Host, restricted worker pool, approved dispatcher, supervision, alerts |
| Mainline source/evidence reconciliation | Pending | Verify referenced commits, workflows and test artifacts |
| Business acceptance | Not authorized | HOLD |

## Baseline and controls

- Historical implementation estimate: 35%, unchanged and not independently remeasured.
- The previously recorded 74/74 targeted tests and workflow CI checks are historical evidence for specific slices only, not a new test run in this documentation session.
- Source acceptance checkboxes are assertions to verify, not completion proof.\n- AI must never autonomously create, save, modify, activate or publish workflows. Suggestions remain side-effect-free until explicit user acceptance and initiation.
- Do not enable live external dispatch or authorize Business UAT based on this documentation package.
- No code, database, migration, deployment or cloud resource changes are authorized by this package.


## UX/UI source package update — 18-Dec-2026

Added `UX-UI.md` and editable desktop/tablet/mobile SVG wireframe sources under `wireframes/`. The package records role-based journeys, screen inventory, responsive behavior, key interaction/exception states and accessibility review requirements. These are conceptual design assets, not implementation evidence or design-owner approval. Native Figma/equivalent source, PNG/PDF exports, rendered visual review and sign-off remain outstanding.
