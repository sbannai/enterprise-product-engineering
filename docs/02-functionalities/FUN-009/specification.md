# FUN-009 — Razorpay test-mode order creation

**Series:** FUN-001–FUN-023; distinct from F-009 in the separate F-series.  
**Historical baseline:** **30% — Partial / draft PR** (27-Nov-2026 inventory; retained without remeasurement).

## 1. Purpose and scope

Create a Razorpay checkout order in an explicitly controlled test-mode flow, using only an authoritative, tenant-scoped invoice/transaction amount. Persist the local order reservation and provider order identity durably, make retries idempotent, and preserve immutable transaction provenance for subsequent verification, webhook capture and receipt issuance.

This functionality is limited to order creation and its safe hand-off. It does not mean payment capture, verification, settlement, refund, receipt issuance, or production payment activation is complete.

**Safety boundary:** no live payment request, real payment credential, customer charge, production activation or provider-side test transaction is authorized by this documentation task. Existing production route guard must remain intact. Any future approved test-mode run requires explicit authorization, isolated test credentials and a controlled non-production environment.

## 2. Mainline source audit

Read-only review of mainline source found:

| Source | Evidence observed | Boundary / gap |
|---|---|---|
| `eper/apps/api/payments.ts` | `POST /api/payments/orders`; trusted invoice amount resolution; trusted transaction snapshot; PostgreSQL reservation before provider request; idempotency key; Razorpay Orders API request; persisted completion; safe retry/reconciliation handling | Production requests are explicitly blocked with HTTP 503. The source review does not evidence an approved live Razorpay test-mode run |
| `eper/packages/payments/invoice-amount-authority.ts` | Tenant/reference matching; only DUE/PARTIALLY_PAID invoices; positive safe-integer paise amount; INR currency; authoritative source ID/version/approval timestamp | Actual authoritative business invoice adapter must be configured and verified |
| `eper/packages/payments/transaction-receipt-contract.ts` | Trusted transaction snapshot contract with tenant/application/reference, amount/currency/status, line items, adjustments and provenance; rejects mismatches | Actual authoritative transaction source must be configured and verified |
| `eper/packages/payments/postgres-payment-store.ts` | Transactional tenant-scoped reservation, idempotency, immutable order-time snapshot, provider order completion and definitive-rejection release | Schema application and live database state not verified in this documentation task |
| `eper/packages/payments/migrations/001_payment_transactions.sql` | Payment order persistence foundation | Migration file is not evidence it has been applied |
| `eper/packages/payments/migrations/002_payment_order_reservation.sql` | `creating` status, creation lease, attempts, last error and lease index | No migration execution performed here |
| `eper/tests/payment-gateway.test.mjs` | Route test source uses mocked `fetch`; asserts gateway order amount comes from trusted invoice rather than contradictory client amount; exercises order, verification and webhook paths | Mocked HTTP response is not a live Razorpay test-mode transaction |
| `eper/tests/postgres-payment-api-route.test.mjs` | PostgreSQL-mode route test source covers trusted snapshot, reservation, provider response, webhook/capture and tenant-scoped receipt flow using test doubles | Not executed for this documentation package |
| `eper/tests/postgres-payment-store.integration.test.mjs` | Integration test source covers reservation, immutable snapshot, retry, lease expiry and reconciliation semantics | Execution depends on configured database; not run here |
| `eper/tests/payment-production-guard.test.mjs` | Test source asserts production order, webhook, verification and receipt requests return 503 and make zero gateway/store calls | Confirms intended fail-closed contract in test source, not deployment configuration |
| `eper/tests/payment-readiness.test.mjs` | Test source enumerates PostgreSQL, trusted invoice, receipt-number policy and transaction-authority blockers; production activation requires authorized readiness review | No readiness check executed here |

## 3. Observed order-creation sequence

