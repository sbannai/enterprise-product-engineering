# F-001 — Governance and Compliance Operating Playbook

**Status:** Proposed operating procedure; owner approval required  
**Scope:** Obligation intake, applicability assessment, control mapping, evidence, periodic review, findings and exceptions  
**Authority boundary:** This playbook does not identify applicable laws, certify compliance, approve risk, grant authority, or change any EPER gate or UAT status.

## 1. Operating model

Use the obligation register and control-effectiveness review register as controlled records, not as evidence that obligations are already applicable or controls already effective. Each record must have a stable ID, version, owner, review date and traceable source.

The operating sequence is:

1. **Intake:** record the authoritative legal, regulatory, contractual, customer, sector or internal source. Preserve its exact title, issuer, URL/reference, version and effective date.
2. **Applicability:** the designated legal/compliance reviewer records jurisdiction, legal entity, product/service, customer/contract and data/process scope; rationale; decision date; and any unresolved interpretation. Use NOT_ASSESSED until reviewed. NOT_APPLICABLE requires rationale and authorized review.
3. **Obligation decomposition:** express each applicable obligation as testable control objectives and required evidence. Do not paraphrase away conditions, exceptions, thresholds or effective dates.
4. **Traceability:** map obligation IDs to controlled EPER requirement IDs, control IDs, data/process scopes and accountable owners. A many-to-many mapping is permitted, but every mapping must explain coverage and gaps.
5. **Control ownership:** name one accountable control owner, distinguish the operator from the independent tester, and record deputies/authority source in the approved ownership matrix. Role labels alone are not evidence of an assigned person.
6. **Evidence planning:** specify evidence class, exact source/version/SHA, environment, population, timestamps, custodian, sensitivity, retention reference and freshness/revalidation triggers.
7. **Assessment:** assess design, implementation, configuration and operation separately. A document, source file, test definition, passing unit test or CI run cannot alone establish operating effectiveness.
8. **Findings and treatment:** record failures, scope, severity rationale, affected gates, corrective action, owner, due date, compensating controls and retest. Do not downgrade a finding through documentation edits.
9. **Exceptions:** link an exception to the policy/control/obligation and risk. Require the separately authorized, prospective, scoped and time-bounded decision. An exception is not a control PASS and cannot waive legal obligations by default.
10. **Review and change monitoring:** revisit at the approved cadence and on source amendments, new jurisdictions/entities/customers, product or data-flow changes, incidents, control failures, material architecture changes and evidence expiry.
11. **Closure:** close a gap only after objective evidence and independent review. Preserve prior versions and supersession links.

## 2. Controlled status vocabulary

### Applicability
- `NOT_ASSESSED`: no approved applicability conclusion.
- `APPLICABLE`: reviewed and approved as in scope.
- `NOT_APPLICABLE`: reviewed with documented rationale and authorized sign-off.
- `INTERPRETATION_PENDING`: source or scope requires qualified interpretation.

### Compliance / obligation
- `NOT_ASSESSED`, `GAP`, `IMPLEMENTED_NOT_VERIFIED`, `OPERATING_EFFECTIVENESS_VERIFIED`, `EXCEPTION_APPROVED`, `EXPIRED`, `SUPERSEDED`.
- `EXCEPTION_APPROVED` must retain the underlying gap and expiry; it is not equivalent to compliance or PASS.

### Control review
- `NOT_RUN`, `PASS`, `FAIL`, `BLOCKED`, `INCONCLUSIVE`, `RETEST_REQUIRED`.
- Design effectiveness, implementation verification and operating effectiveness are independent fields. Use NOT_TESTED / NOT_VERIFIED when evidence is absent.

## 3. Review cadence and event-driven triggers

The owner must approve cadence by obligation/control risk and source requirements. This package intentionally sets no universal monthly, quarterly or annual interval. Record a next-review date before operationalizing a record. Trigger an out-of-cycle review when:
- the authoritative source changes or its effective date arrives;
- a new legal entity, jurisdiction, customer, contract, product, data class or processor enters scope;
- architecture, identity, access, workflow, data flow, retention or provider behavior changes;
- an incident, audit finding, control failure, exception expiry or evidence-integrity issue occurs;
- an owner, operator, delegated authority or control implementation changes.

Overdue reviews become visible as OVERDUE / REVIEW_REQUIRED; do not silently carry forward the previous conclusion.

## 4. Evidence quality and independence

Evidence must support the exact claim and population. Capture immutable identifiers and source context; redact secrets and unnecessary personal/customer data. Record evidence integrity/checksum where appropriate. Identify who generated, collected, reviewed and approved the evidence. Where independence is required, the tester must not be the control operator or the person whose work is being assessed.

For sampled controls, retain the population definition, selection method, sample size and exceptions. For automated controls, retain configuration and execution evidence across the relevant period; a test of code logic is not evidence that the deployed control operated.

## 5. Governance and escalation

Unassigned owner, unknown authority, disputed applicability, missing evidence, expired exception, failed control or overdue remediation must be escalated to the approved governance owner. Until an authorized decision is recorded, preserve the conservative state and block affected high-impact actions or gates as defined by existing policy.

Do not assume India-only scope or any specific statute/standard. Jurisdiction and applicability are owner/legal-review decisions based on actual legal entities, customers, contracts, processing and operating footprint.

