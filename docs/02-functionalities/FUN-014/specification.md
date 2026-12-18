# FUN-014 — Checkout basket line items and adjustments

**Series:** FUN-001–FUN-023; distinct from F-014 in the separate F-series.  
**Historical baseline:** **25% — Partial — contract / draft PR** (27-Nov-2026 inventory; retained without remeasurement).  
**Source baseline:** main `4697bf7a4718b1d36c211076b4185c5b590fa273` (17-Dec-2026).

## 1. Purpose and scope

Represent the authoritative checkout basket as a validated transaction snapshot containing stable line identifiers, descriptions, quantities, unit prices, line totals, signed adjustments, payable total, currency, tenant/application ownership and source provenance. The payment and receipt layers consume this immutable snapshot; they must not accept browser-supplied prices or totals as payment authority.

FUN-014 owns the checkout line/adjustment contract and its authoritative-source integration. FUN-009 owns order creation; FUN-010/011 own verification and webhook capture; FUN-012 owns transaction/receipt identifiers; FUN-013 owns PDF delivery. These downstream functions must consume the same trusted snapshot rather than reconstructing basket totals independently.

## 2. Mainline source audit

Read-only review of mainline source at the baseline above:

| Source | Evidence observed | Limitation / open item |
|---|---|---|
| `eper/packages/payments/transaction-receipt-contract.ts` | Defines `TrustedTransactionLineItem`, `TrustedTransactionAdjustment`, `TrustedTransactionSnapshot` and source lookup contract | Contract is generic; it does not implement the application's basket/fee authority |
| `eper/packages/payments/transaction-receipt-contract.ts` | Validates tenant/reference, application ID, payable status, INR, safe integer amount, source ID/version and timezone-qualified approval timestamp | Authority source must still be connected to real approved application data |
| Same | Validates positive integer quantity, non-negative unit price, exact line arithmetic, stable source line ID and descriptions | Does not define product inventory reservation or price-lock lifecycle |
| Same | Supports signed adjustments: discounts/concessions must be negative; adjustment totals and line totals must reconcile exactly to payable amount | Business rules, tax calculation authority and allowed adjustment policy remain application-owned |
| Same | Supports ECOMMERCE requiring line items and GENERAL summary-only transactions | Must preserve correct transaction kind from owning application |
| Same | Returns detached copies of line/adjustment arrays | Does not prove persisted snapshot is wired to production authority |
| `eper/packages/payments/http-transaction-snapshot-source.ts` | HTTPS-only configured authority adapter; bearer auth, tenant/reference query, redirect rejection, timeout and 64 KiB response cap | No evidence that actual application-owned checkout API is deployed/configured and supplying approved records |
| Same | Validates upstream response fields, arithmetic, total, tenant and reference before returning trusted snapshot | **Source discrepancy:** adapter's allowed adjustment kinds omit `CONCESSION`, although the shared contract explicitly supports it. Must be reconciled before claiming end-to-end concession support |
| `eper/packages/payments/invoice-amount-authority.ts` | Separately requires authoritative tenant-scoped invoice amount, INR, payable state and provenance; no client amount fallback | Amount authority and detailed basket authority must agree and be bound to same transaction/version |
| `eper/packages/payments/migrations/007_immutable_order_transaction_snapshot.sql` | Adds JSONB order-time snapshot and immutable update trigger | Migration file is not evidence of application in target DB |
| `eper/packages/payments/migrations/006_immutable_receipt_transaction_snapshot.sql` | Persists immutable transaction snapshot on receipt | Applied schema/trigger state not verified |
| `eper/apps/api/payments.ts` | Payment order and receipt flows consume trusted transaction snapshot; PDF includes line items, adjustments and source provenance | End-to-end real basket/fee authority remains unverified |
| `eper/tests/transaction-receipt-contract.test.mjs` | Covers valid basket arithmetic, general summary-only transaction, tenant/reference mismatch, invalid line items, adjustment sign, total mismatch, provenance and concessions | Test source exists; not run in this documentation task |
| `eper/tests/http-transaction-snapshot-source.test.mjs` | Covers HTTPS/config, tenant-scoped auth, redirects, 404, upstream failures, malformed/oversized payload, arithmetic and tenant/reference mismatch | Test source exists; not run here; includes the concession-kind adapter gap |
| `eper/tests/postgres-payment-store.integration.test.mjs` | Source fixture persists a basket snapshot with line items, discount and tax through reservation/capture path | Test source exists; does not prove live application-owned basket integration; not run here |

## 3. Basket line item contract

Each e-commerce line item contains:

- `sourceLineId`: stable source-system line identifier; not a browser-generated row index.
- `description`: non-empty item description.
- `sku`: optional SKU string.
- `quantity`: positive safe integer.
- `unitPriceMinor`: non-negative safe integer in minor currency units.
- `lineTotalMinor`: must equal quantity × unit price exactly.

