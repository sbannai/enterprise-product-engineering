# F-001 — L3-15 through L3-18 Closure and Handoff Register

**Assessment date:** 20-Dec-2026  
**Branch:** `docs/eper-functionalities-46`  
**Scope:** Level 3 criteria L3-15, L3-16, L3-17 and L3-18  
**Disposition:** Documentation consolidation completed for the evidence currently available; all four criteria remain open or blocked pending owner decisions and independent authority actions.  
**Boundary:** Documentation-only. No implementation, database, migration, runtime, test execution, deployment, approval or UAT action is authorized by this register.

## 1. Executive disposition

| Criterion | Current status | What is now evidenced | What prevents closure |
|---|---|---|---|
| L3-15 — Acceptance design | OPEN — DESIGN GAP | 228-row requirement-oracle intake; 38 wave-file source inventory; source coverage audit; ten proposed PostgreSQL test mappings; implementation reconciliation; four explicit PostgreSQL decision records | 228 requirement-specific semantics/oracles and applicability dispositions are not approved; DEC-11–DEC-14 are open/unassigned; mapped tests are not executed evidence |
| L3-16 — Cross-artifact consistency | OPEN — DESIGN GAP | Twelve seams classified; aligned principles and boundaries documented; D-019 audit/reporting seams added | Material interfaces and owner decisions remain unresolved; affected artifacts need propagation after decisions; independent domain review has not occurred |
| L3-17 — Decision traceability | OPEN — DESIGN GAP | Twenty decisions inventoried; D-001 approved with qualification; D-002–D-020 pending; DEC-11–DEC-14 linked to evidence and authority requirements | Named decision-makers, authority/delegation evidence, approved dispositions, minutes, effective dates and decision-linked artifact updates are absent |
| L3-18 — Independent review/sign-off | NOT STARTED / BLOCKED | Readiness audit and exact evidence requirements documented | No authorized independent reviewers, completed review findings, critical/high disposition evidence or exact-SHA Design Authority sign-off |

**No criterion is promoted to DESIGN COMPLETE.** These statuses are not administrative pessimism: each criterion's exit conditions require evidence that cannot be created by editorial work alone.

## 2. L3-15 — Requirement-level acceptance design

### Evidence inventory

The following artefacts form the current acceptance-design evidence set:

- `D-019-REQUIREMENT-SPECIFIC-ACCEPTANCE-ORACLE-OWNER-WORKSHEET.md`
- `D-019-228-REQUIREMENT-ORACLE-INTAKE-MATRIX.csv`
- `REQUIREMENT-PATTERN-ACCEPTANCE-ORACLE-CATALOGUE.csv`
- `REQUIREMENT-PATTERN-DESIGN-TRACEABILITY-CROSSWALK.csv`
- `REQUIREMENTS-END-TO-END-TRACEABILITY-MATRIX.csv`
- `TESTING-STRATEGY-ACCEPTANCE-EVIDENCE-MATRIX.md`
- `D-019-ACCEPTANCE-WAVE-TEST-SOURCE-COVERAGE-AUDIT.md`
- `D-019-POSTGRES-TEST-CASE-TO-SUITE-MAPPING.md`
- `D-019-POSTGRES-OWNER-DECISION-REGISTER.md`
- `D-019-IMPLEMENTATION-RECONCILIATION.md`
- `D-019-TEST-REMEDIATION-REGISTER.csv`

The intake matrix has 228 controlled requirement rows. The source audit records 38 wave files with six REQ-labelled declarations each. These are source inventory and mapping evidence, not proof that the test bodies are valid, approved or executed. Sampled source review identified test-design weaknesses for REQ-50002, REQ-50004 and REQ-50006; these findings must be dispositioned and the full set must receive source-backed review.

Ten proposed PostgreSQL cases PG-D019-01 through PG-D019-10 are mapped to existing suites. The mapping does not claim all ten have existing live coverage and does not claim execution.

### Unresolved decision gates

| Decision | Required owner disposition | Current state |
|---|---|---|
| DEC-11 | Define audit integrity verification boundary and observable failure behavior | OPEN; owner unassigned |
| DEC-12 | Decide duplicate source requirement ID handling and downstream compatibility | OPEN; owner unassigned |
| DEC-13 | Define generatedAt validation, timestamp ownership and stable API error semantics | OPEN; owner unassigned |
| DEC-14 | Define reporting source authority, lineage, freshness and publication behavior | OPEN; owner unassigned |

### Closure evidence required

