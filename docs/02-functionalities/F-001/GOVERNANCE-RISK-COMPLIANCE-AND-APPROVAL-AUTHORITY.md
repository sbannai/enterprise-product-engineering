# F-001 — Governance, Risk Management, Compliance and Approval Authority

**Assessment date:** 18-Dec-2026  
**Source baseline:** Read-only review of EPER `main`  
**Status:** Governance mechanisms and policy patterns exist; enterprise-wide approval authority and compliance certification are not established  
**Authority:** Documentation only. This package does not approve policy, accept risk, waive a control, amend the 228-requirement baseline, authorize UAT/release, or grant an individual new authority.

## 1. Executive position

EPER has a useful governance foundation:
- A controlled 228-requirement / 38-chapter baseline, versioned feature-addition policy, evidence index and G1–G14 gate risk register exist.
- Existing risk rules distinguish OPEN, CONTROLLED and CLOSED; an artifact or test alone cannot close a risk.
- Evidence classes are explicitly separated: engineering verification is not UAT, production validation, final acceptance or certification.
- Product change control requires stable IDs, version increments, acceptance criteria and explicit owner approval for baseline/identity changes.
- Mainline delivery policy distinguishes main SHA, PR review, exact-head CI, functional acceptance and release/UAT authority.
- Audit-release checklist requires reproducible evidence and time-bounded approved exceptions; an exception is not PASS.
- Action approval contracts implement proposal hashing, exact tenant/application and target binding, human approval, maker-checker separation, expiry/revocation, current authorization, audit availability and independent-control checks.
- However, the action approval authorization contract deliberately leaves canonical approver roles, delegation, thresholds, dual-control policy and validity to host-supplied policy. Those policies must not be inferred.
- The owner decision log is a controlled template, not approval evidence. All decision entries start PENDING/OPEN until an authorized owner records them.
- No complete enterprise risk appetite, compliance obligation register, approved policy catalogue, delegated authority matrix, exception authority schedule or compliance attestation was evidenced in the reviewed source.

**Conclusion:** EPER has governance artifacts and executable control patterns, but a fully approved operating governance system is not yet evidenced. This document proposes a framework for owner approval; it does not itself make those approvals.

## 2. Governance principles

1. **Preserve the baseline.** The approved 228 requirements across 38 chapters remain unchanged unless the designated owner approves a controlled change. New requirements receive stable unique IDs, versions and testable acceptance criteria.
2. **One accountable decision owner.** Every policy, risk, exception, control, requirement and release gate has one accountable role; contributors and reviewers are recorded separately.
3. **Evidence before status.** A status is a claim tied to source, exact SHA/version, environment, result, reviewer and date. Drafts, tests, screenshots, green CI, generated indexes and open PRs are not interchangeable with approval or operational evidence.
4. **Separation of duties.** Requester, approver, executor and independent reviewer are separated according to risk. No person approves their own proposal where maker-checker applies.
5. **Fail closed.** Missing authority, unavailable audit, expired/revoked approval, unknown policy or missing evidence blocks the affected action/gate.
6. **Exceptions are controlled debt.** A waiver never silently changes the baseline, becomes a PASS, or persists indefinitely.
7. **No self-certification.** Control design, implementation, operation and independent assurance are separately identified.
8. **Least authority.** Permissions and delegated authority are limited by tenant, application, action, target, amount/risk band where approved, and time.
9. **No silent policy drift.** Changes are versioned, impact-assessed, approved and communicated.
10. **Operational safety.** No chargeable cloud resources, production database changes, external side effects, deployments or Business UAT without the required explicit authorization.

## 3. Governance domains and decision forums

The following is a proposed operating structure. Assign named people and approve the terms of reference before treating any forum as active.

| Domain | Accountable role (proposed) | Core decisions | Required independent challenge |
|---|---|---|---|
| Product and requirements | Product/Requirements Owner | Scope, priority, baseline changes, acceptance criteria | Architecture and business representatives |
| Architecture and engineering | Design Authority / Architecture Owner | HLD/LLD, contracts, patterns, technical standards | Security and affected domain owners |
| Data and privacy | Data Governance / Privacy Owner | Classification, retention, data rights, legal holds, erasure | Security, legal/compliance as applicable |
| Security | Security Owner | Threats, access policy, vulnerability disposition, incident severity | Engineering and business risk owner |
| Risk and compliance | Risk/Compliance Owner | Risk appetite, obligations, control framework, exceptions | Independent assurance |
| Operations and continuity | Operations/Service Owner | SLOs, incidents, backup, DR, capacity, service recovery | Business owner and security |
| Finance / commercial | Finance / Commercial Owner | Financial controls, pricing, commitments and reconciliation | Independent finance reviewer |
| Release and change | Release Authority | Candidate promotion, rollback, release GO/HOLD | QA, operations and business owners |
| Business acceptance | Business Acceptance Owner | Requirement-level UAT and business sign-off | QA/evidence owner |
| Audit and certification | Audit/Assurance Owner | Evidence sufficiency, findings, archive and certification | Independent reviewer |

