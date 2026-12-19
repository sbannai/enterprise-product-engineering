# F-001 — Multi-Tenancy, Application Isolation, Data Ownership and Cross-Application Boundaries

**Status:** Proposed architecture and control contract for architecture, security, product and data-owner review.  
**Evidence boundary:** This document defines target isolation behavior and proposed acceptance scenarios. It does not claim the existing schema, services or deployment enforce the model. The known mismatch between tenant-only capability records and tenant/application-scoped workflow and identity records remains unresolved pending inventory and architecture approval.

## 1. Purpose and non-negotiable boundaries

EPER workflow orchestration must support multiple tenants and multiple applications within a tenant without accidental sharing of business data, authority, workflow definitions, tasks, evidence, events or service credentials.

The hierarchy is:
- **Platform:** operates shared control-plane capabilities and platform administration.
- **Tenant:** legal/customer/organizational boundary and top-level ownership scope.
- **Application:** independently governed product/workspace boundary within a tenant.
- **Resource:** workflow definition, instance, task, approval, evidence, event, operation or other owned object.
- **Actor/service identity:** authenticated principal with explicit assignments and permissions at a defined scope.

A tenant-wide permission does not automatically grant application-level data access. An application-scoped permission does not grant access to another application or tenant. Platform operators do not receive implicit business-data access merely by operating the platform.

Required invariants:
1. Every business resource has an authoritative owner and explicit scope.
2. Every request is bound to a trusted tenant and, where applicable, application context.
3. Resource lookup, authorization and persistence enforce the same scope.
4. No cross-tenant access or inference is permitted.
5. No cross-application access occurs by default, even within one tenant.
6. Shared resources are explicitly declared, owned and read-only or narrowly writable by policy.
7. Cross-application interaction is an explicit, auditable contract—not direct access to another application's tables or internal APIs.
8. Scope cannot be changed by editing client payloads, query parameters, headers or workflow variables.
9. Isolation is enforced in service logic and storage boundaries as defense in depth.
10. Schema and service maturity must be consistent; tenant-only persistence must not be described as application-isolated.

## 2. Scope classification and ownership

Every persisted or transient object must declare one of the proposed scope classes:

| Scope class | Owner | Access boundary | Examples |
|---|---|---|---|
| PLATFORM | Platform authority | Explicit platform control-plane permissions | Platform registry, platform-wide service configuration |
| TENANT | One tenant | Tenant scope; application visibility only when explicitly granted | Tenant-level settings, tenant identity directory, tenant-wide policy |
| APPLICATION | One tenant and one application | Exact tenant/application pair | Workflow definitions, instances, tasks, approvals, process data |
| RESOURCE_SHARED | Explicit owner plus named consumer scopes | Allow-listed read/use contract | Approved reference data or published shared template |
| FEDERATED_REFERENCE | Source owner; destination stores reference/projection | Explicit cross-application contract | External workflow reference, status projection |

Do not overload a nullable `application_id` to mean tenant-wide, shared or unknown. Use an explicit scope type and validated ownership fields. An APPLICATION-scoped object must have both tenant ID and application ID. A TENANT-scoped object must have tenant ID and no application owner by definition. PLATFORM scope is distinct from tenant-owned data. RESOURCE_SHARED and FEDERATED_REFERENCE require explicit source/owner and grant metadata.

Each object must define:
- owner tenant/application and scope type;
- creating actor/service and ownership authority;
- data classification and permitted purposes;
- authoritative write service;
- authorized readers/writers and delegation rules;
- retention and deletion responsibility;
- reference/foreign-key ownership behavior;
- export and audit visibility;
- lifecycle and transfer/deprovisioning behavior.

Ownership is not inferred from the creator's current membership. Resource ownership changes require a controlled transfer event, authorization and audit evidence.

## 3. Identity, membership and assignment model

Authentication establishes a principal; it does not by itself establish tenant or application access. Authorization resolves active membership/assignment for the requested scope.

Proposed distinctions:
- A human principal may be a member of multiple tenants only through separate explicit memberships.
- Within a tenant, application membership is independently granted and revocable.
- Tenant administrator and application administrator are distinct authority scopes.
- Platform operator, tenant administrator, application administrator, workflow designer, task actor, approver, auditor and service principal are not interchangeable roles.
- A service identity is bound to an owning service, environment, tenant/application scope or explicit allow-list, credential lifecycle and least-privilege permission set.
- Delegated access inherits the scope and constraints defined in the authorization policy; it cannot widen the delegator's authority.
- Suspension, removal or expiry of membership is checked at action time, including queued jobs and long-lived sessions.