1. Requirements Owner/Product Owner confirmation of authoritative source semantics for each of the 228 requirement IDs, with exact source version and locator.
2. A distinct requirement-specific positive, negative, boundary, failure and recovery oracle where applicable; explicit owner-approved N/A/applicability disposition where not applicable.
3. Identified actors, preconditions, data, expected observable outcomes, error semantics, evidence capture and cleanup for each scenario.
4. Reviewed mapping from each oracle to design, API/event, data, security, UI and test source as applicable.
5. Authorized disposition of DEC-11–DEC-14 and propagation of those decisions into affected contracts and test oracles.
6. Review and remediation of the sampled source-quality findings and the remaining 228 test bodies.
7. Exact-SHA execution evidence where the approved acceptance plan requires execution: environment, database target, command, run ID, pass/fail/skip, logs and cleanup.

**Exit rule:** L3-15 can close only after requirement-level oracle/applicability coverage and its owner/reviewer dispositions are complete. Test source presence or a proposed mapping cannot substitute for the above.

## 3. L3-16 — Cross-artifact consistency

### Evidence inventory

`CROSS-ARTIFACT-CONSISTENCY-AND-CONFLICT-REVIEW.md` records twelve seams (CA-01 through CA-12), their classifications and required dispositions. The review distinguishes aligned principles, boundaries that must remain separate, open interfaces/decisions, evidence gaps and cases where a direct contradiction has not been established.

Material unresolved seams include:
- Tenant versus tenant-plus-application data scope (D-009).
- Exception versus recovery-operation ownership and mapping (D-003/D-014).
- Workflow outbox versus capability outbox ownership and delivery semantics (D-008 and related owners).
- Cross-cutting audit ledger versus capability audit evidence (D-013 and DEC-11).
- API/event schemas, identity, correlation and transport (D-006/D-007/D-008/D-011).
- Role/entitlement/approval/recovery authority interfaces (D-004/D-006/D-014).
- Business SLA, provider retry behavior and resilience targets (D-005/D-015/D-016).
- Screen-to-requirement/API/role binding, design assets and accessibility evidence (D-016/D-017/D-018).
- Requirement-level oracle semantics and PostgreSQL acceptance decisions (D-002/D-019 and DEC-11–DEC-14).

### Closure evidence required

1. Each seam receives a named accountable decision authority under ratified governance, plus required cross-domain concurrence.
2. Each open interface is resolved in the authoritative design artifact, schema or contract; separate aggregates/stores/outboxes remain distinct unless an authorized decision explicitly changes them.
3. Approved decisions are propagated consistently into specification, API/event contracts, data model, security, UX, acceptance matrices, diagrams and operational documentation.
4. A revised cross-artifact review is performed against one exact commit and identifies all changed source revisions.
5. Independent Architecture, Security, Data, API/Integration, UX and QA review findings are recorded with severity, owner, disposition and retest evidence.

**Exit rule:** The authoring-level review is not independent review. L3-16 remains open until material seams have approved dispositions or explicit bounded, authorized deferrals and the revised artifacts are independently reviewed.

## 4. L3-17 — Decision and approval traceability

### Evidence inventory

`LEVEL-3-OWNER-DECISION-REGISTER.csv` contains twenty decision gates. D-001 is APPROVED WITH QUALIFICATION; D-002 through D-020 remain PENDING. `DECISION-AND-APPROVAL-TRACEABILITY-REVIEW.md` documents the evidence boundary and DEC-11–DEC-14. The proposed governance authority matrix and operating playbook are not themselves ratified appointment or delegation evidence.

### Closure evidence required per material decision

- Unique decision ID and exact question/scope.
- Named accountable decision-maker and evidence of authority/delegation under an approved governance instrument.
- Options considered, selected disposition or explicit defer/return, rationale, impact and dissent/challenge where applicable.
- Required independent concurrence and reviewer identity.
- Effective date, conditions, review/expiry date where applicable, and implementation owner.
- Meeting/minutes or equivalent controlled decision evidence.
- Exact source/artifact revisions and a traceable list of downstream updates.
- Updated status in the master owner register, architecture governance register, affected L3 tracker rows and asset/readiness records.

### Current limitation

No person, forum, quorum, reviewer or delegation is appointed by this documentation. Role labels are proposed accountability domains, not named authority. Editorial work must not change a pending decision to approved.

**Exit rule:** L3-17 remains open until the material decisions have authority-backed dispositions and their approval evidence is traceable through affected artifacts. D-001's qualified approval does not close D-002–D-020.

## 5. L3-18 — Independent review and Design Authority sign-off

### Current readiness

The independent-review readiness record is a readiness audit, not the independent review itself. L3-18 cannot be closed by the author of the documentation or by recording a self-review as independent.

### Required sequence

1. Ratify the decision-rights/authority model and identify named authorized independent reviewers.
2. Freeze the review scope and exact commit SHA; identify all included and excluded artifacts.
3. Provide the reviewers the current evidence pack, open-decision register, cross-artifact seam register and acceptance oracle inventory.
4. Conduct independent domain reviews and record findings with severity, source locator, accountable owner, disposition and required retest.
5. Resolve critical/high findings or obtain an explicitly authorized, bounded risk disposition under the approved risk method. No risk acceptance is implied by this register.
6. Verify all required artifact changes and re-review affected areas against the revised exact SHA.
7. Obtain an exact-SHA Design Authority decision recording approval, qualified approval, rejection or return for remediation, with rationale and conditions.
8. Preserve reviewer identities, authority evidence, review records, decision minutes and artifact SHA in the controlled evidence archive.