A governance forum may recommend; only the explicitly delegated decision authority can approve. Forum attendance, a meeting note or a reviewer comment does not constitute approval unless the decision record identifies the authority and decision.

## 4. Decision rights and approval authority

### 4.1 Required decision record

Every material decision must record:
- Unique decision ID and subject.
- Decision type and scope (tenant/application/environment/product baseline).
- Requester and accountable decision owner, with authenticated identity/role.
- Options considered, rationale, impact and affected requirements/control IDs.
- Security, privacy, architecture, operational, financial and business assessments as applicable.
- Decision: APPROVE / REJECT / DEFER / RETURN FOR REWORK / REVOKE.
- Conditions, expiry/review date and implementation boundary.
- Exact source document/version, commit SHA, test/evidence references and UTC timestamp.
- Dissent, unresolved risks, follow-up owner and due date.
- Superseding decision reference; prior decision remains immutable.

A blank template, proposed decision, verbal discussion or pending PR is not approval evidence.

### 4.2 Decision authority matrix — proposal for owner ratification

| Decision class | Required accountable authority | Mandatory review / concurrence | Prohibited shortcut |
|---|---|---|---|
| Editorial correction, no behavior change | Document Owner | Relevant reviewer | Do not change requirement meaning |
| New/additive feature | Product/Requirements Owner | Architecture, security, data and business owners as impacted | No implementation before versioned requirement and acceptance criteria |
| Baseline/requirement identity change | Designated Requirements Owner | Business owner, architecture, QA/evidence owner | No renumbering or silent replacement |
| HLD/LLD or contract approval | Design Authority | API/data/security/domain owners | Draft diagram is not approved design |
| Security/privacy control acceptance | Security/Privacy authority | Data owner and affected service owner | Engineering self-acceptance alone |
| Residual risk acceptance | Authorized Business Risk Owner | Control owner and independent risk/security reviewer | No risk acceptance by implementer alone |
| Policy exception/waiver | Authority explicitly delegated for that policy/risk class | Control owner, risk owner, security/privacy/legal as applicable | No blanket, retroactive or indefinite waiver |
| External side effect / CRM write | Authorized human approver distinct from requester; host policy defines eligible approvers | Independent controls and durable audit | No AI/service self-approval or approval of changed payload |
| Production deployment / rollback | Release Authority and named Service Owner | QA, operations, security and business acceptance as required | CI green is not release GO |
| Business UAT | Designated Business Acceptance Owner | Tester, QA and evidence owner | Technical smoke is not UAT |
| Final certification / archive | Authorized Certification/Audit Owner | Independent assurance and business sign-off | No certification while upstream gates are pending |

**Important:** This matrix is a proposed governance design. It does not establish named approvers, numeric thresholds, delegation rules, quorum, signature method or current authority. The action-approval source code explicitly delegates these matters to host policy and fails closed when policy is missing or denied.

## 5. Risk management lifecycle

### 5.1 Risk record

Each risk must have a stable ID and:
- Description in cause → event → consequence form.
- Affected requirement, service, tenant/application scope, gate and control IDs.
- Inherent likelihood and impact with rationale.
- Existing preventive/detective/corrective controls and evidence.
- Residual likelihood/impact and treatment decision.
- Treatment: avoid, mitigate, transfer/share or accept.
- Accountable risk owner, control owner and independent reviewer.
- Actions, dependencies, due dates, evidence and next review date.
- Trigger/early warning, escalation threshold and contingency.
- Acceptance authority and expiry, if accepted.

Do not assign numeric risk scores until a risk scale and appetite are approved. Initial labels (Critical/High/Medium/Low) must carry written rationale; they are not an implied calibrated scoring model.

### 5.2 Risk states

