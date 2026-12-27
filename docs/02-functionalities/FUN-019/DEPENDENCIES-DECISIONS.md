# FUN-019 — Dependencies, decisions and open questions

**Historical baseline:** 60% — automated smoke passed; business acceptance pending (27-Nov-2026); not remeasured.

## Dependencies

| Dependency | Why it matters | Evidence / status |
|---|---|---|
| Controlled 228-requirement registry | Canonical IDs, chapter/sequence and pattern routing | Mainline registry source present; exact-head invariants not rerun |
| BRD/SRS and contract catalogues | Validate data/API/event requirements | Binding metadata and contract validator source present; owner sign-off pending |
| Trusted identity and tenant context | Prevent cross-tenant and principal spoofing | Service-level checks present; complete endpoint/security proof open |
| Capability service implementations | Execute family-specific domain operations | Six concrete services and PostgreSQL adapters present |
| PostgreSQL migration scripts and schema | Durable storage for five families in PostgreSQL mode | Migration runner exists; target schema/ledger not verified |
| Existing PostgreSQL pool and role | Explicit database connection and least privilege | Required by factory; target config and grants not verified |
| Audit and outbox | Traceability and transactional evidence | Source exists; target DB and atomicity evidence open |
| Build/test/CI pipeline | Exact-head verification | Test source exists; current run evidence pending |
| Operator and business workflows | Review capability outcomes and accept behavior | UI/UX design package drafted; screens and acceptance not approved |

## Decisions captured in this package

1. Preserve the six canonical patterns XX01–XX06 and existing 228 requirement bindings.
2. Router dispatch is pattern-based and services validate pattern/capability/contract alignment.
3. Trusted tenant, principal and correlation context is mandatory for governed operations.
4. Memory remains default; JSON-file is local/single-process; PostgreSQL is explicit opt-in with an existing pool.
5. XX03 BusinessValidation remains in-process even when PostgreSQL service factory is selected.
6. Business acceptance is independent of smoke-test/CI status.
7. No cloud resource provisioning or target database mutation is authorized by this documentation package.
8. Business UAT remains HOLD — NOT AUTHORIZED.

## Open decisions

| ID | Decision | Safe default | Owner |
|---|---|---|---|
| DEC-01 | Are all 228 bindings mapped to approved business outcomes? | Preserve registry; flag unresolved mappings, do not infer | Business/requirements owner |
| DEC-02 | What is the approved contract versioning/compatibility policy? | Reject incompatible contract changes until versioned | Architecture owner |
| DEC-03 | What operations are permitted per principal and tenant? | Deny by default; require approved policy | Security owner |
| DEC-04 | What is the accepted PostgreSQL deployment/persistence profile? | No activation until DB, roles, migrations and connection budget evidenced | Engineering/DB owner |
| DEC-05 | Is durable persistence required for XX03 rule definitions/results? | Keep in-process behavior explicit; do not claim persistence | Product/architecture |
| DEC-06 | What audit retention and integrity verification cadence apply? | Follow approved enterprise policy; no invented retention periods | Compliance/security |
| DEC-07 | What telemetry/SLIs are required per capability family? | Define before production acceptance | Operations owner |
| DEC-08 | What UI surfaces are required versus API-only? | Proposed wireframes remain conceptual pending design review | Product/design |
| DEC-09 | Who signs off business acceptance for each of the six families? | Named owner and evidence required per family | Business owner |
| DEC-10 | What constitutes the release and UAT evidence bundle? | Separate registry, tests, DB, security, UX, operations and business gates | Release owner |

No unresolved decision is silently assumed approved.
