# FUN-024 — Dependency-based implementation-readiness roadmap

**Status:** Proposed sequencing baseline; no work package is authorized for implementation by this document.  
**Source:** Consolidated decision register D-001–D-036, acceptance gates G0–G6 and lifecycle traceability stages 1–22.  
**Portfolio classification:** Supplemental package pending D-001; controlled 46-item register is not amended.  
**Business UAT:** **HOLD — NOT AUTHORIZED**.

## 1. Purpose and planning rules

This roadmap translates the 36 open decisions into an ordered set of implementation-readiness work packages across API/contracts, UI/UX, database/persistence, security/privacy, provider integration, operations and release assurance.

It is a dependency map, not a commitment to dates or permission to implement. No ETAs are assigned because named owners, capacity, decision turnaround and scope approval are not established. The companion CSV is the row-level tracker.

Rules:
- A work package cannot start implementation until its entry decisions are recorded as approved and its scope is authorized.
- Read-only source inventory, design review and decision preparation may proceed without changing runtime behavior.
- API, UI and DB must advance against the same approved contract/version and remain at compatible maturity; do not declare one complete while another is only a mock or proposal.
- No migration or DB mutation is implied. Persisted-state mapping must be approved and target DB evidence separately collected.
- Provider integration remains conditional on explicit provider selection and authorization. No credentials, endpoint, callback or live side effect.
- Security/privacy/legal reviews are prerequisites for processing restricted data or enabling external action.
- Every implementation increment needs a branch/PR, exact commit SHA, review, test evidence and traceability update. Do not orphan code or documents.
- Business UAT remains blocked until G6 entry evidence and explicit business authorization are complete.

## 2. Readiness work packages

| Sequence | Work package | Main decisions | Main domains | Entry / dependency | Exit evidence |
|---|---|---|---|---|---|
| WP-00 | Portfolio scope and authority | D-001, D-034 | Governance/release | Portfolio owner identified | Recorded scope decision; controlled register version; named acceptance authority |
| WP-01 | Domain action and event baseline | D-002–D-004, D-012 | Product/API/security | WP-00 scope decision; domain owners assigned | Approved action/event catalogue, target semantics, trusted producer/scope model |
| WP-02 | Contract, schema and digest baseline | D-005, D-006, D-036 | API/platform/DB | WP-01 action/event contracts | Versioned schemas, canonicalization vectors, compatibility rules, transaction/atomicity model |
| WP-03 | Identity, authorization and maker-checker | D-007–D-011 | Security/API/UI | WP-01 action catalogue; WP-02 contract context | Approved role/permission policy, maker-checker rule, delegation/emergency policy, deny/allow evidence |
| WP-04 | Risk, consent and financial controls | D-009, D-012–D-014 | Domain/security/privacy/finance | WP-01 action catalogue; WP-03 identity/policy | Action-to-risk/approval matrix, consent/purpose rules, finance control requirements |
| WP-05 | Persistence and workflow transaction design | D-021, D-036 | DB/platform/API | WP-02 contracts; WP-03 authorization context | Persisted state mapping, migration design review, transaction/outbox consistency model |
| WP-06 | Worker, retry and recovery design | D-022–D-025 | Operations/platform | WP-05 persistence model; WP-01 actions; WP-04 risk | Lease/fencing, retry/reconciliation, dead-letter, compensation and operator RACI decisions |
| WP-07 | Privacy and audit foundation | D-026–D-032 | Security/privacy/audit/DB | WP-01 data/action inventory; WP-02 contracts | Classification/legal basis/retention decisions, audit integrity architecture and independent role model |
| WP-08 | UX/UI completion package | D-008–D-011, D-033 | UI/UX/accessibility | WP-01 action catalogue; WP-03 roles; WP-04 controls; WP-06 operational states; WP-07 data rules | Editable sources, role journeys, desktop/tablet/mobile screens, exception states, exports, accessibility review |
| WP-09 | Provider selection and certification design | D-015–D-020, D-029, D-035 | Integration/security/privacy/operations | WP-01 actions; WP-04 controls; WP-06 recovery; WP-07 privacy | Named provider approval, account mapping, credential and endpoint design, idempotency/outcome/callback contracts, support RACI |
| WP-10 | Coordinated implementation baseline | D-002–D-014, D-021–D-032, D-036 | API/UI/DB/security | WP-00–WP-08 approved decisions; implementation authorization | API/UI/DB changes against one versioned contract, reviewable PRs, migration plan and aligned maturity |
| WP-11 | Verification and certification | D-016–D-035 | All technical domains | WP-10 implementation baseline; provider sandbox only if authorized | Exact-head tests, security evidence, DB verification, recovery/fault evidence, UX/accessibility review, provider evidence where applicable |
| WP-12 | Release and business acceptance | D-034 | Release/business/operations | WP-11 complete; G0–G5 exit evidence | Exact candidate SHA, evidence manifest, operational readiness, named owner sign-offs and explicit business authorization |

