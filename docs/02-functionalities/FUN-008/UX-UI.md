# FUN-008 — UX/UI Design Specification
## Audit trail and evidence retrieval

**Historical baseline:** 40% — Partial / backend + wireframe. Backend evidence is partial; customer-facing retrieval experience is not established by the reviewed source.

## 1. Role journeys

- **Tenant Auditor:** selects an authorized application and time window, searches activity, opens redacted event details, follows requirement evidence and exports a scoped evidence snapshot.
- **Tenant Administrator:** investigates administrative changes and denied/failed actions without edit/delete controls.
- **Application Owner:** reviews activity for assigned applications/environments and follows correlation references.
- **Security/Compliance Reviewer:** investigates suspicious or privileged activity, runs integrity verification and records disposition.
- **Platform Auditor:** uses separately authorized cross-tenant views with explicit reason and audit trail.
- **Support Operator:** requests limited time-bound access, supplies justification and reviews only approved scope.

## 2. Screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Audit overview | Recent activity, failures, denied actions and integrity status | Loading, empty, partial, unavailable |
| UI-02 | Search and filters | Time, app, environment, actor, action, outcome, resource, correlation | Invalid filters, no results, denied scope |
| UI-03 | Event results | Bounded, paginated event list | Loading, empty, stale cursor, partial |
| UI-04 | Event detail | Redacted payload, actor, source, hashes and references | Redacted fields, unavailable resource, integrity invalid |
| UI-05 | Requirement evidence | Linked evidence/artifacts, digest, source and verification | Missing reference, expired locator, mismatch |
| UI-06 | Integrity verification | Verification run, scope, rows checked and anomalies | Pending, valid, invalid, incomplete, failed |
| UI-07 | Export center | Filtered evidence snapshot and download status | Queued, ready, failed, expired, denied |
| UI-08 | Retention/access review | Legal hold, retention policy and privileged access | No policy, hold active, review required |

## 3. Interaction and exception states

- No records: explain the selected scope/time range; do not imply there is no activity outside it.
- Partial results: identify unavailable sources and show query/verification scope.
- Redacted payload: label the field as redacted, not missing.
- Invalid chain: prominent integrity warning, preserve evidence and route to incident process; never offer edit/delete.
- Incomplete verification: distinguish permission-limited visibility from successful full-chain verification.
- Stale cursor: offer a fresh search without silently changing filters.
- Unauthorized app/environment: deny without disclosing resource existence.
- Export too large: require narrower range; never silently truncate.
- Export expired: require a new authorized snapshot.
- Missing evidence locator: preserve metadata/digest and flag locator recovery.
- Retention/legal hold: show policy state only to authorized roles; prevent unauthorized disposal.
- Backend unavailable: preserve filter inputs and display correlation reference.

## 4. Responsive behavior

**Desktop (1440px):** overview cards above a full-width search/results grid; filter rail; event detail side panel; evidence and verification tabs; export status panel.

**Tablet (768–1024px):** overview cards in two columns; filters in collapsible drawer; results table with controlled horizontal scroll; event detail full-height overlay.

**Mobile (320–430px):** stacked overview and filter chips; filters in full-screen sheet; results become labelled event cards; details/evidence in stacked panels; hashes wrap/break safely; export/verification status stays readable; no page-level horizontal overflow.

## 5. Accessibility and privacy

Semantic headings, labelled filters, keyboard-operable pagination, table/card equivalents, visible focus, sufficient contrast, text labels for integrity states, no color-only warnings, 44×44 CSS px touch targets, screen-reader announcements for search/export/verification status, reduced-motion support. Redaction must remain visible to assistive technology. Do not expose sensitive payload content in tooltips, notifications or copied summaries.

## 6. Design review checklist

- [ ] UI-01–UI-08 detailed screen designs and state variants complete.
- [ ] Tenant/application/environment scope visible and server-enforced.
- [ ] Redaction and sensitive-data policy reviewed.
- [ ] Event integrity and verification scope accurately explained.
- [ ] Search filters, pagination and query limits designed.
- [ ] Evidence reference/digest and missing-locator states designed.
- [ ] Export scope, expiry, audit and failure states designed.
- [ ] Retention/legal hold controls limited to authorized roles.
- [ ] Desktop/tablet/mobile designs reviewed.
- [ ] Editable native design source and SVG/PDF/high-resolution PNG exports committed.
- [ ] Accessibility, privacy and security review evidence attached.

**Evidence boundary:** this specification is target UX. It does not claim a live audit retrieval console exists.
