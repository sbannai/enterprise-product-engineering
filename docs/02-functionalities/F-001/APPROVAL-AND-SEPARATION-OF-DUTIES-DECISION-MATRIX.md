# F-001 — Approval and Separation-of-Duties Decision Matrix

**Status:** Proposed owner-decision worksheet; not an approved policy  
**Decision reference:** D-004 (Product Owner / Security Owner)  
**Related criteria:** L3-03 Business Rules; L3-04 Authorization  
**Evidence boundary:** This document decomposes unresolved approval and separation-of-duties decisions already identified in the F-001 design. It does not appoint roles, grant permissions, define monetary thresholds, approve exceptions or establish runtime behavior.

## 1. Objective and decision boundary

The current design establishes a conservative control direction: deny by default; derive identity and scope from trusted server context; enforce authority at action time; bind decisions to immutable proposal/workflow/policy versions; preserve distinct-human participation; and prevent workflow configuration from manufacturing approval authority.

What remains unresolved is the accountable business policy: who may decide each action, within what resource and tenant/application scope, under which approval stage/quorum, with what conflicts and exceptions, and what evidence proves the decision.

This worksheet makes those choices explicit. Every item remains **PENDING OWNER DISPOSITION** until the accountable Product and Security owners record an approved answer and evidence reference.

## 2. Decision inventory

| Decision ID | Policy dimension | Required owner answer | Safe interim posture | Evidence required |
|---|---|---|---|---|
| AP-01 | Approval authority | Which accountable business roles may approve each action class? | No approver role is inferred from job title, UI persona or administrator status. | Approved role/action/resource/scope matrix and named policy owner |
| AP-02 | Scope | Are approvals tenant-wide, application-scoped, resource-scoped or a combination? | Require trusted scope match; deny cross-scope action. | Scope model and negative cross-scope scenarios |
| AP-03 | Approval stages | Which actions require no approval, one stage, sequential stages or parallel stages? | No approval stage is skipped based on workflow routing alone. | Action-class policy and stage definition |
| AP-04 | Quorum | Is the rule ALL_REQUIRED, N_OF_M or MINIMUM_DISTINCT; how is M established? | No numeric quorum is assumed; no duplicate human counts twice. | Approved quorum formula and eligible-set snapshot rules |
| AP-05 | Maker/checker | Which proposal creation, amendment or execution activities disqualify a person from checking? | Maker cannot approve the same material proposal. | Conflict matrix across lifecycle participation |
| AP-06 | Conflicted parties | Which requester, beneficiary, payee, related-party or other interests disqualify an approver? | Known direct beneficiary/requester conflicts are denied absent explicit policy. | Conflict taxonomy and exception authority |
| AP-07 | Material change | Which fields invalidate prior approval? | Bind approval to proposal digest; changed digest does not reuse prior approval. | Versioned material-field catalogue |
| AP-08 | Delegation | Who can delegate, to whom, for what action/scope and duration? | No implied or chained delegation; expiry/revocation checked at action time. | Delegation policy and audit requirements |
| AP-09 | Distinct-human counting | Can a delegator and delegate both count in one quorum? | Do not double-count the same authority chain absent explicit rule. | Approved principal-counting semantics |
| AP-10 | Decision outcomes | How do reject, abstain, expire, withdraw and unavailable approver affect a stage? | None is silently converted to approval. | Outcome transition table |
| AP-11 | Policy change | Which policy version governs an already-open approval stage? | Pin policy version; no silent rewrite of active stages. | Effective-date and controlled re-evaluation policy |
| AP-12 | Exceptions | Who can approve policy exceptions, and who is barred by conflict? | Beneficiary cannot solely create or approve own exception. | Exception authority matrix and evidence requirements |
| AP-13 | Break-glass | Is emergency approval/override permitted, and what independent review follows? | Disabled unless explicitly ratified. | Named authority, duration/scope, notification and retrospective review |
| AP-14 | Service identities | Which mechanical actions may a worker perform, and can any count as approval? | Service identities never count as human approval. | Service-action allowlist and non-human actor semantics |
| AP-15 | Compensation | Who proposes, checks and executes compensation? | Reconciliation first; separate authorization; executor cannot be sole checker. | Compensation authority and distinct-actor matrix |
| AP-16 | Evidence | What must an approver see and what is retained? | Decision binds to proposal/policy/workflow digests and attributable actor. | Evidence manifest, retention and access policy |

