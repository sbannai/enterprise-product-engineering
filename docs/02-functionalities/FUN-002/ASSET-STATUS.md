# FUN-002 Asset and Evidence Status

**Functionality:** Register/manage applications  
**Status:** Draft documentation package; not accepted  
**Historical baseline:** 20% / Partial — wireframe (27-Nov-2026 inventory); retained, not remeasured.

| Asset / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | Target registry lifecycle, current evidence, boundaries, contract, scenarios and DoD |
| UX/UI specification | Included | Role journeys, screen inventory, interaction/exception states, responsive behavior and accessibility |
| Editable Mermaid workflow | Included | Registration and management flow; separates registry, tenant ownership and actor membership |
| Architecture infographic SVG | Included | Editable vector architecture overview |
| Desktop wireframe SVG | Included | Registry list / registration / detail concepts |
| Tablet wireframe SVG | Included | Responsive tablet concept |
| Mobile wireframe SVG | Included | Responsive mobile concept |
| PDF exports | Pending | Not generated/committed in this check-in |
| PNG exports | Pending | Not generated/committed in this check-in |
| Complete screen-level UI package | Pending | Current SVGs show a responsive registry overview concept; dedicated screen designs for UI-02–UI-09 and detailed state variants remain to be authored |
| High-fidelity interactive prototype | Pending | SVGs are low-fidelity design wireframes, not interactive prototypes |
| Role-based design review | Pending | Product, platform admin, tenant admin and accessibility review required |
| Canonical requirements mapping | Pending | Preserve approved 228 requirements / 38 chapters; confirm exact mapping |
| Registry CRUD implementation | Not established | No canonical create/edit application registry evidenced |
| Tenant assignment backend | Source observed | Store, migration and tests exist on main; applied migration/current runtime not verified here |
| Actor membership backend | Source observed | Store, migration and tests exist on main; applied migration/current runtime not verified here |
| Assignment admin UI | Source observed | Same-origin assignment console exists; not a registry CRUD UI |
| Exact-head tests | Not run | Proposed 28 scenarios are not executed evidence |
| Browser/accessibility validation | Pending | No browser run in this documentation task |
| Business acceptance | Pending | No acceptance claimed; Business UAT HOLD — NOT AUTHORIZED |

## Mainline source references reviewed

- `eper/packages/identity/postgres-tenant-application-assignment-store.ts`
- `eper/packages/identity/postgres-actor-application-assignment-store.ts`
- `eper/packages/audit/migrations/007_actor_application_assignments.sql`
- `eper/packages/audit/migrations/008_tenant_application_assignments.sql`
- `eper/apps/api/admin-actor-application-assignment-ui.ts`
- `eper/tests/tenant-application-assignment-api.test.mjs`
- `eper/tests/postgres-tenant-application-assignment-store.test.mjs`
- `eper/tests/postgres-actor-application-assignment-store.test.mjs`

Source presence is not proof of applied migrations, exact-head test execution, deployment or business acceptance.

## Completion rule

Do not mark FUN-002 complete until the application registry create/edit/publish lifecycle, tenant assignment and actor membership are integrated; responsive role-based UI, duplicate and exception states, durable persistence, authorization, atomic audit, exact-head tests and reviewed exports are evidenced separately.
