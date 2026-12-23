# D-019 — Acceptance-Wave Test Source Coverage Audit

**Review date:** 20-Dec-2026  
**Scope:** `eper/tests/requirement-acceptance-wave-01.test.mjs` through `wave-38.test.mjs`; 228 requirement IDs across Chapters 463–500.  
**Disposition:** SOURCE INVENTORY RECORDED — ORACLE QUALITY GAPS OPEN.  
**Execution:** NOT RUN / NOT VERIFIED by this audit. File presence and test declarations are not passing test evidence.

## 1. Inventory result

- 38 requirement acceptance-wave files were individually retrieved from the documentation branch.
- Each file contains six `node:test` declarations, one labelled for each requirement in its chapter.
- Total: 228 declared test cases, with labels covering REQ-46301 through REQ-50006 and the corresponding SRS-FR-2323 through SRS-FR-2550 identifiers.
- Wave-to-chapter mapping is deterministic: wave 01 → Chapter 463; wave 02 → 464; …; wave 38 → 500. Each wave contains sequence 01–06.
- `eper/tests/README.md` explicitly describes current requirement test files as generation targets and says execution evidence is not yet present.

## 2. What the inventory proves — and does not prove

**Proves:** source files and 228 requirement-labelled test declarations exist in the repository tree. The D-019 intake matrix now links each REQ to its corresponding wave file and source case label.

**Does not prove:** test execution, pass/fail result, environment, run ID, test-level classification, requirement-specific business acceptance, approved source semantics, approved UI/API/data/event binding, complete branch coverage, or UAT acceptance.

## 3. Detailed source review — Wave 01 and Wave 38

| Requirement | Source observation | Assessment |
|---|---|---|
| REQ-46301 | Creates, reads, updates and checks duplicate/missing/stale-version cases. | Useful technical record-service coverage; business transition and field rules still need approved source binding. |
| REQ-46302 | Registers allow and deny policies through `AuthorizationService.addPolicy`; checks explicit deny precedence, allow and default deny. | Better control setup than later sample; still not proof of requirement-approved role/entitlement/SoD semantics. |
| REQ-46304 | Checks integrity hash, tamper detection and tenant-scoped retrieval, including seeded tenant records. | Broader technical integrity/isolation assertions in this sample; retention/custody/completeness remain outside the test. |
| REQ-50002 | Supplies `policies` inside the execute payload. `AuthorizationService.execute` reads the request and delegates to its policy store; it does not consume `payload.policies`. | **Test design defect:** the intended explicit deny policy is not registered. The observed DENY can be the default-deny result, so this case does not prove deny precedence. |
| REQ-50004 | Checks integrity-hash format and retrieval of its own appended evidence. | Does not test tamper detection in this sample; integrity-hash presence alone is insufficient. |
| REQ-50006 | Publishes a row for the current tenant, then queries a different tenant and expects zero rows; it does not seed a second-tenant row. | **Weak isolation oracle:** it does not prove that another tenant's existing data is excluded. Seed a second-tenant record and assert each tenant sees only its own record. |

Wave 01 itself includes an explicit code comment warning that policy data in the payload is not consumed by `AuthorizationService.execute` and must be registered through `addPolicy`. The Wave 38 REQ-50002 test does not follow that setup, despite using the same service implementation. The implementation source confirms `execute` delegates to `this.policyService.decide(request)` and exposes `addPolicy` separately.

## 4. Required remediation

1. Correct REQ-50002 setup to register both ALLOW and DENY policies through the service API, then assert the explicit deny reason/precedence. Keep the test requirement-specific only after source semantics are confirmed.
2. Strengthen REQ-50006 by seeding records for two tenants and proving each tenant can retrieve only its own row; also test an attempted cross-scope request if supported by the approved contract.
3. Add a tamper mutation assertion for REQ-50004, matching the intended integrity behavior, where that behavior is required by the approved source.
4. Review all 228 test bodies against authoritative requirement statements. A REQ-labelled test can still be a generic technical-pattern test; the name alone is not acceptance traceability.
5. Record test level, fixtures, preconditions, expected and prohibited outcomes, cleanup, and execution evidence only after these are defined and executed.

## 5. Status

