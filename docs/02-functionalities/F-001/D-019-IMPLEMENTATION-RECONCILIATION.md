# D-019 — Test Remediation vs Capability Implementation Reconciliation

**Review date:** 20-Dec-2026  
**Branch reviewed:** `docs/eper-functionalities-46`  
**Scope:** Capability service facade plus in-memory, JSON-file and PostgreSQL implementations for authorization, audit evidence, exception handling and governed reporting.  
**Execution:** Static source review only. No tests run and no source code changed.

## 1. Executive result

The four remediation items are not four confirmed application-code defects. Several behaviors exist across the reviewed persistence implementations, but the PostgreSQL service facade exposes a narrower audit contract and PostgreSQL reporting validation is weaker than the in-memory/JSON-file validation. The remaining work is a mix of **test setup/oracle coverage**, **service-contract exposure**, **concurrency proof**, and **business-contract decisions** for reporting lineage/freshness.

| Remediation | Implementation evidence | Classification | Conclusion |
|---|---|---|---|
| D019-R01 — authorization deny precedence | `AuthorizationService.addPolicy()` registers policies. `execute()` delegates to the policy store. `InMemoryAuthorizationService.decide()` searches matching DENY before ALLOW and returns reason `EXPLICIT_DENY_POLICY`; no match returns `NO_ALLOW_POLICY`. JSON-file policy store is wired into the service factory. | Test setup/oracle gap; PostgreSQL parity is present in source. | PostgreSQL store registers policies and checks matching DENY before ALLOW. Service operation is `addPolicy` then `decide`; test setup must use these operations and assert explicit reason. |
| D019-R02 — audit integrity/tamper | In-memory and JSON-file audit stores compute SHA-256 over canonical evidence material and expose `verify(entry)`. JSON-file reads validate stored hashes and reject invalid persistence data. | PostgreSQL store has `verify(entry)` with canonical hash recomputation, but the PostgreSQL capability facade has no verify operation. `get`/`listByRequirement` return stored hashes without verifying them on read. | Test store-level tamper detection; decide whether read-time verification or service/API exposure is required. Do not expand the public API without contract approval. |
| D019-R03 — exception idempotency | `InMemoryExceptionStore.create()` scopes idempotency by tenant, fingerprints the request, returns the existing exception for same-key/same-request replay, and throws `IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_REQUEST` for same-key/different-request. JSON-file store rebuilds the in-memory store from persisted exceptions, preserving these semantics. | PostgreSQL implements tenant-scoped key lookup, request fingerprint comparison, replay return, conflicting replay rejection, and an `ON CONFLICT` fallback. Source review does not prove concurrent replay behavior under the configured transaction isolation; integration tests are required. | Add same-key replay, conflict and concurrent duplicate tests; preserve transaction evidence. |
| D019-R04 — reporting isolation/lineage/freshness | In-memory and JSON-file reporting queries filter by both tenantId and reportId. Publish validates sourceRequirementIds presence/uniqueness and generatedAt parseability. | PostgreSQL query filters by tenantId and reportId. Publish requires non-empty string source IDs, but unlike the in-memory/JSON-file paths the inspected PostgreSQL code does not enforce uniqueness or explicitly validate generatedAt before persistence. No source resolution or freshness threshold is implemented. | Add reciprocal tenant fixtures; test duplicate source IDs and invalid timestamps; obtain approved lineage/freshness policy before implementing semantics. Obtain owner decisions before adding such behavior. |

## 2. Exact source evidence

### 2.0 PostgreSQL service-facade and persistence review

Reviewed `eper/packages/capabilities/postgres-services.ts` (blob `4f48053845f8af704ee35a2631961e0ea300ee80`) and `eper/packages/capabilities/postgres-stores.ts` (blob `df7c7b515a59df38db6f0583f2a6c77af35f776c`). Static source review only; no PostgreSQL integration tests were executed.

- **XX02 authorization:** facade supports `addPolicy` and `decide` as separate operations. Store queries policies within tenant scope, matches principal/action/resource and computes `DENY` when any matching deny exists, before considering allow. Explicit deny precedence is present in source.
- **XX04 audit:** store computes a version-1 canonical JSON SHA-256 hash and exposes `verify(entry)`. Facade supports append/get/listByRequirement but no verify operation. Read paths return stored hash without calling verify; this is a potential verification/exposure gap, not proof of tampering vulnerability. Decide whether integrity verification is required at read/service boundary.
- **XX05 exceptions:** create scopes lookup by `(tenant_id,idempotency_key)`, fingerprints request fields, returns matching replay, rejects changed fingerprint, and has an `ON CONFLICT` fallback for concurrent insertion. Source review cannot establish race behavior without integration tests. Confirm fingerprint fields and timestamp normalization against the approved idempotency contract.
- **XX06 reporting:** SQL query constrains both tenant_id and report_id. Publish checks that sourceRequirementIds is a non-empty array of non-empty strings, but does not check uniqueness or explicitly parse/validate generatedAt in this adapter. It records supplied source IDs; it does not resolve them to source records or enforce freshness.