| State | Meaning | Closure rule |
|---|---|---|
| IDENTIFIED | Newly recorded, not yet assessed | Owner and initial triage assigned |
| ASSESSED | Inherent risk and existing controls evaluated | Treatment decision recorded |
| TREATING | Mitigation actions in progress | Evidence attached as actions complete |
| CONTROLLED | Controls reduce exposure to an accepted monitored state | Residual risk, owner, monitoring and review date recorded |
| ACCEPTED | Authorized owner explicitly accepts residual risk for bounded scope/time | Authority, rationale, compensating controls and expiry recorded |
| ESCALATED | Appetite/threshold exceeded or authority unavailable | Decision escalated; affected activity remains blocked where required |
| CLOSED | Risk condition resolved and closure evidence independently reviewed | Objective evidence, reviewer and date; no closure from documentation alone |

A CONTROLLED or ACCEPTED risk remains visible and may still block a release if its gate criteria require closure. Risk acceptance does not waive legal obligations or mandatory controls.

## 6. Policy exceptions and waivers

### 6.1 Minimum exception packet

An exception request must include:
1. Exception ID, policy/control and requirement IDs affected.
2. Requester, business owner, control owner and requested scope.
3. Business rationale and why compliant alternatives are unsuitable.
4. Risk analysis, affected data/services/tenants, likelihood/impact and worst credible outcome.
5. Compensating controls, monitoring and incident/rollback plan.
6. Start date, expiry date, review cadence and automatic stop condition.
7. Required security/privacy/legal/finance/operations review.
8. Authorized approver identity, authority source, decision timestamp and policy version.
9. Implementation evidence, monitoring evidence and closure/renewal decision.

### 6.2 Non-negotiable rules

- No exception is active until the authorized approver has recorded it.
- Exceptions are prospective, narrowly scoped and time-bounded; no retrospective approval of an already performed unauthorized action.
- No self-approval; requester and approver must be distinct where maker-checker applies.
- A changed payload, target, tenant/application, policy version or material scope requires a new assessment/approval.
- Expired or revoked exceptions fail closed. Renewal is a new decision, not silent extension.
- No exception may waive tenant isolation, authentication, immutable audit evidence, financial reconciliation, required consent, or legal/regulatory obligations unless a lawful and explicitly authorized alternative exists; this framework does not define such an alternative.
- Exception status is separate from control PASS and release authorization.
- Every exception is linked to risk register, decision log, audit event and affected release/gate.

No complete approved exception authority schedule or live exception approval workflow was established by this review.

## 7. Compliance and obligation management

Do not assume a particular jurisdictional law, certification or industry standard applies solely from EPER's product description. The compliance owner must identify actual legal, contractual, customer, sector and internal obligations with qualified review.

Create an obligation register with:
- Obligation ID, source and authoritative citation/version.
- Applicability rationale, jurisdiction, legal entity, customer/contract and effective dates.
- Accountable obligation owner and operational control owner.
- Control objectives and mapped EPER requirements, data classes and processes.
- Evidence required, evidence location, retention and confidentiality.
- Assessment cadence, last/next review, status and gaps.
- Exceptions/interpretations, legal review and approval.
- Change-monitoring source and impact assessment.

Compliance states should distinguish NOT ASSESSED, APPLICABLE, NOT APPLICABLE (with rationale/approval), IMPLEMENTED, OPERATING EFFECTIVENESS VERIFIED, GAP, EXCEPTION APPROVED and EXPIRED. A policy document or control design does not prove operating effectiveness. A mapping to a standard does not constitute certification.

## 8. Control lifecycle and assurance

For each control record:
- Control ID, objective, risk/obligation link and scope.
- Type: preventive, detective, corrective; manual, automated or hybrid.
- Control owner, operator and independent tester.
- Frequency/trigger and required population.
- Procedure, expected result and failure/escalation behavior.
- Evidence artifact, exact version/SHA, environment and timestamps.
- Sample selection/population and result, exceptions and remediation.
- Design effectiveness vs operating effectiveness conclusion.
- Last test, next test, evidence expiry and retest criteria.

Assurance sequence:
1. Design review: is the control suitably designed?
2. Implementation verification: is the control implemented at the exact source/build?
3. Configuration verification: is it enabled and correctly scoped in the target environment?
4. Operating evidence: did it operate for the required population/period?
5. Independent effectiveness review: does evidence demonstrate the intended outcome?
6. Finding closure: corrective action and retest evidence approved.

