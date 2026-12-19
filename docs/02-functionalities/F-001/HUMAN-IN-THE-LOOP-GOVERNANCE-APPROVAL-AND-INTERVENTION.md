# F-001 — Human-in-the-Loop Governance, Approval Gates and Controlled Intervention

**Status:** Proposed design extension; architecture review required  
**Implementation status:** Not asserted; no runtime behavior is certified by this document.  
**Acceptance status:** Not accepted.  
**Scope:** Human decisions governing workflow publication, privileged execution, external side effects, exception recovery, data export/deletion, policy overrides and release/UAT gates.

## 1. Objective and governing rule

EPER must distinguish automation from authority. A workflow may prepare, validate, recommend, schedule or queue an action, but it must not exercise a human-reserved decision unless an explicitly approved policy delegates that authority. Human approval is a durable, scoped decision—not a UI click, comment, email acknowledgement or generic boolean flag.

**Default:** deny or hold when required authority, evidence, quorum, freshness or decision provenance is absent. An approval authorizes only the exact immutable subject and scope reviewed; it is not a blanket permission for later materially changed work.

## 2. Decision classes

| Class | Examples | Required control |
|---|---|---|
| Routine delegated | Low-risk deterministic workflow step within approved limits | Versioned policy, bounded scope, audit |
| Human approval | Publish workflow, approve payment, release export, authorize exception replay | Named authorized approver, immutable decision and policy evaluation |
| Dual control | High-risk financial, security, tenant-boundary, retention override or privileged operation | Distinct maker/checker identities; quorum where configured |
| Advisory only | AI recommendation, anomaly score, suggested remediation | Human decision remains explicit; recommendation never self-approves |
| Emergency intervention | Contain active incident, revoke access, stop unsafe dispatch | Pre-authorized break-glass policy, narrow scope, reason, alert and retrospective review |
| Prohibited automation | Bypass approval, fabricate evidence, erase audit trail, silently widen tenant scope | Hard deny; no override path |

## 3. Authority and separation of duties

1. Resolve the authenticated actor and effective tenant/application/resource scope server-side.
2. Resolve the decision policy and policy version from the controlled registry.
3. Verify the actor has the specific decision permission and is not prohibited by separation-of-duties rules.
4. Require maker/checker separation for configured high-risk classes; reject self-approval even if the actor has both broad roles.
5. Verify quorum, delegation validity, approver independence, expiry and any required evidence.
6. Bind the decision to subject type, immutable subject ID/version or digest, tenant/application scope, requested action and policy version.
7. Record approve, reject, request-changes, abstain, revoke (where policy permits), timeout and escalation as distinct outcomes.
8. Re-evaluate authorization and material-change conditions immediately before the protected side effect. Approval is not a substitute for execution-time authorization.

Platform-wide or cross-tenant authority is not implied by an application administrator role. Emergency authority must be separately provisioned and explicitly scoped.

## 4. Approval lifecycle

DRAFT → SUBMITTED → VALIDATING → PENDING_APPROVAL → APPROVED | REJECTED | CHANGES_REQUESTED | EXPIRED | CANCELLED

- APPROVED is eligible for execution only while its subject digest, scope, policy version, approval window and execution preconditions remain valid.
- Material changes to amount, beneficiary, tenant/application, permission set, data classification, export contents, workflow graph or side-effect destination invalidate approval or require a new approval according to policy.
- Duplicate decisions are idempotent. Conflicting concurrent decisions use optimistic concurrency and cannot overwrite an earlier immutable decision.
- A decision timeout never implies approval. It follows an explicit reject, expire, escalate or remain-on-hold policy.
- Revocation blocks future execution if the action has not crossed its irreversible commit point; post-commit remediation uses a separate compensating process and never rewrites history.

## 5. AI and automation boundary

AI/automation may classify, summarize, recommend, pre-fill, validate, route and notify. It may not impersonate an approver, create synthetic approval evidence, approve its own recommendation, bypass quorum, or convert a timeout into consent. Human-facing screens must show the recommendation source, confidence/limitations where available, evidence references, policy basis and the exact action being approved. A model output is untrusted input and must be validated like any other proposal.

## 6. Evidence and audit contract

