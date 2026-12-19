# F-016 — Ticketing, Customer Feedback and P1 Issue Register

**Priority:** P1 candidate; confirm against the controlled functionality inventory.  
**Historical planning baseline:** 10% (27-Nov-2026 tracker); preserved without remeasurement.  
**Package status:** Documentation reconciliation draft; product, architecture, security and UX review pending.  
**Implementation status:** Partial repository foundations exist on the inspected `main` snapshot; end-to-end capability and deployment are not certified here.  
**Acceptance status:** Not accepted. Business UAT remains **HOLD — NOT AUTHORIZED**.

## 1. Purpose

Provide one governed, tenant-aware EPER capability for customer feedback, support tickets, defect intake, triage, evidence capture, duplicate disposition, P1 confirmation and issue prioritization. Customer-facing ticket submission and status must remain separate from the authorized administrative/support triage experience.

The canonical issue register must be the system of record. Avoid disconnected spreadsheets and duplicate ticket identifiers. Preserve evidence and lifecycle history so that the owner can make an informed prioritization decision.

## 2. Source and decision baseline

The existing source requirement is `eper/docs/product-ticketing-feedback-p1-register.md`. It defines the following operating rule:

- Target: **100 distinct, evidence-backed, confirmed P1 defects** in the central register.
- Duplicate reports link to a canonical issue and do not increase the count.
- Feedback, questions and feature requests remain separate record types and do not count toward the P1 target unless triage confirms a qualifying P1 defect.
- Reaching 100 is a **triage and prioritization checkpoint**, not automatic authorization to resume feature development.
- Suspected security/privacy issues are restricted and escalated immediately; they must not wait for the target.
- Continue only already-authorized Dev + Tested closure and regression work until the owner reviews the evidence and explicitly authorizes further scope.

This package preserves those decisions. It does not relax the threshold or authorize new feature development.

## 3. Current repository reconciliation (read-only inspection of main)

The inspected `main` snapshot contains ticketing foundations, including:
- Domain contract and input validation in `eper/packages/ticketing/ticketing-contract.ts`.
- PostgreSQL ticket store and transactional audit integration in `eper/packages/ticketing/postgres-ticket-store.ts`.
- Ticket and reply schema/migrations under `eper/packages/ticketing/migrations/`, including P1 confirmation, duplicate disposition and reply visibility.
- Customer/admin ticket API test suites, PostgreSQL store tests and a PostgreSQL idempotency integration test.
- Admin support queue UI in `eper/apps/api/admin-support-ticket-ui.ts` and related UI tests.
- The original product requirement in `eper/docs/product-ticketing-feedback-p1-register.md`.

These are repository-presence observations, not proof that migrations have been applied to the approved test database, API feature flags/configuration are enabled, tests have passed on the current exact head, the complete product journey is integrated, or Business UAT is complete. The older source document's blanket “not yet implemented” status is therefore not a current implementation assessment; retain it as original source material and use this package's evidence boundary for current reconciliation.

## 4. Record types and lifecycle

Supported record types in the current domain contract include:
- Defect
- Customer support / question
- Feedback
- Feature request

The source requirement also calls for security/privacy and operational incident reporting. Reconcile whether these are separate first-class types or restricted subtypes/categories before expanding the domain contract. Never downgrade or expose a sensitive security/privacy report through an ordinary customer-visible queue.

Proposed lifecycle:

- Ticket: New → Needs triage → Confirmed / Duplicate / Not a defect → Prioritized → In progress (only when authorized) → Fix ready → Verification → Closed / Reopened.
- Customer feedback: Received → Reviewed → Accepted / Declined / Needs clarification → Linked to issue or roadmap decision.

The implementation's current status enum is `new`, `triaged`, `assigned`, `in_progress`, `resolved`, `closed`. Map the product lifecycle to actual persisted states and record any missing states as explicit gaps; do not imply that every proposed state already exists.

## 5. Required ticket and issue record

Each record should preserve:
- Immutable issue ID, created/updated timestamps and correlation/reference ID.
- Type, title, description, expected and actual result, reproduction steps, environment/build.
- Business impact, severity, affected capability and canonical requirement reference.
- Reporter and trusted tenant/application scope.
- Evidence references and attachment metadata; never store secrets or unnecessary personal data.
- Owner/assignee, triage decision and rationale, status, priority rationale.
- Duplicate disposition, canonical issue link and rationale.
- Root cause, workaround, SLA target, due date and escalation history.
- Linked PR/commit, test case/run, release and verification evidence.
- Append-only audit history for creation, edits, assignment, severity/status changes, replies, duplicate disposition and closure.

The existing create-ticket contract correctly treats tenant, application, actor, status, severity and assignment as server-managed fields. Preserve this trust boundary.

## 6. P1 confirmation and distinct-count rules

P1 denotes severe impact such as core workflow unavailable, payment/receipt integrity compromised, cross-tenant data exposure, material data loss/corruption, or urgent security/privacy risk.