Requirements:
1. Use integer minor units; never floating-point rupees for financial arithmetic.
2. Recompute each line total on the trusted server/source.
3. Reject missing/duplicate/invalid source identifiers according to the authoritative source's identity policy; duplicate-ID validation is an explicit acceptance item.
4. Preserve ordering and identity of source lines in the immutable snapshot.
5. Empty e-commerce baskets are invalid.
6. A GENERAL invoice/fee transaction may use summary-only mode with no line items and no adjustments; do not mislabel it as ECOMMERCE.
7. Do not infer inventory reservation, SKU availability, discounts or price lock from the payment contract; those belong to the owning application.

## 4. Adjustment contract

Supported shared-contract adjustment kinds:
- `CONCESSION`
- `DISCOUNT`
- `TAX`
- `SHIPPING`
- `FEE`
- `OTHER`

Each adjustment has a non-empty description and signed integer `amountMinor`. Discounts and concessions must be negative. Tax, shipping and fee signs follow the authoritative business calculation; no sign convention beyond the validated contract should be invented.

Reconciliation:
`sum(lineTotalMinor) + sum(adjustment.amountMinor) = amountDueMinor`

All intermediate sums must remain safe integers; computed payable total must be positive and exactly equal to the authoritative amount. Summary-only GENERAL transactions are the sole exception where the trusted source amount is authoritative and no line/adjustment detail is supplied.

**Integration discrepancy to resolve:** the HTTP adapter currently omits `CONCESSION` from its allowed adjustment-kind set, despite the shared contract and contract tests accepting approved negative concessions. Until reconciled and exact-head tests pass, do not claim that the external HTTP authority path supports concessions end to end.

## 5. Authoritative source integration

The source contract is `TrustedTransactionSnapshotSource.findTransaction({ tenantId, reference })`. The HTTP adapter currently provides:
- HTTPS-only endpoint configuration.
- Bearer token authentication.
- Tenant and reference query parameters.
- Redirect rejection and bounded timeout.
- 64 KiB response body cap.
- Schema, arithmetic, total, tenant and reference validation.
- No mock/local/client-input fallback.

Required integration work/evidence:
1. Identify the owning application service for e-commerce basket and each fee/invoice domain.
2. Map its canonical line, price, quantity, adjustment, tax/concession and approval records into this contract.
3. Ensure amount authority and detailed snapshot resolve to the same tenant, application, transaction reference and source version.
4. Prove the source is server-side, read-only for payment preparation and not browser-controlled.
5. Establish source authentication/authorization, availability, timeout and incident ownership.
6. Define snapshot version/approval semantics and how basket changes invalidate/revise a checkout before order reservation.
7. Verify no stale or partially approved basket can be paid.
8. Reconcile HTTP adapter adjustment-kind discrepancy, including CONCESSION.
9. Prove no client-supplied amount, unit price, discount, tax, concession or total can override authoritative values.

No evidence in this source audit establishes that the real commerce basket/fee system is connected and configured in an approved environment.

## 6. Snapshot persistence and downstream use

- Payment order reservation stores the validated snapshot at order time.
- Order snapshot is immutable after reservation through the database trigger defined in migration 007.
- Capture and receipt flows reuse the order-time snapshot rather than rereading a mutable basket/invoice.
- Receipt snapshot is persisted and immutable through migration 006.
- PDF rendering includes item descriptions, quantities, unit prices, line totals, adjustments and source ID/version.
- If trusted snapshot is absent, downstream recovery must fail closed; do not reconstruct from browser state or mutable cart state.
- Migration file presence is not proof that target database has applied the column, constraint or trigger.

## 7. Failure and recovery behavior

| Condition | Expected behavior |
|---|---|
| Authority missing or incomplete config | Fail closed; no client amount fallback |
| Authority timeout/network error | Controlled unavailable response; no order reservation |
| Authority 404 | Transaction not found |
| Malformed/oversized upstream response | Reject; no payment order |
| Tenant/reference mismatch | Reject and audit safely |
| Non-payable status | Reject |
| Invalid quantity/unit price/line total | Reject |
| Unsupported adjustment kind/sign | Reject |
| Arithmetic overflow or total mismatch | Reject |
| Empty ECOMMERCE basket | Reject |
| GENERAL summary-only transaction | Accept only when trusted source declares GENERAL and no detail arrays are supplied |
| Stale source version or approval | Reject or require fresh authoritative snapshot under application policy |
| Authority amount differs from detailed snapshot | Reject; never select client-supplied or arbitrary winner |
| Persistence failure | Do not proceed to provider order creation |
| Basket changes after order reservation | Existing order retains immutable snapshot; new checkout requires fresh reservation/transaction policy |

## 8. Roles and UX/UI requirements

