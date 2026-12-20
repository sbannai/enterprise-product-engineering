# D-019 — PostgreSQL Test-Case Source-Level Audit

**Audit date:** 20-Dec-2026  
**Reviewed implementation ref:** `main`  
**Documentation branch:** `docs/eper-functionalities-46`  
**Result:** **STATIC SOURCE RECONCILIATION COMPLETE — NO TESTS EXECUTED**

## 1. Purpose and boundaries

This audit checks each proposed PG-D019-01 through PG-D019-10 test case against the current source implementation and existing test source. It distinguishes:
- behavior directly visible in implementation;
- behavior already asserted in an existing test source;
- a missing test assertion that can be specified from the current code contract;
- behavior that requires an owner-approved contract before an acceptance assertion can be written.

This is a read-only static review. No application/test source, migration, database or environment was changed. No test was run. Source presence is not evidence of runtime success.

## 2. Exact source baseline reviewed

| Source | Ref | Blob SHA | Relevant scope |
|---|---|---|---|
| `eper/packages/capabilities/postgres-stores.ts` | `main` | `df7c7b515a59df38db6f0583f2a6c77af35f776c` | Authorization, audit, exception and governed-report stores |
| `eper/packages/capabilities/migrations/001_capability_persistence.sql` | `main` | `064285e90457443d2386ba42c865fe5c2b72a8a7` | Table constraints, keys and tenant RLS policy |
| `eper/packages/capabilities/migrations/002_rls_force_audit_append_only.sql` | `main` | `00ddb5cf04c5dd541fc15532cfdb3132e765e20d` | FORCE RLS and audit UPDATE/DELETE trigger |
| `eper/tests/postgres-capability-live.integration.test.mjs` | `main` | `9c4b9ab4e4de5fa08620406b014f730622df7d37` | Existing live PostgreSQL integration test source |
| `eper/tests/persistent-authorization-policy.test.mjs` | `main` | `a45f6153ede014644ac209815dc390b2c8baa724` | JSON-file authorization test; not PostgreSQL evidence |

The live PostgreSQL test is gated by `DATABASE_URL` and `EPER_CAPABILITY_LIVE_TESTS=1`. The source-level audit did not set either variable or execute the test.

## 3. Case-by-case findings

