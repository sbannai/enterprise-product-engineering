# FUN-022 — Production deployment readiness UX/UI

**Recorded assessment:** Controlled API hosting foundation; release blocked. Historical percentage not established in retrieved controlled record.

## Roles and journeys

- Release manager: selects immutable candidate and opens a readiness record.
- Service/platform owner: confirms platform, service, target and operational ownership.
- Build/release engineer: records source SHA, workflow, artifact ID and digests.
- Security owner: reviews identity, access, secrets, network, protected environment and threat controls.
- Database owner: confirms target DB, migration, backup, restore and durability.
- Operations owner: reviews health, logs, metrics, alerts, on-call and rollback.
- QA/UAT lead: manages target preflight and synthetic smoke evidence.
- Business owner: separately authorizes and accepts Business UAT.
- Release authority: records production GO/NO-GO for exact artifact and window.

## Proposed screen inventory

| Screen | Purpose |
|---|---|
| DEP-UI-01 Candidate overview | Commit, workflow, artifact ID/digest, package version and promotion status |
| DEP-UI-02 Platform decision | Platform/service, target, owner, region/plan and approval record |
| DEP-UI-03 Environment readiness | HTTPS host, TLS, protected environment, reviewers and config/secret readiness |
| DEP-UI-04 Runtime topology | API/worker processes, health path, ports, persistence and resource constraints |
| DEP-UI-05 Data readiness | DB identity, migration ledger, backup/restore, durability and compatibility |
| DEP-UI-06 Security review | Runtime identity, secrets, network, tenant boundaries, audit and vulnerability status |
| DEP-UI-07 Target preflight | Approved host, expected build ID, health response and workflow evidence |
| DEP-UI-08 Synthetic smoke | Six capability family case results, timestamps and deployed SHA |
| DEP-UI-09 Observability | Logs, metrics, traces, alerts, SLO thresholds and on-call routing |
| DEP-UI-10 Rollback readiness | Last-known-good artifact, trigger thresholds, owner and rehearsal evidence |
| DEP-UI-11 B01/UAT gates | E1–E13 evidence state and separate business authorization |
| DEP-UI-12 Release decision | Explicit GO/NO-GO tied to artifact, environment, change and approver |

## Interaction rules

- Default release state is HOLD.
- Candidate identity is immutable after approval; a changed artifact reopens affected evidence.
- A green build or health check cannot enable production GO by itself.
- UAT and production targets are visually and operationally distinct.
- Missing platform decision, non-durable storage, unverified database, missing rollback or missing owner blocks production readiness.
- UAT API enablement is off by default and any approved temporary activation requires an explicit bounded window, synthetic tenant/principal, secret handling and disablement confirmation.
- No deployment or migration is initiated from the readiness dashboard without separate approval and approved execution procedure.
- Scanner worker remains a separate POS/till deployment concern, not part of the API runtime.
- Gate status must be text-labelled, not color-only; evidence shows source SHA and freshness.

## Responsive behavior

**Desktop:** candidate metadata across top; platform/environment cards; gate matrix; evidence/rollback sidebar.

**Tablet:** grouped readiness sections with expandable evidence; sticky candidate and HOLD state.

**Mobile:** summary-first, one readiness control per card, exact build SHA and target details in collapsible sections, explicit blocked reasons.

## States

Candidate unverified; digest mismatch; platform undecided; target unapproved; TLS/host pending; environment unprotected; UAT endpoint disabled; UAT endpoint temporarily enabled; build SHA mismatch; health unavailable; synthetic smoke failed; DB ephemeral/in-memory; migration pending; worker missing; alert coverage incomplete; rollback unapproved/unrehearsed; B01 gate blocked; UAT unauthorized; production release blocked; release approved for exact artifact/window; rollback invoked.

## Design status

SVG wireframes in this package are conceptual. Native editable Figma/equivalent sources, detailed high-fidelity screens, interaction-state prototypes, PDF/high-resolution PNG exports, responsive browser/device validation, accessibility review and design sign-off remain pending.