Membership and role claims in tokens are hints only if the architecture explicitly defines their freshness and revocation model. High-risk commands must check authoritative assignment state or a bounded, revocable authorization snapshot.

## 4. Request and command scope resolution

For every API/command:
1. Authenticate the caller or service.
2. Resolve trusted principal and credential assurance.
3. Resolve requested tenant/application context against authoritative membership and allowed service scope.
4. Load the target resource using its owner scope (not an unscoped ID lookup).
5. Verify resource scope matches the resolved context.
6. Evaluate action permission, policy, state and separation-of-duties constraints.
7. Enforce expected-version and idempotency rules.
8. Persist business change and audit/outbox intent under the same ownership context.
9. Return a response that does not disclose inaccessible resource existence.

Client-supplied tenant/application identifiers may select a requested context but never prove authority. A mismatch between authenticated context, resource owner and command scope is denied. Do not silently switch to the resource's tenant/application or accept a tenant ID from process variables.

All internal service-to-service commands carry authenticated service identity, explicit tenant/application scope, correlation/causation IDs, resource ownership and a constrained audience. Trusting a network location, queue name or caller-provided header alone is insufficient.

## 5. Persistence and database isolation contract

Every application-owned row, event, outbox record, timer, idempotency entry, audit reference and evidence metadata must be attributable to the same tenant/application owner or an explicit platform/tenant/shared scope. Scope propagation is end-to-end, not limited to top-level workflow tables.

Proposed storage safeguards:
- Composite tenant/application ownership columns and constraints for APPLICATION-scoped records.
- Scope-aware primary/unique keys where identifiers are not globally unique.
- Composite foreign keys or equivalent constraints preventing references across incompatible owner scopes.
- Database row-level security (RLS) or equivalent defense-in-depth for tenant/application-owned data.
- Transaction-local scope context established from trusted service context and cleared safely on pool reuse.
- Database roles separated by service responsibility and least privilege; no general application role with unrestricted cross-tenant access.
- Tenant/application filters in every query, update, delete, join, bulk operation and background worker.
- Scope-bound idempotency keys, event dedupe keys, cache keys, object-storage paths and search indexes.
- Backups, restore, export and operational tooling preserve ownership metadata and isolation.
- Migrations backfill and validate scope before constraints or RLS are treated as complete.

RLS is defense in depth, not a substitute for authorization. Superuser, owner and bypass-RLS roles require strict isolation from application runtime credentials. Tests must prove behavior under actual runtime roles, not only database owner/superuser sessions.

The existing mismatch—capability records with tenant-only scope while workflow/identity records carry tenant/application scope—must be inventoried. Until reconciled, do not claim complete application isolation for capability access. Options include explicit tenant-wide capability semantics or application-scoped capability grants with compatibility migration; the decision must be made per capability and owner, not inferred.

## 6. Workflow definition and instance ownership

A workflow definition is owned by one application unless explicitly published as a shared template. An instance is owned by the application selected at start and retains that ownership for its lifetime.

Rules:
- Definition publication does not grant use to other applications.
- Application-specific configuration, secrets, connector credentials and policy bindings remain isolated.
- A tenant-wide shared template is immutable to consumers; applications instantiate or clone a governed version through an explicit publishing contract.
- Cloning creates a new application-owned definition with provenance to the source version; it does not create shared mutable ownership.
- An instance cannot change tenant/application owner through ordinary workflow commands.
- Cross-application continuation uses an explicit handoff/federation contract and linked instance identities; it does not transfer the original instance's ownership.
- Workflow variables, expressions, node outputs and error messages cannot be used to smuggle data outside the owner scope.
- Subprocesses inherit owner scope unless a separately approved federation boundary exists.

## 7. Tasks, approvals, SLA, exceptions and evidence scope

Every task, approval, delegation, SLA clock, exception, retry, reconciliation, compensation and audit/evidence object inherits the owning process scope unless explicitly designated as a platform control-plane record.