| Case | Source-supported behavior | Existing test-source coverage | Static disposition |
|---|---|---|---|
| **PG-D019-01 — PostgreSQL explicit DENY precedence** | `PostgresAuthorizationPolicyStore.addPolicy()` inserts tenant-scoped policies. `decide()` selects policies for the current tenant, matches principal/action/resource, returns DENY if any matching DENY exists, otherwise ALLOW if any ALLOW exists, otherwise DENY. | Live PostgreSQL test does not instantiate the policy store. JSON-file policy test is a different adapter. | **TEST GAP — source contract supports assertions.** Add PostgreSQL ALLOW-only, DENY-only, matching ALLOW+DENY and no-match cases after requirement applicability/semantics are confirmed. |
| **PG-D019-02 — PostgreSQL tenant scope/default deny** | Authorization queries are tenant-filtered and table RLS uses `eper.tenant_id`; default result is DENY when no ALLOW matches. | No PostgreSQL policy isolation/default-deny assertions in reviewed live test. Existing live RLS assertion covers authoritative records, not authorization policies. | **TEST GAP — source contract supports a seeded two-tenant policy test.** Verify reciprocal policy visibility and decisions with an authorized non-owner test role. |
| **PG-D019-03 — audit local-copy tamper detection** | `PostgresAuditEvidenceStore.verify(entry)` recomputes the hash and returns false for a modified entry or malformed hash. `get()` and `listByRequirement()` return mapped records without calling verify. | Live test asserts valid hash after append and database round-trip; no altered local-copy negative assertion. | **PARTIAL — direct verifier test is source-supported.** Copy a returned entry, modify a hash-covered field, assert verify returns false. Service/API auto-verification remains a separate owner decision under DEC-01. |
| **PG-D019-04 — audit append-only regression** | Migration 002 installs a BEFORE UPDATE OR DELETE trigger raising `AUDIT_EVIDENCE_APPEND_ONLY` with SQLSTATE `42501`. | Live test already asserts UPDATE and DELETE reject with SQLSTATE 42501 and confirms valid hash round-trip. | **EXISTING TEST SOURCE — REUSE.** Do not duplicate assertions. Execution evidence is still absent. |
| **PG-D019-05 — conflicting idempotency replay** | Exception creation scopes lookup to tenant/key, compares request fingerprint and throws `IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_REQUEST` for changed payload. The existing fingerprint includes id, tenant, requirement, code, message, key, owner and createdAt. | Live test covers concurrent identical requests and singular exception/audit/outbox effects; it does not cover changed-fingerprint replay. | **PARTIAL — source contract supports a negative test.** Assert conflict and that the original exception/audit/outbox state remains unchanged. Applicability and intended conflict semantics still require owner confirmation. |
| **PG-D019-06 — cross-tenant idempotency-key independence** | Migration 001 defines uniqueness on `(tenant_id,idempotency_key)`; store replay lookup is also tenant-scoped. | No explicit same-key-string-across-two-tenants assertion in the live test. | **TEST GAP — schema/store support independent tenant namespaces.** A two-tenant test can assert each tenant creates/reads its own exception. Owner must confirm this is the intended requirement contract before acceptance. |
| **PG-D019-07 — reciprocal reporting tenant isolation** | Report publication and query execute in tenant transactions; query explicitly filters by tenant_id and report_id; RLS adds tenant isolation. | No governed-report PostgreSQL integration test found in reviewed live test. | **TEST GAP — source supports reciprocal isolation assertions.** Seed same report ID in two tenants and assert each tenant only sees its own publication. Owner confirmation of report access semantics remains required. |
| **PG-D019-08 — duplicate source IDs** | Store checks array is non-empty and each member is a non-empty string. It does not deduplicate or reject repeated identifiers. Schema checks array type and non-empty length, not element uniqueness. | No report integration test found. | **CHARACTERIZATION / OWNER DECISION.** Source indicates duplicates are not explicitly rejected by application validation or schema, but no runtime outcome was tested. Do not turn that observation into an approved policy. DEC-02 remains open. |
| **PG-D019-09 — invalid generatedAt** | Store passes `row.generatedAt` to a `$6::timestamptz` parameter. Schema declares `generated_at timestamptz NOT NULL`. No explicit application-level timestamp validation or stable API error mapping is visible in the reviewed store. | No report integration test found. | **CHARACTERIZATION / CONTRACT DECISION.** Malformed or null values may fail at database conversion/constraint boundary; exact runtime error and rollback behavior were not executed or established. DEC-03 remains open. |
| **PG-D019-10 — lineage/freshness** | Report persistence stores source requirement IDs and generatedAt. No source resolution, source version/snapshot, freshness threshold or stale-publication policy is visible in the reviewed store/schema. | No report integration test found. | **BLOCKED — OWNER POLICY REQUIRED.** Do not create pass/fail lineage or freshness assertions until DEC-04 defines measurable rules. |

## 4. Technical details relevant to test design

### 4.1 Authorization

The PostgreSQL store implementation has a deterministic rule: any matching DENY wins; otherwise at least one matching ALLOW is required; no matching ALLOW yields DENY. The policy query is tenant-filtered, and RLS is enabled for authorization_policies. The live test currently does not exercise this store.

Do not treat the implementation's rule as owner approval for every XX02 requirement. Confirm applicability and exact policy semantics per requirement before accepting the test oracle.

### 4.2 Audit integrity

The verifier is a pure check over the returned evidence object. A test that mutates a local copy tests the verifier's negative behavior; it does not demonstrate that the persisted row can be mutated. The database trigger separately blocks UPDATE and DELETE. These are distinct controls and should remain distinct in the test specification.

The facade/read paths do not automatically verify returned entries. DEC-01 is needed for the required service/API boundary and failure behavior, not for the direct verifier's existing source contract.

### 4.3 Exception idempotency

The store's current fingerprint includes more than business payload fields: it includes exception ID, tenant, requirement, code, message, idempotency key, owner and createdAt. Therefore a retry with a different generated exception ID or createdAt can be classified as a conflicting request even if the caller regards the business payload as equivalent. Owner confirmation must specify the intended definition of “same request” before this implementation detail is accepted as the business contract.

The existing concurrency test verifies one successful identical-request path and one set of side effects. It does not prove changed-payload conflict or cross-tenant independence.

### 4.4 Reporting

The report store validates that source IDs are a non-empty array of non-empty strings, then stores them as JSONB. Neither the inspected application validation nor schema enforces uniqueness or verifies that each ID resolves to an authoritative source record.

The timestamp is cast by PostgreSQL during insert. No stable external error contract can be inferred from that alone. Report, audit and outbox writes are within the same tenant transaction, but rollback behavior for malformed timestamps has not been executed in this review.

## 5. Source-supported test design versus acceptance authority

