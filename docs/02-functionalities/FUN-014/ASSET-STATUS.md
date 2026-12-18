# FUN-014 Asset and Evidence Status

**Historical baseline:** 25% — Partial — contract / draft PR (27-Nov-2026 inventory; retained, not remeasured).

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | Trusted basket, line, adjustment and total contract |
| UX/UI specification | Included | Role journeys, UI-01–UI-09, responsive and exception states |
| Editable Mermaid workflow | Included | Basket authority → validate → reserve immutable snapshot |
| Architecture infographic SVG | Included | Application authority, contract, order and receipt snapshot |
| Desktop wireframe SVG | Included | Concept only |
| Tablet wireframe SVG | Included | Concept only |
| Mobile wireframe SVG | Included | Concept only |
| Detailed UI-01–UI-09 screen designs | Pending | No complete checkout UI evidenced |
| Native editable design source | Pending | Not included |
| PDF design exports | Pending | Not generated |
| High-resolution PNG exports | Pending | Not generated |
| Shared trusted transaction snapshot contract | Source exists | Mainline contract reviewed |
| Line-item arithmetic validation | Source exists | Quantity × unit price must equal line total |
| Signed adjustment and total reconciliation | Source exists | Shared contract supports concession/discount/tax/shipping/fee/other |
| HTTPS authority adapter | Source exists | Bounded, authenticated, tenant/reference-scoped |
| HTTP adapter concession support | Gap identified | Allowed-kind set omits CONCESSION |
| Application-owned basket/fee authority integration | Not evidenced | No connected approved source established |
| Invoice amount + detailed snapshot consistency | Contract/source exists | End-to-end same-version proof pending |
| Immutable order snapshot | Migration/source exists | Migration 007; applied DB state unverified |
| Immutable receipt snapshot | Migration/source exists | Migration 006; applied DB state unverified |
| Contract unit tests | Test source exists | Not run in this documentation task |
| HTTP authority adapter tests | Test source exists | Not run in this documentation task |
| PostgreSQL snapshot integration tests | Test source exists | Not run in this documentation task |
| Candidate basket→order→receipt reconciliation | Pending | No approved end-to-end evidence |
| Browser/accessibility/finance acceptance | Pending | No evidence attached |

## Mainline source reviewed

- eper/packages/payments/transaction-receipt-contract.ts
- eper/packages/payments/http-transaction-snapshot-source.ts
- eper/packages/payments/invoice-amount-authority.ts
- eper/packages/payments/migrations/006_immutable_receipt_transaction_snapshot.sql
- eper/packages/payments/migrations/007_immutable_order_transaction_snapshot.sql
- eper/apps/api/payments.ts
- eper/tests/transaction-receipt-contract.test.mjs
- eper/tests/http-transaction-snapshot-source.test.mjs
- eper/tests/postgres-payment-store.integration.test.mjs

## Evidence boundary

Mainline contains a robust generic snapshot contract, HTTPS authority adapter and immutable order/receipt snapshot migration sources. No connected application-owned basket/fee authority or complete checkout UI was evidenced. The adapter's allowed adjustment set omits CONCESSION despite the shared contract supporting it. Test source exists but was not executed. Migration presence is not applied-state evidence.

## Completion rule

Do not mark FUN-014 complete until the owning commerce/fee authority is connected and approved, amount and detail snapshots match on tenant/application/reference/source version, adapter supports all shared adjustment kinds including concessions, exact-head unit/adapter/PostgreSQL tests pass, target DB immutability is verified, candidate basket→order→capture→receipt reconciliation is evidenced, and detailed responsive UI plus finance/security/accessibility acceptance is recorded.
