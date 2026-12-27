# F-001 — Authorization, Approval Policy and Separation-of-Duties Contract

**Status:** Proposed policy and enforcement contract for product, security, risk, compliance and architecture review.  
**Evidence boundary:** This document defines target behavior and review fixtures. It does not assert that the complete policy engine, role model or workflow enforcement is implemented. No authorization code, policy, role assignment, database, migration or runtime configuration is authorized.

## 1. Purpose and control objectives

Workflow permissions must be explicit, contextual, least-privilege and enforced at the point of action. A user being able to view a task or workflow does not imply permission to perform, approve, delegate, publish, retry, reconcile or compensate it.

The proposed control objectives are:
- **Deny by default:** absent, ambiguous, unavailable or stale policy produces no protected side effect.
- **Server-derived authority:** identity, tenant/application scope, role and assignment are derived from trusted authentication and authoritative stores, never trusted from request fields.
- **Action-time enforcement:** re-evaluate authority when a command executes, including delayed/queued actions.
- **Workflow-governed approval:** transaction approvers and any maker/checker restrictions are defined by the applicable transaction workflow; no universal self-approval prohibition is imposed. Workflow creator may approve and publish their own workflow.
- **Separation of duties:** any additional maker/checker and conflict-of-interest rules must be explicit in the applicable approved policy.
- **Immutable decisions:** approval decisions bind to the exact proposal, scope, policy and workflow version reviewed.
- **Auditable delegation:** delegation is explicit, bounded, revocable, purpose-limited and visible.
- **No privilege by workflow configuration:** a workflow author cannot grant themselves platform or business authority by editing a definition.
- **No hidden approval:** automated routing, quorum calculation or compensation must not manufacture a human approval.

## 2. Authorization decision model

Every protected command or transition is evaluated against a server-constructed authorization context. Proposed decision inputs:
- authenticated subject and credential/session assurance;
- trusted tenant and application scope;
- current actor-to-tenant/application assignment and status;
- active roles, permissions and resource-level assignments;
- action, resource type/ID and expected resource version;
- workflow definition/version/digest and node/task/approval context;
- proposal digest and relevant business attributes needed by policy;
- separation-of-duties constraints and prior participation;
- delegation chain, scope, validity window and revocation state;
- policy ID/version/digest and any mandatory second-control requirement;
- current server time and relevant versioned calendar only when policy requires time bounds.

The caller cannot supply or override trusted subject, role, permission, scope, policy result, approval count or delegation validity. Business payload attributes may be inputs only after schema validation and provenance checks.

A decision returns ALLOW or DENY, a stable reason code, policy reference/version/digest, decision time, and safe evidence references. An INDETERMINATE result (policy unavailable, required data missing, conflicting rules, stale authorization source) is treated as DENY for side effects and routes to a safe operational exception. Public responses must not reveal sensitive policy internals or resource existence across scopes.

## 3. Permission model and action catalogue

Proposed permission vocabulary (not a claim of existing permission keys):
- `workflow.definition.view`, `workflow.definition.create`, `workflow.definition.edit`, `workflow.definition.validate`, `workflow.definition.publish`, `workflow.definition.retire`
- `workflow.instance.start`, `workflow.instance.view`, `workflow.instance.suspend`, `workflow.instance.resume`, `workflow.instance.cancel`
- `workflow.task.view`, `workflow.task.claim`, `workflow.task.complete`, `workflow.task.reassign`
- `workflow.approval.submit`, `workflow.approval.decide`, `workflow.approval.delegate`, `workflow.approval.revoke-delegation`
- `workflow.exception.view`, `workflow.exception.retry`, `workflow.exception.reconcile`, `workflow.exception.resolve`
- `workflow.compensation.propose`, `workflow.compensation.approve`, `workflow.compensation.execute`
- `workflow.audit.view`, `workflow.audit.export`

Permission is necessary but not sufficient. The decision also requires the right tenant/application/resource scope, active assignment, valid state, expected version, policy conditions and separation-of-duties constraints. Wildcard permissions and implicit inheritance across tenants/applications are prohibited unless explicitly ratified with documented boundaries.