- D-019 remains **PENDING**; L3-15 remains **OPEN_DESIGN_GAP**.
- The 228-row intake matrix now records source case labels and wave-file locators; all execution statuses remain NOT RUN and approval statuses NOT APPROVED.
- No source code or test file was modified in this audit. No test was executed. No business acceptance or UAT authorization was created.
- Business UAT remains **HOLD — NOT AUTHORIZED**.

## 6. Evidence references

- `eper/tests/README.md` — test-generation and execution-evidence disclaimer.
- `eper/tests/requirement-acceptance-wave-01.test.mjs` — detailed six-case sample.
- `eper/tests/requirement-acceptance-wave-38.test.mjs` — later six-case sample.
- `eper/packages/capabilities/services.ts` — authorization service API and execution behavior.
- `D-019-228-REQUIREMENT-ORACLE-INTAKE-MATRIX.csv` — all 228 source case labels.

## 7. Follow-on source review — Waves 02–37

Follow-on static source reviews were recorded in:
- `D-019-WAVE-02-30-PATTERN-AND-ORACLE-GAP-REVIEW.md` — Waves 02–30, 174 declarations.
- `D-019-WAVE-31-37-SOURCE-REVIEW.md` — Waves 31–37, 42 declarations.

The Wave 31–37 review confirms the recurring XX02 setup issue (policy objects are supplied in the payload without `addPolicy` registration), absence of audit tamper assertions, absence of exception idempotency replay assertions, and weak reporting tenant-isolation oracles without a seeded second-tenant record. These are source observations, not test results.

**Coverage of static source review now recorded:** Waves 01–38 are inventoried; detailed samples and recurring-pattern reviews cover Waves 01–38. The 228 declarations remain source inventory only. This does not mean all 228 test bodies have been individually assessed against approved requirement semantics.

**Status unchanged:** D-019 PENDING; L3-15 OPEN_DESIGN_GAP; tests NOT RUN; business UAT HOLD — NOT AUTHORIZED.

## 8. Requirement-level remediation crosswalk — verified 20-Dec-2026

The 228-row intake matrix now includes the explicit `source_test_remediation_reference` column. The crosswalk is based on the repeated source-test pattern and the wave-to-chapter mapping; it is not a determination that every underlying business requirement necessarily requires the same behavior.

| Remediation | Source pattern | Exact requirement-ID scope | Matrix rows |
|---|---|---|---:|
| D019-R01 | XX02 — authorization policy registration and deny precedence | REQ-46402 through REQ-50002, one sequence-02 ID per Chapter 464–500 | 37 |
| D019-R02 | XX04 — audit tamper verification and seeded two-tenant isolation | REQ-46404 through REQ-50004, one sequence-04 ID per Chapter 464–500 | 37 |
| D019-R03 | XX05 — same-key replay and conflicting-replay oracle | REQ-46405 through REQ-50005, one sequence-05 ID per Chapter 464–500 | 37 |
| D019-R04 | XX06 — seeded reciprocal tenant isolation and approved lineage/freshness oracle | REQ-46406 through REQ-50006, one sequence-06 ID per Chapter 464–500 | 37 |
| **Total** | | | **148** |

**Crosswalk verification:** the committed matrix contains 228 data rows and 44 columns. Exactly 148 rows carry remediation references (37 for each remediation ID); the other 80 rows have a blank reference. The matrix update was fetched back from the documentation branch and its returned blob SHA matched the committed content SHA: `574d4b0e9ae9dc19fd47dcfdf7b6c809161b17fd`. Crosswalk commit: `05f829357b6cb966fd2e66c39f46765826699564`.

**Interpretation and limits:**
- The crosswalk records source-pattern scope only. Requirement applicability, approved semantics, and any owner-approved N/A disposition remain pending per requirement.
- It does not assert that the 148 tests are defective in the same way, that a correction is authorized, or that any test has been corrected or executed.
- Remediation owners remain unassigned; code-change authority remains not authorized; execution remains NOT RUN; approval remains NOT APPROVED.
- The 228-row oracle matrix remains an intake and traceability artifact, not a requirement acceptance sign-off.
- No application or test source was changed as part of this crosswalk, and no tests were run.

**Status remains unchanged:** D-019 PENDING; L3-15 OPEN_DESIGN_GAP; business UAT HOLD — NOT AUTHORIZED.
