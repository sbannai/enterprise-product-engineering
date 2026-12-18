# FUN-010 — Payment verification and captured status

**Series:** FUN-001–FUN-023; distinct from F-010 in the separate F-series.  
**Historical baseline:** **30% — Partial / draft PR** (27-Nov-2026 inventory; retained without remeasurement).

## 1. Purpose and scope

Verify that a payer-provided Razorpay order/payment/signature tuple corresponds to a real captured payment for the tenant-scoped EPER order, and persist the transition to captured/paid exactly once. Also accept authenticated Razorpay `payment.captured` webhook events as a separate capture path. Both paths must validate provider identity, order, amount, currency and the immutable order-time transaction snapshot.

Payment verification and captured status are not the same as order creation. Nor do they imply settlement, reconciliation with bank statements, refunds or production payment readiness.

**Safety boundary:** no provider API call, webhook replay, payment state mutation, test payment, production activation or live credential use is authorized by this documentation work. The production route guard remains in place. Any end-to-end test-mode verification requires explicit approval, isolated test credentials and an approved non-production environment.

## 2. Mainline source audit

Source baseline: main branch commit `4697bf7a4718b1d36c211076b4185c5b590fa273` (17-Dec-2026). This is a source-level review, not a live deployment, test execution or business acceptance.

| Source | Evidence observed | Boundary / gap |
|---|---|---|
| `eper/apps/api/payments.ts` | `POST /api/payments/verify`; HMAC signature check over `orderId + "|" + paymentId`; tenant-scoped order lookup; Razorpay payment fetch; provider/order/payment/amount/currency/status validation; order-time snapshot reuse; receipt policy lookup; `captureVerifiedPayment` | Production requests return 503 before provider/store calls. No approved end-to-end sandbox verification is evidenced |
| `eper/apps/api/payments.ts` webhook route | Raw-body HMAC verification; `payment.captured` payload validation; hash of signed raw payload as replay key; persisted order lookup; amount check; snapshot and receipt policy validation; `capturePayment` | Webhook event delivery and provider-side retry behavior not live-verified |
| `eper/packages/payments/postgres-payment-store.ts` | Atomic event deduplication, captured payment validation, order state transition and single receipt record; separate verified-payment capture method | Applied database state and production operational behavior not verified |
| `eper/packages/payments/transaction-receipt-contract.ts` | Immutable order-time transaction snapshot validation | Actual authoritative source wiring remains a readiness dependency |
| `eper/packages/payments/migrations/001_payment_transactions.sql` | Payment transaction/order persistence foundation | File presence does not prove migration applied |
| `eper/packages/payments/migrations/002_payment_order_reservation.sql` | Durable order reservation support | File presence does not prove migration applied |
| `eper/tests/payment-gateway.test.mjs` | Mocked provider response tests for signature rejection, successful verification, amount mismatch and webhook capture/replay | Mocked fetch is not live Razorpay evidence |
| `eper/tests/postgres-payment-api-route.test.mjs` | Route-level PostgreSQL store test doubles; checks webhook capture payload, immutable snapshot and receipt path behavior | Test doubles do not prove live DB/provider integration |
| `eper/tests/postgres-payment-store.integration.test.mjs` | Integration test source for capture, immutable snapshot, receipt issuance, retry/idempotency and persistence | Not run in this documentation task; execution depends on DB setup |
| `eper/tests/payment-production-guard.test.mjs` | Asserts production order, webhook, verification and receipt routes return 503 with zero gateway/store calls | No deployed environment test performed |
| `eper/tests/payment-readiness.test.mjs` | Readiness blockers include missing trusted transaction authority, receipt numbering policy and authorized production readiness review | No readiness command or live environment probe run here |

## 3. Browser/API verification path

Observed PostgreSQL-backed verification sequence:

