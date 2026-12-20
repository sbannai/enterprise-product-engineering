# F-001 — Governance Policy Lifecycle and Change Control

**Status:** Proposed design and operating contract; policy-owner approval and implementation evidence pending  
**Scope:** Internal, product, security, data, operational and applicable external-obligation-derived policies governing EPER  
**Authority boundary:** This document does not approve a policy, determine legal applicability, appoint owners, create an exception, publish policy, authorize deployment or change UAT gates.

## 1. Design objective and refinement boundary

Provide one controlled lifecycle for policy proposals and revisions, with traceability from authoritative source and obligation through requirements, controls, procedures, enforcement, evidence and review. The system must make policy state and effective scope unambiguous. It must not become a general-purpose legal research system or duplicate the existing ADR, workflow-definition, configuration-change or decision-management lifecycles.

**Level 3 completion target:** policy taxonomy and catalogue; lifecycle states and transition guards; role/authority contract; version and integrity rules; impact and traceability model; publication and acknowledgement requirements; exception/retirement handling; UI/API/data contracts; negative and acceptance scenarios; editable workflow and asset register. Level 4 requires implementation, executed tests, independent review and operational evidence.

## 2. Policy classes and boundaries

Classify each policy as one or more of:
- Enterprise governance: decision rights, risk, delegated authority and oversight.
- Product/business: product behavior, customer commitments and operational rules.
- Security/privacy/data: identity, access, data handling, retention and protection.
- Engineering/operations: development, change, release, reliability and incident practices.
- External-obligation-derived: obligations qualified by an authorized reviewer for the relevant legal entity, jurisdiction, customer, contract and service scope.

A policy is not an ADR, procedure, workflow definition, configuration object, control test or legal opinion. Link those artifacts rather than duplicating them. A standard may define measurable requirements; a procedure describes steps; a control describes how compliance is evidenced. The catalogue records the relationship and source of authority.

## 3. Lifecycle and transition guards

| State | Meaning | Required guard |
|---|---|---|
| DRAFT | Editable proposal | Owner role and scope recorded; not enforceable |
| IN_REVIEW | Frozen candidate | Version, digest, impact assessment and reviewers assigned |
| CHANGES_REQUESTED | Review identified gaps | Findings and accountable actions recorded |
| APPROVED | Exact candidate accepted | Authorized decision binds exact version, digest and scope |
| SCHEDULED | Approved future effective date | Publication package and audience prepared |
| PUBLISHED | Current policy available in declared scope | Immutable publication reference and effective timestamp |
| SUPERSEDED | Replaced by successor | Successor ID, transition and retained history |
| WITHDRAWN | Publication withdrawn for safety/integrity | Explicit authority, reason, affected scope and impact plan |
| RETIRED | No longer applicable for new reliance | Retention, open obligations and dependent controls reconciled |

Approval does not publish automatically unless a separately approved policy explicitly authorizes that automation. Material edits after review invalidate prior review and approval and require a new candidate version. Publication must compare the approved digest with the exact candidate digest and fail closed on mismatch. Future-effective policies must not be treated as currently effective. Superseded/retired policies remain retrievable for historical evidence.

## 4. Identity, versioning and integrity

Each policy has a stable policy ID and immutable version record. A version captures title, class, scope, policy text digest, schema/template version, source references, owner, change summary, impact assessment, reviewers, decision ID, approval authority evidence, effective date, review/expiry dates, publication reference and successor/predecessor links. Version ordering is monotonic; semantic labels are descriptive and not the only ordering mechanism.

A material change creates a new version. Corrections to metadata may use a controlled minor revision only where the owner-approved change taxonomy permits it. Never overwrite an approved/published version. Store canonical content digest and canonicalization profile/version; retain the exact rendered artifact and source. A digest mismatch, missing source or ambiguous effective scope blocks reliance.

## 5. Change classification and impact assessment

- Editorial: spelling/formatting only; prove no semantic or scope change.
- Clarifying: resolves ambiguity without changing obligations; owner and reviewer confirm interpretation.
- Minor: changes guidance or process details without weakening controls; assess affected roles and evidence.
- Major: changes scope, required behavior, authority, control objective, retention, customer commitment or risk posture; full impact review and approval.
- Emergency: urgent containment or withdrawal; narrowly scoped, authorized, time-stamped, retrospectively reviewed within an owner-approved period. Emergency path does not silently waive controls or legal obligations.

Impact assessment covers 228 requirement baseline and traceability, six capability families/router, tenant/application/environment scope, user roles, API/UI/data/schema/events/workers, security/privacy, external providers, operations/SLO/BCDR, training/communications, contracts/obligations, evidence, migrations, cost and rollback/recovery. Affected artifacts and tests must be identified. Conflicts with existing policy, ADR, requirement or contract are escalated; do not silently choose precedence.

## 6. Authority, review and separation of duties

The policy owner is accountable for content and periodic review; the approver must hold evidenced authority for the exact policy class and scope. Author, reviewer, approver, publisher and independent assurance are separate responsibilities where risk and approved policy require. Do not invent quorum, voting threshold, role appointment, legal sign-off or delegation. Resolve authority from the governance owner/delegation register and decision record. Approval must bind policy ID, version, digest, scope, conditions, effective date and expiry/review date.

A missing owner, authority source, required concurrence, conflict disposition or independent review blocks transition to APPROVED. Approval is not proof of implementation, communication, acknowledgement or operating effectiveness.

## 7. Publication, communication and acknowledgement

