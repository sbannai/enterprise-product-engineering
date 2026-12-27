# FUN-011 — Webhook authenticity and idempotency

**Series:** FUN-001–FUN-023; distinct from F-011 in the separate F-series.  
**Historical baseline:** **30% — Partial — draft PR** (27-Nov-2026 inventory; retained without remeasurement).

## 1. Purpose and scope

Authenticate inbound Razorpay webhook notifications, reject altered or malformed messages, and process valid captured-payment events idempotently. A repeated delivery must not create a second payment capture or receipt; a reused event identity with a different payload must be treated as a conflict.

FUN-011 owns the trust boundary and replay/deduplication semantics for inbound webhook events. FUN-010 owns browser-based payment verification and the resulting captured-payment status. Both paths converge on the same durable payment and receipt invariants.

**Safety boundary:** this documentation task does not send provider requests, replay webhooks, mutate payment records, activate production payments or use live credentials. Production payment routes remain blocked by the existing guard. An approved candidate Razorpay test-mode webhook verification is still required before claiming end-to-end provider evidence.

## 2. Mainline source audit

Read-only review of mainline source at baseline `4697bf7a4718b1d36c211076b4185c5b590fa273` (17-Dec-2026):

| Source | Evidence observed | Boundary / gap |
|---|---|---|
| `eper/apps/api/payments.ts` | Raw request body is read before parsing; HMAC-SHA256 is computed with configured webhook secret; `X-Razorpay-Signature` is checked; JSON parsing occurs only after signature validation | No live provider webhook delivery or secret-rotation exercise evidenced |
| `eper/apps/api/payments.ts` | PostgreSQL path accepts `payment.captured`; validates provider order/payment IDs, captured status, positive safe-integer amount and INR | Other event types are acknowledged as ignored; event subscription/configuration not independently verified |
| `eper/apps/api/payments.ts` | Replay identity is SHA-256 of exact signed raw body, rather than unsigned event-ID header | Semantically equivalent JSON with different raw serialization produces a different digest; this is payload identity, not a provider event ID |
| `eper/apps/api/payments.ts` | Persisted provider order lookup, amount matching, immutable transaction snapshot check and receipt policy check precede capture | Applied database state and live operational behavior not verified |
| `eper/packages/payments/postgres-payment-store.ts` | Unique event insertion, event type/payload digest comparison, duplicate-vs-conflict distinction, atomic captured-state/receipt persistence | Requires verified PostgreSQL schema and exact-head integration execution |
| `eper/packages/payments/migrations/001_payment_transactions.sql` | Payment order, receipt and webhook event persistence foundation | Migration file is not evidence it has been applied |
| `eper/tests/payment-gateway.test.mjs` | Mocked test-mode configuration, valid/invalid signature handling, captured event and duplicate webhook flow | Uses local mocked fetch and JSON-ledger test mode; not live provider evidence |
| `eper/tests/postgres-payment-api-route.test.mjs` | Route tests for signed capture event, amount/currency/status mismatch, payload-hash replay identity and duplicate handling with store test doubles | Test doubles are not PostgreSQL/live-provider integration |
| `eper/tests/postgres-payment-store.integration.test.mjs` | Concurrent capture, duplicate event, conflicting payload digest and receipt reuse scenarios | Test source exists; it was not executed for this documentation task |
| `eper/tests/payment-production-guard.test.mjs` | Production webhook route returns HTTP 503 before gateway/store side effects | No deployed environment check performed |
| `eper/tests/payment-readiness.test.mjs` | Payment readiness requires PostgreSQL, gateway secrets, trusted invoice/transaction sources and receipt-number policy; production remains separately blocked pending authorized review | Readiness was not run here |

## 3. Authenticity verification contract

1. Enforce the configured request body size limit and read the exact raw bytes.
2. Require the `X-Razorpay-Signature` header.
3. Compute HMAC-SHA256 over the exact raw body using the configured webhook secret.
4. Compare supplied and expected signatures using the established timing-safe comparison helper.
5. Reject missing or invalid signature with HTTP 401; do not parse or mutate payment state first.
6. Parse JSON only after signature validation; malformed JSON returns HTTP 400.
7. Never log or expose webhook secrets, authorization material or complete sensitive payloads.
8. Secret rotation, secret provenance and provider dashboard endpoint configuration remain operational controls requiring separate evidence.

## 4. Event filtering and replay identity

