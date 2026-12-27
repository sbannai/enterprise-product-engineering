# FUN-013 — Downloadable receipt PDF

**Series:** FUN-001–FUN-023; distinct from F-013 in the separate F-series.  
**Historical status:** **Partial — integration or acceptance evidence outstanding.** The latest inventory entry did not provide a verified historical completion percentage; none is assigned or inferred here.

## 1. Purpose and scope

Generate, persist and deliver a canonical downloadable PDF receipt for a verified captured payment. The receipt must reflect the immutable transaction snapshot and issued receipt identity, remain byte-stable across subsequent downloads, be tenant-scoped, and fail closed if its integrity cannot be verified.

FUN-013 covers the receipt document lifecycle and download experience. FUN-010 covers browser payment verification; FUN-011 covers webhook authenticity/idempotency; FUN-012 covers transaction/receipt identifiers and numbering. FUN-013 consumes their verified receipt record and public receipt ID.

## 2. Mainline source audit

Read-only review of mainline source at baseline `4697bf7a4718b1d36c211076b4185c5b590fa273` (17-Dec-2026):

| Source | Evidence observed | Boundary / gap |
|---|---|---|
| `eper/apps/api/payments.ts` | PDF renderer builds receipt content from payment/transaction record, including receipt ID/number, transaction ID, payment reference and item/adjustment details | Exact-head PDF pagination regression and full visual acceptance still required |
| `eper/apps/api/payments.ts` | Renderer wraps text using measured Helvetica widths, uses 27 rendered lines per A4 page and paginates wrapped content | Pagination source exists; dedicated regression/approved review evidence outstanding |
| `eper/apps/api/payments.ts` | PostgreSQL receipt route resolves public receipt UUID under authenticated tenant, confirms associated order is captured and payment ID exists | Live browser download not evidenced |
| `eper/apps/api/payments.ts` | If document bytes are absent, route requires persisted trusted transaction snapshot, generates PDF, persists exact bytes, reloads stored receipt and verifies digest | Actual applied schema and live target behavior not verified |
| `eper/apps/api/payments.ts` | Download verifies stored SHA-256 and returns binary PDF with attachment disposition, content length, no-store and nosniff headers | HTTP/browser acceptance and client handling not evidenced |
| `eper/packages/payments/postgres-payment-store.ts` | `persistReceiptDocument` validates PDF signature, hashes bytes, locks receipt row, stores bytes once and rejects changed bytes | Exact-head DB integration test not run here |
| `eper/packages/payments/postgres-payment-store.ts` | `findReceiptByPublicId` filters by tenant and captured order | Applied schema state not verified |
| `eper/packages/payments/migrations/003_receipt_document_bytes.sql` | Adds BYTEA document storage and paired nullability constraint for PDF bytes + digest | Migration file presence does not prove applied DB state |
| `eper/packages/payments/migrations/005_immutable_receipt_records.sql` | Prevents mutation of issued receipt identity and prevents changing already persisted PDF bytes/digest | Applied trigger state not verified |
| `eper/tests/payment-gateway.test.mjs` | Renderer test source asserts multi-page output, line-item/adjustment content, stable byte output, and wrapping behavior | Test source exists; not executed in this documentation task |
| `eper/tests/payment-gateway.test.mjs` | Route test source covers tenant-scoped retrieval and digest mismatch fail-closed behavior | Test source exists; not executed here |
| `eper/tests/postgres-payment-api-route.test.mjs` | Test source covers PostgreSQL receipt route, persisted document behavior and legacy route rejection | Test source exists; not executed here |
| `eper/tests/postgres-payment-store.integration.test.mjs` | Test source covers PDF byte persistence, same-byte retry, changed-byte conflict and DB immutability | Test source exists; not executed here |
| `eper/tests/payment-production-guard.test.mjs` | Production guard blocks receipt downloads with HTTP 503 before side effects | Production is intentionally not enabled |

## 3. Receipt PDF content contract

The renderer source includes:
- EPER payment receipt heading.
- Public receipt ID and human-readable receipt number.
- Public transaction ID and payment reference.
- Payer/tenant and transaction details from the trusted snapshot.
- Itemized line items, quantities, unit prices and line totals.
- Adjustments, including applicable discounts, taxes and concessions.
- Currency and amount information.
- Receipt/payment timestamps and status information supported by the trusted record.