Publication creates an immutable, discoverable policy artifact with version, scope, status, effective date, owner, authority/decision reference, digest, prior/successor links and accessible format. Distribution is audience- and tenant-scoped. Record publication event and delivery evidence.

Acknowledgement requirements are policy-specific and approved by the policy owner. Acknowledgement confirms receipt/attestation only; it does not prove comprehension, training completion, implementation or compliance. Track target population, delivery, acknowledgement state, deadline and escalation. Do not invent a universal deadline or imply that non-acknowledgement automatically creates legal breach; escalation follows approved policy. Where acknowledgement is not required, record rationale.

## 8. Exceptions, conflict, withdrawal and retirement

Exceptions are handled through the existing exception-authority and risk-acceptance process. Link policy/version, scope, reason, affected control/requirement, compensating controls, authority, decision, effective/expiry dates, monitoring and closure. An exception is prospective, narrow and time-bound; it does not amend the policy or convert a gap into PASS. Expiry restores the underlying requirement/control state.

Withdrawal is an explicit safety/integrity action, not a silent deletion. Record reason, authority, affected version/scope, communication, dependent workflow/configuration/controls and containment. Retirement requires successor or rationale, impact on active obligations, records retention and evidence custody. Preserve immutable history.

## 9. Review and monitoring

Review at the approved policy-specific cadence and on event triggers: source change/effective date, incident, audit finding, control failure, product/data-flow/architecture change, new tenant/customer/jurisdiction/contract, owner change, exception expiry or material risk change. Overdue review is visible as REVIEW_OVERDUE; do not auto-renew or silently extend an approval. Record review outcome, changes, decision reference and next review date. No universal cadence is imposed here.

## 10. UI, API and data contract requirements

**Policy catalogue and detail UI:** filter by policy ID/title/class/owner/status/effective scope; display version history, source, current/effective status, review due, approval evidence, linked requirements/controls and exceptions. Clearly distinguish draft, approved-future, effective, superseded and withdrawn.

**Authoring/review UI:** compare candidate to prior version; show semantic diff, impacted artifacts, unresolved mappings, conflicts, evidence and review comments. Freeze review candidate by digest. Any material edit invalidates prior approvals.

**Approval UI/API:** server-side authorization; exact version/digest/scope binding; authority and delegation validation at action time; maker-checker/conflict checks; idempotency; concurrency/expected-version checks; audit event; fail-closed behavior. Never trust client-supplied approver identity or tenant scope.

**Publication/acknowledgement UI:** scheduled publication, immutable published view, audience targeting, delivery status and acknowledgement tracking. Prevent early enforcement of future-effective versions. Preserve accessible historical versions.

**Lifecycle API conceptual resources:** policy, policy-version, review, impact-assessment, approval-decision, publication, acknowledgement, exception-reference and lifecycle-event. Every mutation records actor, tenant/application scope, expected version, idempotency key, timestamp and audit correlation. Exact route/schema selection remains subject to API contract review; this is not an implementation declaration.

**Data model conceptual entities:** Policy (stable identity), PolicyVersion (immutable content/digest), PolicySource, PolicyScope, PolicyReview, PolicyImpact, PolicyApprovalRef, PolicyPublication, PolicyAcknowledgement, PolicyLifecycleEvent and PolicyControlMapping. Tenant/application isolation and read/write authorization apply at service and persistence layers. No schema migration is authorized by this design.

## 11. Acceptance and negative scenarios

- Draft is not enforceable or discoverable as current policy to ordinary users.
- Missing owner, source, scope or authority prevents review/approval.
- Editing a frozen review candidate changes digest and invalidates prior approvals.
- Approval for one tenant/application/environment cannot publish to another.
- Wrong or expired delegated authority is denied at action time.
- Author cannot self-approve where maker-checker applies.
- Quorum or required concurrence missing blocks approval.
- Digest mismatch between approved candidate and publication blocks publication.
- Future effective date does not become effective early.
- Concurrent update with stale expected version returns conflict.
- Duplicate publication/acknowledgement requests are idempotent.
- Supersession preserves prior version and successor link.
- Withdrawal blocks new reliance within its approved scope and triggers impact review for active dependencies.
- Expired exception restores the underlying gap; it does not mark policy compliant.
- Missing acknowledgement is escalated only under approved policy and never silently treated as compliance.
- Cross-tenant listing, access or export is denied without disclosure.
- Audit failure prevents governed mutation where transactional audit is required.
- Export redacts secrets and unnecessary personal/customer data.

These are proposed acceptance scenarios, not executed tests.

## 12. Traceability and completion gates

Policy ID/version → authoritative source/obligation → requirement ID → control ID → procedure/workflow → UI/API/data enforcement → test scenario → evidence → review/approval. Every mapping records rationale and uncovered gaps. Policy coverage does not alter the 228-requirement baseline. Completion at Level 3 requires reviewed content, workflow, conceptual API/data contracts, UX states, traceability templates, negative scenarios and asset register. Level 4 additionally requires implemented enforcement, exact-SHA test evidence, independent review, operational acknowledgement/monitoring evidence and explicit owner acceptance.

## 13. Explicit non-actions

Documentation only. No policy is approved, published, acknowledged or enforced. No legal applicability is concluded, owner appointed, exception accepted, authority delegated, schema migrated, API implemented, test executed, deployment performed or UAT authorized. Existing ADR, workflow-version, configuration-change, decision and exception processes remain distinct and linked.
