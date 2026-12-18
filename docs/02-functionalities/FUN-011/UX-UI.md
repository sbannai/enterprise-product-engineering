# FUN-011 — UX/UI Design Specification
## Webhook authenticity and idempotency

**Historical baseline:** 30% — Partial — draft PR. Mainline source confirms backend/API behavior; no webhook operations UI or complete screen design evidence was established.

## 1. Role journeys

- **Platform Operations:** configures provider endpoint and secret reference, monitors delivery and retries, investigates conflicts.
- **Finance/Accounts:** views the payment and receipt result, not raw secret or untrusted webhook internals.
- **Tenant Administrator:** views tenant-scoped payment outcome only.
- **Security/Audit Reviewer:** traces signature decision, payload digest, duplicate/conflict classification and resulting capture.
- **Payer:** sees payment state only; internal webhook diagnostics remain hidden.

## 2. Screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Endpoint configuration | Show endpoint, subscriptions and secret reference/version | Configured, missing, rotation due |
| UI-02 | Delivery event list | Review incoming events and outcomes | Received, verified, ignored, processed, failed |
| UI-03 | Event detail | Inspect digest, references and validation result | Valid, invalid, malformed |
| UI-04 | Duplicate delivery | Show prior event and reused receipt | Duplicate, acknowledged |
| UI-05 | Event conflict | Explain replay identity reused with changed payload | Conflict, investigation |
| UI-06 | Retry/reconciliation queue | Surface order-not-yet-persisted and transient failures | Retry pending, exhausted, resolved |
| UI-07 | Security/operations dashboard | Monitor signature failures and processing trends | Healthy, degraded, alert |
| UI-08 | Audit trail | Trace configuration and processing decisions | Config changed, verified, rejected |

## 3. Interaction rules

- Never display the webhook secret; display only an approved secret reference/version.
- Show signature verification as a distinct step before payload interpretation.
- Distinguish invalid signature, malformed signed payload, ignored event, duplicate, conflict and successful capture.
- A duplicate must link to the original processing record and existing receipt identity.
- A conflict must not offer a force-process or mark-trusted action.
- Retry only transient/retryable processing failures under the backend policy; do not create a new payment order.
- Tenant-facing views must not expose other tenants' event records or provider payload data.
- Show payment capture and receipt document availability as distinct outcomes.

## 4. Exception and recovery states

- Missing/invalid signature: rejected before parsing; no retry as trusted event.
- Oversized body: rejected with safe reason.
- Malformed signed JSON: rejected; retain only approved diagnostic metadata.
- Unsupported authenticated event: ignored and acknowledged.
- Order not yet persisted: retryable delivery state.
- Amount/order mismatch: conflict; operator investigation.
- Duplicate event: acknowledge and reuse existing receipt.
- Same replay identity with different digest/type: conflict and alert; never silently deduplicate.
- Store outage: transient failure and controlled retry.
- Receipt policy/snapshot unavailable: fail closed and escalate.
- Production guard: payment webhook route remains blocked; no activation control in this UI.

## 5. Responsive behavior

**Desktop (1440px):** event table with filters and signature/processing columns; detail panel with validation timeline, digest and payment correlation; separate retry queue.

**Tablet (768–1024px):** stacked event list/detail; filters in drawer; digest wraps safely; conflict and retry state remain prominent.

**Mobile (320–430px):** compact event cards, status text, truncated references with accessible copy action, vertical event timeline and no horizontal overflow. Secret material is never displayed on any viewport.

## 6. Accessibility, privacy and security

Use semantic headings, keyboard-operable filters/actions, visible focus, live-region status announcements, status text independent of color, 44×44 CSS px touch targets, reduced-motion support and safe truncation/copy of identifiers. Avoid exposing complete raw payloads in general operations views. Enforce tenant/platform role boundaries server-side; UI filtering is not authorization.

## 7. Design review checklist

- [ ] UI-01–UI-08 detailed screen designs and state variants complete.
- [ ] Platform operations, finance, tenant-admin and audit journeys reviewed.
- [ ] Secret reference/version shown without secret values.
- [ ] Invalid, ignored, duplicate, conflict, retry and processed states designed.
- [ ] No force-process or signature bypass path exists.
- [ ] Retry queue and alert ownership are clear.
- [ ] Desktop/tablet/mobile responsive designs reviewed.
- [ ] Native editable design source and SVG/PDF/high-resolution PNG exports committed.
- [ ] Security, privacy, accessibility and operations review evidence attached.
- [ ] Exact-head browser tests and screenshots attached.

**Evidence boundary:** all screens above are proposed. No existing webhook operations UI or screen-level design assets were evidenced in the source review.
