# FUN-019 — Six capability service families

**Historical implementation baseline:** 60% — Automated smoke passed; business acceptance pending (27-Nov-2026 inventory). Retained without remeasurement.  
**Source baseline reviewed:** main commit 4697bf7a4718b1d36c211076b4185c5b590fa273.  
**Scope:** six capability families and their routing across 228 requirements in Chapters 463–500. This is the FUN-series item, distinct from F-019 (Customer workspace UI / upload journey).

## 1. Purpose

Provide six reusable governed service families behind a common execution contract and deterministic requirement-pattern router. Each canonical requirement binding maps a requirement ID to BRD/SRS references, chapter/sequence, pattern, service and data/API/event contracts.

## 2. Canonical requirement traceability

The mainline registry at eper/packages/requirements/registry.ts contains 228 bindings: six patterns across 38 chapters (463–500), six requirements per chapter.
- Requirement range: REQ-46301 through REQ-50006.
- BRD references follow BRD-001-REQ-{requirementId}.
- SRS references range from SRS-FR-2323 through SRS-FR-2550.
- Each chapter has sequence 1–6 mapped respectively to XX01–XX06.
- Every binding carries capability, service, dataContract, apiContract and eventContract.

Preserve the registry as the source of truth. This document does not replace the 228 row-level mappings.

## 3. Six capability families

| Pattern | Capability / service | Source-supported operations | Key invariants |
|---|---|---|---|
| XX01 | Authoritative records / AuthoritativeRecordService | Create, get, update, delete | Tenant scope, optimistic version checks, governed writes, audit and outbox in PostgreSQL mode |
| XX02 | Authorization / AuthorizationService | Add policy, decide, snapshot (PostgreSQL); decide/policy management (memory) | Tenant scope, principal must match trusted context, explicit decision |
| XX03 | Business validation / BusinessValidationService | Validate | Typed rule engine and explicit validation outcome |
| XX04 | Audit evidence / AuditEvidenceService | Append, get, list by requirement | Trusted tenant/principal/correlation, integrity hash, scoped retrieval |
| XX05 | Exception handling / ExceptionHandlingService | Create, get, transition | Tenant scope, versioned transitions in PostgreSQL, idempotency and lifecycle evidence |
| XX06 | Governed reporting / GovernedReportingService | Publish, query | Tenant-scoped rows, source requirement IDs and governed query |

## 4. Routing architecture

- RequirementPattern is the closed union XX01–XX06.
- CapabilityService exposes execute(requirement, input).
- CapabilityServices is a read-only record keyed by pattern.
- executeIntegratedRequirement dispatches to services[requirement.pattern].
- Service implementations validate expected pattern and capability name, then validate requirement contracts.
- Generic payload passthrough is rejected. Unsupported operations fail explicitly.
- Results carry requirement ID, pattern, execution status and data/contract context.

## 5. Execution context

Capability operations use tenant ID, principal ID and correlation ID. Caller-supplied tenant or principal must not override trusted execution context. Tenant mismatch and principal mismatch fail closed. Context and correlation should flow into audit and outbox evidence where applicable.

## 6. Persistence modes — important qualification

The source factory supports:
- Memory (default): in-memory implementations for all six families.
- JSON-file: explicit local/single-process persistence for selected stores; not a production database.
- PostgreSQL: opt-in with persistence="postgres" and an explicitly supplied existing pool. The factory does not provision a database.

The PostgreSQL service factory uses PostgreSQL stores for authoritative records, authorization policies, audit evidence, exceptions and governed reporting. **Business validation (XX03) remains an in-process rule engine**, not a persisted domain-record store. Do not claim all six families are equally PostgreSQL-persistent.

The migration runner eper/scripts/migrate-capabilities.mjs reads ordered SQL files from eper/packages/capabilities/migrations and requires an explicit DATABASE_URL. The migration directory and applied ledger must be inspected in the target database before claiming schema readiness.

## 7. Source inventory reviewed

