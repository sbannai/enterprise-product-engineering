# FUN-018 — Asset and evidence status

**Functionality:** Campaign scheduler and governed AI/CRM agents  
**Historical baseline:** 40% — Partial (inventory estimate; not remeasured).  
**Package status:** Draft documentation package; review required.

| Deliverable | Status | Evidence / disposition |
|---|---|---|
| Functional specification | Draft included | Scheduler lifecycle, worker safety, agent governance, controls and proposed acceptance |
| UX/UI specification | Draft included | Role journeys, screen inventory, responsive behavior and exception states |
| Acceptance/test catalogue | Draft included | Proposed scenarios, explicit NOT RUN state and evidence capture requirements |\n| Dependencies and decision register | Draft included | Cross-system dependencies, safe defaults and owner decisions |\n| Editable Mermaid workflow | Draft included | Campaign schedule, dispatch fence and agent review boundaries |
| Architecture infographic SVG | Draft included | Scheduler, worker, provider boundary and agent governance |
| Desktop wireframe SVG | Draft included | Schedule/execution monitor and agent review concept |
| Tablet wireframe SVG | Draft included | Responsive operational console concept |
| Mobile wireframe SVG | Draft included | Responsive status, incident and draft review concept |
| Native editable design source | Pending | No Figma/equivalent source supplied |
| PDF/high-resolution PNG exports | Pending | Not rendered or verified |
| Full screen/state variants | Pending | Screen inventory and state catalogue exist; full visual design remains open |
| Source traceability | Partial | Mainline source paths are listed in specification; exact main SHA and requirement IDs need capture |
| Migration application evidence | Open | Migration source exists; target database identity and ledger not verified |
| Scheduler/API/worker exact-head test evidence | Open | Test sources exist; no current exact-head run results claimed |
| PostgreSQL dispatch-race evidence | Open | Test is opt-in and intentionally skips without isolated test DB; no pass claimed |
| Agent durable persistence evidence | Open | PostgreSQL store source exists; target runtime selection not verified |
| Provider adapter readiness | Blocked/pending | Deployment-owned adapter and authorization/integration proof required; external dispatch stays disabled |
| UI/API end-to-end evidence | Open | Source tests exist; complete browser/device workflow not validated |
| Security/operations review | Pending | Worker DB role, consent/policy and incident recovery review required |
| Design-owner acceptance | Pending | Not performed |
| Business UAT | Not authorized | HOLD — NOT AUTHORIZED |

## Evidence rules

- Source code and migration files do not prove target database application.
- Test source presence does not prove tests passed; skipped PostgreSQL race test is not evidence.
- Worker or API build success does not prove provider dispatch or Business UAT.
- Agent approval is not execution and must not be represented as a side effect.
- External sending, publishing and CRM writes remain disabled absent separate approval and deployment-owned adapter evidence.
- Historical 40% is not a current completion estimate.
- This documentation package does not change application code, database, migrations, deployment, provider configuration or cloud resources.