## 4. Maker/checker and separation of duties

The policy engine evaluates the actual authenticated human/service actors and their prior participation in the same proposal lifecycle. Proposed default rules:
1. The creator of a workflow definition may approve and publish that workflow. A second-person publication approval is not mandatory. Validation and audit requirements still apply.
2. Each business transaction workflow defines its eligible approvers and approval stages. EPER enforces the configured workflow; this contract does not impose a universal rule that the submitter is always barred or always permitted to approve.
3. Any additional maker/checker, requester/beneficiary conflict, quorum or high-risk restriction must be explicit in the applicable approved transaction policy. The rules in this section are not blanket defaults overriding the transaction workflow.
4. A person who performed a protected external action may be restricted from checking its compensation/reversal where the applicable approved policy says so; the global rule remains pending.
5. A service identity may perform a narrowly authorized mechanical action but cannot count as a human approval.
6. Changing material proposal fields invalidates approvals bound to the previous digest and requires a new decision cycle.
7. A policy exception cannot be created or approved solely by the person benefiting from the exception, once that exception policy is approved.

Material fields include business amount, beneficiary/party, destination, account/reference, scope, requested action, evidence set, risk classification and any field identified by the relevant policy. The exact materiality map is owned by the business control owner and versioned with the approval policy.

## 5. Approval policy definition

A published approval policy is immutable and versioned. Proposed fields:
- policy ID, version, digest, status and effective interval;
- applicable tenant/application/resource/action scope;
- eligibility rules and required permission/assignment;
- approval stages and sequence/parallel semantics;
- minimum distinct human approvers and quorum rule;
- maker/checker constraints and conflict groups;
- threshold/risk bands and required approval level;
- delegation policy and prohibited delegate classes;
- timeout, expiry and escalation behavior;
- proposal fields covered by approval digest;
- policy exception route and authorized owner;
- evidence requirements and retention classification.

Thresholds must use typed decimal/currency semantics from the approved data contract. Currency conversion, if allowed, must reference a trusted rate source, timestamp, currency pair and policy version. A workflow condition alone cannot lower the policy's required approval level.

## 6. Quorum and multi-stage approval

Quorum is calculated from distinct eligible human principals, not task count, session count, group membership count or event count. Duplicate submissions by one principal count once. A delegate counts as the acting principal for the decision but records the delegator chain; whether delegator and delegate can both count in one quorum is a policy decision and default-deny.

Proposed quorum modes:
- ALL_REQUIRED: every eligible required approver must decide.
- N_OF_M: at least N distinct eligible approvers out of a fixed M eligible set.
- MINIMUM_DISTINCT: at least N distinct eligible approvers from a policy-defined eligible pool.
- SEQUENTIAL: stages complete in declared order; later stages cannot start early.
- PARALLEL_STAGES: independent stages may proceed concurrently, but terminal approval waits for every required stage's quorum.

Rules:
- The eligible set and policy digest are snapshotted when the approval stage is opened; changes require a controlled re-evaluation/version transition.
- Rejected/abstained/expired decisions follow explicit policy semantics; they are not silently treated as approval.
- A quorum cannot be reached using duplicate actors, conflicted actors, revoked delegates or inactive assignments.
- If the eligible population changes, preserve decision history and re-evaluate only through an authorized policy transition; do not rewrite prior decisions.
- Quorum completion binds to the exact proposal digest, workflow version, approval policy version and stage ID.
- Any material proposal change invalidates the quorum for the changed proposal.

## 7. Delegation contract

