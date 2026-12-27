# F-007 — UX/UI Design Specification

**Design status:** Initial responsive source added; commercial/tax/legal/design review pending.  
**Evidence boundary:** Conceptual price-book and quote-management UX; no price hierarchy, tax rule or market activation is approved by these designs.

## Roles
Platform Commercial Admin governs price books and global defaults. Customer Admin manages approved tenant/application overrides. Finance reviews quote and transaction consistency. Customer sees an authorized quote and breakdown. Tax/Legal reviewer approves market policy outside routine price editing.

## Primary journeys
**Configure:** choose market/currency → select price book → edit product/service price and effective dates → define permitted override → validate conflicts/tax policy → submit for approval → publish immutable version.
**Resolve quote:** select payable item and customer/application context → resolve applicable approved price by controlled precedence → calculate approved discount/tax → show itemized quote → accept and preserve immutable price snapshot.
No valid price or conflicting equal-priority override means reject/unavailable; never silently substitute a currency or arbitrary default.

## Screen inventory
| Screen | Purpose |
|---|---|
| Price book directory | Browse market and version status |
| Price book editor | Edit governed base/market prices |
| Override manager | Manage approved customer/application overrides |
| Tax policy reference | Display approved market tax treatment and source |
| Quote preview | Show itemized price, currency, tax and effective version |
| Price resolution trace | Explain selected price source and precedence |

## States
Draft, pending approval, published, scheduled, expired, conflict, no valid price, tax policy missing, quote expired, stale market data and amount mismatch. Clearly distinguish commercial price from FX conversion and settlement amount. Do not permit checkout if approved tax treatment is unavailable where required.

## Responsive behavior
Desktop: price table with market/version filters and resolution inspector. Tablet: horizontally manageable table or stacked rows. Mobile: price cards and step-based editor; quote breakdown uses a clear itemized vertical layout.

## Accessibility / review
Currency labels must include ISO code, not symbol alone. Inputs have explicit decimal precision and locale guidance. Provide keyboard-operable effective-date controls, error summaries, accessible table headers and non-color status. Market activation requires separate local tax/legal approval.

## Assets
SVGs are editable vector sources, not native design-project files. PNG/PDF exports and owner/legal review remain outstanding.