Do not invent missing transaction fields or derive historical receipt content from a mutable invoice/cart source. Canonical historical receipt generation must use the persisted immutable transaction snapshot. Missing trusted snapshot is a controlled failure.

## 4. PDF generation and pagination requirements

- Produce a valid PDF binary with A4 page geometry as implemented by the renderer.
- Measure line widths using the actual font size used to draw each line.
- Wrap long text before pagination.
- Paginate wrapped lines at the renderer's current 27-line page capacity.
- Preserve all item, adjustment and receipt details across page boundaries.
- Do not clip, overlap, omit or duplicate rows.
- Keep receipt title and subsequent-page typography consistent with the source implementation.
- Ensure page count and page boundaries remain deterministic for identical receipt input.
- Validate long descriptions, many line items, multiple adjustments, large identifiers, empty optional fields and boundary lengths.
- Preserve byte-identical output for identical canonical receipt data.
- Any change to an already persisted canonical PDF is a document conflict, not an overwrite.

The source has pagination logic and test assertions for multi-page and long-description cases. The dedicated regression is still an open inventory item and must be executed/reviewed against the current exact head before closure.

## 5. Persistence and integrity contract

1. A PDF is associated with an issued receipt row; no PDF is downloadable for an unverified/un captured payment.
2. Persist exact PDF bytes in PostgreSQL `document_pdf` and SHA-256 digest in `document_sha256`.
3. The database constraint requires both fields to be null or both non-null.
4. First persistence stores exact bytes and digest transactionally.
5. Repeating persistence with identical bytes is idempotent.
6. Attempting to persist different bytes for the same issued receipt returns a document conflict.
7. Receipt immutability trigger prevents replacing already persisted bytes/digest.
8. Every download recomputes SHA-256 and compares it with the stored digest.
9. Missing, malformed or mismatched digest fails closed; never serve unverified bytes.
10. If the stored PDF is absent, regeneration is permitted only from the persisted trusted immutable snapshot; the resulting bytes are stored once and then become canonical.
11. Do not regenerate from mutable invoice/cart state or silently overwrite the original PDF.
12. Migration presence is not proof of target DB application; verify the actual schema, constraint and trigger before acceptance.

## 6. Download API and security contract

**Observed endpoint:** `GET /api/payments/receipts/{receiptPublicId}.pdf`

