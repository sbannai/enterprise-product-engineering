# FUN-015 — Transactional payment persistence

**Series:** FUN-001–FUN-023; distinct from F-015 in the separate F-series.  
**Historical baseline:** **30% — Partial — draft PR** (27-Nov-2026 inventory; retained without remeasurement).  
**Source baseline:** main `4697bf7a4718b1d36c211076b4185c5b590fa273` (17-Dec-2026).

## 1. Purpose

Persist payment orders, idempotency bindings, provider identifiers, webhook event identities, captured payment state, receipts, receipt PDF bytes and trusted commercial/transaction snapshots in PostgreSQL with tenant isolation, transaction boundaries, concurrency controls and database-enforced immutability.

FUN-015 owns the durable transactional persistence layer and its readiness evidence. Related responsibilities:
- FUN-009: trusted order creation and provider order lifecycle.
- FUN-010: verification and capture state.
- FUN-011: webhook authenticity, replay and idempotency.
- FUN-012: public transaction/receipt identifiers.
- FUN-013: receipt PDF storage and download.
- FUN-014: checkout line items and adjustments.
These functions share persistence primitives but retain separate functional acceptance.

## 2. Mainline source audit

Read-only source review at the stated main baseline:

| Source | Evidence observed | Boundary |
|---|---|---|
| `eper/packages/payments/postgres-payment-store.ts` | PostgreSQL store with injected structural Pool/Client interface; connection release in finally blocks | Driver/pool configuration and production deployment wiring are separate readiness requirements |
| Same | `checkConnectivity()` runs `SELECT 1`; `checkSchema()` checks required tables, snapshot/public-ID/PDF columns, enabled immutability triggers and JSON-object constraints | Method source exists; actual target DB response not verified in this documentation task |
| Same | Tenant-scoped order and receipt lookups; separate internal and public transaction identifier lookups | API principal authorization remains the caller's responsibility |
| Same | `reserveOrder()` validates request, locks tenant/invoice and optionally tenant commercial eligibility, binds idempotency key to source version, amount and immutable snapshots | Production readiness still blocked; real DB runtime not exercised here |
| Same | Reservation creates `creating` state with a two-minute lease before remote provider call; retries return in-progress/reconciliation states rather than blindly duplicating remote orders | Operations runbook and provider-side reconciliation evidence pending |
| Same | Definitive gateway rejection can release a reservation for controlled retry; ambiguous timeout is not treated as definitive rejection | Reconciliation operations and alerting evidence not established |
| Same | `completeOrderCreation()` attaches provider order ID to the reserved row and transitions to `created` transactionally | Live provider path not approved/activated |
| Same | `capturePayment()` inserts provider event identity, locks order, checks tenant/amount/currency/snapshot, captures payment and issues receipt in one DB transaction | Webhook authenticity is handled at route layer; end-to-end candidate evidence pending |
| Same | Duplicate event ID + same event type/payload digest is duplicate; changed type/digest is conflict | Operational monitoring and retry queue evidence not established |
| Same | Duplicate capture of same payment returns original receipt; different payment ID or mismatched order is rejected | Exact-head tests not run here |
| Same | PDF persistence stores exact bytes and SHA-256 once; repeat same bytes idempotently; different bytes conflict | Applied DB immutability and real download evidence not established |
| `001_payment_transactions.sql` | Orders, webhook events and receipts; tenant+idempotency uniqueness, provider IDs, receipt uniqueness | Migration source is not proof applied |
| `002_payment_order_reservation.sql` | Adds `creating`, lease, attempt count and last error | Applied schema state unverified |
| `003_receipt_document_bytes.sql` | Receipt PDF BYTEA and digest columns with paired nullability check | Applied schema state unverified |
| `004_unique_public_payment_identifiers.sql` | Public transaction UUID and receipt UUID, separate from internal BIGSERIAL IDs | Applied schema state unverified |
| `005_immutable_receipt_records.sql` | Protects receipt identity and persisted document bytes/digest | Applied trigger state unverified |
| `006_immutable_receipt_transaction_snapshot.sql` | Receipt transaction snapshot JSONB and immutable guard | Applied trigger state unverified |
| `007_immutable_order_transaction_snapshot.sql` | Order transaction snapshot JSONB and immutable trigger | Applied trigger state unverified |
| `008_immutable_commercial_acceptance_snapshot.sql` | Commercial acceptance JSONB on orders/receipts; immutable guard includes both snapshots | Applied schema state unverified |
| `eper/tests/postgres-payment-store.test.mjs` | Fake-pool unit tests cover transactional order insertion, atomic capture/receipt, duplicate event rollback and invalid inputs | Test source exists; not run here; fake pool is not PostgreSQL |
| `eper/tests/postgres-payment-store.integration.test.mjs` | DATABASE_URL-gated tests cover checksummed/re-runnable migrations, snapshot persistence, tamper rejection, changed-version idempotency conflict, DB trigger immutability and commercial eligibility | Tests are conditional on DB_URL; no run/evidence claimed in this task |
| `eper/tests/payment-production-guard.test.mjs` | Production order, webhook, verification and receipt routes return 503 before gateway, store, invoice authority or receipt policy side effects | Test source exists; not run here |

