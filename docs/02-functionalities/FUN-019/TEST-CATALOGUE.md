# FUN-019 — Acceptance and test catalogue

**Status:** Proposed tests; NOT RUN in this documentation task. Historical baseline 60% — automated smoke passed; business acceptance pending (27-Nov-2026), not remeasured.

| ID | Area | Scenario | Evidence required | Status |
|---|---|---|---|---|
| REG-01 | Registry | Exactly 228 unique bindings across 38 chapters | Registry count/uniqueness test | Not run |
| REG-02 | Registry | Each chapter has exactly six entries, sequence 1–6 | Registry invariant test | Not run |
| REG-03 | Traceability | Each binding has valid BRD/SRS and data/API/event contract metadata | Contract validation report | Not run |
| ROUTE-01 | Router | Each pattern routes to its matching service | Router unit test | Not run |
| ROUTE-02 | Router | Unknown pattern or missing service fails closed | Negative test | Not run |
| ROUTE-03 | Service | Pattern/capability mismatch rejected | Unit test | Not run |
| ROUTE-04 | Service | Unsupported operation and generic payload passthrough rejected | Unit test | Not run |
| CTX-01 | Context | Missing/malformed tenant, principal or correlation context rejected | Unit/API test | Not run |
| CTX-02 | Context | Caller-supplied tenant cannot override trusted context | Security test | Not run |
| CTX-03 | Context | Authorization request principal must match authenticated principal | Security test | Not run |
| XX01-01 | Records | Tenant-scoped create/get/update/delete | Unit and PostgreSQL integration tests | Not run |
| XX01-02 | Records | Stale expected version rejected; no lost update | Concurrency integration test | Not run |
| XX01-03 | Records | PostgreSQL mutation, audit and outbox commit/rollback atomically | DB integration test | Not run |
| XX02-01 | Authorization | Add policy, evaluate decision and tenant-scoped snapshot | Unit/DB test | Not run |
| XX02-02 | Authorization | Cross-tenant policy read/write denied | Security integration test | Not run |
| XX03-01 | Validation | Rule engine returns deterministic valid/invalid outcome | Unit test | Not run |
| XX03-02 | Validation | Rule configuration lifecycle and concurrency reviewed | Unit/contract test | Not run |
| XX04-01 | Audit | Append/get/list-by-requirement remain tenant-scoped | Unit/DB test | Not run |
| XX04-02 | Audit | Integrity hash verifies and tampering is detected | Integrity test | Not run |
| XX05-01 | Exceptions | Create/get/transition obey legal state transitions | State-machine test | Not run |
| XX05-02 | Exceptions | Duplicate idempotency key does not create duplicate exception | DB integration test | Not run |
| XX05-03 | Exceptions | Version conflict and lifecycle audit behavior are correct | Concurrency/DB test | Not run |
| XX06-01 | Reporting | Publish/query are tenant-scoped | Unit/DB test | Not run |
| XX06-02 | Reporting | Source requirement lineage is preserved and validated | Contract test | Not run |
| PERS-01 | Persistence | Memory remains default; no implicit DB provisioning | Factory/config test | Not run |
| PERS-02 | Persistence | JSON-file mode requires explicit data directory and remains single-process | Factory/operations test | Not run |
| PERS-03 | Persistence | PostgreSQL mode requires explicit pool and reviewed migrations | Factory/DB test | Not run |
| PERS-04 | Persistence | XX03 remains in-process and is not misrepresented as PostgreSQL durable | Architecture/config test | Not run |
| SMK-01 | Smoke | All 228 bindings exercise representative operations through six services | Exact-head smoke output | Historical only; not rerun |
| LIVE-01 | Integration | PostgreSQL live tests pass against isolated disposable DB | DB identity, migration ledger, exact-head output | Pending |
| OPS-01 | Operations | Local dev:verify guard rejects non-loopback/non-test DB | Script test/run evidence | Not run |
| OPS-02 | Operations | Migration repeatability and schema readiness are verified | Migration ledger/run output | Pending |
| UX-01 | UX | Desktop/tablet/mobile states reviewed and accessible | Design review evidence | Pending |
| BIZ-01 | Business | All six capability semantics and requirement mappings accepted | Named business acceptance record | Pending |

## Evidence capture

For executed tests retain exact commit SHA, command, environment/database identity (never credentials), timestamp, result, test identifier and sanitized output. A skipped test is not a pass. The 27-Nov-2026 historical smoke status is not a current-head test result.
