# F-016 — UX/UI Design Specification

**Design status:** Initial responsive design source added; product, privacy/security and UI review pending.  
**Historical baseline:** 10% (27-Nov-2026); preserved without remeasurement.  
**Evidence boundary:** Repository foundations exist, but this design does not claim end-to-end or deployed completion.

## Roles and access
Customer Reporter creates and tracks own permitted tickets. Customer Admin views tenant-scoped tickets and authorized replies. Support Agent triages and responds. Triage Lead confirms severity/P1 and duplicate disposition. Engineering Owner manages only authorized work. Security/Privacy Responder handles restricted reports. Auditor reviews immutable history. Platform Admin governs global policy. Exact grants must reconcile with F-004.

## Primary journeys
**Customer submission:** choose defect/support/feedback/feature request → enter description, impact, expected/actual, environment and permitted evidence → submit → receive stable ticket ID → view only customer-visible status/replies.
**Internal triage:** support queue → validate trusted tenant/application scope → classify → request clarification → confirm severity with rationale/evidence → link duplicate to canonical issue → assign and prioritize → preserve audit history.
**P1 checkpoint:** restricted query counts only distinct, evidence-backed, explicitly confirmed P1 defects. Duplicate reports do not increase count; feedback/questions/features do not count unless qualified as defects. 100 is a triage checkpoint, not automatic approval for new development.
**Sensitive report:** security/privacy report routes to restricted responders; never expose details in ordinary customer queues.

## Screen inventory
| Screen | Purpose |
|---|---|
| Customer ticket centre | Own/authorized tickets and status |
| Submit ticket/feedback | Record type, impact, reproduction and evidence |
| Ticket detail | Customer-visible timeline and replies |
| Admin support queue | Filtered tenant-scoped triage |
| Triage workspace | Classification, severity, owner and duplicate link |
| P1 register | Distinct confirmed P1 count with evidence drill-through |
| Restricted security queue | Limited-access security/privacy handling |
| Audit/evidence history | Immutable actions, linked PR/test/release evidence |

## States
New, needs triage, clarification requested, confirmed, duplicate, not a defect, prioritized, in progress (only when authorized), fix ready, verification, resolved, closed, reopened, restricted, attachment quarantined, reply internal/customer-visible, SLA overdue and count reconciliation required. Map proposed lifecycle labels to actual persisted enum; do not imply missing persisted states exist.

## Responsive behavior
Desktop: customer ticket list/detail; support queue with filters and triage detail; P1 evidence register. Tablet: collapsible queue filters and stacked details. Mobile: customer-first ticket cards and submission steps; sensitive admin triage/reclassification controls require explicit authorization and clear confirmation.

## Accessibility / review
Keyboard-operable forms and queue, labelled attachment state, clear customer-visible vs internal reply distinction, accessible severity/status labels, error summary and focus management, chart-free distinct-count explanation, contrast and screen-reader validation. Prevent secret/PII overcollection in attachments and descriptions.

## Traceability and assets
Map UI actions to ticket API, authorization, PostgreSQL store, migrations, audit, tests and canonical issue register. Existing implementation presence and test sources are not execution evidence. SVGs are editable vector sources, not native design projects. PDF/PNG exports, rendered review, exact-head test evidence and owner/security/privacy approval remain pending.