1. Authenticate request and resolve trusted principal tenant.
2. Parse `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature`; reject malformed, padded or oversized identifiers.
3. Recompute expected HMAC-SHA256 using configured Razorpay key secret over `orderId|paymentId`; compare safely.
4. Find the provider order under the authenticated tenant. Do not accept a client-supplied tenant as authority.
5. Fetch the payment from Razorpay using the configured provider credentials.
6. Require provider response order ID and payment ID to match the submitted values.
7. Require positive safe-integer amount, exact match to the persisted order amount, exact currency match and provider status `captured`.
8. Reject a different payment ID if the order is already captured.
9. Reuse the persisted receipt and immutable order-time transaction snapshot for already captured orders; otherwise use the order's stored snapshot.
10. Validate the snapshot against the tenant, invoice reference, provider amount and currency. Do not reread a mutable invoice that may already have been marked paid.
11. Resolve approved receipt numbering policy; fail closed if unavailable.
12. Call `captureVerifiedPayment` to atomically record captured state and exactly one receipt.
13. Return PAID status, provider IDs, receipt identity and receipt URL.

## 4. Webhook capture path

1. Read the raw request body within the configured body limit.
2. Verify `X-Razorpay-Signature` using HMAC-SHA256 over the exact raw bytes and webhook secret.
3. Parse JSON only after signature validation.
4. Ignore non-`payment.captured` event types without mutating payment state.
5. Validate order ID, payment ID, captured status, positive safe-integer amount and INR.
6. Derive replay identity from SHA-256 of the signed raw body; do not rely on an unsigned event-ID header.
7. Find the persisted provider order and verify exact amount.
8. Reject a second, different payment ID for an already captured order.
9. Reuse existing receipt and immutable snapshot on duplicate capture; require the receipt to exist when order is already captured.
10. Validate transaction snapshot, amount and currency; resolve receipt numbering only when needed.
11. Call `capturePayment` to atomically deduplicate provider event, validate capture, transition order and issue one receipt.
12. Return the existing receipt identity for an idempotent duplicate; never issue another receipt.

The browser verification and webhook routes are complementary inputs into durable capture. They must converge on the same order/receipt invariants.

## 5. Persistence and invariants

- Payment order is tenant-scoped and resolved only within the authenticated tenant.
- Captured payment must reference the same persisted provider order and provider payment ID.
- Amount is a positive safe integer in minor units and must equal the persisted order amount.
- Currency must match the persisted order and supported INR contract.
- Provider status must be `captured`; an authorized signature alone is not proof of capture.
- Order-time transaction snapshot is immutable and must match the capture.
- Provider event deduplication uses a digest of the exact signed payload.
- A duplicate event or verification retry must reuse the original transaction/receipt identities.
- A different payment ID for an already captured order is a conflict.
- Captured status and receipt record must be committed atomically; receipt issuance must occur exactly once.
- Receipt document generation/storage is a subsequent durable document step; do not infer PDF persistence solely from capture status.

## 6. Error and recovery behavior

- Invalid/missing signature: reject; no state transition.
- Missing tenant-scoped order: not found; do not disclose another tenant's order.
- Provider API non-success: report verification failure; no capture.
- Provider order/payment ID, amount, currency or status mismatch: reject; no capture.
- Immutable snapshot missing/invalid: fail closed.
- Receipt numbering policy unavailable: fail closed; do not mark paid without the approved receipt policy.
- Already captured with same payment: return/reuse existing receipt where the store contract permits.
- Already captured with different payment: conflict.
- Duplicate webhook payload: idempotent response with the already-issued receipt.
- Reused replay key with changed payload: event conflict.
- Persistence failure: return a controlled error; no success claim.
- Production environment: route remains blocked with HTTP 503 until separate authorized readiness decision.

## 7. API contract — observed route shape

**Browser verification:** `POST /api/payments/verify`

Request body fields:
- `razorpay_order_id`
- `razorpay_payment_id`
- `razorpay_signature`

Success response (PostgreSQL-backed route):
- Payment public transaction ID, tenant, invoice reference, amount in paise, currency, PAID status, Razorpay order/payment IDs, receipt number and receipt ID.
- Receipt URL.

**Webhook:** `POST /api/payments/webhooks/razorpay`

- Raw body signed by Razorpay; `X-Razorpay-Signature` header required.
- Captured event is validated and persisted idempotently.
- Duplicate capture returns the existing receipt identity.

These contracts describe the source route behavior; they are not evidence of externally available deployment URLs or an authorized test execution.

## 8. Roles and UX/UI requirements

