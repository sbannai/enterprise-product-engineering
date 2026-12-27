# FUN-014 — UX/UI Design Specification
## Checkout basket line items and adjustments

**Historical baseline:** 25% — Partial — contract / draft PR. Mainline proves a backend snapshot contract, not a complete checkout UI.

## 1. Role journeys

- **Payer/Customer:** reviews each item, quantity, unit price, discounts, taxes, fees, shipping and final payable amount before confirming payment.
- **Commerce/Checkout Operator:** maintains catalog/cart pricing and approved promotions in the owning commerce application.
- **Fee Accountant:** maintains fee components and approved concessions in the authoritative fee system.
- **Tenant Administrator:** views tenant-owned transaction detail and source provenance.
- **Finance/Accounts:** reconciles basket, order, payment and receipt values.
- **Platform Operations:** monitors authority health and validation failures without altering amounts.
- **Security/Audit Reviewer:** checks source identity/version, approval timestamp and snapshot immutability.

## 2. Screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Checkout basket summary | Display trusted itemized basket | Ready, empty, loading |
| UI-02 | Line item detail | Review description, SKU, quantity and price | Valid, unavailable, changed |
| UI-03 | Adjustment breakdown | Show discount, tax, shipping, fee and concession | Applied, pending approval, rejected |
| UI-04 | Final payable review | Confirm reconciled total before payment | Ready, mismatch, stale |
| UI-05 | Source/version detail | Show approved source reference to authorized staff | Approved, expired, unavailable |
| UI-06 | Stale basket/repricing | Require refresh when source version changes | Reprice required, refreshed |
| UI-07 | Authority unavailable | Explain safe retry/no-payment state | Timeout, unavailable, malformed |
| UI-08 | Immutable order snapshot | View basket captured for a payment order | Reserved, immutable |
| UI-09 | Finance reconciliation | Compare order, capture and receipt lines | Matched, mismatch, investigation |

## 3. Display and interaction rules

- Display line descriptions, quantities, unit prices and line totals separately.
- Show adjustment kind and signed effect clearly; discounts/concessions reduce payable total.
- Show currency and exact payable amount from the trusted source.
- Reconcile visible lines and adjustments to the final total before enabling payment.
- Do not accept a client-side total as payment authority; any browser edits are requests to the owning application, which must recalculate server-side.
- Distinguish editable pre-checkout basket from immutable order-time snapshot.
- If source version changes, require refresh/review; do not silently change an already reserved order.
- Do not display internal source credentials or sensitive authority payloads.
- Provide accessible line-item summaries on small screens without losing totals or adjustment meaning.

## 4. Exception and recovery states

- Empty ECOMMERCE basket: prevent payment and explain that no payable items exist.
- Invalid quantity/price/line arithmetic: block checkout and request authoritative refresh.
- Discount/concession invalid or unapproved: exclude from trusted snapshot; explain recalculation without exposing privileged approval internals.
- Total mismatch: block payment; never choose client value or source total arbitrarily.
- Stale basket: refresh from authoritative source and require customer review.
- Authority timeout/unavailable: no order creation; retry same transaction lookup safely.
- Tenant/reference mismatch: fail closed and surface safe support reference.
- Unsupported currency/status: block payment.
- General summary-only transaction: display authoritative summary amount and label transaction type correctly.
- After order reservation: show snapshot as read-only; basket changes require a new approved checkout flow.

## 5. Responsive behavior

**Desktop (1440px):** item table with quantity, unit price and line total; adjustment panel and payable summary in a sticky side panel; source/version details available to authorized staff.

**Tablet (768–1024px):** item rows become stacked cards; adjustment summary remains visible near total; approval/provenance details collapse into a secondary panel.

**Mobile (320–430px):** one item per card with quantity and line total; adjustment list is vertically stacked; final total and payment review remain visible; no horizontal overflow. Long descriptions wrap and monetary values remain aligned/readable.

## 6. Accessibility, privacy and security

Use semantic table headers or equivalent card labels, keyboard-operable quantity controls, visible focus, live announcements for recalculated totals and validation errors, status text independent of color, reduced-motion support and 44×44 CSS px touch targets. Announce currency and signed adjustment meaning to screen readers. Never rely on client-side calculations or UI hiding for security; server-side tenant and source authorization is mandatory.

## 7. Design review checklist

- [ ] UI-01–UI-09 detailed screen designs and states complete.
- [ ] Customer, commerce operator, fee accountant, finance and audit journeys reviewed.
- [ ] Item, adjustment and payable total reconciliation clearly visible.
- [ ] Discounts/concessions are visually and semantically distinguished from charges.
- [ ] Stale basket, authority failure and total mismatch states designed.
- [ ] Editable basket and immutable reserved snapshot are clearly distinguished.
- [ ] Desktop/tablet/mobile designs reviewed.
- [ ] Native editable design source and SVG/PDF/high-resolution PNG exports committed.
- [ ] Security, privacy, finance and accessibility review evidence attached.
- [ ] Exact-head browser screenshots and end-to-end basket/order/receipt reconciliation attached.

**Evidence boundary:** all screens are proposed. Source review found no complete checkout basket screen or connected owning application UI.