Do not convert source presence or unit tests into a statement that a production control is operating effectively.

## 9. Evidence classification, freshness and chain of custody

Use these distinct evidence classes:
- **POLICY/DESIGN:** approved policy, specification, architecture or control design.
- **SOURCE:** code, schema, migration or configuration at an exact commit.
- **BUILD/CI:** exact-head build/workflow run and test results.
- **ENVIRONMENT:** configuration and access evidence for a named environment.
- **OPERATIONAL:** logs, metrics, backup, restore, alert or incident evidence from actual operation.
- **UAT/ACCEPTANCE:** authorized tester and business decision records.
- **INDEPENDENT ASSURANCE:** reviewer/tester conclusion with scope and sampling.
- **CERTIFICATION/SUBMISSION:** final approved certificate, archive manifest and sign-off.

Every evidence item must include evidence ID, class, claim supported, source URI/path, exact SHA/version/run ID, environment, UTC timestamp, owner, reviewer, sensitivity, retention rule, integrity/checksum where appropriate, validity period and supersession relationship.

Evidence freshness is risk-dependent and must be set by the control owner and approved policy. Do not invent universal expiry periods. Reassess evidence after material code, policy, configuration, identity, environment, data, provider or dependency changes. Expired evidence returns the dependent control/gate to NOT VERIFIED until refreshed.

Protect secrets and personal data: evidence packages must contain redacted references rather than credentials, access tokens, private keys or unnecessary customer payloads. Access to evidence archives must be scoped and itself auditable.

## 10. Change control and policy lifecycle

1. Submit a change request with rationale, affected requirement/control/policy IDs and desired outcome.
2. Classify editorial, additive, behavioral, breaking or emergency change.
3. Perform impact analysis across UX, API, database, tenant/security, privacy, audit, operations, continuity, integrations, tests and documentation.
4. Assign version and stable IDs according to the controlled requirements policy.
5. Obtain domain reviews and approval before implementation where the change alters approved behavior/baseline.
6. Implement on a scoped branch; update tests, traceability, evidence and rollback/recovery notes.
7. Review exact diff and exact-head CI; verify merge SHA on main.
8. Assess environment/configuration changes separately from source merge.
9. Communicate effective date, transition and retirement of superseded policy.
10. Preserve prior approved versions and decision history.

Emergency changes require a separately approved emergency path, bounded scope, contemporaneous evidence, retrospective review within an owner-approved window and explicit restoration of normal controls. This is a proposed process, not an authorization to bypass current gates.

## 11. Existing implementation boundaries

### Action approvals
Source `eper/packages/approvals/action-approval-contracts.ts` defines immutable proposal envelopes, SHA-256 payload binding, tenant/application scope, human approver, maker-checker separation, proposal/approval expiry and revocation, authorization, audit availability and independent-control checks. `action-approval-authorization.ts` states that canonical approver roles, delegation, thresholds, dual-control policy and approval validity are host-supplied and missing/denied policy fails closed. Execution service rechecks policy and independent controls before transactional claim. These are source-level controls; they do not establish a fully approved organization-wide delegation matrix or production provider execution.

### Requirements and gate governance
The G1–G14 risk register records OPEN/CONTROLLED risk states and prohibits closing risk from artifact existence alone. The audit evidence index separates engineering verification from UAT, release, production, acceptance, freeze and certification. The current register asserts zero production-closed requirements, G9 PENDING/NOT FROZEN and G11–G14 PENDING. These statuses must be refreshed against current authoritative evidence before any gate promotion.

### Product change control
The versioned requirements change-control policy preserves existing requirement identities, requires unique IDs and acceptance criteria, and ties commits/tests/releases to requirement IDs and versions. A major baseline or identity scheme change requires explicit owner approval.

### Release and exception control
The audit-release checklist requires reproducible evidence and states that an exception is time-bounded approved risk acceptance, not PASS. The RC4 deployment gate records HOLD and requires explicit GO only after all applicable gates have objective evidence.

## 12. Proposed governance cadence

Subject to owner approval:
- **Weekly delivery/control review:** main SHA, PRs, exact-head CI, open risks, control failures, evidence freshness, decisions and blockers.
- **Monthly risk/compliance review:** top risks, exceptions nearing expiry, obligation changes, incidents, overdue actions and control effectiveness.
- **Quarterly policy/authority review:** delegated authority, role membership, policy versions, control owners, risk appetite and evidence retention.
- **Per material change:** impact assessment and approval before implementation; evidence reconciliation after merge.
- **Per incident:** timeline, severity, decisions, customer impact, root causes, corrective actions and assurance retest.
- **Per release:** requirement traceability, security/privacy review, operational readiness, rollback, acceptance and explicit release authority.

