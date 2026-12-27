# FUN-015 Asset and Evidence Status

**Historical baseline:** 30% — Partial — draft PR (27-Nov-2026 inventory; retained, not remeasured).

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | Transactional store, idempotency, atomic capture and readiness |
| UX/UI specification | Included | Role journeys, UI-01–UI-10, exceptions and responsive behavior |
| Editable Mermaid workflow | Included | Reservation, provider lifecycle, capture and receipt |
| Architecture infographic SVG | Included | PostgreSQL tables, transaction boundaries and readiness gates |
| Desktop wireframe SVG | Included | Concept only |
| Tablet wireframe SVG | Included | Concept only |
| Mobile wireframe SVG | Included | Concept only |
| Detailed UI-01–UI-10 designs | Pending | Operational/finance interface not evidenced |
| Native editable design source | Pending | Not included |
| PDF exports | Pending | Not generated |
| High-resolution PNG exports | Pending | Not generated |
| PostgreSQL store implementation | Source exists | Mainline reviewed |
| Eight payment migration files | Source exists | Applied DB state not verified |
| Migration checksum/rerun integration test | Test source exists | DATABASE_URL-gated; not run here |
| Fake-pool unit tests | Test source exists | Not run here; not PostgreSQL evidence |
| Order reservation/idempotency | Source exists | Exact-head DB integration evidence pending |
| Advisory locks and commercial eligibility | Source exists | Runtime/target DB evidence pending |
| Atomic webhook capture and receipt | Source exists | Exact-head PostgreSQL evidence pending |
| Immutable order/receipt snapshots | Migration/source exists | Trigger state in target DB unverified |
| Receipt PDF bytes/digest persistence | Source exists | Candidate DB verification pending |
| Schema/connectivity readiness probes | Source exists | Not executed against target DB here |
| Production 503 guard | Test source exists | Test not run here; no bypass authorized |
| Candidate end-to-end lifecycle | Pending | No approved evidence attached |
| Operational reconciliation/runbook | Pending | Ambiguous remote order resolution/alerts |
| Browser/accessibility/finance/security acceptance | Pending | No review evidence attached |

## Mainline source reviewed

- eper/packages/payments/postgres-payment-store.ts
- eper/packages/payments/migrations/001_payment_transactions.sql
- eper/packages/payments/migrations/002_payment_order_reservation.sql
- eper/packages/payments/migrations/003_receipt_document_bytes.sql
- eper/packages/payments/migrations/004_unique_public_payment_identifiers.sql
- eper/packages/payments/migrations/005_immutable_receipt_records.sql
- eper/packages/payments/migrations/006_immutable_receipt_transaction_snapshot.sql
- eper/packages/payments/migrations/007_immutable_order_transaction_snapshot.sql
- eper/packages/payments/migrations/008_immutable_commercial_acceptance_snapshot.sql
- eper/tests/postgres-payment-store.test.mjs
- eper/tests/postgres-payment-store.integration.test.mjs
- eper/tests/payment-production-guard.test.mjs

## Evidence boundary

Mainline contains a substantial PostgreSQL store, eight migration sources, fake-pool unit tests, DATABASE_URL-gated PostgreSQL integration tests and a production 503 guard. No live DB schema probe, migration ledger, test run or candidate end-to-end evidence was generated in this documentation task. Migration file presence does not prove application to the target DB.

## Completion rule

Do not mark FUN-015 complete until all eight migrations are checksum-verified in the designated candidate DB; schema probe confirms required tables, columns, constraints and enabled triggers; reservation/concurrency/idempotency, ambiguous creation reconciliation, atomic capture/receipt, event replay/conflict and PDF persistence tests pass on exact head against PostgreSQL; readiness authorities and receipt numbering are approved/configured; candidate lifecycle is evidenced; and operations, finance, security, accessibility and business reviews are recorded. Production remains guarded until all gates pass.