### 2.1 Authorization

- `eper/packages/capabilities/services.ts`: `AuthorizationService.addPolicy()` forwards to the policy store; `execute()` reads `payload.request` and calls `this.policyService.decide(request)`. It does not read `payload.policies`.
- `eper/packages/capabilities/authorization.ts`: policy registration validates tenant, principal, action/resource arrays and effect; `decide()` searches matching DENY before ALLOW.
- Consequence: the generated test's ALLOW/DENY objects in the execute payload do not enter the policy store. The resulting DENY is consistent with default deny and does not prove explicit deny precedence. This is a test setup defect, not evidence that the policy engine lacks deny precedence.

### 2.2 Audit evidence

- `eper/packages/capabilities/audit-evidence.ts`: append computes SHA-256 over evidence fields and JSON-normalized payload; `verify()` recomputes the hash and returns false when material has changed.
- `eper/packages/capabilities/json-file-audit-evidence-store.ts`: has equivalent verification and validates every persisted evidence hash during read.
- `eper/packages/capabilities/services.ts`: `AuditEvidenceService` exposes append/get/listByRequirement, but not verify. The exception service exposes lifecycle verification through its own methods.
- Consequence: a test can verify store integrity directly, but the public capability service contract has no verify operation. Decide whether verification belongs in the service/API contract before expanding that facade.

### 2.3 Exception idempotency

- `eper/packages/capabilities/exception-handling.ts`: idempotency keys are tenant-scoped; request fingerprints include identity and creation attributes. Same fingerprint returns the original exception; a changed fingerprint under the same key throws `IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_REQUEST`.
- `eper/packages/capabilities/json-file-exception-store.ts`: persisted exceptions are rehydrated through `InMemoryExceptionStore`, which rebuilds idempotency indexes and fingerprints. State and lifecycle evidence share a JSON document; comments explicitly state this adapter is single-process and does not support concurrent writers or crash-atomic state+audit commits.
- Consequence: generated tests omit available idempotency behavior. PostgreSQL parity and concurrency guarantees remain unverified in this review.

### 2.4 Governed reporting

- `eper/packages/capabilities/governed-reporting.ts`: publish validates tenant/report identifiers, sourceRequirementIds presence and uniqueness, values shape and generatedAt parseability. Query filters by tenantId and reportId before applying value filters.
- `eper/packages/capabilities/json-file-governed-reporting-store.ts`: applies equivalent validations and tenant/report filters.
- Consequence: reciprocal two-tenant tests can prove isolation in these adapters. Neither implementation verifies that sourceRequirementIds resolve to authoritative source records or enforces a freshness threshold. Those are not safely inferable from the field names and need approved business/reporting policy.

## 3. Remediation register disposition

| ID | Test correction | Application change now? | Additional gate |
|---|---|---|---|
| D019-R01 | Register policies with addPolicy; assert explicit deny reason. | No change indicated by source review. | Execute PostgreSQL integration tests with ALLOW-only, DENY-only, conflicting ALLOW+DENY and default-deny cases. |
| D019-R02 | Test store.verify() after controlled mutation; add reciprocal tenant fixtures. | No hash-algorithm change indicated; service/read verification contract remains open. | Decide whether facade exposes verify or reads verify stored evidence; test tamper detection and tenant scope. |
| D019-R03 | Add same-key replay, conflict and concurrent duplicate assertions. | No immediate change indicated by static source review. | PostgreSQL integration tests for concurrent same-key requests, cross-tenant same-key requests and conflicting fingerprints. |
| D019-R04 | Seed two tenants; test reciprocal isolation, duplicate source IDs and invalid timestamps. | PostgreSQL validation parity gap: uniqueness and explicit timestamp validation absent in inspected code. No lineage/freshness implementation justified yet. | Confirm approved reporting contract; integration tests; owner decision on source resolution and staleness threshold. |

## 4. PostgreSQL schema and integration-test coverage review

