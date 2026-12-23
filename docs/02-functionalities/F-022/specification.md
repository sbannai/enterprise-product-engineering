# F-022 — Business UAT, requirement acceptance and release readiness

**Canonical priority:** P1  
**Historical tracker status:** Blocked / not authorized; technical CI is not business acceptance; B01 and entry-gate evidence incomplete.  
**Historical numeric estimate:** 0% in the 26-Nov-2026 status snapshot; retained as a historical planning baseline, not remeasured.  
**Current package status:** Documentation and governance specification drafted; this does not close any release gate or authorize execution.

## 1. Purpose and outcome

Establish a controlled, auditable path from requirements baseline through engineering verification, test-case approval, authorized non-production deployment, business UAT execution, acceptance/rejection and release decision.

F-022 is a governance and evidence capability, not a switch that automatically opens UAT when CI is green. It must distinguish:
- Requirements/design baseline approval.
- Requirement-level acceptance-oracle and case approval.
- Engineering implementation and exact-head verification.
- Deployment/target readiness.
- Formal authorization to execute UAT.
- Per-requirement execution outcome.
- Business acceptance/rejection.
- Release authorization.

No state may be inferred from a neighboring state. In particular, CI success, simulated UAT, technical preflight, artifact creation or design approval does not constitute business acceptance or execution authorization.

## 2. Canonical source baseline

The historical functionality tracker defines F-022 as “Business UAT, requirement acceptance and release readiness”, P1, with blocked/not-authorized status and a 0% planning estimate in the 26-Nov snapshot.

The controlled architecture and acceptance scope preserves:
- 228 requirements.
- 38 chapters, 463–500.
- Six capability families XX01–XX06.
- One execution routing layer.
- B01 pilot: Chapters 463–470, exactly 48 requirements.
- E1–E13 entry controls for B01.

Main source documents reviewed read-only:
- `eper/uat/B01_BUSINESS_UAT_EXECUTION_READINESS.md`
- `eper/uat/B01_E1_E13_EXISTING_EVIDENCE_ASSESSMENT.md`
- `eper/uat/B01_E1_E13_GATE_VERIFICATION_CHECKLIST.csv`
- `eper/uat/B01_READINESS_BLOCKER_CLOSURE_PLAN.md`
- `eper/uat/B01_UAT_EXECUTION_GATE_DECISION.md`
- `eper/uat/B01_BASELINE_APPROVAL_DECISION_001.md`
- `eper/uat/EM_LLD_001_DESIGN_AUTHORITY_DISPOSITION.md`
- `eper/uat/EPER_DEPLOYMENT_PLATFORM_DECISION_RECORD.md`
- `eper/uat/RC2_DEPLOYMENT_AND_ROLLBACK_EVIDENCE_RUNBOOK_DRAFT.md`
- `eper/uat/EPER_228_BUSINESS_UAT_EXECUTION_CAPTURE.csv`
- `eper/WHOLE_BATCH_228_REQUIREMENT_ACCEPTANCE_MATRIX.md`

This was a repository-source review, not a fresh execution of readiness audits or CI. Historical workflow links in source documents are historical evidence only; they are not claimed as current-head verification.

## 3. Existing decisions and unresolved contradictions

### Decisions recorded

- `B01-BASELINE-APPROVAL-001` records approval of the controlled BRD/SRS versions for Chapters 463–470 / 48 B01 requirements, dated 11-Oct-2026. The decision explicitly excludes requirement-level acceptance criteria, test oracles/cases, exact HLD–LLD bindings, business UAT and release acceptance.
- `EM-LLD-001` v1.0 is recorded as approved by the designated design authority for Chapters 463–500. Exact per-requirement LLD locators and source bindings remain pending.
- The requirement capture register contains 228 requirement rows; source register examples show execution outcomes NOT_RUN and business decisions PENDING.
- B01 readiness checklist defines E1–E13 and says all must be verified before execution. The historical assessment found zero gates verified closed: four insufficient and nine missing at the assessment point.
- The 26-Oct closure plan reports 48 B01 cases and 48 gap rows; requirement-specific acceptance oracles incomplete for all 48; case review incomplete for all 48; all execution-authorization fields NO; all 13 entry gates pending/without evidence; 228 requirements unexecuted/not accepted.
- Deployment platform decision record states no platform selected and HOLD — NOT AUTHORIZED FOR DEPLOYMENT. Rollback runbook remains draft and owner approval required.

### Baseline integrity issue to resolve

