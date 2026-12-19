# FUN-024 — Role-based authorization matrix and maker-checker decision model

**Status:** Proposed policy model, grounded in current authorization contract names; no role grants are prescribed.  
**Scope:** Proposal visibility and creation, approval decisions, revocation, execution, operations, reconciliation and evidence access.  
**Non-goal:** This document does not establish EPER-wide RBAC roles, assign users, grant permissions, define approval thresholds or enable dispatch.

## 1. Source-grounded authorization surface

The reviewed `action-approval-authorization.ts` defines these exact host authorization operations:

| Operation | Intended boundary |
|---|---|
| `view_queue` | Read scoped approval queue |
| `view_proposal` | Read an exact proposal |
| `create_proposal` | Create a proposal |
| `approve_proposal` | Approve a proposal |
| `reject_proposal` | Reject a proposal |
| `revoke_approval` | Revoke an existing approval |
| `execute_proposal` | Execute an approved proposal |

The authorization request is scoped by tenant and application and may include proposal ID/version/hash, approval ID, original approver, action type, side-effect class and target. The host authorizer supplies the policy version and, for creation/approval, the expiry decision. Missing or denied policy must fail closed.

The source does not define canonical business roles. The personas below are functional responsibility labels for policy design, not existing EPER role names.

## 2. Functional personas (not pre-authorized roles)

- **Requester / maker:** initiates a business action and supplies business purpose and data.
- **Business approver / checker:** evaluates the exact proposal and records approve/reject.
- **Approval revoker:** authorized person or process that invalidates an existing approval when policy permits.
- **Execution worker:** non-human service identity that performs execution-time checks and claims execution.
- **Integration operator:** investigates delivery, adapter and provider reconciliation failures.
- **Auditor / evidence reviewer:** reads permitted decision and evidence history.
- **Tenant/application administrator:** administers scoped configuration or membership only within host-granted policy.
- **Platform/security policy owner:** defines and versions authorization and independent-control policy.
- **Emergency incident commander:** coordinates response; has no implicit approval or dispatch permission.

No persona automatically receives any operation. A single person may hold multiple functional assignments only where host policy permits and maker-checker/separation constraints remain satisfied.

## 3. Permission matrix

Legend: **P** = may be considered by host policy; **C** = conditional on scope/action/policy; **—** = no default grant. None of these cells is an actual permission grant.

| Functional persona | View queue | View proposal | Create proposal | Approve | Reject | Revoke | Execute |
|---|---:|---:|---:|---:|---:|---:|---:|
| Requester / maker | — | C (own/scoped) | P | — | — | — | — |
| Business approver / checker | P | P | — | C | C | — | — |
| Approval revoker | C | P | — | — | — | C | — |
| Execution worker | — | C (minimum fields) | — | — | — | — | C |
| Integration operator | C | C (operational fields) | — | — | — | — | — |
| Auditor / evidence reviewer | C (read-only) | C (read-only) | — | — | — | — | — |
| Tenant/application administrator | C | C | C only if host policy allows | — by default | — by default | — by default | — |
| Platform/security policy owner | C | C | — by default | — by default | — by default | — by default | — |
| Emergency incident commander | C | C | — | — | — | — | — |

**Interpretation:** “P” means a possible policy assignment to evaluate, not permission to grant. The host must bind every decision to authenticated actor, tenant/application, action class, target, proposal hash/version and current policy. Queue visibility does not imply proposal visibility; proposal visibility does not imply approval; approval does not imply execution.

## 4. Action side-effect classification

The reviewed contracts enumerate these side-effect classes:

| Source enum | Risk characteristics to assess | Policy decisions required |
|---|---|---|
| `crm_mutation` | Changes customer/business records | Record ownership, field sensitivity, reversibility, customer impact |
| `external_communication` | Sends message or notification externally | Recipient validation, consent, content review, channel constraints |
| `publish` | Publishes content or makes material visible | Destination, audience, moderation, scheduling and withdrawal |
| `audience_export` | Exports customer/person/audience data | Purpose, minimization, legal basis, destination, volume and access |
| `financial_commitment` | Creates/changes financial obligation | Financial controls, budget/limits, independent review and reconciliation |
| `other_external_action` | Any other external side effect | Explicit domain owner classification before enablement |

These are classification prompts, not assigned risk tiers. The owner must define an approved risk taxonomy and map each action type to it. No amount, threshold, approver count or risk score is invented here.

## 5. Maker-checker decision model

### 5.1 Decision sequence
1. Authenticate requester and derive trusted tenant/application scope.
2. Authorize `create_proposal`; validate action class, target, payload and expiry.
3. Persist immutable proposal version and canonical payload hash.
4. Resolve host-owned policy using action type, side-effect class, target, scope, requester and any required independent-control inputs.
5. Select eligible checker(s) from current policy; verify identity, scope and separation constraints.
6. Present the exact proposal snapshot and policy context to reviewer.
7. Record approve/reject decision bound to proposal ID/version/hash and policy version.
8. Before execution, re-fetch proposal and decision; re-evaluate current policy, approver eligibility, expiry/revocation, independent controls and audit availability.
9. Authorize execution worker separately and atomically claim the execution.
10. Dispatch only when host composition explicitly enables it; preserve idempotency and reconcile unknown outcomes.

### 5.2 Decision table

