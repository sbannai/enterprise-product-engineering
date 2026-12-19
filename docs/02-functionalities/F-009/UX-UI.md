# F-009 — UX/UI Design Specification

**Design status:** Initial responsive source added; security/compliance/design review pending.  
**Evidence boundary:** Conceptual audit search and evidence UX. It does not certify runtime-wide coverage, tamper evidence, retention compliance or acceptance.

## Roles
Platform/Security Admin governs audit policy. Customer Admin searches only assigned tenant/application evidence. Auditor/Compliance Reviewer has scoped read/export rights. Support Engineer uses justified time-bound access. Services/workers append events but do not mutate historical records.

## Primary journeys
**Investigate:** select authorized scope → search by time, actor, action, resource or correlation ID → inspect event detail and linked business operation → follow predecessor/hash integrity status → export approved evidence with recorded export action.
**Monitor:** review chain/write health and integrity alerts → inspect failed/degraded audit writes → follow controlled incident workflow.
**Access review:** confirm role and tenant/application scope before any search/export. Sensitive payloads are redacted; no secrets are exposed.

## Screen inventory
| Screen | Purpose |
|---|---|
| Audit overview | Write health, chain status and recent alerts |
| Evidence search | Scoped filters and result list |
| Event detail | Actor, scope, action, target, outcome and correlation |
| Integrity viewer | Hash/predecessor verification and gaps |
| Evidence export | Select approved range/format and record export |
| Retention & access policy | Read policy and authorized retention/hold state |

## States
No results, invalid filter, unauthorized scope, audit service unavailable, write failure, chain mismatch, missing predecessor, export queued/failed, redaction applied, retention hold and access expired. Never imply integrity verified when verification has not run or evidence is incomplete.

## Responsive behavior
Desktop: search/filter column, result table and event detail pane. Tablet: collapsible filters and stacked event detail. Mobile: filter drawer, event cards and vertical evidence timeline; exports require a clear review/confirmation step.

## Accessibility / review
Semantic event timeline, labelled filters, accessible table alternatives, clear UTC/local time labelling, keyboard-operable export, announced integrity status, non-color indicators and contrast review. Verify tenant isolation, redaction, export audit and screen-reader behavior.

## Assets
SVGs are editable vector sources, not native design-project files. PNG/PDF exports, full visual inspection and independent security/compliance review remain outstanding.