## 3. Persistence model

### 3.1 Payment orders — `eper_payment_orders`

Core fields include:
- Internal BIGSERIAL primary key for relational joins.
- Public transaction UUID for external API references.
- Tenant ID and invoice/transaction reference.
- Tenant-scoped idempotency key.
- Provider and provider order/payment IDs.
- Amount in integer minor units and INR currency.
- Invoice source ID, source version and approval timestamp.
- Status, created/updated timestamps.
- Creation lease, attempt count and last creation error.
- Immutable transaction snapshot JSONB.
- Immutable commercial acceptance snapshot JSONB.

Key constraints include unique tenant+idempotency key, unique provider order/payment IDs, unique public transaction UUID, positive amount, INR currency and allowed status values.

### 3.2 Webhook events — `eper_payment_webhook_events`

- Provider and provider event ID form the primary identity.
- Event type and SHA-256 digest of the signed payload are persisted.
- Received timestamp, processed timestamp and processing error are recorded.
- Duplicate identity with identical type/digest is treated as replay; conflicting type/digest is rejected.

### 3.3 Receipts — `eper_payment_receipts`

- Internal key, tenant, payment order FK, receipt number and public receipt UUID.
- One receipt per payment order and tenant-unique receipt number.
- Immutable transaction and commercial acceptance snapshots.
- PDF BYTEA and SHA-256 digest.
- Issued timestamp and immutable receipt identity.

## 4. Transaction and concurrency rules

1. Validate input before opening DB work.
2. Acquire a PostgreSQL client and begin a transaction.
3. When commercial eligibility is enabled, acquire tenant-wide advisory lock before invoice lock.
4. Acquire tenant/invoice advisory lock to serialize reservations for the same invoice.
5. Recheck accepted customer tariff, application grant, effective dates and published tariff consistency under share locks.
6. Bind idempotency key to tenant, invoice, amount, currency, invoice source/version/approval time, transaction snapshot and commercial acceptance snapshot.
7. Reject changed binding with `idempotency_conflict`.
8. Reject competing active order with `invoice_payment_conflict`; reject captured invoice with `invoice_already_paid`.
9. Create `creating` reservation with lease before making a remote provider request.
10. Treat an expired/ambiguous lease as reconciliation required; never blindly call provider again.
11. Only a definitive provider rejection can release reservation for same-key retry.
12. Attach provider order ID and transition to `created` in a transaction.
13. During capture, deduplicate event and lock order row; validate tenant, amount, currency and snapshot before changing state.
14. Mark captured, insert exactly one receipt, mark event processed and commit atomically.
15. On any failure, roll back and release the client.
16. Persist PDF bytes and digest atomically; identical retries succeed, different bytes conflict.
17. Database triggers protect order/receipt snapshots and issued receipt identity/document bytes.

## 5. Readiness contract

The store exposes:
- Connectivity probe: `SELECT 1`.
- Schema probe: required order/event/receipt tables; transaction snapshot, public ID, commercial snapshot and PDF columns; enabled order/receipt immutability triggers; transaction/commercial snapshot object constraints.

A successful source-level implementation is not a successful environment readiness check. Production requires verified:
- Real PostgreSQL pool and secure connection configuration.
- All eight payment migrations applied with expected checksums.
- Required tables, columns, constraints and enabled triggers present.
- Tenant-scoped authorities wired and trusted.
- Receipt numbering policy approved and connected.
- Transaction snapshot source configured and consistent with invoice amount authority.
- Commercial eligibility source/schema readiness when that enforcement is enabled.
- Provider secrets and webhook configuration controlled through approved secret management.
- Integration tests and candidate end-to-end evidence on the intended database.
- Operational monitoring, reconciliation and incident ownership.

Production guard currently returns HTTP 503 `payment_persistence_not_production_ready` for order creation, webhook capture, verification and receipt download before any provider, store, invoice-source or receipt-policy side effects. This is intentional and must not be bypassed to make a status appear complete.

## 6. Failure handling

| Condition | Required disposition |
|---|---|
| DB unavailable/connectivity failure | Fail closed; no provider side effect |
| Required schema/trigger/constraint missing | Not production ready |
| Invalid amount/currency/tenant/input | Reject before mutation |
| Idempotency key reused with changed binding | Conflict |
| Different active order for same invoice | Conflict |
| Same order currently creating | In-progress |
| Expired creation lease / ambiguous provider result | Reconciliation required; no blind retry |
| Definitive provider rejection | Mark failed and release only under explicit definitive rejection path |
| Duplicate webhook with same digest/type | Idempotent duplicate; no second receipt |
| Same event ID with changed digest/type | Event conflict |
| Capture order/tenant/amount/currency mismatch | Roll back |
| Capture snapshot differs from immutable order snapshot | Roll back |
| Duplicate capture for same provider payment | Return existing receipt |
| Different provider payment ID for captured order | Reject |
| Receipt insertion failure | Roll back capture and event processing |
| PDF retry with same bytes/digest | Idempotent success |
| PDF retry with different bytes | Conflict |
| Snapshot/document mutation after issuance | Database trigger rejects |

