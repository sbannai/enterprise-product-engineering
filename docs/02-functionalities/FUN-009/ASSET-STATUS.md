# FUN-009 Asset and Evidence Status

**Historical baseline:** 30% — Partial / draft PR (27-Nov-2026 inventory; retained, not remeasured).

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | Trusted amount, reservation, provider hand-off, safety and acceptance |
| UX/UI specification | Included | Role journeys, UI-01–UI-08, exception and responsive behavior |
| Editable Mermaid workflow | Included | Trusted invoice → reservation → provider → reconciliation |
| Architecture infographic SVG | Included | Authority, PostgreSQL reservation and Razorpay boundary |
| Desktop wireframe SVG | Included | Concept only |
| Tablet wireframe SVG | Included | Concept only |
| Mobile wireframe SVG | Included | Concept only |
| Detailed UI-01–UI-08 screen designs | Pending | No full screen-level UI established |
| Native editable design source | Pending | Not included |
| PDF design exports | Pending | Not generated |
| High-resolution PNG exports | Pending | Not generated |
| Trusted invoice amount contract | Source exists | Actual authoritative business adapter not established |
| Trusted transaction snapshot contract | Source exists | Actual configured source not verified |
| PostgreSQL reservation/idempotency | Source exists | Applied schema/live state not verified |
| Razorpay gateway route | Source exists | Test source uses mocked fetch; live test-mode order not evidenced |
| Production payment guard | Source and test exist | Production route blocked by design; no deployment test performed here |
| Test credential classification evidence | Pending | No test-mode key ownership/configuration verified |
| Approved live Razorpay test-mode order | Not evidenced | No provider-side test order executed or evidenced |
| Exact-head unit/API tests | Pending | Test sources inspected, not run in this documentation task |
| PostgreSQL concurrency/integration tests | Pending | Test source exists; no database run here |
| Browser/accessibility/security review | Pending | No evidence attached |
| Business/finance acceptance | Pending | Separate explicit approval required |

## Mainline source reviewed

- eper/apps/api/payments.ts
- eper/packages/payments/invoice-amount-authority.ts
- eper/packages/payments/transaction-receipt-contract.ts
- eper/packages/payments/postgres-payment-store.ts
- eper/packages/payments/postgres-payment-runtime.ts
- eper/packages/payments/migrations/001_payment_transactions.sql
- eper/packages/payments/migrations/002_payment_order_reservation.sql
- eper/tests/payment-gateway.test.mjs
- eper/tests/payment-production-guard.test.mjs
- eper/tests/payment-readiness.test.mjs
- eper/tests/postgres-payment-api-route.test.mjs
- eper/tests/postgres-payment-store.integration.test.mjs

## Evidence boundary

Route tests use mocked fetch responses; this is not a real Razorpay sandbox transaction. Production source explicitly blocks payment routes with HTTP 503. Test-mode credential classification and approved provider-side test order are not evidenced. Migration file presence does not prove application. The historical completion percentage is preserved and not remeasured.

## Completion rule

Do not mark FUN-009 complete until trusted invoice/transaction sources and PostgreSQL migrations are verified, idempotency/concurrency and recovery pass exact-head tests, isolated test credentials are approved, an authorized Razorpay test-mode order is evidenced, production guard remains effective, and detailed responsive UX assets and business/finance acceptance are recorded.
