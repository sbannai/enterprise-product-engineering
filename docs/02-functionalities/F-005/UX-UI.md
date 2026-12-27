# F-005 — UX/UI Design Specification

**Design status:** Initial responsive design source added; finance/security/design review pending.  
**Evidence boundary:** Conceptual checkout, transaction and receipt UX. Sandbox-only validation remains required; no live provider activation is implied.

## Roles
Customer / Student / Applicant pays an authorized payable item and retrieves own receipt. Fee Accountant / Finance User reviews authorized transactions and reconciliation. Customer Admin configures permitted application settings. Platform Admin governs provider policy. Support sees scoped, justified diagnostics.

## Primary journeys
**Checkout:** select payable item → server resolves amount/currency → review itemized summary → confirm → provider checkout → independent verification → durable transaction record → receipt issuance → authorized receipt download.
**Exceptions:** pending/unknown outcomes remain pending until verified or reconciled; failed payments show safe retry guidance; duplicate callback/retry resolves idempotently; no receipt is shown as paid until durable verification.
**Finance:** filter transactions → inspect sanitized provider reference and status → reconcile eligible uncertain transaction → review audit trail.

## Screen inventory
| Screen | Purpose |
|---|---|
| Payables | List authorized invoices/fees and due status |
| Checkout review | Show trusted amount, currency, line items and terms |
| Payment handoff/status | Show provider handoff and pending/success/failure |
| Transaction detail | Show verified state and reconciliation status |
| Receipt detail | Show immutable receipt identity and download |
| Finance/reconciliation | Scoped transaction search and exceptions |

## States and safeguards
Loading, no payable items, expired quote, amount mismatch, provider unavailable, redirect returned but verification pending, verified success, declined, timeout/unknown, duplicate callback, reconciliation required, receipt generation failure and download authorization failure. Never trust browser redirect or client-supplied amount as payment proof. Do not issue a paid receipt before independent verification and durable recording.

## Responsive behavior
Desktop: payable list and checkout summary side-by-side; finance table with detail pane. Tablet: stacked checkout summary and status panel. Mobile: one-column checkout, clear amount/currency hierarchy, provider handoff status and accessible receipt download.

## Accessibility / review
Announce payment status changes to assistive technology, provide clear focus after provider return, accessible validation/error summary, non-color status text, keyboard-operable actions and sufficient contrast/touch targets. Verify PDF/receipt readability and authorization of every download.

## Assets
Responsive SVGs are editable vector sources, not native design files. PNG/PDF exports, provider sandbox E2E evidence and design-owner approval remain outstanding.