Count a record toward the 100 target only if all of these are true:
1. Type is a qualifying defect, not feedback or a feature request.
2. Severity is explicitly confirmed as P1 by an authorized triage actor.
3. A substantive impact rationale and evidence/reproduction basis are recorded.
4. The issue is classified as distinct, not duplicate.
5. An accountable owner is assigned.
6. The issue is retained in the canonical register with an auditable history.

Candidate, unconfirmed, duplicate, ownerless, evidence-incomplete and non-defect records must be shown separately and excluded from the distinct confirmed P1 count. The P1 count must be derived from canonical persisted records, not a manually editable dashboard value.

## 7. Intake channels and workflows

Intake channels:
1. Customer feedback in the customer workspace.
2. Customer support tickets and help-center requests.
3. Internal QA and regression defects.
4. UAT findings only when UAT execution is explicitly authorized.
5. Restricted security, privacy, reliability, payment and data-integrity reports.
6. Controlled import of existing issue records with duplicate detection and provenance.

All channels converge into one canonical issue register. Imports must preserve source IDs and provenance, validate records, detect duplicates and report rejected rows; never silently discard or merge records.

## 8. Customer workspace requirements

- Customer can create feedback or support tickets only for applications assigned to the authenticated actor.
- Tenant and application scope are resolved server-side; request-body/query identity is never trusted.
- Customer can view only permitted tickets and customer-visible replies belonging to the authorized scope.
- Customer can add relevant impact, expected/actual behavior, reproduction steps and evidence references.
- Customer receives acknowledgement and permitted status/response updates.
- Internal notes, restricted security reports and support-only metadata are never returned to customer APIs.
- Attachment handling must apply access control, malware scanning, retention and audit requirements. This package does not authorize a new attachment pipeline.

## 9. Administrative Feedback & Ticketing workspace

A dedicated **Feedback & Ticketing** admin menu/dashboard is required and must be visible only to authorized product-admin/support roles.

Dashboard KPIs:
- Total open tickets and untriaged feedback.
- Confirmed distinct P1 count / 100 target and gate state.
- Ownerless/overdue P1s, P1 age and SLA breaches.
- Duplicate rate, severity changes and reopened rate.
- Evidence completeness and top affected capabilities.
- Dev/Test verification status.

Queue filters:
- Type, severity, status, tenant, application, owner, age/SLA, created/updated date and evidence completeness.

Ticket detail/actions:
- Description, business impact, reproduction steps, evidence references, reporter, tenant/application, timeline, comments, owner, severity, root cause, duplicates and linked requirement/test evidence.
- Triage, assign/reassign, change severity with rationale, request evidence, set duplicate/canonical disposition, add internal note, post customer-visible update, change permitted status and attach resolution/verification evidence.
- P1 panel shows the basis of the distinct confirmed count. At 100, display **Review Required**; never auto-authorize feature work.
- Audit timeline shows actor, timestamp, action, before/after values, outcome and correlation/reference ID.
- Bulk operations and exports apply the same authorization/scope controls as individual operations; redact secrets.

## 10. Security, privacy and audit

- Enforce trusted tenant, application, actor and role scope in the API/service/data layer.
- Customer access is limited to assigned applications and own permitted records.
- Support access is limited to assigned/authorized cases. Cross-tenant platform support must be explicit, role-gated and audited.
- Do not expose another tenant's ticket existence, identifiers, metadata, content or attachments.
- Separate customer-visible replies from internal support notes at persistence, API, UI and notification boundaries.
- Restrict sensitive security/privacy reports and attachments.
- Never store passwords, access tokens, payment-card data or unnecessary personal data in ticket fields or logs.
- Audit privileged access, record mutations, severity decisions, duplicate disposition, comments, exports and closure.
- Apply retention, deletion, evidence access and malware scanning policies to attachments.
- Fail closed when identity, authorization, audit or persistence dependencies required for a protected operation are unavailable.

## 11. API and data design reconciliation

Existing repository API paths include customer ticket operations under `/customer/applications/{applicationId}/tickets` and administrative operations under `/admin/support/tickets`, including lifecycle, assignment, severity, duplicate-disposition and reply operations. Treat the current source implementation as the baseline; do not create duplicate route families without an approved contract review.

Existing persisted concepts include support tickets and replies, trusted tenant/application scope, severity and P1 confirmation, duplicate disposition, assignment, idempotency and audit history. Verify exact migration order, ledger state, constraints and current schema on the approved PostgreSQL test bed before making any schema change.

Proposed future/remaining concepts to assess:
- SLA policy/clock, breach and escalation events.
- Evidence/attachment metadata and restricted visibility.
- Requirement/functionality/test/commit/release cross-reference.
- Import batch, source provenance and duplicate-review queue.
- P1 gate snapshot/review decision and owner authorization record.
- Customer acknowledgement and notification delivery state.

No new route or migration is approved by this documentation package.

## 12. Acceptance and validation catalogue — proposed, not executed here