## 3. Cross-domain dependency view

- **API/contracts:** WP-01 → WP-02 → WP-03/WP-04 → WP-10. API payloads and error semantics must not be finalized before action, identity, risk and digest decisions.
- **Database/persistence:** WP-02 → WP-05 → WP-10 → WP-11. Source migration files are not proof of applied target DB state; DB changes require separate approval and exact migration-ledger evidence.
- **Security/privacy:** WP-01/WP-02 → WP-03/WP-04/WP-07 → WP-09/WP-10/WP-11. Security controls are design inputs, not a late-stage checklist.
- **UI/UX:** WP-01/WP-03/WP-04/WP-06/WP-07 → WP-08 → WP-10/WP-11. Screens must reflect real policy, role and operational states, not invented permissions or placeholder success.
- **Provider integration:** WP-01/WP-04/WP-06/WP-07 → WP-09 → WP-10/WP-11. WP-09 is conditional; do not create provider dependencies before selection.
- **Operations:** WP-05/WP-06/WP-07 → WP-10/WP-11. Unknown external outcomes must reconcile before retry; accepted/queued must not display as completed.
- **Release/UAT:** WP-00 and WP-10/WP-11 plus all applicable UX/provider/security gates → WP-12. Documentation completion alone cannot authorize UAT.

## 4. Suggested delivery waves

1. **Wave A — governance and domain truth:** WP-00 and WP-01. This is the first decision cycle and unblocks meaningful contract design.
2. **Wave B — contract and control baseline:** WP-02, WP-03, WP-04 and WP-07. Some work can run in parallel after WP-01; resolve maker-checker and digest compatibility early because they affect persisted behavior.
3. **Wave C — platform and operational design:** WP-05 and WP-06. Requires approved contracts and identity/action policy; no database mutation is authorized by the roadmap.
4. **Wave D — complete experience and conditional provider design:** WP-08 and WP-09. Provider work starts only after an actual provider is selected and approved.
5. **Wave E — coordinated build and proof:** WP-10 and WP-11. Maintain API/UI/DB parity and verify exact candidate commit.
6. **Wave F — release decision:** WP-12 only after all applicable gates are evidenced and business owner explicitly authorizes.

## 5. Immediate next actions (documentation/decision work only)

1. Assign named accountable decision-makers for D-001–D-014 and confirm the portfolio scope.
2. Convene a bounded architecture decision review for D-006, D-007, D-021 and D-036: digest compatibility, maker-checker invariant, persisted-state mapping and transaction boundaries.
3. Identify the canonical action/event owners for D-002–D-004 and publish the approved inventory before API schema design.
4. Ask security/privacy/finance owners to identify the applicable policy sources for D-012–D-014 and D-026–D-032.
5. Keep provider-specific design parked until D-015 has an approved provider selection.

These are proposed next actions; no meeting, owner assignment or approval is claimed as completed.

## 6. Schedule and status discipline

The roadmap deliberately contains no calendar ETAs. Set dates only after named owners confirm capacity, dependencies and decision forums. Track status using:
- **NOT_STARTED:** no work/evidence started.
- **READY_FOR_DECISION:** inputs assembled; accountable owner decision pending.
- **BLOCKED:** prerequisite or authority missing.
- **IN_PROGRESS:** authorized work underway with owner and target date.
- **EVIDENCE_REVIEW:** deliverable exists; acceptance evidence/review pending.
- **ACCEPTED:** exit criteria met and authorized owner sign-off recorded.
- **NOT_APPLICABLE:** only with owner-approved rationale and scope.

Never translate a proposed design, a merged documentation PR, or a green CI run on another commit into implementation acceptance.

## 7. Governance, non-actions and current hold

- This roadmap and its tracker are planning artifacts only.
- No implementation task is authorized by this increment.
- No runtime, API, UI, DB, schema, migration, worker, queue, provider, credential, network, deployment or cloud change occurred.
- No tests, scans, provider sandbox checks, privacy impact assessments, audit integrity tests or UX reviews were run.
- No ETA, owner assignment, decision approval or capacity commitment is invented.
- FUN-024 remains supplemental pending D-001.
- Business UAT remains **HOLD — NOT AUTHORIZED**.
