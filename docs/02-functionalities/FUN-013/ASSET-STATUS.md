# FUN-013 Asset and Evidence Status

**Historical status:** Partial — integration or acceptance evidence outstanding. No verified historical percentage supplied.

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | PDF generation, storage, integrity and download contract |
| UX/UI specification | Included | Role journeys, UI-01–UI-08, responsive and exception states |
| Editable Mermaid workflow | Included | Verify payment → render → persist → digest verify → download |
| Architecture infographic SVG | Included | Renderer, PostgreSQL bytes/digest and tenant-scoped route |
| Desktop wireframe SVG | Included | Concept only |
| Tablet wireframe SVG | Included | Concept only |
| Mobile wireframe SVG | Included | Concept only |
| Detailed UI-01–UI-08 designs | Pending | No complete receipt UX evidenced |
| Native editable design source | Pending | Not included |
| PDF design exports | Pending | Not generated |
| High-resolution PNG exports | Pending | Not generated |
| PDF renderer and pagination logic | Source exists | Mainline route source reviewed |
| Text wrapping and page-break handling | Source exists | 27 rendered lines per page in current source |
| PDF byte persistence | Source exists | PostgreSQL BYTEA + SHA-256 |
| Idempotent same-byte persistence | Source exists | Changed-byte conflict behavior in store |
| PDF digest validation on download | Source exists | Fail-closed integrity check |
| Tenant-scoped public receipt download | Source exists | Captured order required |
| Production download guard | Source exists | HTTP 503 before side effects |
| Multi-page/long-text renderer tests | Test source exists | Not run in this documentation task |
| Digest mismatch route test | Test source exists | Not run in this documentation task |
| Store persistence/immutability tests | Test source exists | Not run in this documentation task |
| Dedicated pagination regression | Pending | Explicit inventory closure item |
| Applied DB schema/constraint/trigger proof | Pending | Migration files are not applied-state evidence |
| Approved end-to-end candidate download | Pending | No approved test-mode evidence |
| Browser/accessibility/PDF reader review | Pending | No evidence attached |
| Finance/security acceptance | Pending | Formal review required |

## Mainline source reviewed

- eper/apps/api/payments.ts
- eper/packages/payments/postgres-payment-store.ts
- eper/packages/payments/migrations/003_receipt_document_bytes.sql
- eper/packages/payments/migrations/005_immutable_receipt_records.sql
- eper/tests/payment-gateway.test.mjs
- eper/tests/postgres-payment-api-route.test.mjs
- eper/tests/postgres-payment-store.integration.test.mjs
- eper/tests/payment-production-guard.test.mjs

## Evidence boundary

Source confirms renderer/pagination logic, exact PDF byte persistence, SHA-256 validation and tenant-scoped download. Test source covers multi-page rendering, long text, stable bytes, digest mismatch and immutable persistence; no tests were executed here. Dedicated pagination regression, applied schema proof, approved end-to-end candidate download and full receipt UX remain outstanding.

## Completion rule

Do not mark FUN-013 complete until exact-head pagination and storage/download tests pass, PDF output is reviewed in supported readers, applied schema and immutability controls are evidenced, authorized tenant-scoped browser download succeeds using a canonical immutable snapshot, digest integrity is verified, candidate test-mode evidence is approved, and detailed responsive UI plus finance/security/accessibility review is recorded.