The 26-Oct closure plan reports a conflict between the GitHub checklist's baseline-approved label and copies of the controlled SRS/source package in the Library described as working draft / approval pending. A standalone approval decision file is present in main. This package does not adjudicate the external Library copies or assume they are superseded. The baseline owner must reconcile exact document versions, approval scope, authority, effective date and controlled repository location. Preserve the recorded approval decision while explicitly tracking the conflict until independently reconciled.

## 4. Scope

In scope:
1. 228-requirement/38-chapter traceability and baseline integrity.
2. Requirement-level source references and measurable acceptance oracles.
3. HLD/LLD, DATA/API/EVENT contract bindings or approved N/A decisions.
4. Test-case preparation, review, approval and execution authorization.
5. E1–E13 gate evidence collection and independent verification for B01.
6. Named business owner, tester, service owner, deployment operator, support/operations and evidence custodian.
7. Authorized target identity, deployment/build provenance, test data, identity and role scope.
8. Per-requirement UAT execution capture, defect/exception management and business decision.
9. Deployment, monitoring, rollback/recovery and release go/no-go evidence.
10. Audit trail and immutable evidence archive index.

Out of scope:
- Rewriting or silently renumbering the 228 requirements or 38 chapters.
- Treating generic capability labels as executable test cases.
- Manufacturing acceptance criteria, test results, approver names, evidence links or gate closure.
- Automatically deploying, provisioning chargeable cloud resources, activating providers, sending notifications, issuing production receipts or using production customer data.
- Business UAT execution or release authorization under this documentation package.

## 5. Roles and segregation of duties

| Role | Responsibility | Cannot self-certify |
|---|---|---|
| Design authority | Approve design baseline and controlled design decisions | Does not accept business outcomes or authorize release unless separately delegated |
| Requirements/business owner | Approve requirement sources and measurable business acceptance oracles | Cannot claim test execution without tester evidence |
| Developer | Implement approved scope; provide exact commit, build and technical test evidence | Cannot accept own implementation as business UAT |
| Test lead/tester | Review cases, execute only authorized tests, capture actual results and evidence | Cannot grant business acceptance unless formally delegated |
| Service/platform owner | Approve target, host, deployment identity, health checks and operational support | Cannot authorize business acceptance without delegation |
| Security/identity owner | Verify environment protections, identity, role/tenant scope and access evidence | Cannot waive business acceptance criteria |
| Operations/support owner | Verify monitoring, incident route, rollback ownership and support coverage | Cannot approve business outcomes |
| Evidence custodian/auditor | Maintain controlled archive, access and integrity | Cannot alter source outcomes or substitute missing evidence |
| Business owner/release authority | Explicitly authorize UAT; accept/reject requirements; make release decision within delegated authority | Must not rely on CI alone or accept unexecuted/failed cases |

Maintain maker-checker separation. Record named owner, role, approval reference, date/time and scope for each decision.

## 6. State model and fail-closed transitions

Recommended requirement lifecycle:
`BASELINE_PENDING → BASELINE_APPROVED → ORACLE_DRAFT → ORACLE_REVIEWED → CASE_APPROVED → EXECUTION_AUTHORIZED → EXECUTED_PASS/FAIL/BLOCKED/NOT_APPLICABLE → BUSINESS_ACCEPTED/REJECTED/WAIVED`

These are separate controlled states, not a linear automatic pipeline. A failed test cannot transition to accepted. NOT_APPLICABLE requires approved rationale; WAIVED requires an authorized approver, scope and date. Business acceptance requires an executed PASS and recorded approver/date unless an explicit approved exception policy says otherwise.

Batch UAT lifecycle:
`HOLD → READINESS_REVIEW → ELIGIBLE_FOR_AUTHORIZATION → AUTHORIZED → IN_PROGRESS → COMPLETED_PENDING_BUSINESS_DECISION → ACCEPTED / REJECTED / HELD`

A batch remains HOLD if any required gate is missing, unknown, expired, contradictory or unverified. Authorization must be an explicit recorded business-owner action for a specific batch, environment, build, test scope and window. It expires or must be reconfirmed when those attributes change.

Release lifecycle:
`CANDIDATE → TECHNICALLY_VERIFIED → DEPLOYMENT_APPROVED → DEPLOYED_NONPROD → UAT_ACCEPTED → RELEASE_REVIEW → RELEASE_APPROVED`

Do not conflate non-production UAT with production release approval. Production release requires its own change record, target, operational controls and release decision.

## 7. B01 E1–E13 entry-gate contract