Reviewed migrations `001_capability_persistence.sql` (blob `064285e90457443d2386ba42c865fe5c2b72a8a7`), `002_rls_force_audit_append_only.sql` (blob `00ddb5cf04c5dd541fc15532cfdb3132e765e20d`) and `003_agent_workflows.sql` (blob `ec818d5512a4d9bb252aa080bbf7b8de5f4d8755`). Reviewed `eper/tests/postgres-capability-live.integration.test.mjs` (blob `9c4b9ab4e4de5fa08620406b014f730622df7d37`) and `persistent-authorization-policy.test.mjs` (blob `a45f6153ede014644ac209815dc390b2c8baa724`). Static inspection only; no tests were executed in this review.

### Schema controls

- Migration 001 defines tenant-leading primary/unique keys for authoritative records, policies, audit evidence, exceptions and reports. Exception idempotency is uniquely constrained by `(tenant_id, idempotency_key)`.
- Migration 001 enables tenant RLS on these tables using `current_setting('eper.tenant_id', true)` for both USING and WITH CHECK.
- Migration 002 forces RLS and installs a trigger rejecting audit UPDATE/DELETE with SQLSTATE `42501`.
- `source_requirement_ids` is constrained to a non-empty JSON array, but the database does not enforce element type, non-empty strings, uniqueness, referential existence or freshness. `generated_at` is NOT NULL / timestamptz at storage level, but the application path does not explicitly validate the input before insertion.

### Test coverage found

| Area | Existing source-level coverage | Gap remaining |
|---|---|---|
| R01 authorization | `persistent-authorization-policy.test.mjs` covers JSON-file explicit DENY precedence and tenant scope. | No PostgreSQL live test for addPolicy/decide, conflicting ALLOW+DENY, or tenant policy isolation. |
| R02 audit | `postgres-capability-live.integration.test.mjs` checks hash verification after timestamp/JSONB round-trip and database rejection of UPDATE/DELETE. | No controlled payload-tamper test proving `verify()` returns false for altered evidence; no facade/read verification test. Database append-only control prevents ordinary UPDATE/DELETE but does not itself prove hash verification on reads. |
| R03 exceptions | Live test launches two concurrent identical creates and asserts one exception, one audit row and one outbox row. | No same-key/different-request conflict test and no explicit cross-tenant reuse test. |
| R04 reporting | Migration and store source show tenant/report predicates and source ID array persistence. | No PostgreSQL reporting integration test found in reviewed test inventory; no reciprocal tenant fixtures, duplicate source-ID test, invalid timestamp test or approved lineage/freshness oracle. |

The live integration test is gated by `DATABASE_URL` and `EPER_CAPABILITY_LIVE_TESTS=1`. Its presence is not execution evidence for this review. The test role is deliberately non-owner and `NOBYPASSRLS`, which is appropriate for its RLS assertions. Its cleanup uses admin deletes after the app pool closes; this is test-only cleanup behavior.

## 5. Constraints and status

- PostgreSQL schema and integration-test review is static inspection only; the existing live integration test was not executed here.
- No BRD/SRS requirement-specific applicability or owner approval is inferred.
- No code or test files were modified.
- No tests were executed; existing test source is not represented as a passing run.
- D-019 remains **PENDING**; L3-15 remains **OPEN_DESIGN_GAP**.
- Business UAT remains **HOLD — NOT AUTHORIZED**.

## 6. Owner-decision governance linkage — 20-Dec-2026

The four unresolved contract questions are now tracked in `D-019-POSTGRES-OWNER-DECISION-REGISTER.md` and indexed in `ARCHITECTURE-DECISIONS-TECHNICAL-GOVERNANCE-REGISTER.md` as DEC-11 through DEC-14.

| D-019 decision | Question | Current disposition |
|---|---|---|
| D019-DEC-01 | Audit verification boundary | Direct store tamper verification can be tested; service/API read verification remains an owner decision. |
| D019-DEC-02 | Duplicate source requirement IDs | Characterize current behavior only; uniqueness/normalization is not approved. |
| D019-DEC-03 | generatedAt validation and error contract | Characterize persistence and rollback only; public API semantics are not approved. |
| D019-DEC-04 | Reporting lineage and freshness | Blocked pending an approved source/lineage/freshness policy. |

No accountable owner or selected option is recorded. The governance register is an index and does not supersede the detailed decision worksheet. These entries do not authorize implementation or tests that depend on unapproved business semantics.

**Status remains unchanged:** D-019 **PENDING**; L3-15 **OPEN_DESIGN_GAP**; Business UAT **HOLD — NOT AUTHORIZED**.

