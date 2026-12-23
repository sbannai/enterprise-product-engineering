# F-004 — Role-Based Access Control & Actor Assignments

**Priority:** P1  
**Implementation status:** Partial implementation  
**Specification status:** Draft — controlled review pending  
**Planning baseline (17-Dec-2026):** 40%, unchanged by this documentation work

## 1. Purpose and outcomes

F-004 establishes who can access which application, data, operation and workflow activity, under what conditions, and for how long. It connects trusted identity to tenant membership, application assignment, role, permission and delegated authority.

Authorization must be enforced server-side at every access boundary. Hiding a button or menu item is not access control.

For every protected operation, the system must establish:
1. Who — authenticated person or service identity?
2. Where — which tenant and application scope?
3. What — which resource and operation?
4. Why — which role, permission, policy or delegated authority permits it?
5. When — is the grant active, unexpired and not revoked?

Expected outcomes include least privilege, reusable roles, reliable assignment/revocation, controlled workflow approvals and delegation, protection of APIs/data/assets/downloads/workers, auditable allow/deny decisions, and consistent UI/backend behaviour.

## 2. RBAC concepts and boundaries

| Concept | Meaning |
|---|---|
| Identity | Authenticated person or service principal from a trusted identity provider |
| Tenant membership | Actor's active membership in a customer tenant |
| Application assignment | Authorization to access a specific application within the tenant |
| Role | Named bundle of responsibilities and permissions |
| Permission | Specific resource-action identifier, e.g. `fees.payment.record` |
| Actor assignment | Grant of a role to an actor for a tenant/application scope and effective period |
| Delegation | Temporary, bounded transfer of specified authority to another eligible actor |
| Policy condition | Additional record, ownership, relationship, organizational or contextual restriction |

Authorization decision:

\[
Allow = Identity \land TenantScope \land AppScope
\land ActiveAssignment \land Permission \land Policy
\]

Every required condition must be true. Missing, stale or unverifiable evidence means deny.

A role grants baseline permissions, not unrestricted access to every record. Resource ownership, assignment, relationship and policy conditions must also be evaluated.

## 3. Proposed role catalogue

The catalogue below is illustrative and requires controlled approval; it is not a declaration that all roles are implemented.

| Role | Typical responsibility |
|---|---|
| Platform Admin | Platform-wide administration, standards and governed support |
| Customer Admin | Manage users, roles, settings and applications within tenant scope |
| Application Manager | Permitted application operations and configuration |
| Process Owner | Own operational processes and process-specific rules |
| Approver | Review assigned requests; approve, reject or request changes |
| Teacher / Operational User | Perform assigned day-to-day tasks |
| Fee Accountant | Manage fees, receipts and reconciliation within assigned scope |
| Transport Coordinator | Manage assigned routes and allocations |
| Student / Customer User | Self-service access to own permitted records |
| Parent / Guardian | Access explicitly authorized linked-dependent records |
| Auditor | Read-only access to permitted audit and evidence |
| Support Engineer | Restricted, justified, approved and time-bounded diagnostic access |

Platform Admin and Customer Admin are separate trust boundaries. Customer Admin must never inherit platform-wide privileges. Support access must be limited, justified, attributable and time-bounded.

## 4. Role-to-permission matrix

Illustrative School Management matrix; each allow remains conditional on resource scope and policy.

| Operation | Customer Admin | Teacher | Fee Accountant | Parent | Auditor |
|---|---|---|---|---|---|
| Manage application users | Yes | No | No | No | No |
| Configure application roles | Yes | No | No | No | No |
| View assigned students | Policy-limited | Assigned only | Fee scope | Linked child only | Authorized scope |
| Update academic records | Policy-limited | Assigned only | No | No | Read only |
| Record payments | Policy-limited | No | Authorized | No | Read only |
| View fee history | Policy-limited | No | Authorized | Linked child only | Read only |
| Approve designated requests | If assigned | If assigned | If assigned | No | No |
| View audit records | Authorized | No | Limited | Own permitted records | Authorized read-only |

A role is never sufficient by itself to authorize access to a resource.

## 5. Actor assignment lifecycle

1. Customer Admin opens User & Role Management.
2. Identify/invite actor and verify identity plus active membership.
3. Select tenant and application.
4. Select role, resource scope and policy constraints.
5. Validate grantor authority and any maker-checker requirement.
6. Persist assignment and audit record.
7. Recheck assignment and policy on every protected operation.
8. Suspend, revoke or expire access when lifecycle or policy requires.