| Gate | Required proof | Verification owner | Fail-closed outcome |
|---|---|---|---|
| E1 | Protected `eper-business-uat` GitHub Environment, required reviewers and branch restrictions approved | Repository/security admin | No target deployment or UAT |
| E2 | Exact approved `UAT_ALLOWED_HOST` confirmed; no secrets in evidence | Release/repository admin | Target host unverified |
| E3 | Service-owner approval of exact HTTPS base URL and health path | Service owner | Endpoint unauthorized |
| E4 | Authorized-target preflight against expected deployed build ID; workflow/artifact/target identity and timestamp | Release engineer/service owner | No business execution |
| E5 | Explicit business-owner authorization naming B01 scope (Chapters 463–470 / 48 requirements), approver and date | B01 business owner | B01 execution not authorized |
| E6 | Named tester and valid session authorization reference/window | UAT lead/identity admin | Tester cannot execute |
| E7 | Successful OAuth login using approved identity provider; no tokens in evidence | Identity admin/UAT lead | Authentication unverified |
| E8 | Approved tester role and tenant/application scope matrix, verified on target | Security/business owner | Authorization coverage untrusted |
| E9 | Approved identifiable test dataset, data-owner approval and masking/privacy confirmation | Data owner/UAT lead | No test data use |
| E10 | Read access to target audit logs and business reports | Operations/audit owner | Outcomes not sufficiently auditable |
| E11 | Controlled evidence archive, index, access controls and naming/version convention | Evidence custodian | No execution without controlled evidence |
| E12 | Defect/exception tracker, severity rules, named triage owner and escalation path | UAT lead/defect manager | No uncontrolled execution |
| E13 | Every B01 case has reviewed scenario steps, explicit expected result, approved requirement/SRS acceptance source and reviewer approval | Requirements owner/business owner/test lead | No B01 execution |

At last source assessment all 13 were pending or without sufficient evidence. Re-run the current read-only readiness audit and verify each gate individually before changing status. Never infer gate status from the presence of a workflow, checklist or sample configuration.

## 8. Requirement and case oracle quality

For each of 228 requirements, retain:
- Immutable requirement ID and chapter.
- Controlled BRD/SRS source file, version, section/page/locator and approval reference.
- Exact approved HLD/LLD locator and version, or approved N/A rationale.
- DATA/API/EVENT contract IDs, owner and version, or approved N/A rationale.
- Capability family and owning module/service.
- Measurable acceptance criterion: preconditions, actor/role/tenant/app scope, action, expected state/result, observable evidence and negative/security conditions.
- Scenario steps, test data reference, expected result and traceability.
- Case author, independent reviewer, business approver and dates.
- Execution authorization and actual evidence references.

A capability/pattern label such as authoritative-records, authorization, business-validation, audit-evidence, exception-handling or governed-reporting is not an executable test case. Do not copy a generic oracle across six requirements without confirming each requirement-specific outcome.

## 9. Execution evidence contract

For each executed requirement capture:
- Requirement ID and approved case/scenario reference.
- Tester identity and session authorization reference.
- Approved target environment, exact deployed build ID/commit and timestamp.
- Approved test-data reference.
- Actual steps performed, expected result and actual result.
- Outcome: PASS / FAIL / BLOCKED / NOT_APPLICABLE.
- Evidence archive reference with immutable/versioned artifact and digest where applicable.
- Defect ID or exception ID for FAIL/BLOCKED.
- Business decision PENDING / ACCEPTED / REJECTED / WAIVED with authorized approver/date.
- Notes that explain deviations without embedding secrets or personal data.

Never store passwords, OAuth tokens, private keys, secret values or unnecessary customer data in test registers. Redact sensitive values while retaining verifiable evidence references.

## 10. Deployment and release readiness

Before any UAT target deployment:
- Resolve platform decision record: named service owner, decision authority, exact platform/service, target identifier, approved HTTPS host, deployment method and artifact promotion.
- Verify immutable release artifact ID and SHA-256 digest against approved source/build provenance.
- Identify runtime/configuration/secrets owner and persistent data/migration compatibility.
- Approve change record and maintenance window with timezone.
- Name deployment operator, independent witness, rollback decision owner and backup/recovery owner.
- Document data backup/restore or migration rollback strategy; do not assume app rollback reverses data changes.
- Define health endpoint and exact expected build identity.
- Rehearse deployment and rollback in approved non-production target and retain evidence.
- Verify logs, metrics, alerts, thresholds, on-call route and escalation.
- Confirm UAT and production are separated and protected approvals enforceable.

The checked-in deployment platform decision record currently says NO PLATFORM SELECTED and HOLD. The runbook is draft with owner fields pending and deployment/rollback execution NOT EXECUTED. No platform-specific commands should be added until the authority chooses the platform.

## 11. Acceptance criteria

