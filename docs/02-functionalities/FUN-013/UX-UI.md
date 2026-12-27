# FUN-013 — UX/UI Design Specification
## Downloadable receipt PDF

**Historical status:** Partial — integration or acceptance evidence outstanding. No verified historical percentage supplied.

## 1. Role journeys

- **Payer:** payment is verified; receipt availability appears; downloads the canonical receipt.
- **Finance/Accounts:** searches by receipt number or transaction reference and retrieves/reprints the same issued document.
- **Tenant Administrator:** views only tenant-owned receipts.
- **Platform Operations:** monitors generation, persistence and integrity failures; does not overwrite issued documents.
- **Security/Audit Reviewer:** traces generation, digest verification and authorized download.

## 2. Screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Payment confirmation | Show payment and receipt status separately | Captured, receipt pending, available |
| UI-02 | Receipt detail | Show receipt metadata and preview | Available, unavailable |
| UI-03 | Download action | Download canonical PDF | Idle, preparing, downloading, complete |
| UI-04 | Receipt pending | Explain document generation/recovery state | Pending, retryable failure |
| UI-05 | Integrity failure | Explain unavailable/corrupt document safely | Digest mismatch, support required |
| UI-06 | Finance receipt search | Find and reprint canonical receipt | Results, empty, unauthorized |
| UI-07 | Operations integrity queue | Investigate document failures | Generation, persistence, digest failure |
| UI-08 | Audit detail | Trace issuance and download evidence | Generated, persisted, verified, downloaded |

## 3. Interaction rules

- Distinguish payment capture from receipt PDF availability.
- Download is available only after verified captured payment and authorized tenant lookup.
- Use public receipt UUID as stable route identity; display human-readable receipt number as the business reference.
- Retry download using the same receipt ID; do not issue a new receipt.
- Never silently regenerate from mutable invoice/cart state.
- If PDF bytes are missing, show pending/recovery only when trusted immutable snapshot exists and backend can persist the canonical bytes.
- Do not expose raw digest mismatch internals or other tenant metadata to the payer.
- Finance reprint retrieves the canonical stored bytes; it does not replace them.
- Integrity failure disables download and provides safe support/correlation reference.

## 4. Exception and recovery states

- Payment not captured: receipt unavailable; direct user to payment status.
- Receipt not found: generic not-found state.
- Document not yet persisted: pending generation/recovery state.
- Snapshot unavailable: fail closed; operations reconciliation required.
- PDF persistence failure: retryable operations state; no success claim.
- Digest missing/invalid/mismatch: disable download; preserve bytes and investigate.
- Cross-tenant request: no data disclosure.
- Browser/network interruption: retry same public receipt URL.
- Production guard: do not expose a production activation or bypass control.

## 5. Responsive behavior

**Desktop (1440px):** receipt preview beside metadata, clear download action, payment/receipt state timeline and finance search table.

**Tablet (768–1024px):** stacked preview and metadata panels, full-width download action, filters in collapsible panel.

**Mobile (320–430px):** one-column receipt summary, visible download action, safe wrapping of identifiers, progress and retry states announced accessibly; PDF opens using supported device viewer. No horizontal overflow.

## 6. Accessibility, privacy and security

Use keyboard-operable download/search, visible focus, semantic labels, live-region progress and failure announcements, status text independent of color, reduced-motion support and 44×44 CSS px touch targets. PDF itself should have selectable text, logical reading order, meaningful document title and accessible metadata where supported by the chosen renderer. Do not expose internal DB IDs or cross-tenant receipt information. Server-side authorization and digest verification are mandatory.

## 7. Design review checklist

- [ ] UI-01–UI-08 detailed screen designs and state variants complete.
- [ ] Payer, finance, tenant-admin, operations and audit journeys reviewed.
- [ ] Captured-payment and receipt-document states clearly distinguished.
- [ ] Pending, unavailable, integrity-failure and retry states designed.
- [ ] Reprint uses canonical bytes; no overwrite/force-regenerate path.
- [ ] Desktop/tablet/mobile designs reviewed.
- [ ] PDF accessibility and supported-reader rendering reviewed.
- [ ] Native editable design source and SVG/PDF/high-resolution PNG exports committed.
- [ ] Security, privacy, accessibility and finance review evidence attached.
- [ ] Exact-head browser download screenshots and test evidence attached.

**Evidence boundary:** all screens are proposed. Mainline source proves route and renderer logic, not complete customer-facing receipt UX or approved browser download.