1. Authenticate the caller and resolve trusted tenant context.
2. Resolve invoice by tenant and reference from the authoritative invoice/fee source.
3. Reject missing, mismatched, non-payable, non-INR, invalid-amount or provenance-incomplete invoice.
4. Resolve and validate the trusted transaction snapshot; require matching tenant, reference, amount and INR currency.
5. Require a non-empty `Idempotency-Key` header (maximum 200 characters in the observed route).
6. Reserve the payment order in PostgreSQL before making the remote request. Persist tenant, invoice, amount, currency, source provenance and immutable transaction snapshot.
7. If the reservation already contains a provider order ID, return the existing order instead of creating another provider order.
8. Otherwise call Razorpay Orders API with amount in paise, INR, bounded receipt reference and tenant/reference/idempotency notes.
9. On a valid provider order response, attach provider order ID to the existing reservation transactionally.
10. Return the stable public transaction ID, tenant/reference, amount, currency, CREATED status, Razorpay order ID and configured public key ID.

This sequence describes source code behavior, not a successful live provider execution.

## 4. Idempotency and ambiguous outcomes

- Reservation is tenant-scoped and keyed by idempotency key; conflicting reuse is rejected.
- Concurrent creation is protected by database transaction/advisory locking and reservation state.
- A known provider order is returned on retry.
- A definitive provider validation/authentication rejection may release the reservation through an explicit failure transition.
- Duplicate/existing receipt responses and ambiguous 4xx responses are not treated as proof that no provider order exists.
- Network failures, provider 5xx, malformed/ambiguous outcomes and completion persistence failures retain the reservation and require reconciliation; do not blindly send a second provider create request.
- An expired creation lease is not permission for blind recreation: the store returns a reconciliation-required result.
- Provider order completion is idempotent only for the same provider order ID; conflicting IDs/states fail closed.

## 5. Trusted amount and immutable transaction requirements

The client must never set the payable amount. The gateway order amount is resolved from the trusted invoice source and must be a positive safe integer in paise, with INR currency and DUE/PARTIALLY_PAID status. Invoice source ID/version and approved timestamp are retained.

The order-time transaction snapshot must match tenant, invoice reference, amount and currency and include validated source provenance. It carries application identity, transaction kind/description, line items, adjustments, source version and approval timestamp. The persisted snapshot is immutable for later capture/receipt processing; retries with a changed snapshot are conflicts.

## 6. Configuration and test-mode control

- Use only Razorpay-issued test credentials for a future explicitly authorized test run. Never copy production credentials into test environments.
- Verify the configured key is a test key using the approved secret-management and environment controls; do not echo key material in readiness/errors/logs.
- Keep production payment routes blocked. Current source returns 503 in production before gateway, store, invoice-source or receipt-policy calls.
- Do not use the legacy JSON payment ledger as a production persistence mechanism. Its single-process behavior is not a cross-process transaction/idempotency guarantee.
- Require PostgreSQL persistence and trusted invoice/transaction sources for the durable order path.
- Keep webhook verification, payment verification, receipt numbering and receipt persistence as separate readiness gates. Order creation alone does not satisfy them.
- No real provider call is to be made as part of this documentation work.

## 7. Proposed API contract — target shape, not new implementation

**Request:** `POST /api/payments/orders`

Headers:
- Authenticated tenant-scoped authorization.
- `Idempotency-Key`: required, non-empty, maximum 200 characters.
- Content type JSON.

Body:
- Invoice reference only, plus any non-authoritative display/request metadata explicitly allowed by the API contract.
- Client-supplied amount/currency must not be trusted or used to calculate the order.

Response:
- Stable transaction public ID.
- Tenant and invoice reference.
- Trusted amount in paise and INR currency.
- CREATED status.
- Razorpay order ID.
- Public checkout key ID only.

Errors include invalid/missing idempotency key, trusted invoice/transaction source unavailable, invoice not payable, amount/currency/provenance mismatch, reservation/idempotency conflict, creation in progress, reconciliation required, provider definitive rejection, ambiguous provider outcome and invalid provider response.

## 8. Roles and UX/UI requirements

- **Payer / Customer:** reviews invoice reference and trusted payable amount; initiates checkout only after server validation.
- **Fee/Accounts Operator:** views invoice payment initiation state; cannot override amount.
- **Tenant Administrator:** reviews tenant-scoped order status and reconciliation state; cannot bypass idempotency or production guard.
- **Finance/Audit Reviewer:** inspects order source provenance and state transitions.
- **Platform Operations:** manages non-production credentials and readiness under privileged access controls.