Cadence is proposed, not an approved calendar or evidence of meetings held.

## 13. Priority governance backlog

1. Approve governance charter, named owners, forum terms of reference and decision authority matrix.
2. Approve risk appetite, scoring definitions, escalation thresholds and acceptance authorities.
3. Approve canonical approver roles, delegation, maker-checker policy, approval validity and dual-control thresholds for each side-effect class.
4. Establish controlled policy catalogue, obligation register and compliance applicability decisions.
5. Establish exception register, approval workflow, expiry notifications and independent review.
6. Define evidence classification, archive access, retention, integrity and freshness rules.
7. Reconcile G1–G14 risk/evidence statuses against current main and authoritative records.
8. Establish control owner/operator/independent tester assignments and operating-effectiveness schedule.
9. Link every governance action to requirement/control IDs, owner, priority, due date, status and evidence.
10. Obtain explicit business, security, privacy, operations and release sign-offs before the corresponding gate advances.

## 14. Acceptance gates

| Gate | Acceptance evidence | Current assessment |
|---|---|---|
| GOV-01 | Approved charter, named owners and forum terms | Proposed framework only |
| GOV-02 | Ratified decision-rights and delegation matrix | Not evidenced |
| GOV-03 | Approved risk appetite, scoring and escalation thresholds | Not evidenced |
| GOV-04 | Current risk register with owners, treatments and reviews | Partial; existing gate risk register is source-controlled |
| GOV-05 | Approved exception policy and authority schedule | Not evidenced |
| GOV-06 | Active exception register with expiry/review and evidence | Not evidenced as complete |
| GOV-07 | Approved compliance obligation register and applicability decisions | Not evidenced |
| GOV-08 | Versioned policy catalogue and review/retirement control | Partial; several policies are source-controlled |
| GOV-09 | Evidence classification, freshness and chain-of-custody policy | Partial; evidence index exists, complete policy not evidenced |
| GOV-10 | Control owner/operator/independent tester mapping | Not evidenced |
| GOV-11 | Operating-effectiveness evidence and independent assurance | Not established across the control population |
| GOV-12 | Approved human approver roles/delegation/thresholds for side effects | Host policy deliberately remains undefined |
| GOV-13 | Governance cadence, minutes, decisions and overdue action tracking | Not evidenced |
| GOV-14 | G1–G14 current gate reconciliation and authorized dispositions | Existing register has pending downstream gates; refresh required |
| GOV-15 | Release/UAT/certification authority and explicit sign-offs | Not authorized/evidenced |

## 15. Non-actions and authority boundary

This increment is documentation-only. No policy was approved, risk accepted, exception granted, compliance attestation made, approver role assigned, requirement baseline changed, audit record created in the application, test run, database changed, deployment performed, external action dispatched or cloud resource provisioned. Business UAT and production release remain separate gates requiring explicit owner authorization.


## 12. Compliance operating records and effectiveness review — 20-Dec-2026

The framework above now has two controlled register templates and an operating playbook:
- [Compliance obligation register template](COMPLIANCE-OBLIGATION-REGISTER-TEMPLATE.csv) records authoritative source/version, jurisdiction and entity scope, qualified applicability rationale, obligation/control ownership, requirement/control mapping, evidence, retention reference, review cadence and status. Its initial row is explicitly a placeholder, not an actual legal obligation.
- [Control effectiveness review register template](CONTROL-EFFECTIVENESS-REVIEW-REGISTER-TEMPLATE.csv) separates design effectiveness, implementation verification and operating effectiveness; it captures population, sampling, test procedure/result, exact evidence identity, environment, independent reviewer, findings and retest.
- [Governance and compliance operating playbook](GOVERNANCE-COMPLIANCE-OPERATING-PLAYBOOK.md) defines intake through applicability, mapping, ownership, evidence, assessment, exception, review and closure.
- [Editable compliance operating-cycle workflow](diagrams/governance-compliance-operating-cycle.mmd) depicts the evidence and escalation loop.

