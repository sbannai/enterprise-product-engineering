# F-001 — Role-Based Access Control and Permission Matrix

**Status:** Proposed F-001 product/UX authorization model; implementation mapping and owner approval required.  
**Review basis:** Read-only inspection of mainline at the current repository source.  
**Evidence boundary:** This matrix is a design proposal. It does not claim that the proposed persona names are seeded roles or that every permission is enforced by the F-001 execution routes.

## 1. Authorization model: distinct control layers

F-001 must display authorization as the result of all applicable controls, not a single role label.

| Layer | What it answers | Mainline evidence | F-001 design rule |
|---|---|---|---|
| Authentication | Who is making the request? | UAT and local capability routes use configured bearer tokens; other customer APIs resolve browser/session identity. | Do not treat a role name or tenant ID supplied in a request body as proof of identity. |
| Tenant/application assignment | Is the actor assigned to this tenant and application? | Durable assignment stores are tenant/application scoped; actor-role assignment queries join active actor and tenant application assignments. | Deny access outside both assignment boundaries. |
| Application role | Which application-scoped permissions are assigned to the actor? | Workflow role definitions contain tenantId, applicationId, roleId, permission list, status and delegable flag. | Role names are tenant/application-managed data, not global hard-coded personas. |
| Operation authorization | Is the actor allowed to perform this specific action? | Workflow permissions include workflow:view/act/approve/admin, role:assign and access:manage; action-approval authorization is supplied by a host callback and fails closed when missing/denied. | Check permission per operation and resource, server-side. |
| Module entitlement | Is the capability/module included and enabled for this tenant/application/role? | F-001 UAT route requires entitlement enforcement and checks permissionKey `capability.execute` for a requirement-to-module mapping. | Entitlement is an independent gate; a role grant alone does not bypass it. |
| Resource/data scope | Which records and fields may be read or changed? | Stores use tenant/application scope and PostgreSQL row-level security in relevant role stores. | Apply scope and redaction to every list, detail, export and trace query. |
| Approval / separation of duties | Is a separate approval required for this side effect? | Action-approval authorizer contract delegates policy to the host; EPER explicitly does not invent canonical approver roles, thresholds or dual-control policy. | Approval roles and thresholds remain owner-defined; do not assume an administrator may approve their own high-risk action. |

## 2. Mainline permission vocabulary observed

### Workflow permission type

The workflow configuration service defines:

- `workflow:view`
- `workflow:act`
- `workflow:approve`
- `workflow:admin`
- `role:assign`
- `access:manage`

The helper `workflowPermissionGranted` treats `workflow:admin` as satisfying `workflow:view` and `workflow:act`. It does not automatically grant `workflow:approve`, `role:assign` or `access:manage`.

### Durable workflow-role permission catalogue

The PostgreSQL workflow role definition store additionally enumerates:

- Provider connection: `provider.connection.create`, `provider.connection.read`, `provider.connection.bind`, `provider.connection.validate`, `provider.connection.rotate`, `provider.connection.revoke`.
- Customer asset: `customer.asset.upload`.
- Peripheral: `peripheral.register`, `peripheral.configure`, `peripheral.read`, `peripheral.activate`, `peripheral.suspend`.
- Remote desktop: `remote_desktop.session.request`, `remote_desktop.consent.accept`, `remote_desktop.control.grant`, `remote_desktop.consent.revoke`, `remote_desktop.session.start`, `remote_desktop.session.stop`.

These keys are evidence of the current role permission vocabulary, not proof that each one belongs in F-001's routing UI or is enforced by the capability execution route.

### Capability entitlement

The UAT execution route checks `permissionKey: "capability.execute"` against a module key mapped from the requirement ID. The route requires entitlement enforcement to be enabled and fails with configuration/service errors if the entitlement gate is missing or unavailable. A denied entitlement returns a forbidden response.

**Critical distinction:** `capability.execute` is not listed in the workflow role permission catalogue inspected here. Do not merge it into that catalogue without a separately reviewed contract and implementation.

## 3. Proposed F-001 personas and access matrix

The following are conceptual personas for the routing workspace. They are not asserted to be preconfigured EPER role IDs. Actual role names, grants and assignments must be provisioned by the authorized tenant/application administrator and approved policy.

Legend: **A** = allow by default in proposed UX; **C** = conditional on explicit grant/policy; **—** = deny by default.