### Screen inventory (proposed)

1. Invoice payment summary — authoritative reference, due amount, INR and status.
2. Confirm checkout — immutable server-returned amount and explicit test-environment indicator.
3. Order creation progress — reservation and provider hand-off status.
4. Existing order / retry — reuse existing provider order, no duplicate create.
5. Reconciliation required — explain that provider outcome is uncertain; disable retry that would create a second order.
6. Failure result — distinguish definitive rejection from unknown provider outcome.
7. Payment operations detail — tenant-scoped order, invoice provenance, idempotency status and timestamps.
8. Environment/readiness panel — test credential classification and payment subsystem blockers, without revealing secrets.

No specific screen designs, role journey diagrams or responsive UI evidence were established in the source review. These are proposed UX requirements, not existing UI claims.

## 9. Proposed acceptance scenarios — NOT RUN

1. Unauthenticated requests are denied.
2. Tenant identity is derived from trusted authorization, not request body.
3. Client amount/currency tampering cannot change provider order amount.
4. Invoice lookup is tenant/reference scoped.
5. Only DUE/PARTIALLY_PAID invoices can create an order.
6. Zero, negative, unsafe integer, non-INR and invalid invoice amounts fail closed.
7. Missing invoice source or missing transaction snapshot blocks order creation.
8. Invoice source ID/version/approval timestamp are persisted.
9. Transaction snapshot tenant/reference/amount/currency mismatch is rejected.
10. Missing/oversized idempotency key is rejected.
11. Same tenant/key/same request reuses reservation and known provider order.
12. Same key with changed invoice or immutable snapshot conflicts.
13. Different tenants cannot collide or retrieve each other's reservations.
14. Concurrent identical requests produce at most one provider order creation attempt.
15. Provider success followed by local completion failure enters reconciliation; no blind second create.
16. Network timeout retains reservation and reports unknown outcome.
17. Provider 5xx retains reservation and requires reconciliation.
18. Duplicate/existing-order provider response does not release reservation blindly.
19. Only definitive rejection transitions reservation to failed/retryable.
20. Expired creation lease requires reconciliation, not automatic provider retry.
21. Malformed provider response is rejected and recorded for safe recovery.
22. Provider order ID completion is idempotent for the same ID and conflicts for another ID.
23. Production guard returns 503 and makes zero gateway/store/source calls.
24. Test-mode credential classification rejects production credentials in the non-production test path.
25. Test-mode request uses an isolated provider test account and does not charge a real instrument.
26. Order response exposes no secrets and only the public checkout key ID.
27. Order state and error outcomes are auditable and correlated.
28. Exact-head PostgreSQL reservation, API, idempotency, concurrency, failure and production-guard tests pass.
29. Approved live Razorpay test-mode order creation is evidenced by redacted provider response metadata and correlated local record.
30. UI confirms amount, environment and safe retry/reconciliation behavior across desktop/tablet/mobile.

## 10. Definition of done

Trusted invoice and transaction authorities are connected and approved; PostgreSQL migrations are applied and verified; tenant-scoped reservation/idempotency and immutable snapshots pass exact-head integration/concurrency tests; provider test credentials are classified and safely managed; an explicitly authorized isolated test-mode order is evidenced; ambiguous outcomes are reconciled safely; production remains fail-closed until a separate authorized readiness decision; responsive UX and security/accessibility review are complete.

**Disposition:** Historical baseline remains **30% — Partial / draft PR**. Trusted amount authority, transaction snapshot contract, PostgreSQL order reservation/completion and idempotency/reconciliation primitives, route test source and production guard test source exist. The inspected gateway tests use mocked fetch responses; they do not establish a live Razorpay test-mode order. Approved test-mode execution, authoritative production adapters, applied migration evidence, exact-head test execution, complete UI/UX assets and readiness approval remain open. Production payment activation remains blocked by design.
