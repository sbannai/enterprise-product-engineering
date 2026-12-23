# FUN-009 — UX/UI Design Specification
## Razorpay test-mode order creation

**Historical baseline:** 30% — Partial / draft PR. The source review did not establish a complete checkout or payment-operations UI package.

## 1. Role journeys

- **Payer:** opens an issued invoice, reviews the authoritative outstanding amount, confirms checkout and sees order creation outcome. The client cannot edit the amount.
- **Fee/Accounts Operator:** locates invoice and sees whether an order exists, is being created, or needs reconciliation.
- **Tenant Administrator:** reviews tenant-scoped order references and status without changing amount or bypassing safety controls.
- **Finance/Audit Reviewer:** traces the order to invoice source ID/version and approval timestamp.
- **Platform Operations:** verifies non-production test credential classification and readiness without exposing secret values.

## 2. Screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Invoice payment summary | Show authoritative invoice reference, due amount, INR and payability | Due, partially paid, paid, void, unavailable |
| UI-02 | Confirm checkout | Confirm immutable server-returned amount and environment | Test-mode indicator, blocked, stale invoice |
| UI-03 | Order creation progress | Show reservation and provider request stages | Reserving, creating, created, failed |
| UI-04 | Existing order / retry | Reuse an existing provider order safely | Reused, in progress, idempotency conflict |
| UI-05 | Reconciliation required | Explain ambiguous outcome and prevent duplicate create | Network unknown, provider 5xx, persistence mismatch |
| UI-06 | Definitive failure | Explain safe retry only after definitive rejection | Validation rejection, authentication/config error |
| UI-07 | Payment operations detail | Show order, invoice provenance, idempotency and timestamps | Created, captured downstream, inconsistent |
| UI-08 | Environment/readiness | Show non-production environment and blockers | Test credentials ready, missing source, blocked |

## 3. Interaction rules

- Display amount/currency from trusted server response; never allow editing.
- Display a clear TEST MODE / NON-PRODUCTION label for an authorized test session.
- Require explicit user confirmation before checkout hand-off.
- Disable duplicate submit while request is in progress; reuse the same idempotency key for safe retry.
- When provider outcome is unknown, show reconciliation required and do not offer a “create another order” action.
- When the same order exists, show the existing provider order and safe continuation path.
- Distinguish definitive provider rejection from network timeout, 5xx, malformed response and local persistence failure.
- Never display credentials, authorization headers, secret values or raw provider error bodies.
- Do not imply payment is captured/settled when only an order is CREATED.

## 4. Exception and recovery states

- Invoice unavailable / tenant mismatch: fail closed; do not disclose cross-tenant existence.
- Invoice paid/void/cancelled: checkout disabled with non-sensitive explanation.
- Amount/provenance mismatch: stop; show support reference.
- Missing transaction snapshot: stop; no provider call.
- Idempotency conflict: explain that the request differs from the existing attempt.
- Creation in progress: show pending state; prevent a second create.
- Ambiguous provider outcome: preserve reservation and route to reconciliation; no blind retry.
- Definitive provider rejection: show safe retry only after backend confirms reservation release.
- Provider response malformed: preserve diagnostic correlation; do not invent order ID.
- Persistence completion failure after provider success: reconciliation required.
- Production environment: payment route remains blocked; no checkout CTA.
- Readiness blockers: list missing prerequisite categories without configuration secrets.

## 5. Responsive behavior

**Desktop (1440px):** invoice summary and checkout confirmation side-by-side; order lifecycle timeline and provenance panel; operations table with filters.

**Tablet (768–1024px):** stacked invoice/checkout panels; timeline above detail; operations filters in drawer.

**Mobile (320–430px):** single-column invoice and confirmation; prominent environment banner and amount; full-width confirm action; compact status timeline; reconciliation warning remains visible; no horizontal overflow.

## 6. Accessibility, privacy and trust

Use semantic labels and headings, keyboard-accessible confirmation, visible focus, screen-reader announcements for progress/failure, clear currency/amount formatting, warning text not conveyed by color alone, 44×44 CSS px touch targets and reduced-motion support. Test-mode status must be text, not only a badge color. Never expose secret configuration or raw gateway response payloads.

## 7. Design review checklist

- [ ] UI-01–UI-08 detailed screen designs and state variants complete.
- [ ] Role-based journeys and permission matrix reviewed.
- [ ] Trusted amount is read-only and source provenance is visible to permitted reviewers.
- [ ] Test-mode environment identity is unmistakable.
- [ ] Idempotency and ambiguous-outcome recovery states reviewed.
- [ ] No UI path can bypass the production payment guard.
- [ ] Desktop/tablet/mobile responsive designs reviewed.
- [ ] Editable native design source and SVG/PDF/high-resolution PNG exports committed.
- [ ] Accessibility, privacy, security and finance review evidence attached.
- [ ] Exact-head browser tests and screenshots attached.

**Evidence boundary:** these are proposed target screens and states. No complete checkout UI or screen-level design assets were established in the source review.
