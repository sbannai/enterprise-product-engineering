# FUN-019 — UX/UI specification
## Six capability service families

**Historical baseline:** 60% — automated smoke passed; business acceptance pending (27-Nov-2026); retained, not remeasured.

## 1. User groups and journeys

- Platform administrator: inspects the six-family map, service readiness, persistence mode and migration state.
- Requirement owner: selects a canonical registry entry and reviews BRD/SRS/data/API/event binding.
- Application operator: invokes an approved operation within trusted tenant/principal context and follows correlation ID.
- Security administrator: reviews policies, denied decisions and tenant-isolation evidence.
- Audit reviewer: retrieves and verifies evidence by tenant and requirement.
- Exception operator: reviews exception state, owner, retry count and version; applies permitted transitions.
- Reporting analyst: publishes/queries governed rows and inspects source requirement lineage.
- Business approver: reviews outcomes and records acceptance independently of smoke status.

## 2. Proposed screen inventory

| ID | Screen | Purpose |
|---|---|---|
| CAP-UI-01 | Capability family overview | Show XX01–XX06, service names, purpose and status |
| CAP-UI-02 | Requirement registry explorer | Search 228 bindings by chapter, ID, pattern and contract |
| CAP-UI-03 | Requirement binding detail | Display BRD/SRS/data/API/event references and mapped service |
| CAP-UI-04 | Execution request review | Validate operation, tenant, principal, correlation ID and payload schema |
| CAP-UI-05 | Execution result | Show requirement ID, pattern, status, result and correlation ID |
| CAP-UI-06 | Persistence/migration readiness | Show mode, DB identity, migration ledger and readiness |
| CAP-UI-07 | Authorization policy console | Review tenant-scoped policies and ALLOW/DENY outcomes |
| CAP-UI-08 | Audit evidence explorer | Retrieve and verify evidence with actor/correlation lineage |
| CAP-UI-09 | Exception workbench | Review lifecycle, version and safe transitions |
| CAP-UI-10 | Governed reporting explorer | Query/publish and inspect source requirement lineage |
| CAP-UI-11 | Business acceptance register | Capture business review, gaps and formal acceptance |

These are proposed operator experiences; source review does not establish that all screens currently exist.

## 3. Interaction rules

- Registry explorer uses the canonical registry; never duplicate or edit requirement IDs.
- Requirement detail shows immutable mapping and missing/invalid contracts.
- Execution request distinguishes preview/validation from a real operation.
- Browser cannot set trusted tenant/principal identity; display trusted context read-only.
- Correlation ID is visible and copyable in result/audit views.
- Persistence mode is prominent; warn when memory or JSON-file is active.
- PostgreSQL readiness identifies selected DB without credentials and separates connection health from migration ledger.
- Authorization UI distinguishes ALLOW, DENY and policy-evaluation failure.
- Audit viewer shows integrity status and tenant scope; never reveal another tenant's evidence.
- Exception transitions require expected version and show conflict when stale.
- Reporting shows source requirement IDs and generation time; no silent cross-tenant aggregation.
- Business acceptance is an independent explicit workflow.

## 4. Responsive behavior

**Desktop:** left family navigation; full registry table and filters; binding detail side panel; execution request/result split view; multi-column audit, exception and reporting workbenches.

**Tablet:** collapsible family navigation; registry table converts to compact cards; stacked binding and execution panes; expandable audit and exception rows.

**Mobile:** single-column family cards; registry search and compact result cards; read-only binding detail; execution context/result as separate steps; audit and exception details use progressive disclosure; acceptance requires explicit confirmation.

## 5. Required states

Registry: loading, empty, filtered, unknown requirement, invalid/duplicate binding. Router: ready, unknown pattern, missing service, pattern mismatch, capability mismatch. Context: valid, missing, malformed, tenant mismatch, principal mismatch. Persistence: memory, JSON-file, PostgreSQL configured, missing pool, migration missing, schema not ready, connection unavailable. Operation: valid, unsupported, contract failure, validation failure, success, conflict, timeout. Authorization: ALLOW, DENY, policy missing, evaluation failure. Audit: appended, retrieved, not found, hash valid/invalid, tenant denied. Exception: open, retrying, resolved, version conflict, duplicate request. Reporting: published, query result, empty, tenant denied, lineage incomplete. Acceptance: pending, accepted, conditionally accepted, rejected, evidence missing.

## 6. Accessibility and privacy

Keyboard and screen-reader access; status conveyed with text, not color alone; no secrets, connection strings or raw sensitive payloads; tenant/principal scope visible but immutable; explain memory/JSON durability limitations; confirm state-changing actions with version context; preserve audit references in exports.

## 7. Design status

Accompanying desktop/tablet/mobile SVGs are conceptual structural wireframes, not proof of production screens. Native editable Figma/equivalent source, complete high-fidelity screen/state variants, PDF/high-resolution PNG exports, responsive browser/device validation, accessibility review and design-owner sign-off remain pending.