Persist an append-only decision record containing: decision ID; subject type/ID/version/digest; action; tenant/application/resource scope; requester and approver identities; actor authentication context reference; role/permission snapshot reference; policy ID/version; maker/checker relationship; quorum state; decision and reason code; evidence references and digests; timestamps; expiry; correlation/trace ID; idempotency key; material-change evaluation; execution linkage and outcome. Do not copy secrets or unnecessary personal data into the record.

Evidence must be retrievable only by authorized roles, redacted according to classification, integrity-checked and subject to approved retention/legal-hold rules. Corrections append a superseding event; they never mutate or delete the original decision history.

## 7. Failure and safe-state behavior

- Identity, policy, approval store, audit or evidence service unavailable: fail closed for protected actions.
- Stale subject version/digest or changed scope: invalidate and request fresh approval.
- Missing approver/quorum/delegation: remain on hold or escalate; never self-approve.
- Duplicate/replayed request: return the original decision/result without repeating the side effect.
- Ambiguous external outcome: reconcile provider/operation state before retry or compensation.
- Emergency path: permit only pre-defined containment actions; emit immediate alerts and require retrospective independent review within the policy-defined window.
- Notification failure: approval remains pending; notification delivery is not the decision itself.

## 8. UX/UI requirements

- Inbox separates pending, overdue, delegated, escalated, decided and expired requests.
- Decision detail shows exact action, immutable subject/version, scope, material data, policy basis, risk classification, evidence links, requester, conflicts and deadline before action.
- Approve/reject/request-changes require an explicit reason where policy requires it and a final confirmation summarizing the exact subject.
- Maker cannot approve own request; UI explains the conflict without revealing restricted policy internals.
- Quorum progress shows required versus received independent decisions and never suggests completion early.
- Changed subject/policy is visibly stale and disables approval until refreshed.
- Emergency intervention has a distinct visual treatment, mandatory reason, scope confirmation and retrospective-review status.
- Mobile uses a single-column review with sticky scope/decision summary; all actions remain keyboard accessible and touch-operable.
- Read-only auditor view exposes decision history and evidence references without mutation affordances.

## 9. Proposed acceptance scenarios

| ID | Scenario | Expected result |
|---|---|---|
| HITL-001 | Maker attempts self-approval | Denied and audited |
| HITL-002 | Approver lacks exact decision permission | Denied |
| HITL-003 | Approval subject digest changes | Approval invalidated |
| HITL-004 | Tenant/application scope changes | Approval invalidated; no dispatch |
| HITL-005 | Quorum is incomplete | Remains pending |
| HITL-006 | Duplicate decision command | One immutable decision |
| HITL-007 | Concurrent conflicting decisions | One authoritative versioned outcome; conflict returned |
| HITL-008 | Approval expires before execution | No protected side effect |
| HITL-009 | AI agent attempts to approve its own recommendation | Denied; human authority required |
| HITL-010 | Approval/audit store unavailable | Protected action fails closed |
| HITL-011 | Emergency containment invoked | Narrow pre-authorized action, alert and retrospective review created |
| HITL-012 | Notification delivery fails | Decision remains pending; no implicit consent |
| HITL-013 | Revocation races execution | Commit-point policy determines one safe outcome; both events audited |
| HITL-014 | Auditor opens decision | Read-only, scoped and redacted evidence view |
| HITL-015 | External side effect has ambiguous outcome | Reconciliation before retry/compensation |

All scenarios are PROPOSED / NOT RUN until reproducible tests execute on an exact commit and evidence is recorded.

## 10. Dependencies and open decisions

- Controlled decision/permission taxonomy and authority owners.
- Policy for material-change invalidation by decision class.
- Quorum composition, delegation limits, expiry and escalation windows.
- Emergency-action catalogue and retrospective review SLA.
- Immutable evidence storage, retention and legal-hold integration.
- Execution commit-point semantics for revocation races.
- Canonical requirement IDs and capability-family ownership reconciliation.

## 11. Non-goals and guardrails

This design does not authorize production activation, external sends, payments, data exports/deletion, provider calls, migrations, deployments, cloud provisioning or Business UAT. It does not establish legal/regulatory compliance. Jurisdiction-specific approval and retention rules require designated owner and professional review.
