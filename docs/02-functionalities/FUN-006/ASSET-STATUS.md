# FUN-006 Asset and Evidence Status

**Historical baseline:** 40% — Partial / backend + wireframe (27-Nov-2026 inventory; preserved).  
**Current assessment:** substantial tenant/application and application-role backend foundations; unified environment-scoped authorization remains unproven.

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | Scope, requirements, API proposals, acceptance |
| UX/UI specification | Included | Journeys, UI-01–UI-10, responsive/exception states |
| Editable Mermaid workflow | Included | Authorization decision sequence |
| Architecture infographic SVG | Included | Trust boundaries and policy layers |
| Desktop wireframe SVG | Included | Access overview concept |
| Tablet wireframe SVG | Included | Responsive administration concept |
| Mobile wireframe SVG | Included | Responsive cards and policy context |
| Detailed UI-01–UI-10 designs | Pending | Wireframes are representative concepts |
| Detailed exception-state designs | Pending | Cross-environment deny, conflict, revoke, escalation |
| Editable native design source | Pending | Not included |
| PDF exports | Pending | Not generated |
| High-resolution PNG exports | Pending | Not generated |
| High-fidelity prototype | Pending | Not evidenced |
| Product/security/accessibility review | Pending | No sign-off |
| Tenant-to-application ownership | Observed in source | Durable active/revoked store and migration 008 |
| Actor-to-application membership | Observed in source | Durable active/revoked store and migration 007 |
| Application role catalogue | Observed in source | Tenant/application key, RLS, versioned definitions |
| Permission catalogue | Observed in source | Migration 017 extends list to 24 recognized permissions |
| Application-only role scope | Observed in source | Migration 011 explicitly disallows tenant-wide role scope |
| Actor role grants | Observed in source | Store and migration 003, tenant/application scoped |
| Role delegation | Observed in source | Store and session-authenticated route; non-escalating checks |
| Admin assignment/role UI | Partial source evidence | Existing interfaces, not complete unified UX |
| Environment-scoped role grant model | Not evidenced | Audit environment metadata is not a permission scope |
| Unified effective-access view | Not evidenced | Proposed requirement |
| Complete cross-service enforcement | Not verified | Multiple paths exist; systematic coverage pending |
| Exact-head tests/CI | Pending | No tests run for this documentation update |
| Applied migration state on target DB | Not verified | File presence is not applied-ledger evidence |
| Business/security acceptance | Pending | Business UAT HOLD — NOT AUTHORIZED |

## Source references reviewed

- eper/packages/identity/postgres-tenant-application-assignment-store.ts
- eper/packages/identity/postgres-actor-application-assignment-store.ts
- eper/packages/identity/customer-browser-session-authorization.ts
- eper/packages/audit/migrations/007_actor_application_assignments.sql
- eper/packages/audit/migrations/008_tenant_application_assignments.sql
- eper/packages/workflows/postgres-workflow-role-definition-store.ts
- eper/packages/workflows/postgres-workflow-actor-role-assignment-store.ts
- eper/packages/workflows/postgres-workflow-role-delegation-store.ts
- eper/packages/workflows/migrations/004_workflow_role_definitions.sql
- eper/packages/workflows/migrations/011_workflow_role_scope_metadata.sql
- eper/packages/workflows/migrations/017_workflow_role_permission_catalogue.sql
- eper/apps/api/admin-actor-application-assignment-ui.ts
- eper/apps/api/customer-role-management-ui.ts
- eper/apps/api/customer-role-delegation-route.ts
- eper/tests/customer-access-authorization.test.mjs
- eper/tests/admin-actor-application-assignment-api.test.mjs
- eper/tests/tenant-application-assignment-api.test.mjs

Source presence is not proof of test execution, applied migrations, production configuration, complete route coverage or acceptance.

## Completion rule

Do not mark complete until tenant/application/actor/role/environment policy is explicitly modeled; production is isolated from UAT/sandbox; effective access is explainable; UI/API/worker/data boundaries enforce the same policy; revocation/delegation are race-safe; responsive designs and exports are reviewed; and exact-head integration/browser evidence plus security sign-off are attached.
