# FUN-010 — UX/UI Design Specification
## Payment verification and captured status

**Historical baseline:** 30% — Partial / draft PR. Existing route/test source does not establish complete user-facing verification screens.

## 1. Role journeys

- **Payer:** returns from provider checkout; EPER verifies the signature and independently retrieves provider payment state. Payer sees PAID only after durable capture succeeds.
- **Fee/Accounts Operator:** searches tenant-scoped payment and sees verification/capture and receipt states separately.
- **Tenant Administrator:** reviews payment status without changing provider evidence or tenant boundaries.
- **Finance/Audit Reviewer:** traces provider order/payment identifiers, trusted amount, immutable snapshot and receipt.
- **Platform Operations:** reviews webhook signature, deduplication, provider/API and persistence outcomes.

## 2. Screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Verification pending | Explain server-side verification is in progress | Pending, timeout, retry-safe |
| UI-02 | Verified payment | Show durable PAID status and provider references | Paid, receipt ready |
| UI-03 | Verification failed | Communicate non-sensitive failure category | Invalid signature, provider unavailable, mismatch |
| UI-04 | Capture conflict | Explain order already captured with another payment | Conflict, escalation |
| UI-05 | Webhook operations | Show event signature and idempotent processing outcome | Accepted, ignored, duplicate, rejected |
| UI-06 | Payment detail | Show immutable order/payment provenance and state timeline | Created, captured |
| UI-07 | Receipt availability | Distinguish capture from receipt PDF persistence | Ready, generating, unavailable, integrity error |
| UI-08 | Operations/readiness | Show subsystem blockers without secret material | Ready in test, blocked, production disabled |

## 3. Interaction rules

- Do not display PAID from a browser redirect or client-side callback alone.
- Verification must complete server-side and durable capture must succeed before PAID is shown.
- Do not expose signature, API secret, webhook secret, raw provider payload or authorization headers.
- Show amount/currency from persisted order/provider-verified response, not browser-supplied values.
- Keep order ID and payment ID visually distinct.
- Show receipt availability independently from payment capture status.
- Safe verification retry must not create another provider order or duplicate receipt.
- Duplicate webhook deliveries must not generate duplicate receipts.
- Make conflict and reconciliation states actionable through a support/reference ID, not a blind retry button.

## 4. Exception and recovery states

- Invalid signature: stop and show verification failed.
- Provider unavailable: status unknown; do not show paid; retry verification only under backend idempotency contract.
- Order/payment mismatch: stop; preserve correlation reference.
- Amount/currency mismatch: stop and escalate.
- Provider status not captured: show pending/unsuccessful according to authoritative status; do not issue receipt.
- Different payment ID on captured order: conflict; do not overwrite.
- Missing immutable snapshot or receipt policy: blocked; do not claim success.
- Duplicate webhook: show already processed; reuse receipt.
- Receipt PDF unavailable after capture: retain PAID status but show receipt document unavailable separately.
- Production payment guard: show payment service unavailable/disabled; never present active checkout.

## 5. Responsive behavior

**Desktop (1440px):** verification status and payment summary in a two-column layout; provider identifiers and provenance in a detail panel; event timeline and receipt panel below.

**Tablet (768–1024px):** stacked status and summary cards; collapsible provenance; receipt panel follows timeline.

**Mobile (320–430px):** single-column status, readable amount and payment references; persistent distinction between PAID and receipt readiness; long IDs wrap safely; no horizontal scrolling.

## 6. Accessibility, privacy and trust

Use semantic status headings, keyboard-accessible retry/navigation, visible focus, live-region announcements for verification progress, clear error text, sufficient contrast, status text independent of color, 44×44 CSS px touch targets and reduced-motion support. Never announce PAID before durable capture success. Mask or truncate provider identifiers in general user views; reveal full values only to authorized operators/auditors.

## 7. Design review checklist

- [ ] UI-01–UI-08 detailed screen designs and interaction states complete.
- [ ] Payer, operator, tenant-admin, finance/audit and operations journeys reviewed.
- [ ] PAID state tied to durable capture response only.
- [ ] Verification failure, provider outage, conflict and receipt-unavailable states designed.
- [ ] Webhook operations view shows signature/deduplication outcome without secret data.
- [ ] Desktop/tablet/mobile responsive designs reviewed.
- [ ] Editable native design source and SVG/PDF/high-resolution PNG exports committed.
- [ ] Accessibility, privacy, security and finance review evidence attached.
- [ ] Exact-head browser tests and screenshots attached.

**Evidence boundary:** this is a target UX specification. Full screen designs and responsive source assets were not established in the mainline source review.