F-022 can be considered governance-ready for a specific B01 execution window only when:
1. All 228 requirement identities and 38 chapter boundaries reconcile without omissions/duplicates.
2. Controlled baseline approval and any source-package conflicts are reconciled.
3. Every in-scope B01 requirement has an approved source-backed measurable oracle and approved test case.
4. Exact HLD/LLD and DATA/API/EVENT bindings or approved N/A dispositions are recorded.
5. All E1–E13 gates are evidenced, current, independently verified and approved.
6. Deployment platform, target host, build identity, artifact digest and authorized preflight are confirmed.
7. Named tester, session, role/tenant/application scope and test dataset are approved.
8. Audit/report access, evidence archive, defect/exception workflow and escalation coverage are verified.
9. Monitoring, support, incident response, backup/recovery and rollback rehearsal evidence is approved.
10. No unresolved blocker or defect prevents the proposed scope, or each has an explicit authorized disposition.
11. Business owner explicitly authorizes the exact B01 scope, target, build and window.
12. Execution records are complete; every result has evidence and defects/exceptions are controlled.
13. Business owner records accept/reject/waive per requirement and batch.
14. Release authority separately records go/no-go; no automatic release transition.

These criteria define the gate. They do not assert that any criterion currently passes.

## 12. Proposed validation catalogue

| ID | Validation | Expected control | Status |
|---|---|---|---|
| F022-T01 | 228-row register integrity | Exactly 228 unique requirement IDs across 38 chapters | NOT RUN |
| F022-T02 | B01 scope integrity | Exactly 48 rows across Chapters 463–470 | NOT RUN |
| F022-T03 | Source baseline conflict | Conflicting approval labels surfaced and reconciled with controlled decision evidence | OPEN |
| F022-T04 | Oracle completeness | Each in-scope requirement has source-backed measurable expected result | NOT RUN |
| F022-T05 | Case review | Every B01 case has independent review/approval | NOT RUN |
| F022-T06 | E1–E13 gate audit | All 13 have current evidence and independent verification | NOT RUN |
| F022-T07 | Fail-closed behavior | Any missing/unknown gate blocks authorization | NOT RUN |
| F022-T08 | Authorization scope | Approval names batch, environment, build, cases and window | NOT RUN |
| F022-T09 | Target preflight | Exact target and deployed build identity verified | NOT RUN |
| F022-T10 | Identity and role | OAuth login and tester tenant/app role confirmed | NOT RUN |
| F022-T11 | Test data | Approved masked/identified dataset only | NOT RUN |
| F022-T12 | Evidence archive | Access, index, naming, versions and integrity verified | NOT RUN |
| F022-T13 | Defect/exception handling | Severity, owner, SLA/escalation and disposition tested | NOT RUN |
| F022-T14 | Per-case capture | Required fields complete and no secrets stored | NOT RUN |
| F022-T15 | Business acceptance | Only PASS plus authorized approver/date can be ACCEPTED | NOT RUN |
| F022-T16 | Waiver/N/A governance | Reason, authority, scope and date required | NOT RUN |
| F022-T17 | Deployment provenance | Artifact digest/build/commit and target identity reconcile | NOT RUN |
| F022-T18 | Rollback/recovery | Rehearsal and recovery evidence approved | NOT RUN |
| F022-T19 | Monitoring/support | Alerts, logs, on-call and escalation verified | NOT RUN |
| F022-T20 | Release separation | UAT acceptance cannot automatically authorize production release | NOT RUN |
| F022-T21 | Audit trail | All approvals/state transitions attributed and immutable | NOT RUN |
| F022-T22 | Regression evidence | Exact-head CI and integrated tests linked, not inferred | NOT RUN |

## 13. Dependencies and open decisions

- Re-run read-only B01 readiness audit against current main and current registers; source counts are historical.
- Resolve the baseline approval/source-package conflict with exact controlled versions.
- Complete 48 requirement-specific B01 oracles, case reviews and exact design/data/API/event bindings.
- Complete and independently verify E1–E13.
- Select deployment platform and approved UAT target; current decision record says no platform selected.
- Name service owner, deployment operator, rollback decision owner, support/operations owner, tester and business owner.
- Approve test data, evidence archive and defect/exception operations.
- Complete deployment and rollback rehearsal without provisioning unapproved chargeable infrastructure.
- Keep all 228 requirements and later batches in the same traceability and evidence discipline.

## 14. Governance and current disposition

**F-022 status: BLOCKED / NOT AUTHORIZED. Business UAT: HOLD — NOT AUTHORIZED. Release: NO-GO.**

This documentation package does not close gates, execute tests, approve test cases, authorize deployment, authorize Business UAT or accept requirements. No application code, schema, migration, deployment, external provider action or cloud resource was changed. Do not change the current UAT hold without fresh evidence and explicit owner authorization.
