# F-001 — D-006 Canonical RBAC and Entitlement Decision Worksheet

**Decision:** D-006  
**Status:** Prepared for Security Owner / Product Owner disposition — PENDING  
**Scope:** Level 3 authorization model, canonical permission vocabulary, trusted actor resolution, tenant/application scope, module entitlement, resource authorization, deny semantics and role-management UX.  
**Evidence boundary:** This worksheet structures owner decisions based on existing design and source-review artifacts. It does not grant permissions, configure identity, change runtime behavior or claim security certification.

## 1. Decision objective

Approve a single coherent authorization contract while preserving distinct controls:

1. Authentication establishes the trusted actor identity.
2. Tenant/application assignment establishes the actor's active membership and the application's ownership boundary.
3. Application-scoped workflow role assignment supplies role permissions.
4. Operation authorization evaluates the requested action against the target resource and current context.
5. Module/capability entitlement independently establishes whether the tenant/application is entitled to execute the mapped capability.
6. Approval and separation-of-duties policy independently gates governed side effects.
7. Data/resource scope and field-level policy constrain what may be read, changed or exported.

A positive result at one layer must not imply a positive result at another. Missing, ambiguous, stale or unavailable required authorization evidence must not be converted into an allow.

## 2. Existing source facts and limits

The existing F-001 RBAC and identity artifacts describe:
- provider-neutral OIDC/session identity binding to an EPER actor;
- separate tenant-to-application and actor-to-application assignments;
- durable workflow role definitions and actor-role assignments scoped by tenant and application;
- a workflow permission vocabulary including `workflow:view`, `workflow:act`, `workflow:approve`, `workflow:admin`, `role:assign` and `access:manage`;
- an independent capability entitlement key `capability.execute` in the reviewed UAT execution path;
- action-approval policy as a separate host-owned control;
- deny-by-default and fail-closed design expectations.

These source facts do not prove production IdP configuration, universal protected-route enforcement, final business role names, approved permission grants, cache/revocation bounds, or complete end-to-end security verification. The conceptual persona matrix is not a seeded role catalogue or runtime grant.

## 3. D-006 decision areas

| ID | Decision area | Required owner disposition | Safe interim position |
|---|---|---|---|
| RBAC-DEC-01 | Canonical permission vocabulary | Approve permission naming, resource/action granularity, ownership, lifecycle and deprecation rules. Decide which current keys are canonical and which are capability-specific. | Existing strings are observed source vocabulary, not automatically approved catalogue. |
| RBAC-DEC-02 | Role semantics | Approve whether roles are application-defined bundles, their uniqueness and inheritance rules, and whether any global/platform roles exist. | No global role or inheritance inferred. |
| RBAC-DEC-03 | Actor identity resolution | Approve trusted principal-to-actor binding and route integration contract; define behavior for absent, revoked, ambiguous or unavailable binding. | Never accept actor, role, tenant or permission from request data as authority. |
| RBAC-DEC-04 | Tenant/application assignment | Confirm independent tenant ownership and actor membership requirements, assignment lifecycle and revocation semantics. | Both active boundaries required where applicable; deny cross-scope resolution. |
| RBAC-DEC-05 | Workflow-role assignment | Approve assignment cardinality, active-state semantics, effective dates, delegation and assignment precedence. | Only active, same-tenant/application assignment may be considered. |
| RBAC-DEC-06 | Permission evaluation | Approve exact action/resource/tenant/application inputs, policy composition and whether any explicit deny overrides grants. | Deny by default; no implicit privilege from UI visibility. |
| RBAC-DEC-07 | Admin inheritance | Decide exact implications of `workflow:admin`; decide whether it grants view/act only or other powers. | Do not infer approval, role assignment or access management from admin label. |
| RBAC-DEC-08 | Entitlement boundary | Approve entitlement source, key catalogue, module mapping, lifecycle, effective date and failure behavior. | `capability.execute` remains distinct from workflow-role permissions. |
| RBAC-DEC-09 | Approval boundary | Confirm how action-approval policy composes with RBAC, including maker/checker, quorum and proposal binding. | A role grant does not itself authorize an approval-required side effect. |
| RBAC-DEC-10 | Resource and field scope | Approve ownership, record-level filters, field redaction, list/detail/export scope and cross-resource references. | Apply scope on every read and mutation, not just navigation. |
| RBAC-DEC-11 | Revocation and cache | Approve maximum revocation propagation, cache policy, invalidation mechanism and behavior during dependency outage. | Do not rely on an unapproved cache lifetime; stale grants must not remain effective beyond approved bound. |
| RBAC-DEC-12 | Service identities | Approve machine-principal issuance, workload identity, permitted operations, scope and credential/key lifecycle. | A worker is not a human and cannot impersonate a human actor. |
| RBAC-DEC-13 | Support and auditor access | Approve break-glass, support elevation, read-only auditor scope, evidence export and expiry/review. | No unrestricted support or audit access by persona label. |
| RBAC-DEC-14 | Role administration | Approve who may create roles, edit grants, assign/revoke actors, disable roles and delegate; define expected-version and audit requirements. | Role assignment and role-definition management remain distinct permissions. |
| RBAC-DEC-15 | Policy conflict and failure | Approve deny precedence, conflict resolution, unknown-policy behavior and dependency outage response. | Required policy or identity dependency unavailable means protected action fails closed. |
| RBAC-DEC-16 | UX and disclosure | Approve user-facing denied/missing/unknown states and safe explanation level. | Do not disclose another tenant's existence, sensitive policy details or protected resource metadata. |

