# FUN-012 Asset and Evidence Status

**Historical baseline:** 30% — Partial — draft PR (inventory record; retained, not remeasured).

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | Identifier model, uniqueness, policy and immutability |
| UX/UI specification | Included | Role journeys, UI-01–UI-08, responsive and exception states |
| Editable Mermaid workflow | Included | Create transaction ID → allocate receipt number → issue receipt |
| Architecture infographic SVG | Included | Internal/public/provider/business identifier boundaries |
| Desktop wireframe SVG | Included | Concept only |
| Tablet wireframe SVG | Included | Concept only |
| Mobile wireframe SVG | Included | Concept only |
| Detailed UI-01–UI-08 designs | Pending | No complete receipt UX evidenced |
| Native editable design source | Pending | Not included |
| PDF design exports | Pending | Not generated |
| High-resolution PNG exports | Pending | Not generated |
| Public transaction UUID schema | Source exists | Migration 004 adds UUID/default/unique index |
| Public receipt UUID schema | Source exists | Migration 004 adds UUID/default/unique index |
| Receipt-number tenant uniqueness | Source exists | Migration 001 unique (tenant_id, receipt_number) |
| One receipt per payment order | Source exists | Migration 001 unique (payment_order_id) |
| Receipt identity immutability | Source exists | Migration 005 trigger source |
| Receipt snapshot immutability | Source exists | Migration 006 trigger source |
| Tenant-scoped public receipt lookup | Source exists | Store filters tenant and captured order |
| Trusted receipt-number policy contract | Source exists | Route fails closed if unavailable/invalid |
| UUID / receipt reuse integration tests | Test source exists | Not run in this documentation task |
| API route/policy tests | Test source exists | Test doubles; not run |
| Applied migration / index / trigger proof | Pending | File presence is not DB-state evidence |
| Approved numbering policy | Pending | Scheme, namespace, sequence, fiscal year, ownership undecided/unproven |
| Candidate test-mode issuance evidence | Pending | No approved live provider test evidenced |
| Browser/security/accessibility review | Pending | No evidence attached |
| Finance/accounting acceptance | Pending | Formal approval required |

## Mainline source reviewed

- eper/packages/payments/postgres-payment-store.ts
- eper/packages/payments/migrations/001_payment_transactions.sql
- eper/packages/payments/migrations/004_unique_public_payment_identifiers.sql
- eper/packages/payments/migrations/005_immutable_receipt_records.sql
- eper/packages/payments/migrations/006_immutable_receipt_transaction_snapshot.sql
- eper/apps/api/payments.ts
- eper/tests/postgres-payment-store.integration.test.mjs
- eper/tests/postgres-payment-api-route.test.mjs

## Evidence boundary

Source confirms UUID columns/defaults/unique indexes, tenant-scoped lookup, receipt-number policy injection and immutable receipt identity. Test source exists but was not executed. No applied-schema proof, formally approved receipt-number policy, end-to-end issuance evidence or complete user-facing receipt UX is established.

## Completion rule

Do not mark FUN-012 complete until target DB uniqueness indexes and immutability triggers are verified, business-approved numbering policy is operational, tenant-scoped lookup and stable retry behavior pass exact-head tests, finance/accounting accepts issuance/reprint/correction, approved candidate test-mode evidence confirms stable unique IDs and one receipt, and detailed responsive UI plus security/accessibility review are recorded.