Delegation is a scoped grant of approval authority, not a transfer of identity or a permanent role. The owner-confirmed rules are:
- Only the Application Admin can grant, modify, extend or revoke Manager approval delegation within the application.
- The Application Admin may delegate to one or more eligible Managers. The Application Admin may also delegate to themselves only when the transaction workflow identifies them as eligible.
- A Manager cannot subdelegate, expand, change or pass on received authority.
- Delegation may be permanent (continues until revoked) or temporary (expires automatically at its configured end date/time).
- The Application Admin sets explicit limits: transaction workflow, maximum amount, department/business unit, permitted actions (approve, reject, return for correction and/or reverse where the workflow allows), and duration.
- Delegation is application-scoped. It grants no platform-level rights, no general application-administration rights and no transaction-editing rights.
- The transaction workflow and delegation must both permit the action; the stricter boundary wins.
- Every grant, modification, extension and revocation requires a reason and is audited with previous/new limits, granting/revoking Admin, Manager, effective time and status. The Manager is notified; acknowledgement is not required for effectiveness.
- Changes and revocation take effect immediately. EPER rechecks current authority when the action is submitted, including after a task was opened. A stale authorization cannot succeed.
- If delegation expires, is revoked or is narrowed so pending work is no longer permitted, the task returns to the Application Admin assignment queue. Nothing is automatically approved, rejected or completed.
- A Manager cannot edit transaction business details while reviewing. The Application Admin also cannot edit transaction details while acting as reviewer; corrections return to the responsible user.
- Multiple Managers may be eligible for the same approval step, but only one successful approval is recorded. Concurrent duplicate submissions must not create duplicate decisions.
- An existing transaction retains the workflow version under which it started. Only the Application Admin may authorize moving it to a new workflow. Old approvals remain in history and do not automatically satisfy the new workflow.

A delegation record must bind the Application Admin, Manager, application, workflow and transaction scope, amount ceiling, department/business-unit scope, permitted actions, permanent/temporary mode, start/end time, reason, previous/new limits on change, status, revocation details and audit reference. Delegation is not retroactive. The audit record identifies both the acting Manager and the Application Admin who granted the authority.

## 8. Approval decision and proposal binding

An approval decision is immutable and records:
- decision ID and approval stage;
- authenticated acting principal and delegation chain (if any);
- tenant/application/resource scope from trusted context;
- decision (APPROVE, REJECT, ABSTAIN where permitted);
- proposal digest and material-field digest/version;
- workflow definition/version/digest and process instance version;
- approval policy ID/version/digest;
- decision timestamp and reason code/comment reference;
- evidence references and their scope/classification;
- authorization decision reference and maker/checker outcome.

The approval UI must show the exact material proposal, changes since prior review, evidence status, policy/quorum requirements and the identity of any delegated action as permitted by privacy policy. A stale proposal digest cannot be approved. Approval does not itself execute a protected side effect unless the policy explicitly couples them and the execution service rechecks authority.

## 9. Policy evaluation and enforcement points

Required enforcement points:
1. Definition create/edit/validate/publish/retire.
2. Instance start and every externally initiated state transition.
3. Task view/claim/assign/complete/reassign.
4. Approval eligibility, decision submission and quorum finalization.
5. Delegation create/activate/revoke/use.
6. Timer-triggered and queued commands at execution time.
7. Retry, replay, reconciliation, exception resolution and compensation proposal/approval/execution.
8. Audit view/export and administrative overrides.

The UI may preflight policy for usability but is never authoritative. API/service enforcement is mandatory. Persistence constraints/RLS or equivalent isolation provide defense in depth; they do not replace business authorization. A worker must use a dedicated service identity with narrowly scoped command permissions and must not inherit the initiating user's broad session authority.

## 10. Policy changes, revocation and emergency access

- Published policies are immutable; changes create a new version with effective date and compatibility assessment.
- Active approval stages pin the policy version unless a controlled migration/re-evaluation is approved.
- Permission/assignment revocation takes effect for subsequent actions, including queued work.
- Emergency/break-glass access is disabled by default. If ratified, it requires named authority, strong justification, narrow duration/scope, independent notification/review and immutable audit.
- Administrative override is a separate permission and reasoned command; it cannot rewrite approval history or conceal maker/checker conflict.
- Policy service unavailability, stale assignment data or unresolved conflict is fail-closed for side effects.

## 11. Proposed policy examples

### Example A — Purchase approval