| ID | Scenario | Expected result |
|---|---|---|
| TKT-001 | Customer creates valid ticket | Persisted with server-derived identity and scope |
| TKT-002 | Client submits tenant/actor/status/severity/assignee fields | Rejected; server-managed fields cannot be forged |
| TKT-003 | Customer accesses unassigned application | Denied before store access |
| TKT-004 | Customer lists another tenant's ticket | No disclosure |
| TKT-005 | Customer reads internal note | Internal note is not returned |
| TKT-006 | Unauthorized role calls admin API directly | Denied regardless of menu visibility |
| TKT-007 | Support queue applies filters and pagination | Validated, bounded and tenant/role scoped |
| TKT-008 | Admin changes status or assignment | Authorized transition and durable audit |
| TKT-009 | Audit persistence fails during mutation | Transaction rolls back; no false success |
| TKT-010 | P1 confirmation lacks rationale/evidence | Rejected; candidate remains unconfirmed |
| TKT-011 | P1 confirmed by unauthorized actor | Denied |
| TKT-012 | Duplicate disposition points outside tenant/application | Rejected |
| TKT-013 | Duplicate points to itself or invalid canonical ticket | Rejected |
| TKT-014 | Duplicate issue reported again | Linked to canonical; does not increase P1 count |
| TKT-015 | Feature request or feedback marked P1 | Excluded from qualifying P1 defect count |
| TKT-016 | Confirmed P1 lacks owner or evidence | Excluded from distinct qualifying count |
| TKT-017 | Exactly 100 qualifying distinct P1 issues reached | Gate changes to Review Required only |
| TKT-018 | Security/privacy issue submitted | Restricted and escalated immediately |
| TKT-019 | Customer-visible reply and internal note | Strictly separated in API, UI and notification |
| TKT-020 | Ticket export | Authorized scope only; secret/internal data redacted; audited |
| TKT-021 | Idempotent ticket create retried concurrently | One canonical ticket and one creation audit event |
| TKT-022 | Same idempotency key used across tenants | Tenant isolation preserved |
| TKT-023 | Import contains duplicate and malformed rows | Provenance retained; duplicates linked; invalid rows reported |
| TKT-024 | Customer and admin journeys at responsive breakpoints | Keyboard, focus, zoom, screen-reader and responsive criteria pass |

Repository test files exist for contract validation, customer/admin APIs, PostgreSQL store behavior, idempotency integration and admin UI. Their presence is not a test result. Record exact commit, environment, command, result and immutable evidence reference for each executed case.

## 13. UI/UX acceptance

Apply the source requirement's accessibility criteria:
- Persistent programmatic labels; keyboard-only operation; visible focus and logical tab order.
- Announce navigation, validation errors, result counts, save outcomes and status changes.
- Correct dialog focus management.
- Readable layouts at 200% zoom with no horizontal page scrolling for primary journeys.
- Severity/status/SLA communicated by text/icon as well as color.
- Confirm high-impact actions and require rationale where defined.
- Clearly distinguish internal notes from customer-visible replies.
- Distinct actionable loading, empty, error and no-results states.
- Test contrast, touch targets, screen-reader announcements and responsive behavior.

Editable role-based wireframes, high-fidelity desktop/tablet/mobile screens, interaction states and vector/export assets must be committed separately from the technical workflow diagram. Do not treat a static preview or UI test fixture as full UI/UX acceptance.

## 14. Dependencies

- F-002 tenant/application administration and trusted assignments.
- F-004 RBAC and actor authorization.
- F-009 audit/evidence retrieval.
- F-010 Help Center and Growth Hub for support discovery/intake.
- F-012 asset repository for governed evidence attachments, subject to approved scope.
- F-013 durable worker runtime for notifications/escalation where approved.
- Shared API response, identity, persistence, migration, retention and observability contracts.

## 15. Acceptance criteria

F-016 may be accepted only when:
1. Canonical functionality ID and requirements are reconciled with the controlled inventory.
2. Customer and admin journeys are complete and integrated with role-specific RBAC.
3. Tenant/application isolation and restricted security-report access pass negative tests.
4. P1 confirmation and distinct-count rules are derived from durable, audited records.
5. Duplicate, idempotency, comments/visibility, attachment, SLA and escalation behavior are verified.
6. The 100-issue gate is accurate and cannot automatically authorize development.
7. Dashboard, exports, filters and customer communications are accessible, responsive and audited.
8. API, domain, persistence, UI and documentation maturity are aligned.
9. Focused tests and regression CI pass on the exact current commit with retained evidence.
10. Product, architecture, security/privacy and UI/UX reviews are recorded; owner decision is explicit.

## 16. Governance and evidence boundary

The historical 10% estimate is retained as a planning baseline, not a test-coverage or readiness measure. This package records repository artifacts observed on main; it does not claim migration application, enabled runtime configuration, complete end-to-end integration, executed tests, customer rollout or acceptance. No feature-development scope beyond already-authorized work, schema change, deployment, production activation, external notification or chargeable cloud resource is authorized. Business UAT remains **HOLD — NOT AUTHORIZED**.
