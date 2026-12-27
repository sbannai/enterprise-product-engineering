# FUN-010 Asset and Evidence Status

**Historical baseline:** 30% — Partial / draft PR (27-Nov-2026 inventory; retained, not remeasured).

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | Browser verification and webhook capture paths, invariants and failure modes |
| UX/UI specification | Included | Role journeys, UI-01–UI-08, exception and responsive behavior |
| Editable Mermaid workflow | Included | Verification and webhook paths converge on durable capture |
| Architecture infographic SVG | Included | Provider verification, trusted snapshot, PostgreSQL capture and receipt |
| Desktop wireframe SVG | Included | Concept only |
| Tablet wireframe SVG | Included | Concept only |
| Mobile wireframe SVG | Included | Concept only |
| Detailed UI-01–UI-08 screen designs | Pending | No complete screen-level UI established |
| Native editable design source | Pending | Not included |
| PDF design exports | Pending | Not generated |
| High-resolution PNG exports | Pending | Not generated |
| Browser HMAC verification | Source exists | Exact-head tests not run here |
| Provider payment retrieval and captured-state validation | Source exists | Mocked provider tests; no live sandbox verification evidenced |
| Tenant-scoped PostgreSQL order lookup | Source exists | Applied schema/live state not verified |
| Verified capture and receipt persistence | Source exists | Exact-head DB test execution pending |
| Raw-body webhook signature and replay protection | Source exists | No live webhook delivery/retry evidence |
| Exactly-once receipt behavior | Source and test coverage exist | Exact-head integration/concurrency tests pending |
| Production guard | Source and test exist | Production returns 503 by design; no deployment test performed |
| Approved Razorpay sandbox verification | Not evidenced | No provider-side end-to-end test run approved/evidenced |
| Applied migration proof | Pending | Migration source is not application evidence |
| Browser/accessibility/security review | Pending | No evidence attached |
| Finance/business acceptance | Pending | Separate explicit approval required |

## Mainline source reviewed

- eper/apps/api/payments.ts
- eper/packages/payments/postgres-payment-store.ts
- eper/packages/payments/transaction-receipt-contract.ts
- eper/packages/payments/migrations/001_payment_transactions.sql
- eper/packages/payments/migrations/002_payment_order_reservation.sql
- eper/tests/payment-gateway.test.mjs
- eper/tests/payment-production-guard.test.mjs
- eper/tests/payment-readiness.test.mjs
- eper/tests/postgres-payment-api-route.test.mjs
- eper/tests/postgres-payment-store.integration.test.mjs

## Evidence boundary

Provider HTTP calls in route tests are mocked; they do not establish a real Razorpay sandbox payment. Production payment routes explicitly return HTTP 503. The source review was read-only; tests were not run and database/migration state was not queried.

## Completion rule

Do not mark FUN-010 complete until approved sandbox verification is evidenced, signature/provider/order/amount/currency checks pass, webhook and browser verification converge idempotently, PostgreSQL capture/receipt invariants pass exact-head tests, production guard remains effective, and detailed responsive UX assets plus finance/business acceptance are recorded.