| Category | Cases | Boundary |
|---|---|---|
| Existing assertion to reuse | PG-D019-04 | Keep current append-only and valid-hash assertions; obtain execution evidence only under separate authorization. |
| Direct implementation-contract test candidates | PG-D019-01, PG-D019-02, PG-D019-03, PG-D019-05, PG-D019-06, PG-D019-07 | Source supports testable behavior, but requirement applicability and business acceptance still need owner confirmation. |
| Characterization only | PG-D019-08, PG-D019-09 | No normative rule or stable public error contract may be inferred. |
| Blocked by policy | PG-D019-10 | Await approved lineage/freshness semantics. |

This classification does not authorize test implementation or execution. All code/test work remains subject to separate explicit authorization and normal repository review.

## 6. Corrections and clarifications for the test mapping

The existing test mapping should be read with these qualifications:
1. PG-D019-01/02 are implementable from the current store contract, but not yet approved as requirement-level acceptance rules.
2. PG-D019-03 direct tamper-negative testing is independent of the service/API verification boundary in DEC-01.
3. PG-D019-05's fingerprint includes identity and timestamp fields; test fixtures must distinguish same-request replay from changed business payload and from changed request identity.
4. PG-D019-06 tenant-scoped uniqueness is supported by both schema and store lookup, but an explicit cross-tenant live assertion is absent.
5. PG-D019-08/09 current behavior has not been run; only source-level validation paths are known.
6. PG-D019-10 cannot be converted to executable acceptance tests without owner-approved measurable lineage/freshness rules.

## 7. Governance disposition

- Source baseline reviewed: `main`, exact SHAs listed in Section 2.
- D019-DEC-01 through DEC-04: **OPEN**.
- Requirement applicability: **PENDING OWNER CONFIRMATION**.
- Authorization/idempotency requirement tracker: **74 rows OPEN / NOT_RECEIVED**.
- D-019: **PENDING**.
- L3-15: **OPEN_DESIGN_GAP**.
- Code/test change authority: **NOT AUTHORIZED**.
- Test execution: **NOT RUN**.
- Business UAT: **HOLD — NOT AUTHORIZED**.

No test was run. No source code or migration was changed. This audit does not approve an acceptance contract or authorize implementation.


## 8. Addendum — subsequent test-source implementation review (20-Dec-2026)

The source baseline in Section 2 remains a historical, read-only snapshot of `main` at the exact blob SHAs listed there. It is not an audit of the subsequently changed test branch.

A separate, explicitly authorized test-source implementation was committed on `test/d019-postgres-cases-01-07`. The initial implementation commit was `05265a5778f9eb9fa7bbd82fe72bdcfe6d32034b`. A subsequent static review identified that the PG-D019-02 tenant-A snapshot assertion counted all policies in tenant A, including policies created by PG-D019-01. The assertion was narrowed to the specific principal/action/resource tuple so the case tests only its own fixture.

- Corrected test-source commit: `b73ca103821d22a839419d42ba4578c999af6a62`.
- Changed file: `eper/tests/postgres-capability-live.integration.test.mjs`.
- The corrected file was fetched back from GitHub and content-verified.
- PR: [#538](https://github.com/sbannai/enterprise-product-engineering/pull/538), still open and draft at the time of this addendum.
- The corrected SHA's GitHub Actions workflows subsequently completed successfully. In EPER CI run `50648829227`, job `build-and-test` executed `node --test tests/postgres-capability-live.integration.test.mjs` with `DATABASE_URL` configured and `EPER_CAPABILITY_LIVE_TESTS=1`.
- The live capability suite reported 13 tests passed, 0 failed, 0 skipped. Explicitly passing D-019 subtests were PG-D019-01, PG-D019-02, PG-D019-03, PG-D019-05, PG-D019-06 and PG-D019-07. Existing append-only/tenant-RLS and rollback assertions also passed in that suite.
- This is automated CI execution evidence for the exact corrected SHA, not a local test run, owner acceptance, or authorization to conduct additional/manual test execution. The run's job log and summary are the retained evidence references; CI run URL: https://github.com/sbannai/enterprise-product-engineering/actions/runs/50648829227.
- The PR diff was statically reviewed against the current `main` store and migration source: it changes only the live integration test file; the fixture-scoped PG-D019-02 assertion matches the store's tenant-scoped snapshot contract; the PG-D019-05/06 cases align with the tenant-plus-idempotency-key uniqueness contract; and PG-D019-07 aligns with the tenant/report/publication key and tenant-filtered query. No application or migration changes are present. This is a technical review note, not an independent reviewer approval or business acceptance.
- PR #538 remains open and draft; no review submission, merge, application code, migration, database or cloud-resource change was made.

This addendum records the test-source correction, exact-SHA automated CI evidence and a static diff review. It does not amend the original source-baseline findings, approve requirement-level semantics, close D-019, or change Business UAT status.