These are blank operating templates and proposed procedures, not populated registers or completed assessments. Do not infer jurisdiction, statute, standard, legal applicability, named owner, review cadence or certification. A qualified owner must approve scope and source interpretation. NOT_ASSESSED remains the default until that decision is recorded. OPERATING_EFFECTIVENESS_VERIFIED requires period/population evidence and independent review. Exceptions retain the underlying gap and never become PASS. No legal opinion, control test, evidence collection, certification or gate promotion is asserted.


## 13. Operational risk appetite, named accountability and delegation — 20-Dec-2026

The governance design now includes controlled templates for:
- [Risk appetite and tolerance decisions](RISK-APPETITE-AND-TOLERANCE-DECISION-REGISTER-TEMPLATE.csv), including scope, metric, thresholds, measurement window, owner, approving authority and effective/review dates.
- [Governance owner and delegation assignments](GOVERNANCE-OWNER-AND-DELEGATION-REGISTER-TEMPLATE.csv), distinguishing accountable principal, deputy, delegate, authority source, permitted/prohibited decisions, scope, limits, expiry and revocation.
- [Exception authority and risk acceptance](EXCEPTION-AUTHORITY-AND-RISK-ACCEPTANCE-REGISTER-TEMPLATE.csv), binding decisions to risk/control/gate, compensating controls, maker-checker, authority evidence and expiry.
- [Governance review and action tracking](GOVERNANCE-REVIEW-AND-ACTION-TRACKER-TEMPLATE.csv), recording planned/actual reviews, decisions, owners, due dates, blockers, escalation and next review.
- [Risk appetite, authority and exception workflow](diagrams/risk-appetite-authority-and-exception-governance.mmd), editable Mermaid source.

These operationalize the framework but do not approve any appetite statement, numerical threshold, named appointment, deputy, delegation, exception authority or cadence. The register placeholder rows are explicitly unassigned/not approved. Risk scoring remains qualitative until the approved method exists. Existing G1–G14 and release/UAT gates remain authoritative and unchanged. No risk is accepted and no gate is promoted by this documentation update.


## 14. Formal governance decision records, challenge and audit trail — 20-Dec-2026

Added controlled templates and an editable lifecycle workflow:
- [Governance decision register](GOVERNANCE-DECISION-REGISTER-TEMPLATE.csv) for versioned decisions, scope, options, rationale, authority, conditions, evidence, expiry and implementation/closure links.
- [Decision minutes and evidence register](GOVERNANCE-DECISION-MINUTES-AND-EVIDENCE-REGISTER-TEMPLATE.csv) for attendance, quorum, conflicts, votes/concurrence, actions, approved minutes and evidence custody.
- [Decision challenge and dissent register](GOVERNANCE-DECISION-CHALLENGE-AND-DISSENT-REGISTER-TEMPLATE.csv) for evidence-backed challenge, response, disposition, independent review and escalation.
- [Decision audit-export manifest](GOVERNANCE-DECISION-AUDIT-EXPORT-MANIFEST-TEMPLATE.csv) for authorized, scope-limited, integrity-checked and redacted audit exports.
- [Decision record and audit workflow](diagrams/governance-decision-record-and-audit-flow.mmd) for proposal, authority, decision, implementation, review and export.

These templates complement the existing architecture decision inventory; they do not replace source ADRs or make decisions. No quorum, voting threshold, authority, named appointment, decision, meeting or audit export is approved by adding the templates. Historical records must be preserved and superseded rather than silently overwritten. GOV-051–GOV-056 are proposed controls and remain OPEN.


## 15. Governance policy lifecycle and controlled change — 20-Dec-2026

The [policy lifecycle and change-control design](GOVERNANCE-POLICY-LIFECYCLE-AND-CHANGE-CONTROL.md) defines policy classes, immutable versions, guarded transitions, authority, impact assessment, publication, acknowledgement, exception linkage, review, withdrawal and retirement. Supporting templates provide a policy catalogue, review/approval/acknowledgement evidence and policy-to-requirement/control traceability. The editable [policy lifecycle workflow](diagrams/governance-policy-lifecycle-and-change-flow.mmd) records the proposed process.

GOV-057–GOV-062 extend the control catalogue and remain OPEN. This is a proposed design, not an approved policy system. No policy is approved, published, acknowledged or enforced; no legal applicability, owner appointment, quorum or review cadence is inferred. Existing ADR, workflow-version, configuration-change, decision and exception lifecycles remain distinct and are linked rather than replaced.