- Authenticate caller and resolve trusted tenant context.
- Validate public receipt UUID format.
- Retrieve receipt using both tenant ID and public receipt ID.
- Confirm linked order exists, is captured and has provider payment ID.
- If bytes are absent, require trusted persisted transaction snapshot and persist generated canonical PDF.
- Verify SHA-256 before sending bytes.
- Return `application/pdf`, attachment disposition, content length, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff` and request correlation ID.
- Wrong-tenant or unknown receipt must not disclose receipt content.
- Legacy transaction-ID receipt route is disabled in PostgreSQL mode; do not reintroduce fallback behavior.
- Production guard currently returns HTTP 503 before payment/receipt side effects; this is an intentional safety gate.

## 7. Failure and recovery behavior

| Condition | Expected behavior |
|---|---|
| Missing/invalid receipt ID | Reject without database disclosure |
| Receipt not found for tenant | HTTP 404 |
| Payment not captured / provider payment absent | HTTP 409 |
| Trusted transaction snapshot missing for generation | HTTP 503; do not regenerate from mutable source |
| PDF persistence failure | HTTP 503 |
| PDF missing and canonical snapshot unavailable | HTTP 503 |
| Stored digest missing/invalid | HTTP 503 |
| Stored bytes do not match digest | HTTP 503; never serve bytes |
| Changed PDF attempted for issued receipt | Controlled document conflict |
| Cross-tenant lookup | No receipt disclosure |
| Production payment guard active | HTTP 503 before side effects |
| Browser/network interruption | Retry download using same public receipt ID; do not issue a new receipt |

## 8. Roles and UX/UI requirements

- **Payer:** views receipt availability and downloads their receipt after verified payment.
- **Finance/Accounts:** retrieves/reprints the canonical receipt; can distinguish payment capture from document availability.
- **Tenant Administrator:** accesses receipts only within tenant scope.
- **Platform Operations:** investigates PDF generation, persistence and digest failures without altering issued content.
- **Security/Audit Reviewer:** verifies digest, immutable bytes and access audit.

### Proposed screen inventory

1. Payment confirmation with receipt availability.
2. Receipt detail/preview with receipt number, public receipt ID and transaction reference.
3. Download action and download progress/success state.
4. Receipt unavailable/pending generation state.
5. Integrity failure/support state.
6. Finance receipt search and reprint view.
7. Operations document-integrity/reconciliation queue.
8. Audit detail for generation, persistence and download events.

No complete receipt UI, browser-level download flow or screen-level design assets were established by this source review. These are proposed UX requirements, not implementation claims.

## 9. Proposed acceptance scenarios — NOT RUN

1. A captured payment with trusted snapshot can generate a PDF.
2. An uncaptured payment cannot download a receipt.
3. A receipt lookup requires authenticated tenant context.
4. Cross-tenant receipt lookup reveals no receipt content.
5. Unknown public receipt ID returns not found.
6. Invalid public receipt UUID is rejected.
7. PostgreSQL mode uses public receipt UUID route.
8. Legacy transaction-ID receipt route remains disabled in PostgreSQL mode.
9. Generated document has valid PDF signature and opens in supported PDF readers.
10. Receipt includes public receipt ID, receipt number and transaction reference.
11. Receipt includes all trusted line items and adjustments.
12. Long item descriptions wrap within printable content width.
13. Large item lists paginate without clipping or omission.
14. Pagination boundary at 27 rendered lines is correct.
15. Multi-page document includes every item exactly once.
16. First and subsequent pages preserve intended typography and margins.
17. Identical receipt input generates byte-identical PDF bytes.
18. First persistence stores bytes and SHA-256 digest together.
19. Repeating persistence with same bytes is idempotent.
20. Attempting different bytes returns document conflict.
21. Database rejects mutation of persisted receipt bytes/digest.
22. Database rejects mutation of issued receipt identity.
23. Download recomputes and validates SHA-256 before response.
24. Missing or invalid digest fails closed.
25. Corrupted PDF bytes fail closed and are not returned.
26. Missing stored PDF regenerates only from immutable transaction snapshot.
27. Missing snapshot prevents historical PDF regeneration.
28. Download response has PDF content type and attachment disposition.
29. Download response includes content length, no-store and nosniff headers.
30. Browser download filename is safe and derived from public receipt ID.
31. Network retry uses same receipt ID and returns canonical bytes.
32. Production guard returns 503 and makes no store/provider calls.
33. Exact-head PDF pagination regression passes.
34. Exact-head PostgreSQL persistence/immutability tests pass.
35. Approved candidate test-mode payment produces one stable downloadable receipt with matching digest.
36. Browser tests verify authorized download, cross-tenant denial and digest-failure behavior.
37. Finance, security, accessibility and document-rendering review are approved.

## 10. Definition of done

Exact-head PDF renderer and pagination regression passes across boundary and long-content fixtures; PDF content reconciles to immutable transaction snapshot; persisted bytes/digest are atomic, immutable and verified on every download; tenant-scoped route and browser download pass; applied schema/constraint/trigger are evidenced; approved candidate test-mode payment produces one stable receipt; PDF reader/rendering, finance, security, privacy and accessibility reviews are recorded; operations can investigate failures without altering issued artifacts. Production activation remains separately gated and unauthorized by this package.

**Disposition:** Historical status remains **Partial — integration or acceptance evidence outstanding**; no percentage is inferred. Mainline source confirms PDF generation/pagination logic, PostgreSQL byte storage, SHA-256 verification, tenant-scoped public receipt download and immutable document controls. Test sources cover multi-page rendering, long text, stable bytes, digest mismatch and store immutability, but tests were not run in this documentation task. Dedicated pagination regression, approved end-to-end download and production readiness remain outstanding.
