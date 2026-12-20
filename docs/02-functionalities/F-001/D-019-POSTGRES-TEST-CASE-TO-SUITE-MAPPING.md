# D-019 — PostgreSQL Test-Case-to-Suite Mapping

**Review date:** 20-Dec-2026  
**Branch:** `docs/eper-functionalities-46`  
**Related specification:** `D-019-POSTGRES-INTEGRATION-TEST-GAP-SPECIFICATION.md`  
**Related register:** `D-019-TEST-REMEDIATION-REGISTER.csv`  
**Test implementation branch:** `test/d019-postgres-cases-01-07`  
**Test implementation commit:** `b73ca103821d22a839419d42ba4578c999af6a62`

## 1. Purpose and review boundary

The subsequent static source-level reconciliation is recorded in `D-019-POSTGRES-TEST-CASE-SOURCE-LEVEL-AUDIT.md`. That audit refines the case-by-case implementation boundary, including the exact exception fingerprint fields and the distinction between direct audit-store verification and service/API verification.

This mapping reconciles the ten proposed PG-D019 cases against the existing PostgreSQL live integration test and the reviewed policy test. It prevents duplicate test work and distinguishes existing source coverage from actual execution evidence.

This mapping now records a separately authorized test-source implementation. The test implementation changes only `eper/tests/postgres-capability-live.integration.test.mjs`; no application code or migrations were changed. The implementation has been fetched back and content-verified at commit `b73ca103821d22a839419d42ba4578c999af6a62`. Tests have **not** been executed by this review, and no requirement-level acceptance contract has been approved. PR #538 is open/draft; corrected-SHA CI was queued or in progress at the latest check.

## 2. Mapping summary

| Proposed case | Existing suite evidence | Classification | Next action |
|---|---|---|---|
| PG-D019-01 — PostgreSQL explicit DENY precedence | Added to live PostgreSQL suite on `test/d019-postgres-cases-01-07`: ALLOW-only, matching ALLOW+DENY, and no-match default DENY. | IMPLEMENTED IN TEST SOURCE — NOT RUN | Review diff and execute only after separate execution authorization; owner confirmation remains required for requirement acceptance. |
| PG-D019-02 — PostgreSQL tenant scope/default deny | Added tenant A allow / tenant B default-deny decision and reciprocal policy snapshot assertions; tenant-A snapshot assertion filters to its own principal/action/resource fixture. | IMPLEMENTED IN TEST SOURCE — NOT RUN | Review diff and execute only after separate execution authorization; owner confirmation remains required. |
| PG-D019-03 — audit local-copy tamper detection | Added direct verifier assertions for modified payload and malformed hash; existing valid round-trip remains. | IMPLEMENTED IN TEST SOURCE — NOT RUN; API boundary OPEN | Review and execute under authorization; separately obtain owner/contract decision on service/read verification boundary. |
| PG-D019-04 — audit append-only regression | Existing live suite attempts UPDATE and DELETE using application role and verifies the evidence remains/hash round-trips. | COVERED IN SOURCE — execution evidence still required | Retain existing test; capture exact-SHA run evidence and confirm expected SQLSTATE assertions remain intact. |
| PG-D019-05 — conflicting idempotency replay | Added same-tenant/key changed-message replay; asserts conflict, original exception preserved, and one audit/outbox effect. | IMPLEMENTED IN TEST SOURCE — NOT RUN | Review and execute under authorization; requirement applicability and business definition of same request remain owner-confirmation dependencies. |
| PG-D019-06 — cross-tenant idempotency-key independence | Added concurrent creation using the same key string in two tenants, with tenant-specific records and reads. | IMPLEMENTED IN TEST SOURCE — NOT RUN | Review and execute under authorization; owner confirmation remains required for requirement acceptance. |
| PG-D019-07 — reciprocal reporting tenant isolation | Added same report/publication identifiers for two tenants and asserts each query returns only its tenant's marker. | IMPLEMENTED IN TEST SOURCE — NOT RUN | Review and execute under authorization; report access semantics remain subject to owner confirmation. |
| PG-D019-08 — duplicate source IDs | No reporting live test found; store validation does not enforce uniqueness. | CHARACTERIZATION / OWNER DECISION | First record current behavior. Do not assert rejection until reporting owner approves uniqueness semantics. |
| PG-D019-09 — invalid generatedAt | No reporting live test found; schema requires non-null timestamptz, while application validation does not explicitly validate timestamp format. | CHARACTERIZATION / CONTRACT MAPPING | Characterize transaction outcome and error class. Stable API error expectation requires approved contract. |
| PG-D019-10 — lineage/freshness | No source-resolution or freshness oracle found in reviewed implementation/spec evidence. | BLOCKED — OWNER DECISION | Do not create pass/fail assertions until source identity, resolution, freshness and stale-data policy are approved. |

