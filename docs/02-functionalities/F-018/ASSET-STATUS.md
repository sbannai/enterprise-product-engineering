# F-018 Asset & Evidence Status

| Asset / evidence | Status | Notes |
|---|---|---|
| Controlled functionality title | Confirmed | Campaign scheduler and governed AI/CRM agents |
| Historical planning baseline | Preserved | 40% from 27-Nov-2026 tracker; not remeasured |
| Canonical agent build plan | Located | `eper/docs/SALES_MARKETING_CRM_AGENT_PLAN.md` |
| Agent prototype boundary document | Located | `eper/docs/crm-sales-marketing-agents.md` |
| Campaign operations runbook | Located | `eper/packages/campaign-scheduler/OPERATIONS.md` |
| Functional specification | Included | Campaign + CRM/Sales/Marketing governance |
| UX/UI design package | Included | Screen inventory, role journeys, state matrix, responsive/accessibility |
| Editable Mermaid workflow | Included | Campaign and agent lifecycle |
| Editable architecture infographic SVG | Included | Conceptual target architecture |
| Editable desktop/mobile wireframe SVG | Included | Placeholder content, not implementation |
| Main-branch source foundations | Observed | Campaign scheduler store/worker/API/UI/migrations; agent contracts/store/worker/routes/UI |
| Current exact-head CI | Not checked | Repository presence is not CI proof |
| Migration ledger / DB application | Not checked | No database operation performed |
| PostgreSQL concurrency/failure tests | Not run here | Source tests exist; exact run evidence pending |
| Provider adapter / live send | Not enabled or verified | Deployment-owned adapter required; no live dispatch |
| Agent model provider / CRM connectors | Not enabled or verified | Template/rule prototype and durable slices require runtime reconciliation |
| Browser/responsive/accessibility validation | Not run | Wireframe is conceptual |
| Rendered infographic/workflow exports | Pending | Editable sources only |
| Acceptance / Business UAT | Not accepted | HOLD — NOT AUTHORIZED |

## Repository evidence observed on main
- Campaign scheduler: PostgreSQL store, schedule/execution migrations 001–006, worker/worker runtime, adapter contract, wake listener, API UI and operations runbook.
- Agent foundation: agent contracts, workflows, PostgreSQL agent store, worker, job routes, console, tools configuration UI, and plan/source documents.
- Test source files exist for campaign API/store/worker, dispatch authorization, PostgreSQL dispatch race and worker restart; agent contracts, migration/lifecycle contracts, worker entrypoint/workflows and PostgreSQL worker lifecycle.

Presence of files/tests does not establish they were applied, executed, passed, or accepted on current PR head. The campaign worker requires explicit enablement and a deployment-owned adapter. Agent approval does not execute side effects.

## Open evidence
1. Verify current consolidated PR head CI and all relevant checks.
2. Verify local migration ledger for campaign and agent schemas without applying migrations.
3. Run campaign PostgreSQL race/restart tests only against isolated approved disposable test DB, if authorized and available.
4. Verify exact-head agent lifecycle/identity/tenant authorization tests.
5. Validate campaign adapter authorization and downstream idempotency in a sandbox only after explicit approval.
6. Complete integrated browser, responsive and accessibility evidence.
7. Map accepted behaviors to canonical 228 requirements / 38 chapters.

## Governance
This package is documentation/design only. No code, DB schema, migration, provider secret, campaign activation, worker activation, external send, CRM write, publication, audience export, spend, deployment or chargeable cloud resource was changed. No tests are claimed as run. Business UAT remains **HOLD — NOT AUTHORIZED**.


## Responsive design source update — 18-Dec-2026

Added editable SVG wireframes for desktop, tablet and mobile under `wireframes/`. These supplement the existing conceptual UX/UI specification and original wireframe source. They are not production components or high-fidelity approved screens. Rendered visual inspection, native design project, PNG/PDF exports, browser/accessibility validation and design-owner approval remain outstanding.

Human approval remains separate from dispatch and agent side effects. No campaign activation, CRM write, publication, audience export or spend is authorized.