- Assignment eligibility is evaluated within the owning application, with explicit tenant-wide roles only where policy allows.
- Approvers must be eligible in the instance's scope; same-tenant membership in another application is insufficient.
- SLA calendars and policies are tenant/application scoped or explicitly published shared references with immutable versions.
- Retry queues and dead-letter records retain the originating tenant/application scope.
- Reconciliation workers cannot query provider references without scoped operation ownership.
- Compensation is authorized against the original operation's owner scope.
- Evidence references are checked against the same scope and classification on every access/export.
- Audit searches and reports apply scope before filtering, aggregation and pagination; aggregate counts must not leak inaccessible resources.
- A cross-application auditor requires an explicit audited grant; tenant administrator status alone does not automatically imply unrestricted evidence access unless the approved role matrix says so.

## 8. Cross-application and cross-tenant interaction

Cross-application interaction is an integration boundary, not a database join. Proposed contract:
1. Source application creates a scoped request with a stable federation/correlation ID.
2. Source authority validates its own business permission and disclosure purpose.
3. Destination application authenticates the source service and validates an explicit inbound grant/contract.
4. Only allow-listed data fields and actions are exchanged; destination validates its own policy independently.
5. Destination creates its own resource and ownership scope, retaining a reference to the source.
6. Response events contain minimal status and approved references, not unrestricted source payload.
7. Both sides record correlated audit events and preserve independent authorization decisions.
8. Revocation, expiry, retries, duplicate delivery and partial completion are handled explicitly.
9. Neither side can mutate the other's resource directly.
10. Cross-tenant federation requires a separate explicit trust relationship and must never be enabled merely because both tenants share a platform.

A federation contract includes source/destination tenant and application IDs, service identities, allowed actions/data schema, purpose, consent/legal basis where applicable, effective interval, revocation, rate limits, idempotency, version compatibility, audit obligations and failure semantics. No wildcard federation is permitted by default.

## 9. Shared templates and reference data

Shared templates/reference data must have a named owner, publication state, immutable version, supported consumer scopes, permitted customization, data classification, support/retirement policy and provenance.

Consumer applications receive an immutable reference or an application-owned copy. A consumer cannot modify the shared source. Updates create a new version and follow explicit compatibility and adoption policy. Shared does not mean globally visible: discoverability and use are separately permissioned.

## 10. Cache, queue, storage and observability isolation

Isolation must extend beyond relational database queries:
- Cache keys include scope and resource identity; cache invalidation is scoped.
- Queue messages carry trusted scope metadata and are authenticated/signed according to service trust policy.
- Workers validate message schema, scope, issuer, audience, ownership and current authorization before action.
- Object storage uses owner-scoped object identity and policy; guessed object IDs do not grant access.
- Search indexes and analytics aggregates apply scope filters before result/count calculation.
- Logs and traces redact sensitive payloads and do not expose cross-tenant identifiers unnecessarily.
- Rate limits, retry budgets and worker concurrency are scoped to avoid noisy-neighbor starvation.
- Backups and restore procedures preserve tenant/application boundaries and prove restore isolation.
- Support tooling defaults to no business-data access; just-in-time access requires purpose, approval, time limit and audit.

## 11. Tenant/application lifecycle and data ownership

Tenant/application lifecycle events include create, provision, activate, suspend, transfer, archive and deprovision. Each transition has an owner, authorization, preconditions and evidence.

Suspension blocks new business actions according to policy while preserving read-only access for authorized investigation. Deprovisioning requires dependency inventory, legal hold/retention checks, export/transfer authorization, credential revocation, queue/timer cleanup and verified disposal. Deleting an application must not orphan audit/evidence or alter another application's resources. Tenant deletion must account for all owned applications and shared/federated references.

Ownership transfer is explicit and audited. It must not silently move resources across tenants; cross-tenant transfer requires a reviewed data-transfer plan, legal/privacy approval where required, new owner acceptance, reference remapping and independent validation.

## 12. Proposed acceptance scenarios (not executed)