- The PostgreSQL capture path processes `payment.captured`; other authenticated event types are acknowledged as ignored without capture mutation.
- Validate provider order ID and payment ID as non-empty trimmed strings.
- Require provider payment status `captured`, positive safe-integer amount and INR currency.
- Derive the internal replay key from SHA-256 of the exact raw bytes whose HMAC was verified.
- The source explicitly avoids relying on `X-Razorpay-Event-Id` as an authenticity-bound replay key because that header is not covered by the body HMAC.
- Store provider, replay identity, event type and payload SHA-256 in the webhook event ledger.
- Same identity + same event type + same digest is a duplicate.
- Same identity with a different event type or digest is an event conflict.
- A distinct signed payload for an already captured same payment may reuse the existing receipt; it must not issue another receipt.
- This raw-body digest strategy protects against replaying identical signed bytes under a changed unsigned event-ID header. It does not by itself establish provider-global event identity across differently serialized deliveries; the implementation and operations contract should retain this distinction.

## 5. Capture and persistence invariants

- Webhook order lookup is by persisted provider order ID; tenant identity is obtained from the persisted order, not trusted from webhook payload.
- Payment amount must exactly match persisted order amount; currency and captured status must be valid.
- The immutable order-time transaction snapshot is used rather than rereading a mutable invoice that may already have changed to PAID.
- Receipt numbering policy must be available before capture can complete.
- PostgreSQL store inserts the webhook event under a unique provider/event identity within a transaction.
- A duplicate event is rolled back and returned as `duplicate_event` only when prior event type and digest match.
- Reuse with a different digest/type returns `event_conflict`.
- Payment/order validation and receipt issuance are committed atomically by the store.
- Concurrent duplicate captures must result in one successful capture and one duplicate result, with one receipt identity.
- A later distinct event for the already-captured same payment must reuse the existing receipt, not create another.
- If the order is already captured under a different payment ID, reject with conflict.
- Missing persisted order, amount mismatch, invalid snapshot, missing receipt policy or persistence failure must not be reported as successful capture.

## 6. Error and retry behavior

| Condition | Expected behavior |
|---|---|
| Body too large | HTTP 413; no processing |
| Missing/invalid signature | HTTP 401; no parse/capture |
| Malformed signed JSON | HTTP 400 |
| Authenticated non-capture event | HTTP 200 ignored; no payment mutation |
| Malformed captured payload | HTTP 400 |
| Order not yet persisted | HTTP 503 so provider can retry |
| Amount/order mismatch | HTTP 409 |
| Duplicate same event and digest | HTTP 200 with existing receipt identity |
| Same replay identity, changed event/digest | HTTP 409 conflict |
| Already captured with different payment | HTTP 409 conflict |
| Receipt policy/snapshot unavailable | HTTP 503; fail closed |
| Database/store failure | Controlled HTTP 503; provider retry/reconciliation according to operational policy |
| Production environment | HTTP 503 before provider/store side effects |

Webhook delivery is at-least-once in practical provider integrations. The handler must be safe under repeated and concurrent delivery; HTTP acknowledgement must not be mistaken for settlement or bank reconciliation.

## 7. Operational and security requirements

- Keep webhook secret separate from API key secret and tenant API tokens.
- Store secrets only in approved secret management; never commit, echo or log them.
- Configure the provider webhook URL and subscribed event types only after explicit approval.
- Record secret version/rotation metadata in operations evidence without recording secret values.
- Monitor signature failures, malformed payloads, ignored event types, duplicate rates, event conflicts, order-not-persisted retries, capture failures and receipt failures.
- Use request/correlation IDs and safe provider references for investigation.
- Preserve raw signed payload only if an approved retention/privacy policy authorizes it; otherwise retain digest and minimum necessary audit metadata.
- Define retry/backoff, alert ownership and manual reconciliation runbook; do not retry by creating a new payment order.
- Confirm PostgreSQL schema and unique constraints from the actual target environment before enabling any candidate test.
- Keep production payment guard active until all payment readiness gates are separately evidenced and formally authorized.

## 8. API contract — observed route shape

**Endpoint:** `POST /api/payments/webhooks/razorpay`

Headers:
- `X-Razorpay-Signature`: HMAC-SHA256 signature over exact raw request body.
- Content type JSON (provider request).

Body:
- Provider event envelope.
- For `payment.captured`, payment entity includes provider order ID, payment ID, amount, currency and captured status.

Responses include:
- 401 invalid signature.
- 400 invalid JSON or invalid captured payload.
- 413 body too large.
- 409 provider details mismatch or event conflict.
- 503 persisted order unavailable, receipt policy/snapshot unavailable, persistence failure, or production guard.
- 200 ignored event or successfully/previously processed capture with receipt identity.

This is the source-level route contract; it does not establish a configured external endpoint or live provider delivery.

## 9. Roles and UX/UI requirements