Assignment states: Invited, Pending activation, Active, Suspended, Expired, Revoked.

Each assignment records grantor, grantee, tenant/application scope, role, effective period, reason, approval reference and lifecycle history.

## 6. Functional essentials

| ID | Essential | Required behaviour |
|---|---|---|
| F004-E01 | Role catalogue | Define roles at platform, tenant or application scope |
| F004-E02 | Permission catalogue | Stable resource-action permission identifiers |
| F004-E03 | Actor assignment | Grant roles only within authorized scope |
| F004-E04 | Membership validation | Require active tenant and application membership |
| F004-E05 | Permission evaluation | Server-side enforcement for every protected action |
| F004-E06 | Resource-level authorization | Check ownership, assignment, relationship and policy |
| F004-E07 | Role changes | Durable, audited additions, removals and changes |
| F004-E08 | Revocation | Promptly prevent stale grants from reuse |
| F004-E09 | Delegated authority | Bounded delegation with grantor authority and expiry |
| F004-E10 | Separation of duties | Prevent prohibited self-approval and conflicting duties |
| F004-E11 | Workflow integration | Recheck authority at every workflow transition |
| F004-E12 | Service/background authorization | Equivalent controls for workers and service identities |
| F004-E13 | Cross-tenant isolation | Deny access outside trusted tenant context |
| F004-E14 | Audit | Record grants, changes, revocations, decisions and denials |
| F004-E15 | Permission administration UI | Safe, understandable role/permission management |
| F004-E16 | Access review | Periodic review, expiry and recertification |

## 7. API and data requirements

These are logical responsibilities, not instructions to execute migrations or create schema.

| Logical record/entity | Responsibility |
|---|---|
| Actors / identities | Authenticated users and service identities |
| Tenant memberships | Actor-to-tenant relationship and status |
| Application memberships | Actor-to-application assignment |
| Role definitions | Role catalogue, scope and status |
| Permission definitions | Resource-action identifiers and descriptions |
| Role-permission mappings | Permissions granted by each role |
| Actor-role assignments | Scoped role grants to actors |
| Delegation records | Grantor, delegate, scope, expiry and allowed actions |
| Policy constraints | Record, organizational and contextual access conditions |
| Authorization audit | Subject, resource, action, decision and correlation |
| Access review records | Reviewer, decision, date and remediation |

Existing Issue #459 evidence described in the supplied source:
- Generic customer-asset permission evaluation against active tenant/application/actor role assignments.
- Permission identifiers: `customer.asset.read`, `customer.asset.download`, `customer.asset.share`.
- A targeted 125/125 passing test batch covering authorization, store and migration tests.
- At the recorded snapshot, migration 030 had not been executed and changes remained uncommitted. These are local evidence, not merged/deployed functionality or RBAC certification.

API contract areas: retrieve effective actor permissions; list roles and permissions; create/update/suspend/revoke assignments; request/approve delegation; evaluate protected resource/action; retrieve authorized access history; perform access review/recertification.

Never accept caller-supplied tenant ID, actor ID or role label as proof of authority. Derive identity from trusted authentication context and verify durable membership and assignment.

## 8. Security and governance

1. Deny by default; allow only when every required check succeeds.
2. Enforce at API, persistence, download, file-sharing and worker boundaries.
3. Use trusted server-side identity, not client-supplied identity or role claims alone.
4. Recheck authorization at the moment of action, not only at login.
5. Revocation must affect subsequent operations and queued work.
6. Do not disclose protected-resource existence on denial.
7. Prevent users granting privileges they do not possess.
8. Require separation of duties for sensitive grants and approvals.
9. Record decisions without leaking secrets or sensitive payloads.
10. Separate service identities from human users and minimize their permissions.
11. Define cache invalidation and maximum revocation propagation delay.
12. Fail closed if authorization or membership services are unavailable.

Workflow approval does not automatically authorize the next actor or an external side effect. Current authority must be independently rechecked before execution.

## 9. UI/UX specification

Required screens:
1. Users & Actors — search, invite, activate, suspend and inspect.
2. Role Catalogue — create and maintain authorized roles.
3. Permission Catalogue — inspect resource-action permissions.
4. Role Assignment — grant roles within tenant/application scope.
5. Effective Access — explain why an actor can/cannot perform an operation.
6. Delegation — create, approve, expire and revoke authority.
7. Access Review — review inactive, excessive, expired or conflicting assignments.
8. Authorization Audit — search attributable grants, changes, denials and revocations.