- eper/packages/requirements/registry.ts — 228 requirement bindings and six-pattern taxonomy.
- eper/packages/capability-router.ts — common router contract and pattern dispatch.
- eper/packages/capabilities/index.ts — service and result contracts.
- eper/packages/capabilities/services.ts — six in-memory services, context validation and persistence factory.
- eper/packages/capabilities/postgres-services.ts — PostgreSQL adapters for five persistent families and in-process validation.
- eper/packages/capabilities/postgres-stores.ts — PostgreSQL persistence, tenant transactions, audit and outbox behavior.
- eper/scripts/migrate-capabilities.mjs — ordered capability migration runner.
- eper/scripts/dev-verify.mjs — local-only verification orchestration, DB host/name guard, migrations and capability live-test enablement.
- eper/tests/capability-services.test.mjs — instantiation, all-228 requirement exercise and negative/context/lifecycle cases.
- eper/package.json — build, test and migration commands.

This is a source review, not a test execution. It does not establish current target DB migration state, exact-head smoke pass, deployment configuration or Business UAT.

## 8. Functional requirements

1. All 228 registry bindings remain present and unique, with valid chapter, sequence, pattern, service and contract metadata.
2. Each requirement routes to exactly one matching service based on canonical pattern.
3. Pattern or capability mismatch is rejected.
4. Declared requirement contracts are validated before execution.
5. A supported operation is required; no generic success/passthrough.
6. Tenant, principal and correlation context are validated and propagated.
7. Tenant-scoped reads/writes cannot leak records across tenants.
8. Authorization decision principal matches authenticated execution principal.
9. Authoritative record updates/deletes enforce optimistic version control.
10. Audit evidence is tenant-scoped, integrity-verifiable and attributed to trusted actor/correlation.
11. Exception transitions preserve state-machine/idempotency behavior and lifecycle evidence.
12. Governed reporting enforces tenant scope and source requirement lineage.
13. PostgreSQL mode requires explicit configuration and an existing pool; default remains memory.
14. JSON-file mode is local/single-process only and requires an explicitly supplied restricted data directory.
15. Migration runner uses the intended explicitly selected DB and preserves migration ledger integrity.
16. Build, unit, contract, smoke and PostgreSQL integration evidence are distinguished; skipped tests are not passes.
17. Business acceptance is recorded independently from automated smoke or CI.

## 9. Security, reliability and operations

- Deny-by-default tenant and principal checks.
- Validate pattern, capability and contracts before domain side effects.
- Parameterized SQL and tenant-scoped transaction boundaries.
- Optimistic concurrency for mutable records/exceptions.
- Couple PostgreSQL domain mutation with relevant audit/outbox writes where implemented.
- Idempotency and stable identity for retryable operations.
- Audit integrity and tenant-scoped retrieval.
- Explicit pool connection budgeting and orderly lifecycle.
- Never treat memory or JSON-file mode as a production durability substitute.
- No chargeable cloud provisioning in this documentation scope.

## 10. Acceptance criteria

- Registry count is 228 and each of 38 chapters has exactly six bindings.
- All six patterns instantiate one concrete service and route deterministically.
- All 228 bindings execute mapped representative operations in the approved test harness.
- Negative tests prove pattern/capability mismatch, missing/malformed context, tenant mismatch and unsupported operations fail closed.
- PostgreSQL mode is separately tested against an isolated disposable test database with reviewed migrations.
- Audit/outbox atomicity, tenant isolation, optimistic concurrency and idempotency are proven by integration tests.
- XX03 non-persistent behavior is explicit in architecture and operational acceptance.
- Runtime configuration, migration ledger and service readiness are evidenced for any target environment.
- Product owners review capability semantics and requirement mapping; business acceptance remains a separate gate.

## 11. Current disposition

Historical baseline remains **60% — Automated smoke passed; business acceptance pending** (27-Nov-2026), not remeasured. Source review confirms the six-family registry/router/service structure and a test source that exercises all 228 bindings in default in-memory mode. Critical qualification: memory is the default; JSON-file is local/single-process; PostgreSQL is opt-in and requires an explicit pool; XX03 remains in-process even under the PostgreSQL factory.

Historical smoke has not been re-run or independently evidenced in this task. Exact-head output, PostgreSQL migration ledger, runtime persistence configuration, full cross-tenant/security proof, operational telemetry and business acceptance remain open. No application code, database, migration, deployment or cloud resource was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.