## 3. Action-to-authority matrix — blank for owner completion

The following action classes are drawn from the existing proposed command and permission catalogues. The matrix deliberately leaves approver roles and thresholds unpopulated.

| Action class | Initiator / maker | Required approver class | Scope | Stage / quorum | Conflict exclusions | Evidence |
|---|---|---|---|---|---|---|
| Workflow definition publication | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Start a governed business process | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Material proposal amendment | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Business transaction approval | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Delegation grant / revocation | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Privileged task reassignment | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| SLA breach waiver | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Exception resolution / replay | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Compensation proposal | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Compensation approval / execution | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Emergency override / break-glass | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |
| Audit evidence export | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |

**Interpretation:** “PENDING” is an intentional control state, not a missing default to be filled by the implementation team. No role names, limits or quorum numbers may be inferred from examples elsewhere in the design.

## 4. Quorum and actor-counting questions

The owner decision must specify:

1. The eligible approver population and whether it is snapshotted when the stage opens.
2. Whether quorum is ALL_REQUIRED, N_OF_M or MINIMUM_DISTINCT for each action class.
3. Whether group membership is expanded at stage creation or evaluated at decision time.
4. Whether one human acting through multiple accounts/sessions can count more than once.
5. Whether a delegate counts as the acting principal, and whether the delegator is excluded from the same quorum.
6. How inactive, revoked, conflicted, abstaining, rejecting and expired approvers affect the denominator and numerator.
7. Whether replacement approvers may be added after stage opening and how prior decisions are preserved.
8. Whether approval stages may run in parallel, and which stages must complete before the protected side effect.

Until these questions are approved, the design cannot claim a finalized quorum algorithm.

## 5. Separation-of-duties conflict matrix — proposed minimum controls

| Participation / relationship | Proposed default | Owner decision still needed |
|---|---|---|
| Creator of a material proposal | Cannot approve same proposal | Define all maker actions and permitted low-risk exceptions |
| Person who materially amended proposal | Prior approval invalidated; amendment maker cannot check same proposal | Define material fields and whether any amendment is non-material |
| Requester / beneficiary / payee | Excluded from approving own decision | Define related-party and indirect-benefit conflicts |
| Workflow designer / publisher | Design authority alone does not confer business approval | Decide if any separately assigned business approver may also hold design role |
| External-action executor | Cannot be sole checker for compensation/reversal | Define checker count and independent approval stages |
| Delegator and delegate | No double-counting by default | Ratify quorum counting and conflict inheritance |
| Service identity / worker | Cannot count as human approval | Define permitted mechanical commands and service-account governance |
| Policy exception beneficiary | Cannot solely create or approve own exception | Define independent exception owner and escalation |
| Support / auditor persona | No implied mutation or approval authority | Ratify exact read/export and operational permissions |

These are proposed safeguards in the existing design, not evidence of deployed controls or approved policy.

## 6. Approval decision record — required fields

Every approved decision should be traceable to a durable record containing, at minimum:

- Decision ID, stage ID and decision outcome.
- Authenticated acting principal and, if applicable, delegator chain.
- Trusted tenant/application/resource scope.
- Proposal digest and material-field digest/version.
- Workflow definition/version/digest and process-instance version.
- Approval policy ID/version/digest.
- Eligibility-set snapshot or deterministic reference to it.
- Quorum rule, denominator, eligible distinct-human count and outcome.
- Conflict checks and maker/checker result.
- Authorization decision reference and timestamp.
- Reason code/comment and evidence references.
- Correlation/causation identifiers and immutable audit reference.

