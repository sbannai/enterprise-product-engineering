# D-019 — Test Remediation vs Capability Implementation Reconciliation

**Review date:** 20-Dec-2026  
**Branch reviewed:** `docs/eper-functionalities-46`  
**Scope:** Capability service facade plus in-memory and JSON-file implementations for authorization, audit evidence, exception handling and governed reporting. PostgreSQL adapters are not assessed in this pass.  
**Execution:** Static source review only. No tests run and no source code changed.

## 1. Executive result

The four remediation items are not four confirmed application-code defects. The reviewed implementation already contains several of the behaviors that the generated acceptance tests fail to exercise. The current gap is primarily **test setup and oracle coverage**, with a separate **business-contract decision gap** for reporting freshness/lineage semantics.

| Remediation | Implementation evidence | Classification | Conclusion |
|---|---|---|---|
| D019-R01 — authorization deny precedence | `AuthorizationService.addPolicy()` registers policies. `execute()` delegates to the policy store. `InMemoryAuthorizationService.decide()` searches matching DENY before ALLOW and returns reason `EXPLICIT_DENY_POLICY`; no match returns `NO_ALLOW_POLICY`. JSON-file policy store is wired into the service factory. | Test-only setup/oracle gap in inspected files. | Do not change application logic on current evidence. Correct tests to register explicit matching ALLOW and DENY policies and assert explicit reason, then test default deny separately. |
| D019-R02 — audit integrity/tamper | In-memory and JSON-file audit stores compute SHA-256 over canonical evidence material and expose `verify(entry)`. JSON-file reads validate stored hashes and reject invalid persistence data. | Test/API exposure gap; no confirmed hash implementation defect. | Tests can exercise the store contract directly. The `AuditEvidenceService` facade currently exposes append/get/list operations but not a public verify operation. Decide whether verification is intentionally a store-level concern or should be exposed through a governed service operation; do not add a public API without contract approval. |
| D019-R03 — exception idempotency | `InMemoryExceptionStore.create()` scopes idempotency by tenant, fingerprints the request, returns the existing exception for same-key/same-request replay, and throws `IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_REQUEST` for same-key/different-request. JSON-file store rebuilds the in-memory store from persisted exceptions, preserving these semantics. | Test-only oracle gap in reviewed implementation. | Add same-key replay and conflicting replay tests. Separately verify PostgreSQL adapter semantics before claiming parity across persistence modes. |
| D019-R04 — reporting isolation/lineage/freshness | In-memory and JSON-file reporting queries filter by both tenantId and reportId. Publish validates sourceRequirementIds presence/uniqueness and generatedAt parseability. | Isolation is implemented in reviewed adapters; freshness/lineage quality is a contract/design gap. | Seed two tenants and assert reciprocal isolation. Do not describe field validation as lineage correctness or freshness enforcement: no source resolution, staleness threshold or freshness policy is visible in these implementations. Obtain owner decisions before adding such behavior. |

## 2. Exact source evidence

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
| D019-R01 | Register policies with addPolicy; assert explicit deny reason. | No confirmed change. | Verify PostgreSQL policy-store parity. |
| D019-R02 | Test store.verify() after controlled mutation; add reciprocal tenant fixtures. | Not yet. | Decide service-level verify contract and authorized exposure. |
| D019-R03 | Add same-key replay and conflicting replay assertions. | No confirmed change in reviewed in-memory/JSON adapters. | Verify PostgreSQL idempotency and transaction/concurrency semantics. |
| D019-R04 | Seed two tenants and test reciprocal query isolation. | No isolation change indicated in reviewed adapters. | Owner-approved lineage/freshness definitions; verify PostgreSQL adapter. |

## 4. Constraints and status

- This is not a complete persistence-adapter conformance review; PostgreSQL implementation remains out of scope for this pass.
- No BRD/SRS requirement-specific applicability or owner approval is inferred.
- No code or test files were modified.
- No tests were executed.
- D-019 remains **PENDING**; L3-15 remains **OPEN_DESIGN_GAP**.
- Business UAT remains **HOLD — NOT AUTHORIZED**.
