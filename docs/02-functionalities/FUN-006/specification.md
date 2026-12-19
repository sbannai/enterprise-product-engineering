# FUN-006 — Tenant/application/environment permissions

**Series:** FUN-001–FUN-023 (separate from F-001–F-023)  
**Historical baseline:** **40% — Partial / backend + wireframe** (27-Nov-2026 inventory; preserved, not remeasured).  
**Current assessment:** Substantial tenant/application authorization and application-scoped role foundations exist in mainline. A unified environment-scoped permission model is not evidenced.

## 1. Outcome

Provide least-privilege, auditable access control across tenant, application and execution environment boundaries. Resolve an authenticated actor; prove tenant ownership of the requested application; prove actor membership; resolve active role grants and permissions; enforce policy at protected API/service/data boundaries; and make revocation effective on subsequent requests.

**Critical scope distinction:** the reviewed workflow role catalogue explicitly supports application scope only. Migration 011 says tenant-wide roles are unavailable until a separately reviewed cross-application authorization path exists. Environment appears in audit metadata and execution contexts, but this does not establish environment as an independent grantable role scope. Do not claim tenant-wide or environment-scoped RBAC is complete.

## 2. Historical baseline and mainline evidence

Historical inventory: **40% — Partial / backend + wireframe**. Preserve this figure; no new percentage calculation was performed.

| Layer | Evidence observed in mainline | Assessment |
|---|---|---|
| Tenant owns application | PostgresTenantApplicationAssignmentStore; migration 008_tenant_application_assignments.sql | Durable active/revoked allowlist; expected-version mutations and audit integration |
| Actor belongs to application | PostgresActorApplicationAssignmentStore; migration 007_actor_application_assignments.sql | Durable tenant/actor/application membership, active/revoked state, versioned changes |
| Customer authorization | customer-browser-session-authorization.ts and customer access routes | Trusted identity resolution checks tenant ownership and actor membership |
| Application role catalogue | PostgresWorkflowRoleDefinitionStore; migration 004_workflow_role_definitions.sql | Tenant/application-keyed roles, permission catalogue, status, versioning and RLS |
| Role scope | migration 011_workflow_role_scope_metadata.sql | Explicitly application-only; tenant-wide roles unsupported |
| Permission catalogue | migration 017_workflow_role_permission_catalogue.sql | 24 recognized workflow/provider/asset/peripheral/remote-desktop permissions |
| Actor role assignment | PostgresWorkflowActorRoleAssignmentStore; migration 003_workflow_actor_role_assignments.sql | Durable tenant/application/actor/role grants, active/revoked history and RLS |
| Delegation | PostgresWorkflowRoleDelegationStore; customer-role-delegation-route.ts | Session-authenticated, CSRF-protected, application-scoped, non-escalating delegation |
| Admin UI | admin-actor-application-assignment-ui.ts; customer-role-management-ui.ts | Assignment and role-management interface foundations; not a complete unified policy matrix |
| Environment authorization scope | Reviewed role definitions and migrations | Audit environment labels exist; no independent environment-scoped role grant model established |
| Enforcement coverage | Customer access, role delegation and service-specific authorization modules/tests | Several enforcement paths exist; full cross-service coverage/unified policy decision point remains to be evidenced |

### Authorization invariants

1. Tenant ownership and actor membership are separate checks; both must pass.
2. Role and permission resolution is application-scoped in the reviewed role model.
3. Request-supplied tenant, actor, role or environment label is never authority.
4. Grant/revoke mutations use trusted administrator identity and expected-version concurrency.
5. Delegation cannot self-grant or exceed grantor authority.
6. Revocation denies subsequent protected operations; stale caches must not extend access.
7. Audit environment (production, uat, sandbox) is contextual evidence, not an authorization grant.

## 3. Actors

- Platform Security Administrator: governs global permission catalogue and platform boundaries.
- Tenant Administrator: manages only tenant-owned applications and authorized membership.
- Application Administrator: manages roles and actor grants within assigned applications.
- Role Delegator: grants only delegable roles whose permissions do not exceed grantor authority.
- Application User: receives permissions through active membership and role grants.
- Service/Worker Identity: receives narrowly scoped machine permissions independent of human roles.
- Auditor: reads authorization history and decisions within authorized scope.

## 4. Authorization decision sequence

1. Authenticate using trusted OIDC browser session or approved service identity.
2. Resolve tenant and actor from server-side binding; ignore caller-supplied identity context.
3. Validate requested application identifier.
4. Confirm tenant has an active assignment for the application.
5. Confirm actor has an active assignment to that application.
6. Resolve active application-scoped role assignments and role definitions.
7. Confirm requested permission is recognized, active and allowed for target resource/action.
8. Apply resource-level constraints and additional environment guardrails.
9. Execute only after authorization succeeds.
10. Append audit outcome with tenant, application, actor/service, environment, action, resource and correlation ID, without secrets.

Any failed or unavailable authorization dependency must fail closed.

## 5. Functional requirements

