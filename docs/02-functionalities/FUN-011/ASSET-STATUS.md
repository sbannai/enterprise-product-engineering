# FUN-011 Asset and Evidence Status

**Historical baseline:** 30% — Partial — draft PR (27-Nov-2026 inventory; retained, not remeasured).

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | HMAC, replay identity, duplicate/conflict and capture invariants |
| UX/UI specification | Included | Role journeys, UI-01–UI-08, responsive and exception behavior |
| Editable Mermaid workflow | Included | Authenticate → validate → deduplicate → capture |
| Architecture infographic SVG | Included | Provider signature boundary and PostgreSQL event ledger |
| Desktop wireframe SVG | Included | Concept only |
| Tablet wireframe SVG | Included | Concept only |
| Mobile wireframe SVG | Included | Concept only |
| Detailed UI-01–UI-08 screen designs | Pending | No webhook operations UI established |
| Native editable design source | Pending | Not included |
| PDF design exports | Pending | Not generated |
| High-resolution PNG exports | Pending | Not generated |
| Raw-body HMAC verification | Source exists | Mainline route source reviewed |
| Captured event validation | Source exists | Mainline route source reviewed |
| Payload digest replay identity | Source exists | SHA-256 of exact signed raw bytes |
| PostgreSQL duplicate/conflict detection | Source exists | Event type and payload digest comparison |
| Atomic capture and one-receipt persistence | Source and test coverage exist | Exact-head DB execution pending |
| Signature/duplicate/conflict route tests | Source exists | Not executed in this documentation task |
| Concurrent duplicate store tests | Source exists | Not executed in this documentation task |
| Provider endpoint/subscription configuration | Not evidenced | Needs approved operations evidence |
| Secret provenance and rotation runbook | Not evidenced | Secret values must never be documented |
| Retry/alert/reconciliation runbook | Not evidenced | Owner and escalation evidence pending |
| Approved candidate test-mode webhook delivery | Not evidenced | Explicit approval and redacted correlated evidence required |
| Applied schema/unique constraint proof | Pending | Migration presence is not applied-state evidence |
| Browser/accessibility/security review | Pending | No evidence attached |
| Operations/business acceptance | Pending | Separate review and approval required |

## Mainline source reviewed

- eper/apps/api/payments.ts
- eper/packages/payments/postgres-payment-store.ts
- eper/packages/payments/migrations/001_payment_transactions.sql
- eper/tests/payment-gateway.test.mjs
- eper/tests/postgres-payment-api-route.test.mjs
- eper/tests/postgres-payment-store.integration.test.mjs
- eper/tests/payment-production-guard.test.mjs
- eper/tests/payment-readiness.test.mjs

## Evidence boundary

Source review confirms raw-body HMAC and PostgreSQL event deduplication logic. Test source exists but was not run. No live provider delivery, webhook endpoint/subscription configuration, secret rotation, actual database schema verification or operations runbook was evidenced. Production payment routes remain blocked.

## Completion rule

Do not mark FUN-011 complete until signature validation and raw-body replay semantics pass exact-head tests, PostgreSQL duplicate/conflict and concurrency invariants are verified, provider endpoint/subscription and secret lifecycle are approved, retry/alert/reconciliation operations are evidenced, an approved candidate test-mode webhook delivery is correlated to one durable payment/receipt, and detailed responsive UI plus security/accessibility/operations acceptance are recorded.