| Capability / action | Platform governance admin | Application admin | Execution operator | Support | Auditor |
|---|---:|---:|---:|---:|---:|
| View platform-wide taxonomy/configuration | A | — | — | C | C |
| View assigned application's route catalogue | C | A | C | C | C |
| View contract/schema metadata | A | A | C | C | C |
| Execute an operation | — | C | C | — | — |
| View own permitted execution status | C | A | A | C | C |
| View detailed execution trace | C | C | C | C | C |
| View redacted operational diagnostics | C | C | C | A | C |
| View sensitive payload fields | — | C | C | — | — |
| Retry an operation | — | C | C | — | — |
| Initiate recovery/replay | — | C | C | C | — |
| Assign application roles | — | C | — | — | — |
| Change role permission grants | — | C | — | — | — |
| Change global taxonomy / routing policy | A | — | — | — | — |
| Approve high-risk action | — | C* | — | — | — |
| Export audit evidence | C | C | — | — | C |

*Approval must be controlled by the host-owned action-approval policy. A user must not gain approval authority merely by being an Application Admin. Self-approval and dual-control behavior require explicit policy.

The table is a proposed default posture for UX and requirements review. The final permission matrix must be a controlled, owner-approved artifact with explicit resource scope and deny-overrides semantics.

## 4. Operation-level permission mapping (proposed)

| F-001 operation | Required workflow permission / policy | Independent entitlement / condition |
|---|---|---|
| View assigned route list | `workflow:view` or explicit read grant | Tenant and application assignment |
| View operation detail | `workflow:view` or explicit read grant | Scope and field-level redaction |
| Execute requirement | Dedicated execution authorization policy | `capability.execute` module entitlement for the mapped module |
| View own execution receipt | Explicit operation-read permission | Same tenant/application; ownership policy |
| View another actor's trace | Explicit trace/audit-read permission | Authorized scope and redaction |
| Retry safe operation | Dedicated retry permission and idempotency contract | Original operation must be eligible for retry |
| Recover/replay failed work | Dedicated recovery permission and approved recovery policy | Evidence of recoverable state; duplicate protection |
| Assign role to actor | `role:assign` | Actor and role must belong to same active tenant/application scope |
| Change role definitions | `access:manage` | Expected-version check, audit evidence, scoped role store |
| Approve governed action | Host policy operation such as `approve_proposal` | Approval validity, proposal binding and separation-of-duties rules |
| Export evidence | Explicit audit export permission | Redaction, retention and tenant scope |

The current F-001 execution route's observed entitlement check is not equivalent to a complete actor-specific permission decision. Its UAT configuration uses a configured tenant, principal, application and role key. The route source reviewed does not demonstrate that it resolves an arbitrary logged-in actor's durable workflow-role assignment before capability execution. Treat this as an integration gap to close or explicitly accept through design authority—not as a completed control.

## 5. Role and assignment lifecycle

1. An authorized administrator creates or updates a role definition within one tenant/application.
2. The definition contains a unique role ID, display name, explicit permission list, delegable flag, active/disabled status and version.
3. An authorized administrator assigns the role to an actor in the same tenant/application.
4. Runtime authorization considers only active tenant/application assignment, active actor assignment, active role definition and the requested permission.
5. Role changes and assignments must be audited with actor, changed-by identity, expected version and correlation reference.
6. Revocation or disablement must take effect for subsequent authorization checks; cached grants must not outlive the approved invalidation policy.
7. Cross-tenant or cross-application role reuse is denied unless a separately governed, explicit delegation model is approved.

Mainline role assignment source documents tenant/application-scoped role membership and joins to active actor/application and tenant/application assignments. It also states mutations are called only after the API layer establishes administrator authority. The store itself must not be mistaken for the entire authorization boundary.

## 6. UI/UX behavior

### Routing workspace
- Display the current tenant/application scope persistently.
- Display the effective access state for the selected operation: permitted, denied, entitlement missing, assignment missing, configuration unavailable or unknown.
- Distinguish a disabled action from an action denied by the server; do not imply that hiding a button enforces security.
- Explain which administrator can grant access without exposing internal policy rules or another tenant's existence.

### Role management
- Show role name, scope, status, version, assigned permissions, delegable flag and last-updated metadata.
- Require explicit confirmation for permission increases, role disablement and assignment revocation.
- Show permission changes as a before/after diff.
- Prevent an administrator from editing a role outside the active tenant/application.
- Use optimistic concurrency with expected version; show a conflict state rather than silently overwriting concurrent edits.