UX safeguards:
- Display selected tenant and application before modifying assignments.
- Separate inherited permissions from direct permissions.
- Warn about privilege escalation and broad-scope grants.
- Confirm high-risk revocations and role changes.
- Explain denials without exposing protected resource details.
- Never show a permission as active when its assignment or policy cannot be verified.
- Provide desktop/tablet/mobile layouts and loading, empty, validation, unauthorized, conflict, expiry and success states.
- Preserve editable design sources and reviewed SVG/PDF/high-resolution PNG exports.

## 10. Application scenarios

| ID | Application | Scenario |
|---|---|---|
| F004-S01 | School ERP | Teacher accesses only assigned classes/students |
| F004-S02 | School ERP | Parent views only linked children's authorized information |
| F004-S03 | School ERP | Fee Accountant records payments but cannot change academic results |
| F004-S04 | Construction ERP | Site Engineer updates assigned project records but cannot approve own expenditure |
| F004-S05 | Recruitment | Interviewer accesses assigned candidates but cannot alter compensation approvals |
| F004-S06 | E-commerce | Customer views own orders; warehouse staff process assigned fulfilment |
| F004-S07 | CRM | Salesperson accesses assigned leads; manager accesses authorized team records |
| F004-S08 | HR ERP | Employee views own records; HR Manager accesses authorized employee records |
| F004-S09 | Support platform | Support Engineer accesses assigned tickets with restricted customer-data visibility |
| F004-S10 | Professional services | Project Manager assigns work within authorized projects |
| F004-S11 | Platform operations | Support access requires approved, time-limited audited elevation |
| F004-S12 | Workflow engine | Approver's role and assignment are rechecked before every approval transition |

## 11. Validation and test catalogue

Proposed tests; this catalogue is not evidence that all tests have run.

| Test | Scenario | Expected outcome |
|---|---|---|
| F004-T01 | Valid actor with active assignment | Authorized operation succeeds |
| F004-T02 | Authenticated actor without tenant membership | Denied |
| F004-T03 | Tenant member without application assignment | Denied |
| F004-T04 | Role lacks required permission | Denied |
| F004-T05 | Caller supplies different tenant ID | Trusted context prevails; unauthorized scope denied |
| F004-T06 | Customer Admin attempts platform-wide role assignment | Denied |
| F004-T07 | Actor grants privilege they do not possess | Denied and audited |
| F004-T08 | Expired role assignment | Denied |
| F004-T09 | Revoked assignment used after revocation | Denied |
| F004-T10 | Suspended tenant or application | Denied according to lifecycle policy |
| F004-T11 | Cross-tenant resource access | Denied without disclosing existence |
| F004-T12 | Unassigned record within same tenant | Denied |
| F004-T13 | Parent accesses unlinked student's record | Denied |
| F004-T14 | Delegation outside authorized dates | Denied |
| F004-T15 | Delegated actor exceeds delegation scope | Denied |
| F004-T16 | Prohibited self-approval | Denied |
| F004-T17 | Workflow actor loses assignment before approval | Transition denied |
| F004-T18 | Worker processes work after actor revocation | Current authorization rechecked; blocked |
| F004-T19 | Permission cache retains stale grant | Revocation policy prevents continued access |
| F004-T20 | Authorization service unavailable | Protected operation fails closed |
| F004-T21 | Mandatory audit persistence unavailable | Protected grant/action fails closed |
| F004-T22 | Asset read without `customer.asset.read` | Denied before repository access |
| F004-T23 | Asset download without `customer.asset.download` | Denied before storage access |
| F004-T24 | Asset share without `customer.asset.share` | Denied |
| F004-T25 | Authorized asset download | Access and outcome audited |
| F004-T26 | Role changes during active session | Next operation uses current authorization |
| F004-T27 | Concurrent assignment and revocation | Consistent result; no stale grant |
| F004-T28 | Service identity attempts human-only operation | Denied unless explicitly authorized |

## 12. Acceptance criteria