- **Payer / Customer:** sees payment verification in progress, verified paid status or a safe failure state; never sees a false paid confirmation.
- **Fee/Accounts Operator:** views tenant-scoped verification/capture status and receipt availability.
- **Tenant Administrator:** reviews payment state and retries only the safe verification request, not a duplicate charge.
- **Finance/Audit Reviewer:** traces provider payment ID, order ID, amount, captured timestamp, receipt identity and source snapshot.
- **Platform Operations:** monitors webhook verification, provider/API failures, deduplication and persistence health without exposing secrets.

### Proposed screen inventory

1. Verification pending — submitted order/payment pair, masked identifiers and progress.
2. Verified payment — paid status, amount/currency, provider references and receipt link.
3. Verification failed — safe reason category and correlation reference.
4. Capture conflict — already captured with another payment ID; escalation path.
5. Webhook processing — event receipt, signature status and idempotent outcome for operations.
6. Payment detail — immutable transaction snapshot, provider references, state timeline and receipt.
7. Receipt pending/unavailable — payment state distinguished from document persistence state.
8. Operations/readiness — provider/webhook/persistence blockers and production guard status.

No complete screen-level designs, responsive design source or user journey evidence was established in the source review. These are target UX requirements, not claims about implemented screens.

## 9. Proposed acceptance scenarios — NOT RUN

1. Invalid JSON is rejected.
2. Missing, malformed, padded or oversized provider IDs are rejected.
3. Invalid HMAC signature is rejected without provider fetch or state mutation.
4. Authenticated tenant context, not request payload, scopes order lookup.
5. Another tenant's order cannot be verified or disclosed.
6. Unknown order is rejected.
7. Provider API failure does not transition order to PAID.
8. Provider response order ID must match submitted order ID.
9. Provider response payment ID must match submitted payment ID.
10. Amount must be a positive safe integer and equal persisted order amount.
11. Currency must match the persisted order and INR contract.
12. Provider status other than captured is not marked PAID.
13. Different payment ID for an already captured order is a conflict.
14. Verification uses immutable order-time snapshot, not mutable invoice status.
15. Missing/invalid snapshot fails closed.
16. Missing receipt-number policy fails closed.
17. Verified capture atomically transitions order and creates one receipt.
18. Same verification retry returns/reuses same transaction and receipt identity.
19. Webhook raw-body signature is validated before parsing or mutation.
20. Invalid webhook signature is rejected.
21. Non-capture webhook events do not mutate payment state.
22. Malformed captured webhook payload is rejected.
23. Webhook amount/order mismatch is rejected.
24. Webhook replay identity derives from signed raw body, not unsigned header.
25. Duplicate webhook event is idempotent and reuses existing receipt.
26. Reused replay identity with conflicting payload is rejected.
27. Already captured order with missing receipt fails closed.
28. Browser verification and webhook capture converge on the same exactly-once receipt invariant.
29. Concurrent verification/webhook capture races create one captured state and one receipt.
30. Production guard blocks verification and webhook with HTTP 503 and zero provider/store calls.
31. Exact-head unit/API/PostgreSQL integration tests pass.
32. Approved Razorpay test-mode order/payment verification is evidenced by redacted provider metadata and correlated local record.
33. Responsive UI never displays PAID until durable capture success; receipt availability is separately represented.

## 10. Definition of done

Exact-head verification and webhook tests pass; provider test credentials and webhook secret are isolated and approved; PostgreSQL migrations are applied and verified; trusted order/snapshot and receipt-number authorities are connected; browser verification and webhook capture are proven idempotent under concurrency; one durable captured state and one receipt are evidenced; an explicitly authorized Razorpay sandbox payment is verified end-to-end; detailed responsive UI, accessibility/security review and finance acceptance are complete; production guard remains fail-closed until separate authorized readiness approval.

**Disposition:** Historical baseline remains **30% — Partial / draft PR**. Mainline source contains signature validation, provider payment fetch, tenant-scoped order lookup, amount/currency/status checks, immutable snapshot reuse, a verified-capture store operation, raw-body webhook signature validation, payload-hash replay protection and atomic receipt capture source. Test sources exist but were not executed here; mocked provider responses are not live Razorpay evidence. Approved end-to-end sandbox verification, exact-head execution, applied migration proof, detailed UX/UI assets and acceptance remain open. Production payment activation remains blocked.