## 6. Initial implementation checklist

- [ ] Approve governance charter, terms of reference and authority matrix.
- [ ] Appoint named obligation, control, risk and assurance owners.
- [ ] Approve obligation-source intake and qualified applicability review.
- [ ] Approve record ID/version conventions and repository/system of record.
- [ ] Approve evidence classification, access, retention and freshness rules.
- [ ] Approve risk-based review cadence and escalation thresholds.
- [ ] Pilot the registers against one owner-selected obligation/control only after scope approval.
- [ ] Independently review the pilot and record gaps; do not claim certification.
- [ ] Reconcile outcomes with the existing G1–G14 register and release gates.

## 7. Acceptance scenarios — proposed, not executed

1. Unreviewed source remains NOT_ASSESSED.
2. NOT_APPLICABLE requires rationale, reviewer and authority.
3. An obligation without control mapping remains a visible gap.
4. A control cannot be OPERATING_EFFECTIVENESS_VERIFIED without period/population evidence and independent review.
5. Expired evidence triggers reassessment.
6. Source amendment triggers impact analysis and record versioning.
7. Expired exception returns the linked gap to active review.
8. An overdue review is visible and escalated.
9. A failed control cannot be closed by editing the specification.
10. Sensitive evidence references are scoped and redacted.

All scenarios are proposals. No legal review, control test, evidence collection, certification, implementation or gate promotion is claimed.

## 8. Risk appetite, ownership and delegated authority

Risk appetite is an explicit owner decision, not a value inferred from engineering convenience or qualitative labels. Use the risk appetite decision register to capture domain, scope, appetite statement, measurable tolerance, metric/unit, warning and stop thresholds, measurement window, aggregation rule, source, owner, approving authority, concurrence, effective date and review date. A record remains NOT_APPROVED until the designated authority signs the exact version. Do not populate numerical thresholds without an approved risk method and accountable owner.

For each governance domain, risk, control, obligation, decision and review, assign one accountable owner. Record a named principal and deputy only after appointment evidence exists. Distinguish accountable owner, operator, approver, independent reviewer and evidence custodian. The owner/delegation register must bind each delegation to an authority source, exact decisions, scope, permitted/prohibited actions, limits, start/expiry, revocation, maker-checker and conflict checks. Role membership alone does not prove delegated decision authority.

Delegations are least-privilege, non-transitive unless explicitly authorized, time-bounded and revocable. A delegate cannot approve beyond the delegator's authority, self-approve their own request, or bypass required independent concurrence. Expiry, role change, conflict, identity revocation or scope change invalidates the delegation for new decisions; revalidate at action time.

## 9. Risk acceptance and exception authority

An exception or residual-risk acceptance must reference the linked risk, control/policy, requirement and affected gate. The record must include requester, accountable business owner, control owner, scope, rationale, alternatives, inherent/residual risk rationale, compensating controls, monitoring, start/expiry, stop condition, required reviews, approver identity and authority source, decision ID and evidence. Separate risk treatment from acceptance: mitigation in progress is not acceptance.

The exception authority schedule must be approved by risk class and action scope. Until approved, no generic role or forum may be assumed to have waiver authority. Require maker-checker where applicable; prohibit self-approval. Exceptions are prospective, narrow, non-transitive and time-limited. Renewal is a new decision with fresh risk and control assessment. Expiry or revocation restores the underlying gap to active status and blocks the affected action where policy requires. An exception never becomes PASS, legal compliance, UAT acceptance or release GO.

## 10. Governance review calendar and action accountability

Use the governance review/action tracker to schedule only owner-approved cadence and event-driven reviews. Each review records scope, trigger, planned/actual UTC, accountable chair, participants, inputs, decisions, actions, owner, priority, due date, dependencies, blockers, evidence, escalation, decision record and next review. Do not mark a review complete because a calendar event was scheduled or minutes were drafted.

At each approved review, reconcile:
- risk register and appetite/tolerance breaches;
- owner/deputy assignments, delegation expiry and access recertification;
- open/expired exceptions and risk acceptances;
- obligation applicability and source changes;
- control effectiveness, evidence freshness and findings;
- overdue actions, dependencies and escalation decisions;
- G1–G14 gate state and any affected release/UAT restriction.

No cadence is imposed by this template. The governance owner must approve frequencies and thresholds. A missed review, unowned action, expired delegation, tolerance breach or expired exception is visible and escalated; it must not silently roll forward.

## 11. Required decision status vocabulary

- NOT_APPROVED: proposal or template without authorized decision.
- APPROVED: exact version, scope, authority and effective period are evidenced.
- REJECTED, DEFERRED, REVOKED, EXPIRED: preserve decision history and reason.
- UNASSIGNED: no evidenced named principal/deputy.
- DELEGATION_PENDING, ACTIVE, SUSPENDED, EXPIRED, REVOKED: delegation lifecycle; active requires current identity and authority validation.
- OPEN, TREATING, ACCEPTED, ESCALATED, CLOSED: risk lifecycle; ACCEPTED requires bounded authorized residual-risk decision and is not equivalent to CLOSED.

All registers are templates until populated and approved. No appetite, owner appointment, delegation, exception authority or review cadence is approved by adding these files.
