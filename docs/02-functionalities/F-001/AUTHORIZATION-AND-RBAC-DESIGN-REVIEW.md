# F-001 — Authorization and RBAC Design Review

**Review date:** 20-Dec-2026  
**Criterion:** L3-04 — Role and permission model  
**Review type:** Authoring-level cross-artifact consistency and control-gap review  
**Disposition:** READY FOR INDEPENDENT SECURITY / PRODUCT / ARCHITECTURE REVIEW  
**Authority boundary:** This is not an independent security assessment, policy approval, implementation verification, penetration test, design sign-off or UAT approval.

## 1. Sources inspected

- `RBAC-PERMISSION-MATRIX.md`
- `IDENTITY-AUTHENTICATION-AUTHORIZATION-TENANT-ISOLATION.md`
- `WORKFLOW-ORCHESTRATION-AUTHORIZATION-APPROVAL-AND-SEPARATION-OF-DUTIES.md`
- `WORKFLOW-ORCHESTRATION-UX-UI.md`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`

## 2. Canonical authorization decision sequence

The design shall evaluate applicable controls as distinct, ordered gates. This is a proposed decision sequence for review, not a claim that every production route currently implements it:

1. **Authentication:** establish a trusted principal from the configured session or credential boundary.
2. **Tenant ownership:** establish that the requested application is actively assigned to the tenant.
3. **Actor membership:** establish that the principal is actively assigned to that application.
4. **Role assignment:** resolve current active role membership and active role definition within the same tenant/application.
5. **Operation permission:** evaluate the requested action against the current permission catalogue and resource scope.
6. **Module entitlement:** independently confirm that the capability/module is enabled for the applicable tenant/application.
7. **Business approval / SoD:** where the action requires approval, evaluate the host-owned policy, proposal binding, eligible approvers, quorum and conflicts.
8. **Resource/data scope:** constrain the exact record and fields available to the action.
9. **Action-time recheck:** re-evaluate revocation, expiry, scope, policy and expected version at command submission and again for queued/worker execution as applicable.
10. **Audit:** record the decision and relevant identity, scope, policy/version, reason and correlation evidence without leaking protected payloads.

A missing, ambiguous, stale or unavailable mandatory control must not silently degrade to allow. The exact order and atomicity at each route remain an API/architecture conformance obligation.

## 3. Cross-artifact findings

| Area | Evidence found | Review finding | Required closure |
|---|---|---|---|
| Authentication and identity | OIDC Authorization Code + PKCE direction, issuer/subject binding, secure opaque browser sessions, CSRF controls and privileged subject binding are documented | Strong source-level foundations; deployment-wide IdP configuration, key custody, route coverage and release-head end-to-end evidence remain open | Identity operations evidence and exact route-level assurance; no production certification inferred |
| Tenant/application boundaries | Separate tenant-to-application ownership and actor-to-application membership are checked by the browser-session resolver; durable role membership is scoped to both | The two assignment boundaries must remain independent. Tenant/application IDs supplied by the client are not authority | Confirm all protected F-001 API, worker, list, export and trace paths use the trusted scope resolver |
| Workflow permissions | Observed keys include workflow:view, workflow:act, workflow:approve, workflow:admin, role:assign and access:manage | `workflow:admin` inheritance is limited to view/act; it does not imply approve, role assignment or access management. Keep this explicit in route policy and UX | Approve catalogue ownership/versioning and route-to-permission mapping |
| Role catalogue | Durable role definitions contain tenantId, applicationId, roleId, permissions, status and delegable flag; supported permission keys are constrained | Store-level structure is not proof of complete API authorization or execution-route enforcement | Confirm exact mutation/read route authorization, audit and optimistic-concurrency behavior |
| Capability entitlement | Execution route checks `capability.execute` against module mapping and fails closed when entitlement enforcement is unavailable/denied | Entitlement is separate from workflow role permission. Do not merge the key into the role catalogue without controlled decision and contract change | Decide relationship and document exact enforcement point; retain both independent checks until approved |
| Actor-specific execution authorization | RBAC source review says the current UAT execution route does not demonstrate resolving an arbitrary logged-in actor's durable workflow-role assignment before capability execution | **Material integration gap.** Entitlement presence is not proof of actor permission | Close through approved actor/session-to-role-to-operation binding, or record an explicit authorized exception and compensating control; do not claim complete authorization |
| Approval / SoD | Host-owned approval authorizer, proposal digest binding, quorum, conflict exclusion, immutable decision, delegated identity and action-time checks are specified | Policy model is coherent but roles, thresholds, quorum modes, conflict groups, expiry and exception authority remain unratified | D-004 decision with approved matrix and negative/boundary cases |
| Delegation | Delegation binds principal, scope, action, expiry, reason, policy version, revocation and delegator/delegate identity | Proposed non-subdelegation and inherited conflict constraints are design defaults, not owner-approved business policy | Ratify delegate eligibility, counting, expiry, sub-delegation and conflict semantics |
| Revocation and cache | Design expects revocation to affect subsequent requests and queued actions to recheck authority | Maximum stale authorization interval and cache invalidation contract are not specified | Approve revocation propagation/consistency bound and verify each enforcement path |
| Platform administration | Platform-admin privilege domain is separate from customer role/session and has a bounded permission set | Cross-tenant support/governance access, break-glass and emergency authority need explicit policy | Ratify platform-admin scope, time-bound elevation, notification and independent review |
| Support/auditor scope | Support diagnostics are redacted; auditor is read-only; export is separate permission | Exact field-level redaction and export authority/retention are not approved | Security/Audit owner approves field classification and export policy |
| UX | Screens show scope, acting/delegated identity, approval stage, denial states and safe reason codes | UX correctly treats UI as advisory. The RBAC table's “A — allow by default in proposed UX” could be mistaken for a runtime grant | Clarify that A is only a proposed persona-to-action design indication; no runtime access exists without explicit active grant and all independent gates |

## 4. Important interpretation of the proposed persona matrix

The persona matrix is conceptual, not a seeded role catalogue. Its legend uses “A” to mean a proposed UX default for review. It must **not** be interpreted as:
- an actual grant to every person holding that job title;
- an application-wide permission default;
- a bypass of tenant/application assignment;
- a bypass of capability entitlement;
- an approval or self-approval grant; or
- an override of resource-level scope and redaction.

Runtime authorization remains deny-by-default and requires an explicit, active, scoped grant plus every applicable independent gate. Product and Security must approve the actual persona/role mapping before it is treated as policy.

## 5. Permission and action separation to preserve

| Action family | Proposed independent control | Important separation |
|---|---|---|
| View workflow/configuration | Explicit workflow read permission + tenant/application membership + resource scope | View does not imply execute or inspect sensitive fields |
| Execute capability | Actor-specific operation authorization + module entitlement + business preconditions | `capability.execute` is not interchangeable with `workflow:act` |
| Approve | Host approval policy + eligible approver + proposal digest + quorum + SoD | `workflow:admin` or designer/publisher role does not imply approval |
| Assign role | `role:assign` + same-scope actor/role + active administrator authority | Does not imply permission to edit role definitions |
| Edit role/permission definition | `access:manage` + expected-version + audit + scoped store | Does not imply platform-wide access |
| Retry/recover/replay | Dedicated action permission + eligible operation state + idempotency/reconciliation + current authority | Operational support role does not imply unrestricted side effects |
| Export audit evidence | Explicit export grant + tenant/resource scope + redaction/retention policy | Read access does not imply export |
| Platform administration | Separate trusted platform credential and bounded platform permission | Must not inherit customer session permissions |

## 6. Proposed negative acceptance coverage

The existing RBAC catalogue includes F001-RBAC-01 through F001-RBAC-18; the approval/SoD catalogue includes AUTH-001 through AUTH-024. They remain **proposed, not executed**. For L3-04 review, ensure at minimum that the test plan explicitly covers:

- Missing, revoked, disabled, expired and cross-tenant/application assignments.
- Role permission present but module entitlement absent, and vice versa.
- `workflow:admin` not implying approve, role:assign or access:manage.
- Client-forged tenant, application, actor, role or permission claims.
- Actor-specific role resolution on every protected execution route.
- Role update stale-version conflict and unknown permission rejection.
- Revocation between page load, command submission and queued worker execution.
- Maker/self-approval, beneficiary conflict, quorum distinctness and stale proposal digest.
- Delegate scope, expiry, revocation, non-subdelegation and no privilege expansion.
- Support payload redaction, auditor mutation denial and separately permissioned export.
- Policy/assignment store outage and indeterminate decision fail-closed behavior.
- Platform-admin/customer-role separation and unauthorized break-glass attempt.

Expected results must be tied to the approved role/action/resource/scope matrix and policy values. Do not invent numeric thresholds or role grants. Test source presence is not test execution evidence.

## 7. Owner decisions and dependencies

| Decision | Register ID | Status | Required evidence |
|---|---|---|---|
| Canonical RBAC and entitlement boundary | D-006 | PENDING | Approved permission catalogue, role/action/resource/scope matrix, independent entitlement relationship and deny/override semantics |
| Approval authority and SoD | D-004 | PENDING | Approved approver eligibility, conflict groups, quorum, self-approval, delegation and high-risk action policy |
| API route/contract enforcement | D-007 | PENDING | Route-by-route trusted identity and authorization contract, owner, version and conformance evidence |
| Capability data scope | D-009 | PENDING | Approved tenant vs tenant/application boundary and matching RLS/key/API/UI model |
| Recovery authority | D-014 | PENDING | Approved retry/reconcile/replay/compensation operator authority and worker service-identity boundary |
| Security risk method | D-012 | PENDING | Approved risk/severity method and acceptance authority |
| Audit/evidence access | D-013 | PENDING | Approved evidence read/export roles, field redaction, retention and custody |

## 8. Review disposition

**READY FOR REVIEW** is retained for L3-04. The documents describe a layered, deny-by-default authorization architecture and a broad proposed acceptance catalogue. The actor-specific capability execution binding is an explicit open integration gap, not a completed control. Persona mapping, permission catalogue ownership, revocation consistency, platform/support/auditor scope and approval policy require owner decisions and independent review.

No roles, grants, assignments, delegation, approval policy, identity-provider configuration, application code, database schema, migration, deployment or cloud resource was changed. No tests were executed. Business UAT remains **HOLD — NOT AUTHORIZED**.
