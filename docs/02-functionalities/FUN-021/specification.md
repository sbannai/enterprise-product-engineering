# FUN-021 — B01 cases and E1–E13 gates

**Historical controlled-inventory baseline:** **0% — Blocked — not authorized** (27-Nov-2026). Retained without remeasurement.  
**Scope identity:** FUN-021 is the FUN-series release-governance record. It is distinct from F-021.  
**Evidence boundary:** The controlled inventory establishes the title and blocking disposition. The detailed B01 case catalogue, individual E1–E13 definitions, authoritative evidence paths, owners and acceptance records were not available in the retrieved source context. This package deliberately does not invent them.

## 1. Purpose

Provide a controlled, auditable release-readiness and Business UAT entry-gate process. It must prevent a release or Business UAT authorization while any mandatory B01 acceptance item or E1–E13 gate is incomplete, unverified, expired, rejected or unsupported by authoritative evidence.

## 2. Current disposition

- Historical baseline is 0% and blocked/not authorized.
- B01 acceptance remains a blocker.
- E1–E13 entry gates remain a blocker set.
- Production deployment readiness remains a blocker.
- Business UAT authorization has not been granted.
- No gate is considered passed merely because a document, test source, CI workflow, PR or deployment exists.
- No production deployment, chargeable infrastructure, data mutation or UAT authorization is implied by this documentation.

## 3. Scope and actors

**Actors:** Design authority; business acceptance owner; release owner; engineering lead; QA/test lead; security owner; data/database owner; infrastructure/deployment owner; operations/support owner; independent gate reviewer; Business UAT tester.

Exact individual owners must be populated from an approved responsibility record; this package does not infer names or assign approval authority.

**In scope:** B01 acceptance case inventory; E1–E13 gate register; evidence collection and verification; blocker and exception handling; production deployment readiness; explicit Business UAT authorization; audit trail and status reporting.

**Out of scope:** changing application code, executing migrations, provisioning infrastructure, activating providers, deploying production, performing Business UAT or approving a release without explicit authorization.

## 4. Gate model

Each gate must have an authoritative definition, applicability, accountable owner, objective acceptance criteria, required evidence, evidence location and version/commit, reviewer, review timestamp, outcome, expiry/revalidation condition and linked blocker.

The canonical gate identifiers are E1 through E13. Their official names, exact criteria and evidence requirements must be transcribed from the controlled release-governance source before any individual gate is evaluated. Until then, the gate register marks each as **UNDEFINED / NOT EVIDENCED / BLOCKING**. This is intentional; no guessed gate taxonomy is introduced.

B01 is a separate acceptance case group and must have an approved case list, acceptance criteria, test evidence and business-owner disposition. Its exact case decomposition is pending authoritative source retrieval.

## 5. Required lifecycle

1. Establish the release candidate identity: commit, branch, build/artifact digest and target environment.
2. Import the approved B01 case catalogue and E1–E13 gate definitions.
3. Assign each gate to an authorized owner and reviewer.
4. Attach evidence with source, timestamp, version, integrity reference and scope.
5. Independently verify evidence against the exact candidate and target environment.
6. Record PASS, FAIL, BLOCKED, NOT APPLICABLE (with approved rationale) or NOT RUN. Undefined and missing evidence are blocking, never implicit pass.
7. Revalidate evidence after relevant code, configuration, database, dependency, infrastructure or artifact changes.
8. Resolve blockers and obtain required approvals.
9. Produce a complete gate summary and independent release-readiness review.
10. Authorize Business UAT only through an explicit recorded decision by the designated authority after all mandatory entry gates pass.
11. Keep UAT execution, business acceptance, production release approval and deployment as separate decisions.

## 6. Status semantics

- **PASS:** objective criteria met and evidence independently verified for the exact candidate/scope.
- **FAIL:** evidence demonstrates criteria not met.
- **BLOCKED:** dependency or prerequisite prevents evaluation.
- **NOT RUN:** no execution evidence exists.
- **UNDEFINED:** authoritative gate definition is unavailable.
- **NOT APPLICABLE:** only with documented rationale and authorized approval.
- **EXPIRED / STALE:** previously valid evidence no longer matches current candidate, environment or validity window.

