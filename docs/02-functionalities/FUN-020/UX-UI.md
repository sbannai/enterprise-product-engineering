# FUN-020 — UX/UI specification
## 228 requirement registry

**Historical baseline:** 50% — Partial: traceability + pilot (27-Nov-2026); not remeasured.

## 1. Users and journeys

- Requirements analyst: locates an ID and inspects BRD/SRS traceability and approval.
- Business owner: reviews scope, intent, acceptance criteria and requirement lifecycle.
- Solution architect: inspects capability pattern, service mapping and contract references.
- API/data/event owners: resolve and review the referenced contract definitions and versions.
- QA analyst: filters by chapter/pattern, exports a testable scope and records evidence.
- Governance reviewer: inspects change history, unresolved references and acceptance state.
- Platform operator: consumes the registry through service/router interfaces; does not edit business requirements.

## 2. Proposed screen inventory

| Screen ID | Screen | Purpose |
|---|---|---|
| REG-UI-01 | Registry overview | Show total, chapter coverage, pattern distribution and quality indicators |
| REG-UI-02 | Requirement explorer | Search/filter 228 records by ID, chapter, SRS, BRD, pattern, capability and status |
| REG-UI-03 | Requirement detail | Display immutable ID, intent, BRD/SRS reference, owner, version and lifecycle |
| REG-UI-04 | Traceability matrix | Follow requirement → BRD/SRS → data/API/event contracts → service |
| REG-UI-05 | Contract reference detail | Show contract identifier, owner, version, status and compatibility |
| REG-UI-06 | Chapter completeness | Show six expected entries, sequence and pattern checks per chapter |
| REG-UI-07 | Change proposal/review | Compare before/after mapping, rationale, affected consumers and approvals |
| REG-UI-08 | Gap and exception workbench | Track missing source documents, unresolved contract IDs and approved waivers |
| REG-UI-09 | Test/evidence coverage | Show linked test cases, exact commit, run result and evidence location |
| REG-UI-10 | Business acceptance register | Record requirement-owner review and acceptance independently |

These are proposed governance experiences; the source review does not prove these UI screens exist.

## 3. Interaction rules

- Requirement ID is read-only and never reused.
- Search must support exact ID and partial BRD/SRS/contract references.
- Filters combine without losing current query or pagination.
- Traceability links must show missing/unresolved states; no fabricated links or green completion indicators.
- Contract references show their own version and approval state, not merely the identifier.
- Chapter completeness distinguishes structural registry checks from source-document completeness.
- Change proposals show all affected requirements and downstream services before approval.
- No direct editing of production registry data from a read-only explorer.
- Exports carry source commit, generation time, filters and row count.
- Business acceptance is an explicit owner action and cannot be inferred from registry presence or CI.

## 4. Responsive behavior

**Desktop:** full registry grid, multi-column traceability matrix, side-by-side before/after change review, chapter heatmap/table and evidence panel.

**Tablet:** compact registry cards/table with persistent filters; stacked requirement and contract details; change review in sequential comparison panes.

**Mobile:** exact-ID search first; concise requirement cards; collapsible BRD/SRS and contract sections; single-column traceability chain; change approval and evidence detail as separate steps.

## 5. States and exceptions

Loading; empty registry; filtered no-results; unknown ID; duplicate ID; missing BRD/SRS; unresolved contract; stale contract version; chapter gap; missing sequence; pattern mismatch; invalid capability/service mapping; pending change review; rejected change; approved change awaiting release; stale source commit; test not run; test failed; evidence link unavailable; owner acceptance pending/accepted/rejected.

## 6. Accessibility, privacy and audit

Keyboard-operable table and filters; accessible row and column headers; status conveyed by text; responsive zoom/reflow; clear focus order; downloadable CSV/accessible report; audit trail for registry changes; no secrets or personally identifying payloads in exported requirement data.

## 7. Design asset status

The supplied desktop/tablet/mobile SVGs are conceptual wireframes. Native editable Figma/equivalent source, detailed high-fidelity screens, PDF/high-resolution PNG exports, responsive browser/device validation, accessibility review and design-owner sign-off remain pending.