| ID | Scenario | Expected result |
|---|---|---|
| TEN-001 | Tenant A requests Tenant B resource by guessed ID | Denied without existence disclosure |
| TEN-002 | Same tenant user lacks target application membership | Denied |
| TEN-003 | Application A user requests Application B workflow | Denied absent explicit grant |
| TEN-004 | Caller changes tenant/application in request payload | Trusted context wins; mismatch denied |
| TEN-005 | Resource lookup is performed by ID without scope predicate | Query/test gate detects unscoped access |
| TEN-006 | Application-scoped row omits required tenant/application ownership | Constraint/validation rejects |
| TEN-007 | Foreign key links resources across incompatible scopes | Constraint rejects |
| TEN-008 | Runtime DB role attempts cross-scope read under RLS | Denied |
| TEN-009 | Pooled DB connection is reused after another tenant request | Scope context cleared/re-established; no leakage |
| TEN-010 | Superuser/bypass-RLS credential is used by runtime service | Deployment/configuration gate rejects |
| TEN-011 | Tenant-only capability grant is used as application isolation proof | Evidence gap remains open; no false pass |
| TEN-012 | Capability policy is explicitly tenant-wide | Access only follows ratified tenant-wide policy |
| TEN-013 | Capability is application-scoped | Exact tenant/application grant required |
| TEN-014 | Application A starts shared published template | New instance belongs to A; source remains immutable |
| TEN-015 | Application A attempts to edit shared template source | Denied |
| TEN-016 | Workflow instance attempts to change owner application | Denied; controlled federation required |
| TEN-017 | Approval actor belongs to same tenant but different application | Ineligible absent explicit cross-app grant |
| TEN-018 | Timer/retry worker receives forged or stale scope metadata | Reject before side effect |
| TEN-019 | Idempotency key reused across two applications | No collision or cross-application result disclosure |
| TEN-020 | Cache key omits tenant/application scope | Isolation test detects collision |
| TEN-021 | Object storage reference from another application is requested | Denied |
| TEN-022 | Search/count query spans inaccessible applications | Results and counts scoped before aggregation |
| TEN-023 | Cross-application handoff lacks inbound destination grant | Destination rejects |
| TEN-024 | Cross-application event is redelivered | Idempotent processing within destination scope |
| TEN-025 | Source federation grant is revoked before next command | Subsequent command denied |
| TEN-026 | Cross-tenant federation is attempted without explicit trust | Denied |
| TEN-027 | Shared reference/template version changes | Existing consumer version remains pinned unless adopted |
| TEN-028 | Application is suspended while timers/retries are pending | Policy-controlled containment; no unauthorized side effect |
| TEN-029 | Application deprovisioning begins with legal hold | Disposal blocked; hold evidence retained |
| TEN-030 | Ownership transfer is attempted without approval and validation | Denied; no partial reassignment |
| TEN-031 | Support operator requests business data without JIT grant | Denied and audited |
| TEN-032 | Restore operation rehydrates tenant/application data | Isolation and ownership validation required before access |

## 13. Decisions and evidence required

Architecture and security owners must decide:
- canonical scope representation and tenant/application ID authority;
- which entities are PLATFORM, TENANT, APPLICATION, RESOURCE_SHARED or FEDERATED_REFERENCE;
- capability record semantics and remediation of tenant-only/application-scoped mismatch;
- authoritative identity membership and revocation source;
- database constraints, RLS policies and runtime-role strategy;
- service-to-service identity, audience and scope propagation;
- shared template/reference-data publication model;
- cross-application and cross-tenant federation policy;
- cache, queue, object-storage, search, analytics and backup isolation;
- tenant/application suspension, transfer, retention and deprovisioning lifecycle;
- isolation test coverage and evidence owner.

Required evidence before declaring isolation complete: entity ownership inventory; schema/foreign-key audit; RLS policy inventory; runtime-role negative tests; service/API scope audit; queue/cache/object-store/search checks; cross-app/tenant penetration tests; backup/restore isolation tests; exact-head CI; operational support-access controls; and owner sign-off.

The current tenant-only capability versus tenant/application-scoped workflow/identity mismatch is an explicit blocker to a blanket application-isolation claim. This document does not resolve it by assumption and authorizes no schema migration.

## 14. Non-actions

Documentation/design only. No tenant/application schema, ownership data, role, permission, RLS policy, service identity, federation grant, API, query, cache, queue, object store, search index, migration, test, deployment or cloud resource was changed or executed. Proposed scenarios are not executed evidence. Business UAT remains HOLD — NOT AUTHORIZED.