No aggregate percentage can override a mandatory blocker. A 12/13 pass count is not sufficient if the remaining gate is mandatory.

## 7. Non-negotiable authorization rule

Business UAT authorization is denied unless:
- B01 acceptance prerequisites are complete and approved;
- every applicable mandatory gate E1–E13 is PASS with current evidence;
- any N/A has a documented authorized disposition;
- production deployment readiness is independently evidenced for the intended target;
- no unresolved critical/high blocker or security exception remains;
- exact candidate and environment identities match the evidence;
- the designated authority records explicit approval.

This package records the current state as **NOT AUTHORIZED**. No approval is inferred from prior discussion or documentation progress.

## 8. Functional requirements

1. Preserve gate IDs E1–E13 and B01 identity without renaming or silently merging.
2. Require authoritative gate definitions and version history.
3. Require a controlled B01 case catalogue and case-level acceptance evidence.
4. Bind every evidence record to exact candidate, environment and scope.
5. Enforce owner/reviewer separation where required by governance.
6. Record evidence source, hash or immutable locator, timestamp, author and reviewer.
7. Support PASS/FAIL/BLOCKED/NOT RUN/UNDEFINED/N/A/EXPIRED states.
8. Prevent missing, stale or undefined evidence from passing.
9. Reopen affected gates when candidate or environment changes invalidate evidence.
10. Maintain a blocker register with severity, owner, due date, dependency and resolution evidence.
11. Produce a gate matrix and executive readiness summary without averaging away blockers.
12. Enforce explicit approval before Business UAT.
13. Keep UAT authorization, UAT execution, business acceptance, production approval and deployment as distinct events.
14. Preserve decision and evidence history for audit.
15. Prohibit chargeable infrastructure provisioning or production actions without separate explicit authorization.

## 9. Acceptance criteria

- Controlled definitions for B01 and E1–E13 are located, versioned and approved.
- All cases and gates have accountable owners, reviewers and objective criteria.
- Every mandatory item has current, independently verified evidence for the same candidate/environment.
- All blockers are resolved or formally dispositioned under approved policy.
- Production deployment readiness has a signed evidence-based review.
- Business UAT authorization is a separate explicit decision with approver, timestamp, scope and candidate identity.
- A negative test proves authorization remains denied when any mandatory gate is undefined, not run, failed, stale or blocked.
- Audit records permit reconstruction of the exact decision and evidence set.

## 10. Current open items

Authoritative B01 case list; exact E1–E13 names/criteria; approved release policy; owner/reviewer assignments; evidence repository paths; candidate/environment identity; production readiness criteria; exception/N/A policy; authorization authority and approval record. Until these are obtained, all gates remain blocking and Business UAT remains **HOLD — NOT AUTHORIZED**.


## Source reconciliation update — 18-Dec-2026

The authoritative B01 and E1–E13 source files have now been located on main. The previous statement that individual gate definitions and the 48-case source catalogue were unavailable is superseded.

- Exact E1–E13 gate titles and evidence criteria are transcribed in `GATE-REGISTER.md` from `eper/uat/B01_E1_E13_GATE_VERIFICATION_CHECKLIST.csv`.
- B01 scope is exactly 48 requirements in Chapters 463–470; source artifacts include the 48-row acceptance-criteria resolution matrix, case approval checklist, requirement-source reconciliation and requirement-case gap register.
- The BRD/SRS baseline approval is recorded, but requirement-specific acceptance-source binding, measurable acceptance oracles and HLD/LLD bindings remain pending in the source registers. Draft cases are not approved and execution_authorized remains NO.
- Gate titles/criteria are now known; this does not pass any gate. All 13 remain PENDING, named owners/evidence references are not populated, and Business UAT remains HOLD — NOT AUTHORIZED.