## 4. Canonical authorization decision contract

The following is a proposed logical decision input/output contract for owner review, not an approved API schema.

### Trusted inputs

- authenticated principal reference and authentication/session assurance context;
- resolved EPER actor ID from trusted server-side identity binding;
- tenant ID and application ID from verified active assignment context;
- requested action and canonical permission key;
- resource type and resource identifier, plus resource ownership/scope attributes;
- active role-definition and actor-role-assignment versions;
- independent module entitlement decision and mapped module key, where applicable;
- approval-policy requirement and immutable proposal/action reference, where applicable;
- request correlation, idempotency and expected resource version where mutation semantics require them.

### Decision result

A decision should be explicit and attributable:
- `ALLOW` only when every applicable required gate is satisfied;
- `DENY` for missing grant, inactive assignment, out-of-scope resource, absent entitlement or policy denial;
- `INDETERMINATE` / service failure when required decision dependencies cannot establish a trustworthy result.

The exact external response code and error taxonomy must be ratified under D-007. The system must not translate an indeterminate authorization result into an allow.

### Evaluation sequence

1. Authenticate the request and resolve the trusted principal.
2. Resolve the active principal-to-actor binding.
3. Resolve tenant/application ownership and actor membership.
4. Resolve active tenant/application role assignment and role definition.
5. Evaluate the requested action against the canonical permission and resource scope.
6. Evaluate module entitlement independently when the operation requires it.
7. Evaluate approval/SoD policy independently when the operation is governed.
8. Recheck version/revocation-sensitive state at the mutation boundary; commit the protected operation only after required controls pass.
9. Record a security/audit decision with safe reason code and correlation reference.

The final sequence, transaction boundary and policy-engine location require architecture/security review. This worksheet does not prescribe an implementation topology.

## 5. Permission and entitlement separation matrix

| Gate | Question | Example evidence | Must not imply |
|---|---|---|---|
| Authentication | Who is calling? | Valid session/token and trusted subject binding | Tenant membership or business permission |
| Tenant/application assignment | Is actor active in this application and is application assigned to tenant? | Active durable assignments | Permission to perform an action |
| Workflow role permission | Does actor hold the required action grant in scope? | Active role definition and actor-role assignment | Module subscription/entitlement |
| Resource scope | Is this specific record/field within authorized scope? | Resource ownership and scoped query | Access to other records in same module |
| Module entitlement | Is this capability/module enabled for this tenant/application? | Entitlement decision for mapped module | Actor permission |
| Approval/SoD | Is this side effect validly approved by an authorized distinct actor where required? | Proposal-bound approval record | General permission for future actions |
| Service identity policy | Is this workload allowed to execute this machine operation? | Authenticated workload identity and scoped grant | Human identity or approval authority |

## 6. Proposed role-action-resource worksheet

Complete one row per operation family. Do not infer a role from a persona label.

