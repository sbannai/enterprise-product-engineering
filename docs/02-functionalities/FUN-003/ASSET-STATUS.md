# FUN-003 Asset and Evidence Status

**Functionality:** Flow studio and workflow editing  
**Evidence baseline:** main commit `4697bf7a4718b1d36c211076b4185c5b590fa273` (17-Dec-2026 source snapshot).  
**Historical status:** Backend draft/publish foundations implemented; editor remains prototype / initial vertical slice. No numeric estimate asserted.

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | Current source evidence, lifecycle, roles, rules, API, requirements, gaps and proposed scenarios |
| UX/UI specification | Included | Role journeys, UI-01–UI-11, exception states, responsive/accessibility requirements |
| Editable Mermaid workflow | Included | Draft → validate → save → publish → immutable version → runtime |
| Architecture infographic SVG | Included | Registry, authoring, validation, durable draft, publisher, immutable runtime and audit |
| Desktop wireframe SVG | Included | Studio workspace concept |
| Tablet wireframe SVG | Included | Responsive two-zone concept |
| Mobile wireframe SVG | Included | Single-column authoring concept |
| Screen-level UI-01–UI-11 designs | Pending | Current wireframes are representative concepts, not all detailed screens |
| Interaction/exception-state designs | Pending | Detailed state variants and graph accessibility alternative remain to be authored |
| Editable source beyond SVG | Pending | No native design-system source/prototype project included |
| PDF exports | Pending | Not generated/committed |
| High-resolution PNG exports | Pending | Not generated/committed |
| High-fidelity interactive prototype | Pending | Existing application UI is a prototype/vertical slice, not reviewed design deliverable |
| Product/design/accessibility review | Pending | No review sign-off attached |
| Mainline backend source | Observed | Draft store, publisher, UI and migration source found |
| Migration applied to target test bed | Not verified | Migration file presence is not applied-ledger evidence |
| API/PostgreSQL/browser test source | Observed | Test files exist; this task did not execute them |
| Exact-head CI/test evidence | Pending | No tests run for this documentation change |
| Customer OIDC browser integration | Open | Existing pilot uses mapped Customer Admin bearer-token configuration |
| Multi-condition visual rule editor | Open | Domain evaluator supports nested groups; UI has a simple condition form |
| Drag/drop graph editing | Open | Not established |
| Actor-role assignment inside studio | Open | Separately administered |
| Publication approval/maker-checker | Open | Must not be inferred from publish endpoint |
| Business acceptance | Pending | Business UAT HOLD — NOT AUTHORIZED |

## Mainline source references reviewed

- `eper/docs/workflow-studio-and-access.md`
- `eper/apps/api/admin-workflow-ui.ts`
- `eper/packages/workflows/postgres-workflow-definition-draft-store.ts`
- `eper/packages/workflows/workflow-definition-publisher.ts`
- `eper/packages/workflows/migrations/014_workflow_definition_drafts.sql`
- `eper/tests/workflow-definition-draft-api-concurrency.test.mjs`
- `eper/tests/postgres-workflow-definition-draft-store.integration.test.mjs`
- `eper/tests/workflow-definition-publisher.test.mjs`
- `eper/tests/customer-workflow-studio.browser.e2e.mjs`

Source presence is not proof of successful execution, applied migrations, deployment or acceptance.

## Completion rule

Do not mark FUN-003 complete until screen-level UI and exception-state assets, accessible graph editing, role/tenant/application boundaries, durable versioned draft/publish lifecycle, runtime rule routing, approval policy, exact-head tests, browser/accessibility evidence and business review are satisfied.