The exact field schema, privacy classification and retention are subject to API, data, security and audit decisions; this list is not a finalized DATA/API contract.

## 7. Negative decision scenarios to bind after approval

| Scenario ID | Test condition | Required safe result |
|---|---|---|
| AP-NEG-01 | Maker submits approval for own material proposal | Deny; no quorum increment |
| AP-NEG-02 | Beneficiary attempts approval | Deny unless explicit approved exception applies |
| AP-NEG-03 | Same principal submits from multiple sessions | Count once |
| AP-NEG-04 | Delegate acts outside scope or after expiry/revocation | Deny at action time |
| AP-NEG-05 | Delegator and delegate both counted contrary to approved rule | Reject or exclude duplicate authority-chain count |
| AP-NEG-06 | Proposal digest changed after approval | Previous approval cannot satisfy changed proposal |
| AP-NEG-07 | Approver's assignment or permission revoked before submission | Deny |
| AP-NEG-08 | Policy service or required eligibility source unavailable | Fail closed; no protected side effect |
| AP-NEG-09 | Quorum contains conflicted/inactive/revoked approver | Do not finalize quorum |
| AP-NEG-10 | Service identity attempts to satisfy human quorum | Reject as non-human approval |
| AP-NEG-11 | Exception beneficiary is sole exception approver | Deny |
| AP-NEG-12 | Compensation begins before external outcome reconciliation | Block execution |
| AP-NEG-13 | Approval stage policy version changes silently | Reject mutation; require governed version transition |
| AP-NEG-14 | Approval command is replayed with same key and digest | Return stable prior result; no duplicate decision |
| AP-NEG-15 | Same idempotency key reused with different proposal digest | Conflict; no mutation |

These are proposed scenarios only. They are not executed tests and do not constitute requirement-specific acceptance oracles until D-002/D-019 mapping is approved.

## 8. Dependencies and boundaries

- **D-003:** lifecycle states, transition authority and command scope.
- **D-006:** canonical RBAC and entitlement boundary; actor-to-role assignment and application scope.
- **D-007:** API command and decision schema authority.
- **D-009:** tenant versus tenant/application data scope.
- **D-013:** audit coverage, evidence custody and retention.
- **D-014:** recovery, replay and compensation authority.
- **D-019:** requirement-specific acceptance oracles.
- **D-020:** independent review and exact-scope design sign-off.

This document does not resolve any dependency. The existing workflow permission vocabulary, RBAC persona matrix and example purchase/delegation/compensation scenarios remain proposals, not approved role assignments or business rules.

## 9. Owner disposition record

| Field | Required entry |
|---|---|
| Product Owner decision | PENDING |
| Security Owner decision | PENDING |
| Approved action-to-authority matrix reference | PENDING |
| Approved quorum and SoD policy reference | PENDING |
| Exception / break-glass disposition | PENDING |
| Effective date and policy version | PENDING |
| Named reviewers and review evidence | PENDING |
| Decision record / minutes reference | PENDING |

## 10. Disposition

This worksheet decomposes D-004 into explicit owner decisions and reviewable evidence requirements. It does not approve D-004, close L3-03/L3-04, create roles or permissions, or authorize implementation.

**Non-actions:** Documentation only. No application code, role assignment, policy, database, migration, test, deployment, provider integration or cloud resource was changed or executed. Business UAT remains HOLD — NOT AUTHORIZED.

## User design input captured — 21-Dec-2026

See [`USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md`](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md) Section 4 for user direction on who may initiate disciplinary action, cross-department witnessing of verbal employee responses, independent appeal review and reviewer appointment deadlines. This is input for D-004/Product/Security review only; it does not approve disciplinary policy, legal compliance, maker-checker rules or an organisation's HR authority matrix. D-004 remains **PENDING**.