| Operation | Canonical permission key | Resource scope | Tenant/application rule | Entitlement gate | Approval/SoD gate | Owner disposition |
|---|---|---|---|---|---|---|
| View workflow catalogue | PENDING | PENDING | PENDING | PENDING / N/A with rationale | PENDING / N/A with rationale | PENDING |
| View process instance/task | PENDING | PENDING | PENDING | PENDING / N/A with rationale | PENDING / N/A with rationale | PENDING |
| Start workflow / execute requirement | PENDING | PENDING | PENDING | Independent capability entitlement | PENDING / N/A with rationale | PENDING |
| Claim or complete task | PENDING | PENDING | PENDING | PENDING / N/A with rationale | PENDING / N/A with rationale | PENDING |
| Approve or reject proposal | PENDING | PENDING | PENDING | PENDING / N/A with rationale | Required policy decision | PENDING |
| Delegate / reassign task | PENDING | PENDING | PENDING | PENDING / N/A with rationale | PENDING | PENDING |
| Retry / reconcile / replay | PENDING | PENDING | PENDING | PENDING / N/A with rationale | PENDING | PENDING |
| Compensate / cancel / override | PENDING | PENDING | PENDING | PENDING / N/A with rationale | PENDING | PENDING |
| Create or edit role definition | `access:manage` candidate | PENDING | Same tenant/application | PENDING / N/A with rationale | PENDING | PENDING |
| Assign or revoke actor role | `role:assign` candidate | PENDING | Same tenant/application | PENDING / N/A with rationale | PENDING | PENDING |
| View/export audit evidence | PENDING | PENDING | PENDING | PENDING / N/A with rationale | PENDING / N/A with rationale | PENDING |

The keys shown as candidates are existing vocabulary references, not a final grant decision.

## 7. Deny, conflict and failure semantics

Owner approval is required for the final conflict model. The proposed safety baseline is:
- No applicable grant → deny.
- Inactive actor, role or assignment → deny.
- Tenant/application mismatch → deny without revealing out-of-scope resource existence.
- Resource scope mismatch → deny.
- Missing required entitlement → deny.
- Required approval missing, expired, revoked or bound to a different proposal/version → deny.
- Explicit deny, if supported, overrides any allow.
- Conflicting or ambiguous policy results → indeterminate and fail closed.
- Identity, assignment, entitlement or policy dependency unavailable → protected action unavailable; do not use permissive fallback.
- A UI-hidden control is not an enforcement control; server-side authorization is authoritative.

D-007 must settle API error codes and response shape; D-013 must settle audit event coverage and retention.

## 8. Revocation, delegation and machine identity

### Revocation
- Define the exact point at which actor, role, assignment, entitlement and session revocations take effect.
- Define cache keys, invalidation, maximum staleness and behavior when invalidation cannot be confirmed.
- Mutations must revalidate security-sensitive version/revocation state at commit boundary where required.
- Preserve attributable audit evidence without retaining unnecessary secrets or sensitive payloads.

### Delegation
- Decide whether role delegation is supported, who can delegate, eligible permissions, target scope, expiry, revocation, onward delegation and conflict rules.
- Delegation must not expand the delegator's authority or bypass maker/checker policy.
- No implicit delegation from task reassignment.

### Machine identity
- Distinguish workload identity from human session identity.
- Approve workload authentication, audience, tenant/application binding, least-privilege grant, rotation/revocation and audit attribution.
- Workers must not synthesize a human actor or use a broad administrator role as a service credential.

## 9. UX and role journey decisions

The role-management journey must show:
1. selected tenant/application scope;
2. role definition identity, version, active state and permission bundle;
3. actor assignment and effective dates/status;
4. before/after permission diff;
5. expected-version conflict and stale-edit handling;
6. explicit confirmation for privilege increase, role disablement and revocation;
7. auditable outcome and safe reason code.

The execution journey must distinguish:
- authenticated but not assigned;
- assigned but missing role permission;
- role permission present but module entitlement absent;
- approval required/pending/denied;
- resource out of scope;
- policy/identity dependency unavailable;
- authorized and executable.

Desktop, tablet and mobile layouts must preserve tenant/application context and accessible text explanations. Screen-level responsive, accessibility and visual evidence remain tracked under L3-12/L3-14 and are not closed by this worksheet.

## 10. Proposed negative acceptance scenarios — not executed