| Condition | Required decision |
|---|---|
| Host policy missing/unavailable | Deny |
| Actor not authorized for operation | Deny |
| Tenant/application scope mismatch | Deny |
| Proposal hash/version mismatch | Deny; create a new proposal version if needed |
| Approval missing for policy-required action | Deny |
| Approval rejected/revoked/expired | Deny |
| Approval policy version no longer accepted | Deny pending owner-defined re-evaluation |
| Requester equals approver where maker-checker applies | Deny |
| Required number/quorum of independent checkers not met | Deny |
| Approver has conflicting interest or invalid delegation | Deny |
| Independent control fails or cannot be evaluated | Deny |
| Mandatory audit unavailable | Deny |
| Execution worker is not authorized | Deny |
| Dispatch is not explicitly enabled by authorized host composition | Deny |
| Provider outcome is ambiguous | Reconcile; do not blindly retry |

### 5.3 Separation-of-duties controls
- Maker-checker applies according to approved policy; the policy must identify which action classes require independent review.
- Where multiple approvals are required, each decision must bind to the same proposal hash and policy version, with distinct eligible identities as policy defines.
- Delegation must be explicit, time-bounded, scoped and auditable; no inherited or transitive delegation is assumed.
- Requester, approver, executor, policy administrator and auditor responsibilities must be evaluated for conflict; no self-grant or self-approval bypass.
- Service/system actors may initiate only where host policy permits; they cannot be treated as human approvers.
- A worker identity must not impersonate a human approver or requester.
- Emergency access does not imply business approval or permission to dispatch.

## 6. Authorization decision context

Every authorization decision should evaluate at minimum:
- authenticated actor ID and actor type;
- tenant ID and application ID derived from trusted context;
- requested operation;
- proposal ID, version and payload hash where applicable;
- approval ID and original approver ID where applicable;
- action type, side-effect class, target type and target ID;
- current policy version and policy effective time;
- requester/approver/executor relationship;
- approval status, expiry and revocation;
- required independent controls and their versioned outcomes;
- mandatory audit availability;
- request correlation and reason code.

Policy must not trust client-supplied role labels, tenant IDs, approval expiry, policy version or risk classification. These are derived from authenticated/authoritative sources.

## 7. Policy versioning and re-evaluation

- Every allow/deny decision records policy version and reason code.
- Approval stores the policy version used for the decision.
- At execution, host policy decides whether the recorded approval policy remains acceptable; if not, execution is blocked until an authorized re-evaluation or fresh approval.
- Changes to role membership, delegation, risk classification, action target, payload, consent or independent controls may invalidate approval according to owner-approved rules.
- Retroactive policy changes must have a documented effective-time and grandfathering rule; no automatic retroactive approval is assumed.
- Policy rollout requires test vectors for allow, deny, conflict, stale version, expiry, revocation and scope boundaries.

## 8. Source-level alignment and review finding

The current source authorization operation union matches the seven operations listed in §1. The action contract's gate includes explicit rejection reasons for non-human approver, maker-checker separation, scope mismatch, proposal/hash mismatch, expiry, revocation, authorization denial, audit unavailability and independent-control denial.

**Review item for owner confirmation:** the pure gate currently rejects when `approval.approverId === proposal.requestedBy` with `MAKER_CHECKER_SEPARATION_REQUIRED` unconditionally. The host authorization contract comments state that EPER does not invent canonical dual-control policy. The owner must decide whether this unconditional pure-gate behavior is the intended minimum invariant or whether maker-checker applicability must be supplied by versioned host policy. Do not change code as part of this documentation increment.

The execution service separately requires host authorization, matching policy version, independent controls, a non-human job worker identity, explicit `dispatchEnabled === true`, and an atomic execution claim. This package does not enable dispatch.

## 9. Required evidence for policy acceptance
- Approved functional persona-to-operation mapping for each tenant/application.
- Action catalogue with side-effect class and owner-approved risk tier.
- Maker-checker applicability matrix and conflict-of-interest rules.
- Quorum, delegation, expiry and revocation policy decisions.
- Policy versioning, effective-time and stale-approval behavior.
- Positive and negative authorization test evidence for every operation.
- Scope-isolation tests across API, store, worker, event, UI and export.
- Execution-time authorization and independent-control evidence.
- Audit records showing actor, policy version, reason and object identities.
- Independent business/security owner approval.
- Separate approval for any adapter activation or real side effect.

## 10. Open decisions
| Decision | Required owner | Status |
|---|---|---|
| Actual role names and authoritative identity source | Identity/business owners | OPEN |
| Persona-to-permission mapping and scope inheritance | Security/identity | OPEN |
| Action risk taxonomy and action-type mapping | Product/domain/risk | OPEN |
| Which actions require maker-checker | Business/risk owners | OPEN |
| Quorum and approver eligibility | Business owners | OPEN |
| Conflict-of-interest and self-approval rule | Security/compliance | OPEN |
| Delegation, temporary access and revocation | Identity/security | OPEN |
| Policy version effective-time/grandfathering | Security/platform | OPEN |
| Unconditional gate maker-checker behavior | Workflow/approval architecture | OPEN |
| Emergency access and incident authority | Security/operations/business | OPEN |
| Audit retention and evidence visibility | Compliance/data | OPEN |

## 11. Explicit status
This is a proposed policy model. No roles or permissions were assigned, no policy was activated, no authorization code changed, no user access was modified and no action was dispatched. The matrix is not an approval to implement or test against production identities. Business UAT remains **HOLD — NOT AUTHORIZED**.
