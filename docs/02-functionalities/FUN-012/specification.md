# FUN-012 — Unique transaction and receipt identifiers

**Series:** FUN-001–FUN-023; distinct from F-012 in the separate F-series.  
**Historical baseline:** **30% — Partial — draft PR** (inventory record; historical, not remeasured).

## 1. Purpose

Provide stable, unique and appropriately scoped identifiers for payment transactions and issued receipts. Separate internal database keys, public API identifiers, provider references and human-readable receipt numbers so each has one clear purpose and cannot be substituted for another.

## 2. Identifier model

| Identifier | Meaning | Exposure / scope | Authority and invariant |
|---|---|---|---|
| Internal payment-order key | Relational database key (`BIGSERIAL`) | Internal only | Used for joins and internal persistence; never use as a public API identifier |
| Public transaction ID | UUID `transaction_public_id` | Public transaction reference; tenant authorization still required | Database default `gen_random_uuid()`; unique index across payment orders |
| Internal receipt row key | Relational database key | Internal only | Used for joins; never expose as receipt download identifier |
| Public receipt ID | UUID `receipt_public_id` | Receipt download identifier; lookup is tenant-scoped | Database default `gen_random_uuid()`; unique index across receipts |
| Human-readable receipt number | Business-facing accounting/document number | Display/print and business records | Supplied by trusted, business-approved receipt-number policy; unique per tenant and one receipt per payment order |
| Provider order/payment IDs | Razorpay identifiers | Integration correlation | Provider references with schema uniqueness; not substitutes for EPER public IDs |

A public UUID is an opaque identifier, not an authorization credential. Every receipt lookup must still enforce tenant scope and valid captured-payment state.

## 3. Mainline source audit

Read-only source review at mainline baseline `4697bf7a4718b1d36c211076b4185c5b590fa273` (17-Dec-2026):

| Source | Evidence observed | Limitation |
|---|---|---|
| `eper/packages/payments/migrations/001_payment_transactions.sql` | Payment order internal key; unique provider order/payment references; tenant-scoped idempotency; receipt number unique per tenant; one receipt per payment order | Does not define the public UUID columns |
| `eper/packages/payments/migrations/004_unique_public_payment_identifiers.sql` | Adds non-null UUID public transaction and receipt IDs with `gen_random_uuid()` defaults and unique indexes | File presence does not prove migration applied to a target DB |
| `eper/packages/payments/migrations/005_immutable_receipt_records.sql` | Prevents changes to receipt tenant, payment order, receipt number, public receipt ID and issued time; protects issued document bytes/digest | Does not prove deployed database trigger state |
| `eper/packages/payments/migrations/006_immutable_receipt_transaction_snapshot.sql` | Protects receipt transaction snapshot from mutation | Applied-state proof pending |
| `eper/packages/payments/postgres-payment-store.ts` | Stored order exposes `transactionPublicId`; stored receipt exposes `receiptPublicId` and `receiptNumber`; receipt lookup uses tenant ID + public receipt UUID and captured order status | No applied-schema verification performed in this task |
| `eper/apps/api/payments.ts` | Receipt-number authority receives tenant ID, transaction public ID and provider payment ID; missing or invalid policy result fails closed; receipt URL uses public receipt ID | Approved business policy/configuration and end-to-end issuance not evidenced |
| `eper/tests/postgres-payment-store.integration.test.mjs` | Source asserts UUID format, distinct transaction/receipt IDs, receipt number persistence, single receipt and idempotent reuse | Tests were not executed in this documentation task |
| `eper/tests/postgres-payment-api-route.test.mjs` | Route test source covers public transaction/receipt IDs, receipt lookup and receipt-number-policy unavailable/invalid behavior | Test uses test doubles; not live end-to-end evidence |

## 4. Generation and uniqueness requirements

1. Generate public transaction and receipt IDs using cryptographically strong UUID generation through the database default already present in migration 004.
2. Enforce uniqueness with database unique indexes; application-side random generation alone is insufficient.
3. Keep public transaction ID and public receipt ID distinct. A receipt is a separate issued artifact associated with a payment transaction.
4. Keep internal sequential keys private and do not expose them in URLs or customer-visible API payloads.
5. Keep provider order/payment IDs in their own namespace and fields.
6. Human-readable receipt numbers are not generated from UUIDs and must come from a trusted approved policy.
7. Receipt number uniqueness is tenant-scoped; one payment order may have at most one receipt.
8. Duplicate capture/retry returns the existing receipt identity and number rather than issuing a new receipt.
9. Receipt identity fields become immutable after issuance.
10. Public IDs do not grant access; tenant-scoped authorization is mandatory on every lookup/download.

## 5. Receipt number policy contract

Observed route contract accepts a trusted receipt-number source with input:
- tenant ID,
- public transaction ID,
- provider payment ID.

The source must return a non-empty, trimmed value matching the current receipt-number validation contract. Missing policy, policy exception or invalid/padded output must fail closed before capture persistence with a controlled 503 response.

**Business decision still required:** authoritative numbering scheme, per-tenant or other approved namespace, prefixes, fiscal-year behavior, sequence allocation/concurrency, reset rules (if any), legal/accounting requirements, void/cancel handling, and operational ownership. Do not invent a format, sequence, fiscal-year convention or legal requirement. The database uniqueness constraint is a final integrity guard, not a substitute for an approved allocation policy.