- **Platform Operations:** configure endpoint and secret reference; inspect signature failures, delivery outcomes and retry queues without seeing secret values.
- **Finance/Accounts:** inspect capture and receipt status, not raw webhook secrets or untrusted payload fields.
- **Tenant Administrator:** see only tenant-scoped resulting payment state; no ability to mark a webhook trusted or bypass signature verification.
- **Security/Audit Reviewer:** inspect event digest, signature outcome, replay/conflict decision and immutable capture/receipt audit.
- **Payer:** sees only the resulting payment state; no webhook-specific internal diagnostics.

### Proposed screen inventory

1. Webhook endpoint configuration — endpoint status, subscribed events and secret reference/version (never secret value).
2. Delivery event list — received time, event type, signature outcome and processing state.
3. Event detail — digest, provider references, validation result and correlated payment/receipt.
4. Duplicate delivery detail — original event correlation and reused receipt identity.
5. Event conflict detail — conflict reason and investigation path.
6. Retry/reconciliation queue — order-not-yet-persisted and transient store failures.
7. Security/operations dashboard — signature failures, malformed messages, conflict trends and processing latency.
8. Audit trail — actor/configuration changes and event-processing evidence.

No existing webhook operations UI, screen-level designs, role journeys or responsive UI evidence were established by the source review. These are proposed UX requirements, not implementation claims.

## 10. Proposed acceptance scenarios — NOT RUN

1. Missing signature returns 401 without JSON parsing or persistence calls.
2. Invalid signature returns 401 and causes no store/gateway side effects.
3. Valid signature is calculated over exact raw bytes, not parsed/re-serialized JSON.
4. A changed byte in a signed body invalidates the original signature.
5. Body exceeding configured limit returns 413.
6. Malformed JSON with a valid signature returns 400.
7. Authenticated non-capture event is acknowledged as ignored without payment mutation.
8. Captured event requires trimmed non-empty provider order and payment IDs.
9. Captured event requires status captured, positive safe-integer amount and INR.
10. Unknown/unpersisted order returns retryable 503.
11. Provider amount mismatch returns 409 and does not call capture persistence.
12. Event replay identity is derived from signed raw-body digest, not unsigned event-ID header.
13. Same raw payload under different unsigned event-ID headers maps to same replay identity.
14. Same replay identity and same event/digest returns duplicate.
15. Same replay identity with changed digest returns event conflict.
16. Same replay identity with changed event type returns event conflict.
17. Concurrent duplicate capture produces one successful capture and one duplicate result.
18. Duplicate capture returns the original receipt identity.
19. Distinct event for same already-captured payment reuses existing receipt.
20. Different payment ID for an already captured order is rejected.
21. Tenant identity comes from persisted order and is never accepted from event payload.
22. Immutable order-time snapshot is used even if mutable invoice now reports PAID.
23. Snapshot/amount/currency mismatch fails closed.
24. Missing receipt numbering policy fails closed.
25. Capture and receipt persistence are atomic.
26. Database failure does not acknowledge successful capture.
27. Production guard returns 503 and performs zero provider/store calls.
28. Secret values never appear in logs, errors or event UI.
29. Provider secret rotation and endpoint configuration are documented and reviewed.
30. Retry/backoff and alerting are evidenced in an approved operations runbook.
31. Exact-head unit/API/PostgreSQL concurrency tests pass.
32. Approved candidate Razorpay test-mode webhook delivery is evidenced with redacted provider metadata and correlated durable event/payment/receipt records.
33. Responsive operations UI passes role, security, privacy and accessibility review.

## 11. Definition of done

Raw-body signature verification, malformed-event rejection, replay-key derivation, event duplicate/conflict semantics and exactly-once capture/receipt behavior pass exact-head tests; PostgreSQL schema and unique constraints are applied and verified; webhook secret provenance/rotation and provider endpoint/event subscriptions are approved; retry, monitoring and reconciliation runbooks have owners; an explicitly approved candidate test-mode webhook delivery is evidenced; detailed responsive operations UI, security/accessibility review and acceptance are complete; production remains blocked until a separate authorized readiness decision.

**Disposition:** Historical baseline remains **30% — Partial — draft PR**. Mainline source confirms raw-body HMAC verification, captured-event validation, raw-payload digest replay identity, PostgreSQL event duplicate/conflict detection and atomic capture/receipt persistence. Test sources cover signature rejection, event validation, duplicate/conflict handling and concurrent store capture, but were not executed here. No approved candidate test-mode webhook delivery, applied schema proof, operational runbook evidence or complete webhook UI is established. Production payment activation remains blocked.