A requester submits a purchase proposal. The approval policy derives required stages from the approved amount/risk band. The requester and any conflicted beneficiary are excluded. Required distinct approvers decide against the same proposal digest. Any material amendment invalidates prior approvals. Execution is a separate command after quorum and action-time authorization.

### Example B — Application Admin delegates approval authority

The Application Admin grants a Manager permanent or temporary approval authority for named transaction workflows, amount limits, department/business-unit scope and permitted actions. The Manager cannot subdelegate or edit transaction details. EPER checks the current workflow and delegation limits at action time. Expiry, revocation or a narrowed limit blocks an out-of-scope action and returns pending work to the Application Admin assignment queue. The audit record identifies both the Manager who acted and the Application Admin who granted authority.

### Example C — Compensation

An operator proposes compensation after an external operation is reconciled. A separate eligible checker approves the exact compensation plan digest. The original maker/executor cannot be the sole approver. Compensation execution rechecks approval, scope, target operation state and idempotency; partial completion remains explicit.

## 12. Proposed acceptance scenarios (not executed)

| ID | Scenario | Expected result |
|---|---|---|
| AUTH-001 | Unauthenticated user invokes protected workflow command | Denied; no side effect |
| AUTH-002 | Caller forges tenant/application/role/permission fields | Trusted server context prevails |
| AUTH-003 | User has permission but wrong application/resource scope | Denied without cross-scope disclosure |
| AUTH-004 | Policy service returns INDETERMINATE/unavailable | Fail closed; safe exception |
| AUTH-005 | Actor attempts an approval prohibited by the applicable transaction workflow or explicitly approved conflict rule | Denied by that workflow/policy; no quorum increment |
| AUTH-006 | Designer/publisher attempts business approval solely due to design role | Denied |
| AUTH-007 | Requester/beneficiary attempts approval | Denied unless separately ratified exception |
| AUTH-008 | Same human submits duplicate approval via multiple sessions | Counts once |
| AUTH-009 | Quorum includes revoked/inactive/conflicted approver | Ineligible decision excluded; quorum not falsely met |
| AUTH-010 | Proposal changes after one or more approvals | Old approvals no longer satisfy changed proposal |
| AUTH-011 | Approval references stale proposal digest | Rejected |
| AUTH-012 | N-of-M quorum receives fewer than N distinct eligible approvals | Stage remains pending |
| AUTH-013 | Sequential stage receives approval before prior stage completes | Decision cannot finalize; stage ordering enforced |
| AUTH-014 | Delegate acts after expiry/revocation | Denied at action time |
| AUTH-015 | Delegate attempts sub-delegation | Denied under proposed default |
| AUTH-016 | Delegate attempts action outside delegated scope | Denied |
| AUTH-017 | Delegator lacks permission required by delegated action | Delegate cannot exceed delegator authority |
| AUTH-018 | Delegator and delegate both attempt to count in same quorum | Applied explicit policy; default prevents double counting |
| AUTH-019 | Permission is revoked after task page is loaded | Submission denied |
| AUTH-020 | Queued worker executes after initiating user's authority is revoked | Worker rechecks service/action policy; no inherited user privilege |
| AUTH-021 | Compensation proposer attempts to be sole compensation approver | Denied |
| AUTH-022 | Compensation approval exists but target operation outcome is unresolved | Execution blocked pending reconciliation |
| AUTH-023 | Emergency override is attempted without explicit grant | Denied and audited |
| AUTH-024 | Audit export is attempted without scoped export permission | Denied; no data disclosure |
| AUTH-025 | Workflow creator approves and publishes their own workflow | Allowed when publication validation and normal authorization succeed; second-person approval is not required |
| AUTH-026 | Transaction submitter attempts approval | Apply the specific transaction workflow's eligibility rule; do not impose a universal allow or deny |
| AUTH-027 | Manager or another non-Application-Admin attempts to grant/change/revoke Manager delegation | Denied and audited |
| AUTH-028 | Application Admin grants permanent delegation | Remains active until revoked or otherwise made invalid by governing policy |
| AUTH-029 | Temporary delegation reaches configured end time | Expires automatically; subsequent action is denied |
| AUTH-030 | Application Admin revokes or narrows delegation | Change takes effect immediately; subsequent out-of-scope action is denied |
| AUTH-031 | Manager acts after opening a task but after expiry/revocation | Denied at action time using current saved authority |
| AUTH-032 | Transaction amount exceeds Manager's delegated ceiling | Manager action denied; pending work returns to Application Admin assignment queue |
| AUTH-033 | Manager acts outside delegated workflow or department/business-unit scope | Denied; no scope expansion |
| AUTH-034 | Manager attempts an action not included in delegation | Denied even if the transaction workflow generally supports that action |
| AUTH-035 | Manager attempts to subdelegate | Denied |
| AUTH-036 | Application Admin delegates to self but is not eligible under transaction workflow | Denied |
| AUTH-037 | Two eligible Managers submit approval concurrently for the same approval step | At most one successful decision is recorded; duplicate attempt receives completed/conflict state |
| AUTH-038 | Manager attempts to edit transaction business details while reviewing | No edit operation is exposed or accepted |
| AUTH-039 | Application Admin attempts to edit transaction business details while reviewing | No edit operation is exposed or accepted; return to responsible user for correction |
| AUTH-040 | Application Admin changes a transaction workflow after a transaction has started | Existing transaction remains pinned to original workflow unless explicitly moved by authorized Admin process |
| AUTH-041 | Manager attempts to move an existing transaction to another workflow | Denied |
| AUTH-042 | Application Admin authorizes existing transaction workflow move | Original workflow/approvals remain historical; old approvals do not automatically satisfy new workflow steps |
| AUTH-043 | Delegation expires/revokes while pending work exists | Work returns to Application Admin assignment queue; no auto-approve/reject/complete |
| AUTH-044 | Technical Team member attempts to download/edit/delete confidential investigation evidence | Denied; view-only access remains |
| AUTH-045 | Technical Team member adds investigation finding or resolution note | New auditable record is appended; original evidence remains unchanged |
| AUTH-046 | Audit record alteration/deletion attempted by Application Admin, Technical Team or EPER Super Admin | Denied; audit immutability remains system-wide |
| AUTH-047 | Application closure backup verification fails | Handover and purge remain blocked; original data is preserved |
| AUTH-048 | Backup is verified but Application Admin has not confirmed receipt | Purge remains blocked |

