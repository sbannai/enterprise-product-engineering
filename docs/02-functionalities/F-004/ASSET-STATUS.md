# F-004 asset and evidence status

| Deliverable | Status | Notes |
|---|---|---|
| Functional specification | Drafted | 16 essentials, 12 scenarios, 28 proposed tests, 10 closure work items |
| Supplied infographic | Received | User-provided F-004 RBAC visual |
| Editable Mermaid workflow | Drafted | Access decision and actor-assignment lifecycle |
| Editable SVG infographic | Drafted | Redrawn editable vector source based on supplied visual |
| Full role-to-permission matrix | Illustrative | Must be approved; not a canonical entitlement registry |
| Screen-level UI/UX | Specified; designs pending | Actors, roles, permissions, assignment, effective access, delegation, review, audit |
| Desktop/tablet/mobile variants | Pending | Must be produced and reviewed |
| Interaction/exception states | Specified | Loading, empty, validation, unauthorized, conflict, expiry, success |
| Issue #459 local evidence | Referenced | 125/125 targeted tests described; not a new run |
| Migration 030 | Not executed in supplied evidence | Do not count as applied/deployed |
| Issue #459 changes | Uncommitted in supplied snapshot | Do not count as merged/mainline |
| Full role matrix and revocation runtime | Pending | Requires canonical reconciliation and reproducible evidence |
| UI/API/DB/worker parity | Pending | Full positive/negative and cross-boundary evidence |
| Business acceptance | Not authorized | HOLD |

## Baseline and controls

- Planning baseline: 40% as of 17-Dec-2026; unchanged by this documentation check-in.
- The supplied source reports 125/125 targeted local tests; no new tests were run in this documentation operation.
- The supplied source says migration 030 was not executed and Issue #459 changes were uncommitted at its evidence snapshot.
- No code, schema, migration, deployment or cloud resource changes are included.
- Do not mark F-004 complete or authorize Business UAT without mainline, migration, runtime, UI/UX and acceptance evidence.


## UX/UI source package update — 18-Dec-2026

Added `UX-UI.md` and editable desktop/tablet/mobile SVG wireframe sources under `wireframes/`. The package records role-based journeys, screen inventory, responsive behavior, key interaction/exception states and accessibility review requirements. These are conceptual design assets, not implementation evidence or design-owner approval. Native Figma/equivalent source, PNG/PDF exports, rendered visual review and sign-off remain outstanding.
