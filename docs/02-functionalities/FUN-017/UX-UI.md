# FUN-017 — UX/UI Design Specification
## Permission-change audit events

**Historical baseline:** 40% — Partial — automated tests (27-Nov-2026 inventory; retained without remeasurement). This capability primarily produces backend evidence. Its user interfaces must support controlled review and investigation without exposing secrets or bypassing authorization.

## 1. Role journeys

- **Tenant administrator:** reviews permission changes within the authorized tenant/application scope and understands whether a change was applied, denied, pending or unchanged.
- **Security administrator:** investigates suspicious grants/revocations, repeated denials, privileged changes and audit-integrity alerts.
- **Auditor/compliance reviewer:** traces actor, subject, permission, scope, approval and before/after state using read-only evidence.
- **Approver:** reviews a pending permission-change request and records approve/reject with reason; approval is distinct from application.
- **Support operator:** views only approved scoped evidence and uses explicit, time-bounded elevation where authorized.
- **Platform operator:** monitors audit writer health, outbox/backlog where used, chain verification and reconciliation status.

## 2. Proposed screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Permission change audit register | Search/filter permission-change events | Loaded, empty, partial, unavailable |
| UI-02 | Permission change event detail | Inspect actor, subject, scope and state delta | Applied, denied, no-op, failed |
| UI-03 | Approval/change request timeline | Correlate request, approval and final application | Pending, approved, rejected, applied |
| UI-04 | Actor/subject activity | Review scoped permission history | Events found, none, access denied |
| UI-05 | Permission and role change comparison | Safely compare before/after state | Changed, unchanged, redacted |
| UI-06 | Audit integrity status | Review hash-chain verification | Verified, gap, mismatch, stale, unknown |
| UI-07 | Audit writer health | Review durable append and backlog | Healthy, degraded, blocked |
| UI-08 | Coverage and evidence matrix | Map permission mutation paths to test/evidence | Covered, partial, missing |
| UI-09 | Export and retention controls | Request scoped export under policy | Pending, ready, expired, denied |

## 3. Core interactions

- Filters include date/time range, actor, subject, permission/role, tenant/application scope, action, outcome and correlation ID.
- Search and detail endpoints enforce the viewer's current tenant/application permission on every request.
- Event detail displays immutable event identity, trusted scope, actor, target, decision, result, reason code and correlation references.
- Before/after deltas are read-only, minimized and redacted; secrets and raw credentials are never displayed.
- Approval UI clearly separates decision approval from the subsequent permission mutation.
- Integrity status shows last verified range, verifier timestamp, gaps/mismatches and linked incident reference; never display a green/verified state without actual verifier evidence.
- Export requires scoped authorization, records requester and purpose where policy requires, and exposes expiry/download state.
- UI must not offer editing or deletion of audit events.

## 4. Responsive behavior

**Desktop:** filter bar and event table with a detail side panel; timeline and integrity evidence in separate tabs.

**Tablet:** collapsible filters, event summary list and full-width detail view; approval timeline stacked vertically.

**Mobile:** compact filters, event cards, concise outcome and scope labels, progressive disclosure for metadata and safe before/after deltas.

## 5. Required states

- Loading, empty, partial results and unavailable audit service.
- ALLOW, DENY, applied, no-op, failed, pending approval and rejected approval.
- Verified chain, verification in progress, stale verification, gap detected and digest mismatch.
- Missing/expired viewer scope and insufficient permission.
- Redacted before/after values and malformed legacy event.
- Export pending, ready, expired, failed and denied.
- Audit writer degraded, backlog present and reconciliation required.

## 6. Accessibility and privacy

- Keyboard-operable filters, tables, timelines and export controls.
- Accessible names for action/outcome and integrity states; color is never the only signal.
- Screen-reader announcement for new audit integrity incidents and approval state transitions.
- Responsive zoom/reflow and visible focus.
- Redact credentials, secrets and unnecessary personal/customer data from all views and exports.
- Do not reveal foreign tenant resource existence through search results or error details.

## 7. Design deliverables and review status

This package includes conceptual responsive wireframes as SVG source. They are structural concepts, not approved high-fidelity product screens. Native editable design source, detailed screen/state variants, PDF/PNG exports, browser/device validation, accessibility review and design-owner approval remain pending.