## 3. Existing suite coverage — precise interpretation

### 3.1 PostgreSQL live integration suite

File: `eper/tests/postgres-capability-live.integration.test.mjs`

The reviewed source contains:
- tenant/RLS coverage using a non-owner, non-superuser role without BYPASSRLS;
- audit hash round-trip verification;
- audit UPDATE/DELETE rejection coverage;
- concurrent identical exception creation with one exception, one audit row and one outbox event;
- rollback assertions for failure paths involving audit/outbox and transaction behavior.

The source file is gated by `DATABASE_URL` and `EPER_CAPABILITY_LIVE_TESTS=1`. Its presence is not evidence of a successful run. No execution result is asserted by this mapping.

### 3.2 Authorization policy test

File: `eper/tests/persistent-authorization-policy.test.mjs`

This test covers the JSON-file policy persistence path, including tenant scope and explicit DENY precedence. It is not evidence for `PostgresAuthorizationPolicyStore` behavior and must not be counted as PG-D019-01 or PG-D019-02 closure.

### 3.3 Source implementation context

- `PostgresAuthorizationPolicyStore` supports policy registration and decision evaluation; the PostgreSQL live test does not currently exercise that store.
- `PostgresAuditEvidenceStore.verify()` exists. The live suite's valid round-trip check does not prove tamper-negative behavior.
- Exception idempotency is tenant-scoped in the database schema and the live suite exercises concurrent identical replay, but not conflicting replay or cross-tenant same-key reuse.
- Reporting storage has tenant/report query scoping and schema constraints, but no reporting PostgreSQL integration test was found in the reviewed inventory.

## 4. Recommended implementation order

1. **Reuse and preserve:** PG-D019-04. Do not duplicate existing append-only assertions; ensure they remain in the canonical live suite.
2. **Low-contract-risk test additions:** PG-D019-01, PG-D019-02, PG-D019-03 store-level tamper test, PG-D019-05, PG-D019-06 and PG-D019-07.
3. **Characterization before acceptance:** PG-D019-08 and PG-D019-09. Capture observed behavior without silently defining business semantics.
4. **Wait for owner decision:** PG-D019-10 and the service/read verification question in PG-D019-03.

Test-source implementation was explicitly authorized and committed on `test/d019-postgres-cases-01-07` (commit `b73ca103821d22a839419d42ba4578c999af6a62`). PG-D019-04 was reused without duplication. PG-D019-08/09 remain characterization-only and PG-D019-10 remains blocked. The exact corrected SHA was subsequently exercised by automated GitHub Actions CI run `50648829227`: the live PostgreSQL capability suite reported 13 passed, 0 failed, 0 skipped, including passing PG-D019-01/02/03/05/06/07 subtests. This is CI execution evidence only; it does not constitute owner acceptance or authorize additional/manual execution. Do not provision chargeable resources.

## 5. Closure controls

- A case is not complete merely because a corresponding test source exists.
- Execution evidence must identify the exact tested commit SHA, database/migration state, runtime, command, result, retained output and cleanup.
- Characterization results are not acceptance results.
- Business semantics, expected API error contracts, lineage and freshness remain subject to named owner approval.
- D-019 remains **PENDING** and L3-15 remains **OPEN_DESIGN_GAP** until the requirement-level oracle, implementation, execution evidence and approvals are complete.
- Business UAT remains **HOLD — NOT AUTHORIZED**.

