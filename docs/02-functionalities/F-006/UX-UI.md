# F-006 — UX/UI Design Specification

**Design status:** Initial responsive source added; finance/security/design review pending.  
**Evidence boundary:** Conceptual receipt integrity UX. It does not certify persistence, immutability, byte stability or acceptance.

## Roles
Customer / Student retrieves own authorized receipt. Fee Accountant / Finance User inspects transactions and receipt lineage. Auditor reviews read-only evidence. Support investigates scoped exceptions. Receipt service performs controlled issuance and integrity checks.

## Primary journeys
**Issuance:** verified payment event → validate tenant/application/transaction relationship → resolve idempotency identity → return existing canonical receipt if present → build immutable snapshot → persist original bytes and digest atomically → record audit/event.
**Retrieval:** locate receipt → authorize ownership/scope → fetch stored original bytes → verify digest → deliver same bytes and record download outcome.
**Correction/refund:** create separately attributable adjustment linked to original; never silently overwrite the issued receipt or snapshot.

## Screen inventory
| Screen | Purpose |
|---|---|
| Receipt list | Search authorized receipts by receipt/payment reference and date |
| Receipt detail | Display immutable snapshot and verification status |
| Integrity panel | Show canonical identity, digest and storage state |
| Adjustment history | Link refunds/corrections to original receipt |
| Download view | Retrieve stored original document after authorization |

## States
Pending issuance, issued, duplicate request resolved to existing receipt, integrity verified, integrity mismatch, storage unavailable, generation failed, unauthorized retrieval, adjustment pending/recorded and retention/legal hold. A mismatch must block normal delivery and raise an investigation state; never silently regenerate altered bytes.

## Responsive behavior
Desktop: receipt table with detail/integrity side panel. Tablet: stacked detail sections. Mobile: receipt cards, concise immutable snapshot summary, expandable digest/lineage and accessible download control.

## Accessibility / review
Readable document preview, labelled amount/currency and receipt ID, keyboard-accessible download/history, announced verification state, non-color status and screen-reader-friendly adjustment lineage. Validate PDF accessibility and exact repeat-download byte stability separately.

## Assets
SVGs are editable vector sources, not native design-project files. PNG/PDF design exports and owner sign-off remain outstanding.