## 7. Security and audit controls

- Tenant-scoped lookups are mandatory; callers still must authorize the principal.
- Public UUIDs are distinct from internal BIGSERIAL keys.
- Provider event identity is unique per provider.
- Payload digest binds duplicate detection to signed raw webhook bytes (signature validation occurs before store call).
- Financial values use integer minor units.
- Immutable order-time transaction snapshot preserves what was authorized for payment.
- Commercial acceptance snapshot preserves the exact accepted tariff/version.
- Receipt identity, snapshots and persisted PDF bytes/digest are immutable after issuance.
- All SQL uses parameterized values.
- No client-submitted total is payment authority.
- No secrets or raw bearer tokens belong in logs or UI.

## 8. Proposed acceptance scenarios — NOT RUN

1. Store accepts injected pg-compatible Pool and does not silently create a DB driver.
2. All methods release clients on success and failure.
3. Connectivity probe returns true only when SELECT 1 succeeds.
4. Schema probe rejects missing orders table.
5. Schema probe rejects missing webhook-events table.
6. Schema probe rejects missing receipts table.
7. Schema probe rejects missing public ID, transaction snapshot, commercial snapshot or PDF columns.
8. Schema probe rejects missing/disabled order snapshot trigger.
9. Schema probe rejects missing/disabled receipt immutability trigger.
10. Schema probe rejects missing transaction/commercial snapshot object constraints.
11. All eight migrations apply in order and checksum ledger records exact migration names/digests.
12. Re-running same migrations is a no-op.
13. Modified applied migration checksum is rejected.
14. Order reservation uses transaction boundaries and tenant/invoice advisory locks.
15. Commercial eligibility is checked under tenant-wide lock when enforcement enabled.
16. Inactive customer, inactive/expired tariff assignment or missing application grant is rejected.
17. Changed accepted tariff/version/price/shape is rejected.
18. Same tenant/idempotency key and identical authority returns existing reservation.
19. Same key with changed invoice/amount/source version/approval/snapshot is conflict.
20. Competing active order for same invoice is conflict.
21. Captured invoice cannot be reserved again.
22. Initial reservation is persisted as creating before provider call.
23. Active creation lease returns in-progress without second provider call.
24. Expired ambiguous lease returns reconciliation-required without second provider call.
25. Definitive provider rejection enables controlled same-key retry.
26. Provider order completion transitions creating→created exactly once.
27. Repeated completion with same provider order is idempotent.
28. Conflicting provider order completion is rejected.
29. Webhook event is inserted once per provider/event ID.
30. Same event ID/type/digest is duplicate; different type/digest is conflict.
31. Capture locks order and validates tenant, amount and currency.
32. Capture rejects transaction snapshot mismatch.
33. Capture updates order, creates receipt and marks event processed atomically.
34. Any capture/receipt error rolls back order/event/receipt changes.
35. Duplicate capture with same provider payment returns existing receipt.
36. Different provider payment ID after capture is rejected.
37. Receipt uniqueness prevents more than one receipt per order.
38. Public transaction and receipt UUIDs are unique and distinct from internal IDs.
39. Receipt lookups enforce tenant filter and caller authorization.
40. PDF bytes and SHA-256 are stored atomically.
41. Same PDF bytes retry succeeds; changed bytes conflict.
42. Order transaction/commercial snapshots cannot be modified after reservation.
43. Receipt identity/snapshots/document cannot be modified after issuance.
44. Production guard returns 503 for order, webhook, verify and receipt routes before all side effects.
45. Exact-head unit tests pass.
46. DATABASE_URL integration tests prove migration rerun/checksum and persistence invariants.
47. Target candidate DB schema probe passes and is retained as evidence.
48. Approved candidate checkout→provider→capture→receipt lifecycle is reconciled end to end.
49. Operational ambiguous-order reconciliation, alerting and incident runbook are reviewed.
50. Finance, security and business owners accept the persistence evidence.

## 9. Definition of done

All eight migrations are applied and checksum-verified in the designated candidate database; schema readiness probe confirms tables, columns, constraints and enabled immutability triggers; tenant/idempotency/advisory-lock behavior and transaction rollback are verified; provider event replay/conflict and atomic capture/receipt behavior pass PostgreSQL integration tests; immutable transaction/commercial snapshots and receipt PDF bytes are proven at DB layer; readiness authorities and receipt policy are approved/configured; production guard remains active until every gate is formally evidenced; candidate lifecycle evidence and operations/finance/security acceptance are recorded.

**Disposition:** Historical baseline remains **30% — Partial — draft PR**. Mainline contains a substantial PostgreSQL persistence implementation and eight migration sources, with unit and DATABASE_URL-gated integration test sources. This documentation audit did not execute tests or inspect the live target database. Production routes intentionally remain disabled. Backend source maturity must not be mistaken for production readiness or UAT acceptance.