F-004 is not complete until reproducible evidence demonstrates:
- Role and permission catalogues are defined and version-controlled.
- Platform, tenant and application scopes are correctly separated.
- Assignments require verified membership and grant authority.
- Effective permissions are explainable and traceable.
- Resource-level checks are enforced, not just role checks.
- Delegation, expiry, revocation and suspension work correctly.
- Privilege escalation and prohibited self-approval are prevented.
- APIs, database access, asset downloads and workers enforce consistent policies.
- Revocation meets a defined and tested propagation limit.
- Denials are audited without leaking protected data.
- Cross-tenant and cross-application negative tests pass.
- Workflow transitions recheck current authorization.
- Migration and persistence tests pass against the actual target schema.
- UI and API permission behaviour is consistent.
- Full positive/negative role matrix is reviewed and approved.
- Restart, concurrency and operational recovery tests are evidenced.

## 13. Current implementation versus remaining gaps

**Planning estimate: 40% — partial implementation.** This is the 17-Dec-2026 baseline from the supplied source; unchanged and not independently remeasured.

| Area | Evidence described in supplied source | Remaining gap |
|---|---|---|
| Backend RBAC foundation | Tenant/application/actor-scoped contracts | Full role matrix |
| Customer asset permissions | Local read/download/share permission evaluation | Canonical integration and live migration validation |
| Authorization tests | Issue #459 targeted 125/125 batch | Broader exact-main and end-to-end regression |
| Download authorization | Denial ordering and download audit outcomes tested locally | Durable audit retrieval/runtime proof |
| Role catalogue | Local additions in Issue #459 | Canonical schema and migration reconciliation |
| Workflow authorization | Actor-scoped checks in workflow execution foundation | Full revocation/replay and cross-store proof |
| Delegated authority | Requirements defined | End-to-end implementation and tests |
| Access review | Requirements defined | Operational review and recertification |
| UI/UX | Screens and interaction requirements specified | Reviewed, integrated customer experience |
| Runtime readiness | Partial technical evidence | Migration execution, persistence/restart, integration and security acceptance |

Issue #459 reconciliation is critical. Its 125/125 result is local evidence. The uncommitted changes and unexecuted migration 030 must not be treated as merged or deployed functionality.

## 14. Dependencies and open decisions

Dependencies:
- F-001 execution routing and capability boundaries.
- F-002 tenant/application administration and membership.
- F-003 workflow actors, role assignments and transition authorization.
- Identity/authentication services.
- PostgreSQL persistence and tenant/application isolation.
- Audit and evidence retrieval.
- Asset/document storage.
- Worker and integration authorization.

Product Owner decisions still required:
1. Can Customer Admin create custom roles, or only configure approved templates?
2. Which roles require maker-checker approval when granted?
3. Maximum delegation period?
4. Can users hold conflicting roles in one application?
5. Which role changes require immediate session invalidation?
6. Maximum revocation propagation time?
7. Which support actions require customer consent or temporary elevation?
8. How often must high-privilege assignments be recertified?
9. What happens to active workflows when an assigned actor is suspended?
10. Which permissions are inherited versus explicitly granted?

These remain open; the illustrative role matrix is not a frozen permission baseline.

## 15. Evidence and closure tracker

| Work item | Priority | Status | Closure evidence |
|---|---|---|---|
| F004-W01 Role and permission catalogue | P1 | Partial | Approved canonical registry |
| F004-W02 Actor assignment lifecycle | P1 | Partial | Grant/change/suspend/expire/revoke tests |
| F004-W03 Resource-level authorization | P1 | Partial | API, asset and storage-boundary tests |
| F004-W04 Issue #459 integration | P1 | Open | Reviewed commit, canonical merge and migration evidence |
| F004-W05 Full role matrix | P1 | Open | Positive/negative matrix across relevant roles |
| F004-W06 Delegation and separation of duties | P1 | Open | Policy, UI, API and regression evidence |
| F004-W07 Workflow authorization | P1 | Partial | Revocation, replay and concurrency tests |
| F004-W08 Cross-tenant/application isolation | P1 | Partial | Negative tests across API, DB and workers |
| F004-W09 Access management UI/UX | P1 | Draft | Reviewed screens and interaction states |
| F004-W10 Audit and access review | P1 | Partial | Durable grant, denial, revocation and review evidence |

Ownership and governance:
- Product Owner/design authority and approval authority remain with the user.
- Engineering/testing owners are not assigned in this draft.
- ETAs are not invented; task-level estimation is required.
- No code, migration, merge or deployment action is authorized by this specification.
- Business UAT: **HOLD — NOT AUTHORIZED**.

## 16. Documentation checkpoint

Specification and supplied infographic have been received. Repository integration, editable workflow/vector asset review, technical review and formal acceptance remain pending. The 40% baseline is not changed by this documentation work.
