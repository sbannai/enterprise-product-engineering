# FUN-012 — UX/UI Design Specification
## Unique transaction and receipt identifiers

**Historical baseline:** 30% — Partial — draft PR. Source confirms identifier and persistence foundations; complete finance/customer receipt UX was not established.

## 1. Role journeys

- **Payer:** completes payment, sees stable public transaction reference, then accesses the issued receipt using its public receipt ID and tenant-authorized route.
- **Finance/Accounts:** searches by human-readable receipt number or public transaction reference; opens/reprints the same immutable receipt.
- **Tenant Administrator:** views only tenant-scoped transactions and receipts.
- **Platform Operations:** monitors numbering policy health and investigates uniqueness/persistence errors.
- **Security/Audit Reviewer:** traces public identifiers to internal records under controlled privileged access and verifies immutability.

## 2. Screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Transaction detail | Show stable public transaction reference and status | Created, captured, failed |
| UI-02 | Receipt detail | Show receipt UUID, number, issue date and digest | Issued, unavailable |
| UI-03 | Receipt search | Search by receipt number or transaction reference | Results, empty, unauthorized |
| UI-04 | Receipt preview/download | Access stable issued document | Available, missing, forbidden |
| UI-05 | Numbering policy status | Show policy reference/version and health | Ready, unconfigured, unavailable |
| UI-06 | Duplicate/retry detail | Explain receipt identity reuse | First issue, duplicate delivery, retry |
| UI-07 | Identifier conflict | Explain controlled uniqueness/policy failure | Conflict, investigation |
| UI-08 | Audit history | Trace issuance and document events | Issued, immutable, correction reference |

## 3. Display and interaction rules

- Label public transaction ID, public receipt ID and human-readable receipt number distinctly.
- Never display internal BIGSERIAL identifiers to customers or tenant users.
- Do not label provider order/payment references as EPER transaction IDs.
- Copy actions must copy the exact displayed identifier and announce success accessibly.
- Receipt number is display/print friendly; public receipt UUID is the stable download lookup key.
- A retry/duplicate must display the original receipt number and link, not create a new receipt.
- Show receipt issuance separately from payment capture and PDF availability.
- Do not expose another tenant's existence through search/error messages.
- Never offer editing of an issued receipt identity; corrections require separately governed accounting workflow.

## 4. Exception and recovery states

- Numbering policy unconfigured/unavailable: show pending receipt issuance with safe support reference; do not fabricate a receipt number.
- Invalid policy output: fail closed and alert operations.
- Unique constraint conflict: show controlled failure and correlation reference; do not silently retry with a guessed number.
- Receipt row absent after captured state: show reconciliation required, not a fabricated receipt.
- Cross-tenant/unauthorized lookup: generic not-found/forbidden behavior consistent with security policy.
- Receipt document absent: distinguish identity issued from PDF not yet available.
- Duplicate capture/retry: show original identity and document.
- Correction/void: link to a separately approved accounting record; preserve original receipt history.

## 5. Responsive behavior

**Desktop (1440px):** transaction/receipt summary side by side, searchable receipt table, identifier copy controls and audit timeline.

**Tablet (768–1024px):** stacked summary cards, filters in collapsible panel, receipt metadata in two-column layout where space permits.

**Mobile (320–430px):** vertically stacked identifier labels and values, wrap long UUIDs safely, accessible copy controls, single-column receipt history and full-width download action. No horizontal overflow.

## 6. Accessibility, privacy and security

Use semantic labels, keyboard-operable search/copy/download, visible focus, live status announcements, status text independent of color, reduced-motion support and 44×44 CSS px touch targets. Do not expose internal database keys. Server-side authorization must scope receipt access to tenant and captured payment; obscurity of UUIDs is not authorization.

## 7. Design review checklist

- [ ] UI-01–UI-08 detailed screen designs and interaction states complete.
- [ ] Payer, finance, tenant-admin, operations and audit journeys reviewed.
- [ ] Internal IDs, public UUIDs, provider IDs and receipt number visually distinct.
- [ ] Duplicate/retry and receipt-unavailable states designed.
- [ ] Numbering policy health and failure states designed without revealing secret configuration.
- [ ] Cross-tenant lookup behavior reviewed.
- [ ] Desktop/tablet/mobile designs reviewed.
- [ ] Native editable design source and SVG/PDF/high-resolution PNG exports committed.
- [ ] Security, privacy, accessibility and finance/accounting review evidence attached.
- [ ] Exact-head browser tests and screenshots attached.

**Evidence boundary:** these screens are proposed. Existing source proves backend contracts and identifiers, not a complete user-facing receipt search/detail experience.
