# FUN-021 — B01 and E1–E13 gate register

**Disposition:** 0% — Blocked — not authorized (27-Nov-2026 historical baseline; not remeasured).  
**Authoritative gate source:** `eper/uat/B01_E1_E13_GATE_VERIFICATION_CHECKLIST.csv` on main commit `4697bf7a4718b1d36c211076b4185c5b590fa273`.  
**B01 readiness source:** `eper/uat/B01_BUSINESS_UAT_EXECUTION_READINESS.md` on the same main baseline.

## 1. B01 batch and case-register status

B01 covers exactly **48 requirements in Chapters 463–470**:

- REQ-46301–REQ-46306
- REQ-46401–REQ-46406
- REQ-46501–REQ-46506
- REQ-46601–REQ-46606
- REQ-46701–REQ-46706
- REQ-46801–REQ-46806
- REQ-46901–REQ-46906
- REQ-47001–REQ-47006

The mainline source contains the corresponding 48-row case and reconciliation artifacts:

- `eper/uat/B01_48_ACCEPTANCE_CRITERIA_RESOLUTION_MATRIX.csv`
- `eper/uat/B01_48_CASE_APPROVAL_CHECKLIST.csv`
- `eper/uat/B01_48_REQUIREMENT_SOURCE_AND_APPROVAL_RECONCILIATION.csv`
- `eper/uat/B01_REQUIREMENT_CASE_GAP_REGISTER.csv`
- `eper/uat/B01_BUSINESS_UAT_EXECUTION_READINESS.md`

**Important status:** the controlled BRD/SRS baseline approval is recorded, but the case checklist still has requirement-level acceptance-source binding, measurable oracle and HLD/LLD binding pending. Draft scenarios and expected results are present but not approved; the gap register records the cases as `DRAFT_PRESENT_NOT_APPROVED` / `BLOCKED`; execution authorization is `NO`. The existence of 48 rows is not approval to execute them.

## 2. E1–E13 authoritative gate definitions

The table below transcribes the exact gate titles and evidence requirements from the controlled checklist. Accountable roles are proposed role labels from that source, not named owner assignments. All gate statuses remain PENDING; no evidence reference or approval is inferred.

| Gate | Authoritative title | Evidence required | Proposed accountable role | Named owner | Status |
|---|---|---|---|---|---|
| E1 | Protected GitHub Environment and approved protection policy | Environment settings export or authorized confirmation; required reviewers; branch restrictions; policy approval | Repository administrator / security owner | Pending | PENDING |
| E2 | Exact approved UAT_ALLOWED_HOST | Environment configuration evidence showing variable name and approved host only; never include secrets | Repository administrator / release engineer | Pending | PENDING |
| E3 | Service-owner approval of HTTPS base URL and health path | Approved service/change ticket with exact HTTPS base URL and health path | Service owner | Pending | PENDING |
| E4 | Authorized target preflight for expected deployed build | Preflight workflow URL, artifact reference, target identity, deployed build/commit identity and timestamp | Release engineer / service owner | Pending | PENDING |
| E5 | Explicit business-owner authorization for B01 | Recorded approval identifying approver, scope (Chapters 463–470 / 48 requirements), date/time and decision reference | B01 business owner | Pending | PENDING |
| E6 | Named tester and valid session authorization | Access/session authorization reference and planned session window; no passwords or tokens | UAT lead / identity administrator | Pending | PENDING |
| E7 | OAuth login verified using approved identity provider | Authentication test evidence reference and timestamp; do not capture access or refresh tokens | Identity administrator / UAT lead | Pending | PENDING |
| E8 | Tester role and tenant scope confirmed | Approved role/tenant access matrix and verification evidence | Application security owner / business owner | Pending | PENDING |
| E9 | Test data approved and identifiable | Dataset reference, data-owner approval, and masking/privacy confirmation where applicable | Data owner / UAT lead | Pending | PENDING |
| E10 | Audit logs and business reports accessible | Read-access verification and references to relevant audit log/report views | Operations owner / audit owner | Pending | PENDING |
| E11 | Controlled evidence archive and naming convention available | Archive location, index/register reference, access controls and naming/version convention | Records / audit evidence owner | Pending | PENDING |
| E12 | Defect and exception workflow known | Defect/exception tracker reference, named triage owner, severity rules and escalation path | UAT lead / defect manager | Pending | PENDING |
| E13 | All 48 cases reviewed with explicit expected results | Completed 48-row case checklist; every row links requirement/SRS, approved acceptance source, scenario, expected result and reviewer approval | Requirements owner / business owner / test lead | Pending | PENDING |

## 3. Evidence record minimum

For every gate record the gate ID, authoritative criterion/version, candidate commit and artifact digest, environment, test/procedure, raw result, source locator, integrity hash where available, timestamp, evidence author, independent reviewer, outcome, expiry/revalidation trigger, linked issue/blocker and approval reference.

## 4. Current disposition

- **Verified PASS:** 0 / 13.
- **Pending:** 13 / 13.
- **B01 cases:** 48 rows exist; case/oracle approval remains incomplete and execution is not authorized.
- **Named owners:** not populated in the controlled checklist.
- **Business UAT:** **HOLD — NOT AUTHORIZED**.

A checklist, source file, CI pass, PR, technical preflight or draft case does not pass a gate. Do not execute B01 until all applicable gates have current authoritative evidence and the authorized business owner explicitly approves execution.