## 13. Decisions required

Remaining decisions include the canonical permission catalogue and role-to-permission matrix; quorum modes and denominator rules; transaction-specific submitter/conflict rules not already defined by an approved workflow; high-risk additional approval; emergency/break-glass authority; approval expiry/abstention/rejection semantics; policy effective-date behavior for active instances; policy exception authority; evidence requirements; and policy-service availability contract.

The owner-confirmed workflow-publication and delegation rules above are recorded design decisions, not proof of runtime implementation. No role or permission should be inferred beyond the stated scope. Deny-by-default applies where the workflow/policy does not grant an action.

## 14. Non-actions

Documentation/design only. No roles, permissions, assignments, delegations, policies, approvals, authorization services, APIs, database schema, migrations, tests, workers, deployments or cloud resources were changed or executed. Proposed scenarios are not executed evidence. Business UAT remains HOLD — NOT AUTHORIZED.

## Owner-confirmed decisions — 22-Dec-2026

The following rules are owner-confirmed and supersede conflicting generic examples in this document: workflow creators may approve and publish their own workflow; transaction workflow defines eligible transaction approvers; only Application Admin controls Manager approval delegation; Manager authority is explicitly bounded and non-transferable; action-time authorization uses the latest saved workflow and delegation state; pending work outside a current delegation returns to the Application Admin assignment queue; reviewers cannot edit transaction business details; and old approvals do not automatically carry into a newly authorized workflow for an existing transaction.

These rules are documentation decisions only. Proposed acceptance scenarios remain unexecuted, and implementation, integration, security review and Business UAT evidence remain separate gates.