- **Payer/Customer:** reviews itemized basket, quantities, unit prices, adjustments and final payable amount before payment.
- **Commerce/Checkout Operator:** manages catalog/cart pricing and approved promotions in the owning commerce application.
- **Fee Accountant:** maintains approved fee/concession/tax entries in the authoritative fee system.
- **Tenant Administrator:** reviews tenant-owned transaction detail and source provenance.
- **Finance/Accounts:** reconciles payable amount, captured amount and receipt line detail.
- **Platform Operations:** monitors source availability and validation failures without editing financial values.
- **Security/Audit Reviewer:** traces source version, approval timestamp and immutable snapshot.

### Proposed screen inventory

1. Checkout basket summary.
2. Line item detail/editor in owning commerce system.
3. Discount, tax, shipping, fee and concession breakdown.
4. Final payable review and confirmation.
5. Source/version/approval detail for authorized staff.
6. Invalid/stale basket and repricing state.
7. Authority unavailable/retry state.
8. Post-order immutable transaction snapshot view.
9. Finance reconciliation and receipt line-detail view.

No complete checkout basket UI or source application screen implementation was established by this audit. These are proposed requirements, not existing UI claims.

## 9. Proposed acceptance scenarios — NOT RUN

1. Trusted authority resolves transaction using authenticated tenant and reference.
2. Client-supplied amount/line items/adjustments are ignored or rejected as authority.
3. Missing authority fails closed.
4. Incomplete authority endpoint/token configuration fails closed.
5. HTTP adapter requires HTTPS and rejects credentials/query/fragment in endpoint URL.
6. Authority request sends tenant/reference and bearer auth.
7. Redirects are rejected.
8. Timeout and upstream errors fail closed.
9. Upstream response body is bounded to 64 KiB.
10. Malformed JSON/schema is rejected.
11. Tenant mismatch is rejected.
12. Reference mismatch is rejected.
13. Non-payable transaction status is rejected.
14. Only INR is accepted by current contract.
15. ECOMMERCE basket requires at least one line item.
16. GENERAL summary-only transaction remains supported.
17. Each line has stable sourceLineId and non-empty description.
18. Quantity must be a positive safe integer.
19. Unit price and line total must be safe integer minor units.
20. Line total equals quantity multiplied by unit price.
21. Arithmetic overflow is rejected.
22. Duplicate source line IDs are rejected or resolved under an explicit source identity policy.
23. All adjustment kinds in shared contract, including CONCESSION, are accepted by the HTTP adapter after discrepancy is fixed.
24. Discount and concession values must be negative.
25. Invalid adjustment kinds and malformed amounts are rejected.
26. Adjustment intermediate sum overflow is rejected.
27. Lines plus signed adjustments reconcile exactly to amountDueMinor.
28. Computed total must be positive.
29. Invoice amount authority and detailed snapshot amount/source version agree.
30. Source ID, source version and explicit-timezone approval timestamp are required.
31. Returned snapshot arrays are detached from source-owned mutable arrays.
32. Validated snapshot is persisted with order reservation.
33. Order snapshot cannot be mutated after reservation.
34. Capture and receipt use the exact order-time snapshot.
35. Receipt snapshot cannot be mutated after issuance.
36. PDF includes all item and adjustment details exactly once.
37. Basket changes before order creation require fresh authoritative version/approval.
38. Basket changes after reservation do not mutate existing payment order/receipt snapshot.
39. Exact-head contract and HTTP adapter tests pass.
40. Exact-head PostgreSQL integration proves persisted snapshot immutability.
41. Approved application-owned commerce/fee authority integration is evidenced in candidate test environment.
42. Browser review confirms customer sees same authoritative basket total as payment order and receipt.
43. Finance, security, accessibility and business acceptance are recorded.

## 10. Definition of done

Application-owned basket/fee authorities are identified, approved and connected; amount and detailed snapshot share the same tenant/application/reference/source version; HTTP adapter accepts all shared contract adjustment kinds including concessions; all integer arithmetic, sign, line identity, tenant and provenance validations pass exact-head tests; immutable order and receipt snapshots are verified against applied PostgreSQL schema; no client-controlled amount path exists; candidate checkout proves basket → order → capture → receipt reconciliation; detailed responsive checkout UI and role-based reviews are complete. Production payment enablement remains separately gated.

**Disposition:** Historical baseline remains **25% — Partial — contract / draft PR**. Mainline has a strong generic trusted snapshot contract, an HTTPS authority adapter and immutable order/receipt snapshot persistence. The actual application-owned basket/fee integration is not evidenced. The HTTP adapter's allowed adjustment kinds omit CONCESSION, unlike the shared contract; this is a concrete source-level integration discrepancy. Test sources exist but were not run in this documentation task. No app code, database, migrations, deployment or cloud resources were changed.