## 6. API and lookup behavior

- Payment/order APIs should return the public transaction ID, not the internal BIGSERIAL key.
- Receipt issuance response returns public receipt ID, human-readable receipt number and receipt download URL.
- Receipt download uses public receipt UUID and tenant-scoped lookup.
- Store lookup must confirm the associated order is captured.
- Invalid UUID format is rejected by the store input contract.
- Unknown ID, wrong tenant and non-captured order must not reveal another tenant's receipt.
- Receipt URL uses the public receipt ID; internal order key must not be accepted as a public receipt identifier.
- Duplicate event or verified-payment retry reuses the existing receipt ID and number.

## 7. Immutability and audit

After receipt issuance, prohibit changes to tenant ID, payment-order association, receipt number, public receipt ID and issued timestamp. Protect document bytes and SHA-256 digest once set. Preserve the transaction snapshot used to issue the receipt. Corrections must follow a separately approved accounting process with an auditable replacement/credit/cancellation record; do not overwrite an issued receipt identity.

## 8. Roles and UX/UI requirements

- **Payer:** sees transaction reference and receipt number; can open the receipt through an authorized link.
- **Finance/Accounts:** searches by receipt number or public transaction reference, reviews issuance status and reprints the same issued document.
- **Tenant Administrator:** searches only tenant-owned transactions/receipts.
- **Platform Operations:** investigates uniqueness conflicts and policy availability without exposing internal sequential keys.
- **Security/Audit Reviewer:** verifies uniqueness constraints, immutable identity and traceability.

### Proposed screen inventory

1. Transaction detail — public transaction reference, provider correlation, status and receipt association.
2. Receipt detail — public receipt ID, human-readable receipt number, issue timestamp and document digest.
3. Receipt search — tenant-scoped filters for receipt number, transaction reference and date/status.
4. Receipt download/preview — stable public receipt route with authorization state.
5. Numbering policy status — configured authority, policy version and health; no invented numbering scheme.
6. Duplicate/retry view — shows reuse of original receipt identity.
7. Identifier conflict/error view — controlled collision/policy failure with support reference.
8. Audit history — issuance and immutable document/identity events.

No complete identifier-management or receipt-search UI was established by the source review. These are proposed UX requirements.

## 9. Proposed acceptance scenarios — NOT RUN

1. New payment order receives a valid public transaction UUID.
2. Public transaction IDs are unique across tenants and orders.
3. Internal payment-order BIGSERIAL key is not exposed in public API responses.
4. New issued receipt receives a valid public receipt UUID.
5. Public receipt ID differs from its associated public transaction ID.
6. Public receipt IDs are unique across all tenants.
7. Receipt number is supplied by the trusted policy, not guessed/generated by the route.
8. Missing receipt-number policy fails closed.
9. Policy exception fails closed.
10. Empty, padded or invalid receipt number fails closed.
11. Receipt number uniqueness is enforced within tenant scope.
12. One payment order cannot receive multiple receipt rows.
13. Concurrent issuance attempts cannot create duplicate receipts.
14. Duplicate capture returns the original public receipt ID and number.
15. Verified-payment retry returns the original receipt identity.
16. Receipt lookup accepts only valid public UUID syntax.
17. Receipt lookup is scoped to authenticated tenant.
18. Cross-tenant receipt lookup does not disclose receipt data.
19. Receipt download requires associated order to be captured.
20. Internal receipt row key is not accepted as public receipt ID.
21. Provider order/payment IDs are not confused with EPER public IDs.
22. Receipt tenant, order association, number, public ID and issued time cannot be mutated.
23. Issued PDF bytes and digest cannot be silently replaced.
24. Receipt transaction snapshot remains immutable.
25. Unique-index collision is handled as a controlled integrity error and investigated safely.
26. Migration from existing records assigns non-null public UUIDs without duplicate values.
27. Actual target DB contains expected unique indexes and immutability triggers.
28. Approved numbering policy defines namespace, concurrency, fiscal-year behavior and ownership.
29. Exact-head unit/API/PostgreSQL concurrency tests pass.
30. Browser tests confirm tenant-scoped transaction/receipt lookup and download.
31. Finance/accounting review accepts receipt numbering and reprint/correction behavior.
32. Approved candidate test-mode transaction produces one stable transaction ID and one stable receipt ID/number.
33. Security, privacy and accessibility review is complete.

## 10. Definition of done

Public transaction and receipt IDs are generated and uniquely constrained in the target DB; internal IDs remain private; tenant-scoped lookup/download is verified; receipt number policy is formally approved and operational; one-order/one-receipt and idempotent retry invariants pass concurrency tests; receipt identity/document/snapshot immutability is verified; migration application and rollback/recovery evidence is recorded; finance/accounting, security, accessibility and browser acceptance are complete; candidate test-mode evidence demonstrates stable IDs and a single receipt. Production activation remains subject to separate authorization.

**Disposition:** Historical baseline remains **30% — Partial — draft PR**. Mainline source contains a durable public UUID foundation, database uniqueness indexes, tenant-scoped receipt lookup, receipt-number policy injection and immutable receipt identity controls. Test sources cover UUID distinction, receipt reuse, uniqueness and policy failure, but were not run here. Applied migration state, approved numbering policy and proven end-to-end issuance remain outstanding.