1. Maintain tenant-to-application ownership as a durable, versioned allowlist.
2. Maintain actor-to-application membership independently from tenant ownership.
3. Maintain application-scoped role definitions with stable IDs and descriptions.
4. Maintain a versioned permission catalogue; reject unknown permissions.
5. Assign/revoke roles to actors with expected-version checks and append-only audit.
6. Support role enable/disable and safe impact visibility for existing grants.
7. Enforce role scope as application-only until tenant-wide policy is explicitly designed and approved.
8. Define environment policy explicitly: environment is an execution boundary, not a free-form request claim or audit label.
9. Prevent production grants from being inferred from UAT/sandbox assignments.
10. Bind service/worker identities to dedicated minimal capabilities; do not reuse human roles.
11. Recheck tenant/application and actor/application assignment on every protected request or through a documented bounded revocation-aware mechanism.
12. Recheck active role and permission before sensitive operations and mutations.
13. Enforce resource-level ownership and object scope after role permission passes.
14. Support controlled role delegation only when grantor has access:manage, target role is delegable and non-escalating, and both actors are active in the same tenant/application.
15. Deny self-grant, cross-tenant delegation, cross-application delegation and privilege escalation.
16. Record allow/deny decisions with correlation and environment context; never log credentials or secrets.
17. Provide administrator views for tenant application assignments, actor memberships, role definitions, grants and effective permissions.
18. Provide explainable effective access with source grant, scope, permission and expiry/revocation state.
19. Support immediate revocation semantics and audit resulting denials.
20. Provide break-glass access only through a separately governed, time-bound, approved and audited workflow.
21. Keep UI, API, worker and data-access enforcement aligned; UI hiding is not authorization.
22. Provide test coverage for every service boundary and environment crossing.

## 6. Environment model — design requirement, not implementation claim

Define an explicit policy contract for production, UAT and sandbox:
- Environment is selected from trusted deployment/service configuration, not an untrusted client field.
- A role grant must state whether it is environment-neutral or bound to approved environments.
- Production access requires explicit production authorization; it is not inherited from UAT/sandbox.
- Worker/service credentials are environment-bound and separately scoped.
- Audit events carry the actual trusted environment.
- Cross-environment data access is denied by default and tested.

Current reviewed role definitions use application scope and do not demonstrate environment as a first-class role scope. These are proposed requirements until a reviewed implementation and migration exist.

## 7. Proposed API contract — verify before implementation

| Method | Proposed route | Purpose |
|---|---|---|
| GET | /admin/tenants/:tenantId/application-assignments | Tenant application ownership |
| POST/DELETE | /admin/tenant-application-assignments | Assign/revoke tenant application |
| GET/POST/DELETE | /admin/actor-application-assignments | Actor membership |
| GET/PUT | /admin/applications/:applicationId/workflow-roles | Role catalogue |
| GET/POST/DELETE | /admin/applications/:applicationId/workflow-role-assignments | Role grants |
| GET/POST/DELETE | /customer/applications/:applicationId/workflow-role-delegations | Role delegation |
| GET | /customer/applications/:applicationId/effective-access | Proposed explainable effective access |

Existing assignment/delegation routes are present in source; effective-access is proposed unless verified separately. APIs must derive identity from trusted context, enforce CSRF for cookie-authenticated mutations, validate expected versions and use stable error envelopes.

## 8. Proposed acceptance scenarios — NOT RUN in this documentation update

1. Unauthenticated caller is denied.
2. Tenant without active application ownership is denied before resource access.
3. Actor without active application membership is denied.
4. Tenant ownership and actor membership are necessary but insufficient without required role permission.
5. Unknown or disabled role/permission is denied.
6. Caller cannot elevate access by changing tenant, actor, role, application or environment request fields.
7. Cross-tenant and cross-application role lookups fail closed under RLS.
8. Application-only role scope is enforced; tenant-wide role grant is rejected.
9. UAT/sandbox role does not imply production access.
10. Environment is taken from trusted server configuration, not client input.
11. Service identity cannot use human actor grants and vice versa.
12. Grant/revoke with stale expected version returns conflict.
13. Concurrent role changes serialize and produce deterministic audit history.
14. Delegation requires access:manage, a delegable target role and non-escalating permission subset.
15. Self-grant and cross-application/tenant delegation are denied.
16. Revoked tenant/application membership blocks subsequent protected requests.
17. Revoked role blocks subsequent protected operations.
18. Resource ownership is checked after permission resolution.
19. Authorization service/database outage fails closed.
20. Audit records allow/deny outcome and environment without secrets.
21. UI effective-access summary matches API enforcement.
22. Every protected API, worker and data boundary has exact-head tests.
23. Browser tests cover role management, delegation, revocation and environment isolation.
24. Keyboard/mobile/accessibility review covers administration screens.

## 9. Definition of done

Complete when tenant ownership, actor membership, role catalogue, grants, permission evaluation and environment policy are explicitly modeled and enforced across API/UI/worker/data boundaries; revocation and delegation are race-safe; production is isolated from UAT/sandbox; audit is complete; effective-access UI and exception states are reviewed; and exact-head integration/browser tests and security sign-off are attached.

**Disposition:** Historical baseline remains **40% — Partial / backend + wireframe**. Mainline evidence confirms substantial tenant/application and application-role foundations. Environment-scoped grants, unified effective-permission evaluation, complete cross-service enforcement evidence and end-to-end UI/security validation remain open. Business UAT remains **HOLD — NOT AUTHORIZED**.