### Trace and audit views
- Show only permitted records and redacted fields.
- A support role receives operational diagnostics, not unrestricted business payloads.
- An auditor receives read-only evidence access; export is separately permissioned.
- Never infer that an operation was authorized merely because it appears in a trace.

### Responsive requirements
- Desktop: role list with permission detail panel and assignment history.
- Tablet: collapsible role list and stacked permission sections.
- Mobile: single-column role cards; permission groups collapsible with selected scope and save state always visible.
- All permission states must use text labels and accessible announcements, not color alone.

## 7. Negative authorization and acceptance scenarios (proposed; not executed)

| ID | Scenario | Expected result |
|---|---|---|
| F001-RBAC-01 | Actor has no active tenant/application assignment | Deny before resource disclosure |
| F001-RBAC-02 | Actor is assigned to application but has no active role | Deny protected action |
| F001-RBAC-03 | Role definition is disabled | Its grants are not effective |
| F001-RBAC-04 | Actor-role assignment is revoked | Subsequent requests are denied |
| F001-RBAC-05 | Role belongs to another tenant/application | Deny; no cross-scope role resolution |
| F001-RBAC-06 | Actor has workflow:view only | Read permitted; execute, approve and role administration denied |
| F001-RBAC-07 | Actor has workflow:admin | View/act inheritance applies as defined; approval and role/access management remain separately checked |
| F001-RBAC-08 | Actor has role:assign but not access:manage | Role assignment allowed only if policy permits; role definition editing denied |
| F001-RBAC-09 | Capability entitlement is absent | Capability execution denied even if the actor has an application role |
| F001-RBAC-10 | Entitlement service is unavailable | Fail closed; no capability dispatch |
| F001-RBAC-11 | User manipulates UI to invoke a hidden action | Server independently denies unauthorized operation |
| F001-RBAC-12 | Support user requests sensitive payload fields | Redacted response; no privilege escalation |
| F001-RBAC-13 | Auditor attempts retry or mutation | Denied; audit views remain read-only |
| F001-RBAC-14 | Role update uses stale expected version | Conflict; no overwrite |
| F001-RBAC-15 | Role permission list contains unknown or duplicate permission | Reject role update |
| F001-RBAC-16 | High-risk action creator attempts self-approval | Apply host policy; deny unless explicit owner-approved policy permits |
| F001-RBAC-17 | Admin tries to assign role across tenant/application boundary | Deny; no cross-scope assignment |
| F001-RBAC-18 | Revocation races with a new role grant | Re-check membership within grant transaction; no unauthorized grant |

These scenarios are acceptance criteria only. They have not been executed as part of this documentation change.

## 8. Open decisions and evidence gates

| Gate | Status | Required closure |
|---|---|---|
| Persona names and role ownership | OPEN | Product/design authority approves actual personas and scope |
| Role permission catalogue ownership | OPEN | Confirm authoritative catalogue and versioning policy |
| F-001 actor-specific execution authorization | OPEN | Define and implement binding between authenticated actor, role assignment and execution request |
| `capability.execute` relationship to workflow roles | OPEN | Decide whether it remains a separate entitlement gate or is formally integrated; preserve both checks until approved |
| Platform-wide administration boundary | OPEN | Define trusted platform identity and explicit cross-tenant governance model |
| Support vs auditor data access | OPEN | Approve field-level redaction and evidence export policy |
| Approval and dual-control policy | OPEN | Host policy owner defines approver eligibility, self-approval, thresholds and expiry |
| Revocation/cache consistency | OPEN | Define cache invalidation and maximum stale authorization interval |
| Role assignment/admin API coverage | Source partially mapped | Verify exact route authorization, audit and persistence behavior |
| Exact-head negative tests | NOT RUN | Implement and execute RBAC-01–RBAC-18 on local test bed |

## 9. Source references inspected

- `eper/packages/workflows/workflow-configuration.ts` — workflow permission union and workflow admin inheritance behavior.
- `eper/packages/workflows/postgres-workflow-role-definition-store.ts` — tenant/application role definitions and supported permission catalogue.
- `eper/packages/workflows/postgres-workflow-actor-role-assignment-store.ts` — scoped role assignments and active membership lookup.
- `eper/packages/approvals/action-approval-authorization.ts` — host-owned action approval authorization contract; missing/denied policy fails closed.
- `eper/apps/api/server.ts` — UAT/local capability route gates and the separate `capability.execute` entitlement check.

## 10. Explicit non-actions

This documentation increment changes no application code, schema, migration, role assignment, permission grant, provider configuration, deployment or cloud resource. No tests were executed. No live authorization state was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.