## 6. Review conclusion

Of the ten proposed cases:
- **1** is already represented in the live suite (PG-D019-04), subject to execution evidence;
- **3** are partial extensions of existing coverage (PG-D019-03, PG-D019-05, and the valid-round-trip portion adjacent to PG-D019-04);
- **4** are new integration-test coverage candidates (PG-D019-01, PG-D019-02, PG-D019-06, PG-D019-07);
- **2** require characterization and/or an approved contract decision before pass/fail acceptance (PG-D019-08, PG-D019-09); and
- **1** is blocked pending owner decision (PG-D019-10).

Counts overlap only in the sense that PG-D019-03 and PG-D019-05 extend existing implementation/test paths; the ten case rows above are the authoritative classification. No tests were run for this review.

## 7. Crosswalk to the four D-019 remediation records

The 148 requirement-level source-pattern references in the intake matrix are consolidated into the ten PostgreSQL test-design cases below. This is a test-design mapping, not a one-to-one assertion that every listed requirement requires every case. Applicability and exact acceptance semantics remain requirement-owner decisions.

| Remediation | Pattern | PostgreSQL cases | Proposed coverage relationship | Owner-decision dependency |
|---|---|---|---|---|
| D019-R01 | XX02 authorization | PG-D019-01, PG-D019-02 | Explicit DENY precedence/ALLOW positive control; tenant scope and default deny | Requirement-specific authorization semantics and tenant/role scope still require owner confirmation. No PostgreSQL authorization live test was found. |
| D019-R02 | XX04 audit evidence | PG-D019-03, PG-D019-04 | Store-level local-copy tamper-negative test; reuse existing append-only UPDATE/DELETE source assertions | D019-DEC-01 blocks service/API read-verification acceptance only. Direct store-level verifier test design can proceed without deciding the service boundary. |
| D019-R03 | XX05 exception handling | PG-D019-05, PG-D019-06 | Changed-fingerprint replay rejection; same key independently usable by two tenants | Exact idempotency applicability and conflict behavior require requirement-owner confirmation. No D019 PostgreSQL owner decision currently records the exception contract. |
| D019-R04 | XX06 governed reporting | PG-D019-07, PG-D019-08, PG-D019-09, PG-D019-10 | Reciprocal tenant isolation; duplicate source-ID characterization; invalid generatedAt characterization; lineage/freshness | D019-DEC-02, DEC-03 and DEC-04 block acceptance semantics for uniqueness, timestamp/API errors, and lineage/freshness respectively. |

### 7.1 Reuse, additions and blocked acceptance

- **Reuse, do not duplicate:** PG-D019-04. The live integration source already contains append-only UPDATE/DELETE assertions. Preserve them and obtain exact-SHA execution evidence when execution is separately authorized.
- **Implemented in test source, not run:** PG-D019-01, PG-D019-02, PG-D019-03, PG-D019-05, PG-D019-06 and PG-D019-07, in commit `b73ca103821d22a839419d42ba4578c999af6a62` on `test/d019-postgres-cases-01-07`.
- **Existing coverage reused:** PG-D019-04; no duplicate assertions added.
- **Characterization only:** PG-D019-08 and PG-D019-09. Record observed behavior without converting it into a normative pass/fail rule before the relevant owner decisions.
- **Blocked pending owner policy:** PG-D019-10. Do not define lineage or freshness acceptance thresholds from implementation behavior.
- **Separate contract boundary:** D019-DEC-01 affects service/API verification behavior; it does not erase the direct store-level tamper-verification test opportunity.

### 7.2 Cross-artifact reconciliation result

All four remediation records now have explicit PostgreSQL case references and decision dependencies in this mapping. The case references are grouped by technical pattern; the 37 requirement IDs per remediation remain individually listed in the remediation register and cross-referenced from the 228-row intake matrix.

This reconciliation does not close any remediation. Owners remain unassigned; no application source or migration changed. Test source for six cases is committed but unexecuted; approvals remain NOT APPROVED. The test implementation branch is separate from the documentation branch and has not been merged into `main`.