**Exit rule:** L3-18 remains NOT STARTED / BLOCKED until independent reviews actually occur and the authorized Design Authority records its exact-SHA disposition. No reviewer or approval is inferred.

## 6. Consolidated dependency and handoff order

| Order | Required action | Responsible authority domain (not an appointment) | Blocks |
|---:|---|---|---|
| 1 | Ratify decision rights and identify named decision-makers/reviewers | Design Authority / governance | L3-17, L3-18 |
| 2 | Confirm requirement source semantics and 228 requirement oracle/applicability dispositions | Requirements / Product / QA | L3-15, L3-16 |
| 3 | Decide DEC-11–DEC-14 and propagate audit/reporting semantics | Audit / Data / API / Reporting / Product | L3-15, L3-16, L3-17 |
| 4 | Resolve remaining cross-artifact interfaces and propagate approved contracts | Architecture and relevant domain owners | L3-16 |
| 5 | Review test source quality, map cases and execute only under an authorized test plan | QA / engineering | L3-15 |
| 6 | Re-run cross-artifact reconciliation on the revised exact SHA | Architecture plus domain reviewers | L3-16 |
| 7 | Perform independent reviews, close findings and obtain exact-SHA Design Authority disposition | Authorized independent reviewers / Design Authority | L3-18 |

The order is a dependency sequence, not an assignment of individuals or a claim that any authority has accepted the work.

## 7. Status synchronization controls

The following statuses must remain synchronized across the L3 tracker, owner decision register, readiness assessment, independent-review readiness, decision traceability review and ASSET-STATUS:

- L3-15: OPEN_DESIGN_GAP.
- L3-16: OPEN_DESIGN_GAP.
- L3-17: OPEN_DESIGN_GAP.
- L3-18: NOT STARTED / BLOCKED.
- D-001: APPROVED_WITH_QUALIFICATION.
- D-002–D-020: PENDING unless a valid, authority-backed decision record is added.
- DEC-11–DEC-14: OPEN / OWNER UNASSIGNED until formally decided.
- Business UAT: HOLD — NOT AUTHORIZED.
- Level 4: deferred until the agreed post-Level-3 phase and separate authorization.

## 8. Explicit non-actions

This register does not:
- Invent requirement semantics, oracle thresholds, N/A decisions or test results.
- Assign owners, reviewers, authority, delegation, quorum or risk acceptance.
- Convert proposed design or source files into approved contracts.
- Claim PostgreSQL, integration, accessibility, performance, recovery or end-to-end tests ran.
- Modify application code, migrations, database state, permissions, deployments or cloud resources.
- Authorize PR merge, Business UAT or Level 4 work.

## 9. Final disposition

The documentation and evidence currently available have been consolidated into a criterion-by-criterion handoff. This is the maximum defensible documentation closure without the missing source-owner decisions, ratified authority, independent reviews and execution evidence.

**L3-15 through L3-18 are not complete.** The next valid completion events are the owner/authority actions and independent evidence listed above—not another status-only rewrite.


## 10. Addendum — exact-SHA D-019 automated CI evidence (20-Dec-2026)

The D-019 test branch PR #538 completed an automated GitHub Actions run against exact head commit `b73ca103821d22a839419d42ba4578c999af6a62`. The live PostgreSQL integration suite reported **13 passed, 0 failed, 0 skipped**. The D-019 cases PG-D019-01, PG-D019-02, PG-D019-03, PG-D019-05, PG-D019-06 and PG-D019-07 were included; existing RLS, append-only and rollback assertions in the suite also passed. The run executed `node --test tests/postgres-capability-live.integration.test.mjs` with the live-test flag and configured database URL.

A static review of the PR diff against the inspected main-branch store/migration baseline found no blocking defect in the test-only change. This is not an independent reviewer approval. PR #538 remains draft, open and unmerged. No review submission or merge was performed.

**Evidence boundary:** this is automated CI execution evidence for the PostgreSQL suite only. It does not mean the 228 wave-source tests ran, does not close the requirement-specific acceptance-oracle gaps, and does not establish owner acceptance, independent review, D-019 completion or L3-15 closure. PG-D019-08/09 remain characterization-only; PG-D019-10 remains blocked. DEC-11–DEC-14 remain open and unassigned.

**Disposition unchanged:** L3-15 OPEN — DESIGN GAP; L3-16 OPEN — DESIGN GAP; L3-17 OPEN — DESIGN GAP; L3-18 NOT STARTED / BLOCKED. Business UAT remains **HOLD — NOT AUTHORIZED**. Level 4 remains deferred.