## Owner-confirmed access and delegation decisions — 22-Dec-2026

The following owner decisions refine this proposed matrix. They do not claim runtime enforcement or close the remaining RBAC design gates.

- Application Admin is the Super Admin within their own application. This does not make them a product-level EPER Super Admin and does not automatically make them eligible to approve every business transaction.
- The transaction workflow defines eligible approvers for each transaction. EPER must enforce both workflow eligibility and the current actor's application permission/delegation limits.
- Only the Application Admin may grant, modify, extend or revoke Manager approval delegation. Managers cannot subdelegate.
- A Manager's delegated authority is explicitly bounded by transaction workflow, maximum amount, department/business unit, permitted action and duration. Permanent delegation continues until revoked; temporary delegation expires automatically.
- The Application Admin may delegate to themselves only when eligible under the transaction workflow. Multiple Managers may receive separate, bounded delegations.
- Approval, rejection, return for correction and reversal are separate permitted actions only where the transaction workflow allows them and the delegation explicitly includes them. The stricter workflow/delegation boundary wins.
- Delegation changes/revocation take effect immediately and are checked at action time. Pending work outside the new limits returns to the Application Admin assignment queue.
- Managers and Application Admins cannot edit transaction business details while acting as reviewers. Corrections return to the responsible user.
- EPER Technical Team members have Manager-level access by default. For confidential investigation evidence, their access is view-only: they cannot download, edit or delete original evidence. They may add findings and resolution notes as new auditable records. Internal assignment/reassignment of investigations is an internal Technical Team management matter, not an application-owner permission decision.
- Audit records are immutable. No Application Admin, EPER Technical Team member or EPER Super Admin may silently alter or delete them. Corrections are new records. Audit viewing is separately permissioned and scoped.
- Every audit record identifies the person, system and role, and records the action, target, time, outcome, exact permissions/limits checked and delegation reference where applicable.
- Application Admin is the first notification recipient for an audit-integrity incident affecting their application; the Technical Team is second. Technical Team controls investigation closure and reopening. Application Admin may request reopening and sees incident status/outcome, not confidential technical evidence.
- Investigation notification recipients and investigation access are separate. Application Admin manages application recipients/access; notification acknowledgement does not grant access. Access review is due at least every 90 days; overdue status is flagged without silently revoking access.
- On application closure, backup completeness/integrity must be verified and the Application Admin must confirm receipt before purge. Failed verification blocks handover and purge. A purge-completion certificate format remains undecided.

The final role/action/resource catalogue, full permission keys, route-wide enforcement, deny/override semantics, technical evidence access model and exact-head negative tests remain open.


## Owner-confirmed Technical Team workflow boundary — 22-Dec-2026

- EPER Technical Team members **must not create new workflows**.
- They may work on existing workflows and correct them when a defect, configuration problem or technical issue requires correction.
- Technical Team access for this work does not create workflow-authoring authority or permit creation of a new workflow.
- Corrections must be attributable and recorded in audit history; the prior version/history must remain traceable.
- Workflow creation remains with the authorized Workflow Designer role. Technical Team correction access is a separate, limited maintenance responsibility.
- The Technical Team must select the target application, select an existing workflow in that application, make the required correction and submit the corrected version to that application's Application Admin for approval. The Technical Team cannot create a new workflow or approve its own correction. The correction must remain pending and must not become the active approved workflow until the Application Admin decision is recorded.

This is a design decision record only. It does not establish that runtime permissions or correction tooling are implemented or tested.


### Technical Team workflow correction approval path — owner-confirmed 22-Dec-2026

1. A Technical Team member selects the application they are authorized to support.
2. The member selects an existing workflow belonging to that application.
3. The member diagnoses and corrects that existing workflow. Creating a new workflow is not permitted.
4. The member records the correction reason and the changed items. The prior workflow version remains traceable.
5. The member submits the corrected version to the Application Admin of the selected application for approval.
6. The correction remains pending and must not take effect as the approved active workflow before the Application Admin's approval is recorded.
7. The Application Admin's decision (approve or reject / return for correction) is recorded in the audit history and linked to the submitted version.

**Boundary:** The Application Admin approval is a required gate for Technical Team corrections. This is separate from the owner-confirmed rule that a workflow creator may approve and publish their own newly created workflow. The exact post-approval activation/publishing mechanism remains subject to the workflow publication contract; no additional technical-team publication right is implied.

This is a documented owner decision; runtime enforcement and tests are not claimed.