| ID | Scenario | Expected result |
|---|---|---|
| RBAC-D006-01 | Request body supplies a different actor ID | Ignore untrusted identity claim; resolve trusted actor or deny. |
| RBAC-D006-02 | Authenticated actor has no active tenant/application assignment | Deny before protected resource disclosure. |
| RBAC-D006-03 | Actor assignment is revoked between read and mutation | Mutation is denied at required revalidation boundary. |
| RBAC-D006-04 | Role is disabled or actor-role assignment revoked | Subsequent protected operation is denied. |
| RBAC-D006-05 | Role belongs to another tenant/application | Deny cross-scope resolution. |
| RBAC-D006-06 | Actor has `workflow:view` only | Read permitted within scope; action/approval/admin denied. |
| RBAC-D006-07 | Actor has `workflow:admin` | Only explicitly approved inheritance applies; no implicit approve/role:assign/access:manage. |
| RBAC-D006-08 | Actor has role permission but module entitlement is absent | Capability execution denied. |
| RBAC-D006-09 | Module entitlement exists but actor lacks operation permission | Capability execution denied. |
| RBAC-D006-10 | Approval is required but absent or proposal binding differs | Governed side effect denied. |
| RBAC-D006-11 | Policy or assignment store is unavailable | Fail closed; no permissive fallback. |
| RBAC-D006-12 | Conflicting policy results are returned | Indeterminate/fail-closed result; no side effect. |
| RBAC-D006-13 | Support actor requests sensitive customer payload | Deny or redact according to approved scope. |
| RBAC-D006-14 | Auditor attempts a mutation | Deny; read-only access remains bounded. |
| RBAC-D006-15 | Worker attempts human approval using service identity | Deny; service identity cannot impersonate human approver. |
| RBAC-D006-16 | Role edit races with another update | Expected-version conflict; no silent overwrite. |
| RBAC-D006-17 | Delegation is expired or revoked | Delegated grant is ineffective. |
| RBAC-D006-18 | User opens a hidden/deep-linked action URL without permission | Server denies; UI visibility is not trusted. |

These scenarios are design candidates only; they have not been run and are not approved requirement-specific acceptance oracles.

## 11. Owner disposition

| Decision | Accountable role in existing register | Disposition | Evidence |
|---|---|---|---|
| D-006 — Canonical RBAC and entitlement boundary | Security Owner / Product Owner | PENDING | PENDING |

Role labels are copied from the existing decision register and do not identify named individuals or prove appointment/delegation. Capture explicit answers, rationale, approver, timestamp and evidence locator before changing status.

## 12. Dependencies and non-actions

Dependencies include D-004 approval/SoD, D-007 API authority/conformance, D-009 tenant/application data scope, D-012 security risk method, D-013 audit evidence custody, D-014 recovery authority and D-019 requirement-specific acceptance oracles.

This worksheet does not:
- approve a final permission catalogue, persona, role ID, role grant, inheritance rule or delegation policy;
- change identity-provider, session, tenant/application assignment, role or entitlement configuration;
- change code, database schema, migrations, credentials, infrastructure or deployment;
- execute security tests, penetration tests or acceptance scenarios;
- close D-006 or L3-04, authorize Business UAT or advance Level 4.

## 13. Related artifacts

- `RBAC-PERMISSION-MATRIX.md`
- `IDENTITY-AUTHENTICATION-AUTHORIZATION-TENANT-ISOLATION.md`
- `WORKFLOW-ORCHESTRATION-AUTHORIZATION-APPROVAL-AND-SEPARATION-OF-DUTIES.md`
- `APPROVAL-AND-SEPARATION-OF-DUTIES-DECISION-MATRIX.md`
- `AUTHORIZATION-AND-RBAC-DESIGN-REVIEW.md`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`
- `LEVEL-3-DESIGN-GAP-AND-EVIDENCE-TRACKER.csv`

## User design input captured — 21-Dec-2026

See [`USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md`](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md) Sections 2 and 3 for the user's proposed four-level authority model, application-defined roles, multi-role assignment, permission-change behavior, audit attribution and audit access/export direction. These are recorded as user design input only. They do not resolve RBAC-DEC-01 through RBAC-DEC-16, do not settle allow/deny conflict precedence, and do not change this worksheet's **PENDING** status. Security/Product owner disposition and exact authorization contract remain required.
