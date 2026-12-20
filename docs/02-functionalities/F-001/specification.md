# F-001 — Workflow Orchestration, Business Process Lifecycle, Approvals, SLA Management and Exception Handling

**Package status:** Documentation baseline — draft for architecture review  
**Implementation status:** Not re-verified by this documentation check-in  
**Acceptance status:** Not accepted  
**Evidence boundary:** Architecture proposal and design artifacts only; this package does not certify implementation, production readiness, or Business UAT.

## 1. Purpose

Establish a common, governed execution architecture through which EPER applications invoke reusable capability services. Applications share platform infrastructure while retaining application-specific configuration, business rules, permissions, and tenant data boundaries.

## 2. Capability families

The working architecture groups platform responsibilities into six provisional business domains. The Design Authority approved on 20-Dec-2026 that these business-domain groupings are a separate classification axis from the controlled XX01–XX06 technical execution patterns. This approval does not ratify the six domain labels as canonical. Their definitions, boundaries, ownership and requirement-assignment rules remain subject to separate review and approval. The router dispatches by XX01–XX06 only; business-domain labels are organizational metadata and must not be used as routing or authorization keys.

| ID | Working family | Scope |
|---|---|---|
| CF-01 | Tenant & Application Administration | Customers, tenants, applications, configuration, entitlements |
| CF-02 | Workflow & Execution | Workflow definitions, rules, approvals, schedules, execution, retries |
| CF-03 | Commercial & Payments | Products, pricing, plans, payments, invoices, receipts |
| CF-04 | Identity, Policy & Audit | Users, roles, permissions, policy decisions, audit |
| CF-05 | Engagement, CRM & AI | Leads, contacts, campaigns, AI drafts, governed actions |
| CF-06 | Integrations, Assets, Support & Analytics | Providers, storage, notifications, conferencing, tickets, reporting |

These are provisional business-domain groupings, not six independently deployed applications. They are not the six XX01–XX06 execution patterns and are not approved as final canonical domain boundaries.

## 3. Actors and trust boundaries

- End user or calling application
- Tenant/application administrator
- Identity and policy services
- Execution router
- Capability service and domain adapter
- Persistence, event/outbox, and audit infrastructure
- Operations/support personnel with explicitly scoped access

Every request must carry or resolve trusted tenant, application, actor, correlation, and operation context. Caller-supplied identity or tenant claims must not be trusted without verification.

## 4. Primary workflow

1. An application is registered and configured.
2. A user action or API request enters through the approved application boundary.
3. EPER resolves authenticated actor, tenant, application, and correlation context.
4. The router validates operation name, payload schema, and contract version.
5. Policy and entitlement checks run before execution.
6. The router dispatches to the designated capability service.
7. The domain service validates business invariants and performs authorized work.
8. Protected state is persisted transactionally; durable events/outbox records are written where required.
9. Audit records capture actor, tenant, application, operation, decision, and outcome without leaking secrets.
10. A standardized success or failure response is returned to the caller.

Unauthorized requests are rejected and audited. Retryable failures use bounded retry and idempotency controls. Non-retryable failures return stable error codes. Partial execution must be recoverable and observable.

## 5. Functional requirements

- Single governed execution entry point for supported application operations.
- Explicit capability and operation registry; no arbitrary dynamic dispatch.
- Versioned request/response schemas and compatibility policy.
- Tenant and application isolation enforced server-side.
- Deny-by-default authorization and entitlement enforcement.
- Idempotency keys for operations that may be retried.
- Correlation IDs and traceable execution history.
- Durable persistence for protected writes; no silent in-memory fallback.
- Bounded retries, timeout handling, cancellation, and dead-letter/recovery procedures where applicable.
- Auditability of authorization decisions and execution outcomes.
- Capability interfaces that support controlled extension without breaking compatible clients.
- Configuration versioning, validation, and controlled upgrade behavior.

## 6. Application scenarios

| Application | Example |
|---|---|
| School ERP | Admission submission → document verification → approval → fee invoice |
| Construction ERP | Purchase request → budget check → approval → work order |
| E-commerce | Cart → checkout → payment verification → receipt |
| CRM | Lead capture → qualification → assignment |
| HR ERP | Employee onboarding → manager approval → access provisioning |
| Support platform | Ticket creation → assignment → escalation → resolution |

These are illustrative scenarios; application-specific workflows and policies remain owned by each application.

## 7. Validation scenarios

| Test ID | Scenario | Expected result |
|---|---|---|
| F001-T01 | Register an application | Registration is validated and uniquely scoped |
| F001-T02 | Invoke an enabled capability | Correct service receives validated context |
| F001-T03 | Invoke a disabled/unassigned capability | Request is rejected |
| F001-T04 | Attempt cross-tenant access | Denied without data disclosure |
| F001-T05 | Submit invalid operation/schema | Stable validation error |
| F001-T06 | Invoke without required permission | Denied and audited |
| F001-T07 | Replay an idempotent request | No duplicate protected side effect |
| F001-T08 | Persistence unavailable during protected write | Safe failure; no false success |
| F001-T09 | Worker interruption during execution | Recoverable state; no duplicate side effect |
| F001-T10 | Upgrade a capability contract | Supported clients remain compatible |
| F001-T11 | Required audit dependency unavailable | Sensitive operation follows fail-closed policy |
| F001-T12 | Concurrent tenant requests | No tenant leakage or inconsistent state |

## 8. UI/UX scope

The package requires role-based, responsive designs for:
- Platform administration: application registry, capability catalogue, tenant assignments, entitlement controls.
- Application configuration: capability selection, workflow configuration, versioning, validation, upgrade status.
- Execution monitoring: status, failures, retries, audit trail, correlation and diagnostics.

Each screen package must include desktop, tablet, and mobile variants; empty/loading/success/error/permission-denied states; field validation; keyboard/accessibility behavior; and role-specific journeys. These UI/UX assets are not yet complete in this baseline.

## 9. API and data design obligations

Before implementation acceptance, define:
- Operation registry and API contracts with versioning.
- Trusted context propagation and validation.
- Idempotency and concurrency semantics.
- Execution state model and lifecycle transitions.
- Persistence ownership and transaction boundaries.
- Event/outbox contracts and delivery guarantees.
- Error taxonomy, retryability, timeout, cancellation, and recovery semantics.
- Audit schema, retention, access controls, and redaction.

PostgreSQL is the approved target persistence engine for local development and integration-test scope. This document does not authorize cloud provisioning or production database changes.

## 10. Security and governance

- Deny by default; least privilege.
- Enforce tenant and application boundaries at the service/data layer.
- Validate authorization before dispatch and before asynchronous side effects.
- Prevent untrusted direct invocation of internal capability handlers.
- Protect secrets and redact sensitive values from logs and audit payloads.
- Maintain tamper-evident or appropriately protected audit records.
- Review schema changes and capability upgrades.
- Keep production activation and Business UAT gated by separately evidenced approvals.

## 11. Acceptance criteria

F-001 may be accepted only when:
1. The two-axis separation is approved; the six business-domain definitions, boundaries, ownership and requirement-assignment rules are separately ratified against authoritative sources.
2. Router contract, operation registry, context model, and error model are documented and reviewed.
3. Tenant isolation, authorization, idempotency, persistence, audit, and recovery tests pass with retained evidence.
4. API and data contracts are versioned and traceable.
5. Required role-based UI/UX packages and responsive states are reviewed.
6. Application scenarios demonstrate reuse without cross-tenant or cross-application leakage.
7. Documentation, diagrams, source design files, exports, and evidence references are committed and reviewed.

## 12. Open items

- Ratify the six provisional business-domain names, definitions, inclusion/exclusion boundaries and accountable ownership; the two-axis separation itself is approved (D-001).
- Link the authoritative 228-requirement registry entries and execution-pattern/service mappings; keep business-domain assignments unassigned until approved mapping rules and source-backed review exist.
- Link actual implementation modules and API contracts after repository traceability review.
- Replace illustrative UI/UX scope with reviewed screen-level designs.
- Attach automated test run identifiers and immutable evidence references.
- Re-verify any previously reported implementation percentage; no percentage is certified by this document.

## 13. Related assets

- [Primary execution workflow](workflows/execution-workflow.mmd)
- [Architecture diagram source](diagrams/f001-architecture.svg)
- [Asset and evidence status](ASSET-STATUS.md)
- [API contract and error-response catalogue](API-CONTRACT-ERROR-CATALOGUE.md)
- [RBAC and permission matrix](RBAC-PERMISSION-MATRIX.md)
- [Data contracts and entity relationship model](DATA-CONTRACT-ENTITY-MODEL.md)
- [Editable data entity relationship diagram](diagrams/data-entity-relationships.mmd)
- [Event contracts and integration design](EVENT-CONTRACTS-INTEGRATION-DESIGN.md)
- [Editable event integration sequence](diagrams/event-integration-sequence.mmd)
- [Security, privacy and data protection design](SECURITY-PRIVACY-DATA-PROTECTION.md)
- [Editable security trust-boundary diagram](diagrams/security-trust-boundaries.mmd)
- [Error handling, resilience and recovery design](ERROR-RESILIENCE-RECOVERY-DESIGN.md)
- [Editable error recovery workflow](diagrams/error-recovery-flow.mmd)
- [Testing strategy and acceptance evidence matrix](TESTING-STRATEGY-ACCEPTANCE-EVIDENCE-MATRIX.md)
- [Editable test evidence governance workflow](diagrams/test-evidence-governance.mmd)
- [Operational monitoring, observability and administration design](OPERATIONAL-MONITORING-OBSERVABILITY-ADMIN-DESIGN.md)
- [Editable operations observability workflow](diagrams/operations-observability-flow.mmd)
- [Deployment, environment configuration and release management design](DEPLOYMENT-ENVIRONMENT-RELEASE-MANAGEMENT-DESIGN.md)
- [Editable deployment/release gate workflow](diagrams/deployment-release-gate-flow.mmd)


## Operational continuity and recovery

- [Backup, restore, disaster recovery and business continuity design](BACKUP-RESTORE-DISASTER-RECOVERY-BUSINESS-CONTINUITY-DESIGN.md)
- [Editable disaster recovery and restore workflow](diagrams/disaster-recovery-restore-flow.mmd)


## Data governance and retention lifecycle

- [Data governance, retention, archival, privacy and secure deletion design](DATA-GOVERNANCE-RETENTION-ARCHIVAL-PRIVACY-SECURE-DELETION-DESIGN.md)
- [Editable data governance lifecycle workflow](diagrams/data-governance-lifecycle-flow.mmd)


## API contract and integration architecture

- [API contract, integration and interoperability design](API-CONTRACT-INTEGRATION-INTEROPERABILITY-DESIGN.md)
- [Editable API integration and interoperability workflow](diagrams/api-integration-interoperability-flow.mmd)


## Non-functional requirements and quality attributes

- [Non-functional requirements and quality attribute engineering design](NON-FUNCTIONAL-REQUIREMENTS-QUALITY-ATTRIBUTES-DESIGN.md)
- [Editable NFR quality-gate workflow](diagrams/nfr-quality-gates-flow.mmd)


## Architecture decision governance

- [Architecture decisions, technical decisions and engineering governance register](ARCHITECTURE-DECISIONS-TECHNICAL-GOVERNANCE-REGISTER.md)
- [Editable ADR governance workflow](diagrams/architecture-decision-governance-flow.mmd)


## Requirements traceability and verification

- [Requirements end-to-end traceability and verification design](REQUIREMENTS-TRACEABILITY-END-TO-END-VERIFICATION.md)
- [228-row requirements traceability matrix (CSV)](REQUIREMENTS-END-TO-END-TRACEABILITY-MATRIX.csv)
- [Editable requirements evidence-chain workflow](diagrams/requirements-traceability-evidence-chain.mmd)


## Physical data model and database traceability

- [Physical data model and database traceability](PHYSICAL-DATA-MODEL-DATABASE-TRACEABILITY.md)
- [Physical schema inventory (CSV)](PHYSICAL-DATA-MODEL-TRACEABILITY.csv)
- [Editable physical data traceability workflow](diagrams/physical-data-model-traceability-flow.mmd)


## Database security, RLS and privilege verification

- [Database security, RLS and privilege verification](DATABASE-SECURITY-RLS-PRIVILEGE-VERIFICATION.md)
- [Database role privilege matrix (CSV)](DATABASE-ROLE-PRIVILEGE-MATRIX.csv)
- [Editable database security verification workflow](diagrams/database-security-privilege-verification-flow.mmd)


## Database migration governance and drift control

- [Database migration governance and drift control](DATABASE-MIGRATION-GOVERNANCE-DRIFT-CONTROL.md)
- [116-file migration register and checksum ledger](MIGRATION-REGISTER-CHECKSUM-LEDGER.csv)
- [Editable migration governance workflow](diagrams/database-migration-governance-flow.mmd)


## Backup, restore, PITR and disaster recovery

- [Database backup, restore, PITR and disaster recovery assessment](DATABASE-BACKUP-RESTORE-PITR-DISASTER-RECOVERY.md)
- [Backup/restore/DR evidence matrix](BACKUP-RESTORE-DR-EVIDENCE-MATRIX.csv)
- [Editable backup/restore/DR workflow](diagrams/backup-restore-disaster-recovery-flow.mmd)


## 13. Audit logging, integrity and evidence governance

F-001 audit acceptance is governed by `AUDIT-LOGGING-CHAIN-INTEGRITY-RETENTION-VERIFICATION.md`, the control-level `AUDIT-EVIDENCE-CONTROLS-MATRIX.csv`, and editable `diagrams/audit-evidence-integrity-retention-flow.mmd`.

The source review distinguishes the cross-cutting PostgreSQL event ledger (`eper_audit_events` with a global SHA-256 predecessor chain) from capability requirement evidence (`audit_evidence` with per-entry integrity hashes). These stores, schemas and controls are not interchangeable. The cross-cutting writer has transactional append and a verifier; the initial event migration has append-only UPDATE/DELETE triggers but no RLS policy. The separate capability RLS migration applies to `audit_evidence`, not the cross-cutting event ledger.

Audit acceptance requires complete route/job/state-transition coverage; trusted actor and tenant attribution; atomic mutation/audit behavior; allowlisted redaction; live runtime-role and ACL verification; independent integrity checkpoints; permissioned and audited search/export; approved retention and legal-hold lifecycle; off-host archive and restore verification; and monitored incident response. A valid chain check alone does not prove complete capture or independent durability.

The source review found the PostgreSQL writer documented as disabled by default and runtime-wide coverage, search/export, retention and integrity operations remain open. No test, migration, database inspection, export, archive, retention operation or restore was performed for this documentation increment. F-001 is not accepted and Business UAT remains HOLD — NOT AUTHORIZED.


## 14. Observability, monitoring and incident response

Operational design and evidence requirements are maintained in `OBSERVABILITY-MONITORING-ALERTING-INCIDENT-RESPONSE.md`, the 26-control `OBSERVABILITY-ALERTING-CONTROLS-MATRIX.csv` and editable `diagrams/observability-incident-response-flow.mmd`.

Source review distinguishes API build-identity health (`GET /health`) from payment-specific dependency readiness (`GET /readyz/payments`). Neither is a universal platform readiness check. Workflow outbox callbacks expose per-pass counters, but metrics/log export, process supervision and alert routing remain host responsibilities. Local PostgreSQL capacity probes are loopback/disposable-database tools, not production monitoring or capacity certification. The audit-chain verifier exists in source, but scheduled verification and alerting were not evidenced.

Acceptance requires service-specific readiness semantics, safe low-cardinality telemetry, worker heartbeat and backlog monitoring, audit-integrity alerting, tested alert routing, approved severity/ownership, incident evidence preservation, recovery drills and measured SLOs. No operational thresholds or SLOs are approved by this documentation. No monitoring or incident exercise was executed; F-001 and Business UAT remain on hold.


## 15. Configuration, feature flags and change governance

The configuration governance package is maintained in `CONFIGURATION-FEATURE-FLAG-CHANGE-GOVERNANCE.md`, `CONFIGURATION-FEATURE-FLAG-CHANGE-CONTROLS.csv` (28 controls) and editable `diagrams/configuration-change-governance-flow.mmd`.

Source review confirms tenant-scoped durable admin configuration with expected-version checks and transactional audit events; component-level default-off flags and strict parsing; worker activation gates; production rejection of synthetic provider adapters; and documented protected UAT/release boundaries. These do not yet establish a universal configuration catalogue, central flag lifecycle, secret-manager integration/rotation, environment promotion standard, drift detector or tested rollback process. Platform selection remains unresolved and deployment/Business UAT are not authorized.


## 16. Identity, authentication, authorization and tenant isolation

The identity assurance package is maintained in `IDENTITY-AUTHENTICATION-AUTHORIZATION-TENANT-ISOLATION.md`, `IDENTITY-AUTHORIZATION-TENANT-ISOLATION-CONTROLS.csv` (32 controls) and editable `diagrams/identity-authentication-authorization-flow.mmd`.

Source review confirms provider-neutral OIDC Authorization Code + PKCE, browser-bound state/nonce, signature and claims validation, durable hashed opaque sessions, CSRF controls, explicit subject binding, independent tenant-application and actor-application checks, scoped workflow roles, RLS/FORCE RLS and separate platform-admin credentials. Production IdP setup, route-wide enforcement, effective DB grants/RLS, lifecycle operations, recertification and exact-head end-to-end evidence remain open. No production identity certification is claimed.


## 17. API governance and integration contracts

The API governance increment is documented in `API-GOVERNANCE-INTEGRATION-CONTRACTS.md`, `API-INTEGRATION-CONTRACT-CONTROLS.csv` (30 controls) and editable `diagrams/api-contract-governance-flow.mmd`.

Source review confirms an opt-in v1 JSON response envelope with legacy compatibility, stable safe error codes, request correlation, bounded error details and bodyless 204/205 semantics. A narrow read-only requirements-registry OpenAPI 3.1 contract exists. Selected idempotency and optimistic concurrency mechanisms exist in workflow, ticketing, asset metadata, application-data and provider lifecycle slices.

Universal API conformance is not established. Direct response writers and unverified route families remain; a platform-wide OpenAPI registry, complete idempotency inventory, shared rate limiter, provider webhook signature/durable intake and real provider credential lifecycle were not evidenced. Chapter 463 DATA/API/EVENT packs remain draft/candidate. Exact-head tests were not run in this increment.


## 18. Event-driven architecture and asynchronous processing

The event delivery governance package is documented in `EVENT-DRIVEN-ARCHITECTURE-ASYNC-PROCESSING.md`, `EVENT-DELIVERY-RELIABILITY-CONTROLS.csv` (30 controls) and editable `diagrams/event-driven-delivery-reliability-flow.mmd`.

Source review confirms a PostgreSQL workflow outbox with immutable event records, separate delivery projection, tenant/application RLS, bounded concurrent claims, lease and claim-generation fencing, at-least-once semantics, exponential retry, dead-lettering, cancellation-aware processing, and audited/idempotent replay. A separate worker host exists but remains disabled until an approved dispatcher, restricted database LOGIN and external process supervision are configured. No concrete production provider dispatcher or secret resolver is bundled. Strict event ordering, enterprise schema registry, provider webhook inbox and production receiver idempotency remain open.


## 19. Security threat model and secure SDLC

Added `SECURITY-THREAT-MODEL-SECURE-SDLC.md`, `SECURITY-THREAT-CONTROLS.csv` (30 controls) and editable `diagrams/security-threat-boundaries-and-sdlc-gates.mmd`. Static review covers browser sessions/CSRF, tenant isolation, authorization, RLS/privileges, secrets, API abuse, SSRF, webhooks, async delivery, audit integrity, dependency/supply-chain risk, CI workflow security, artifact provenance, environment separation, uploads, financial authority and hosted UAT exposure.

Existing source controls and focused negative-test suites are acknowledged, but not treated as live certification. The reviewed workflow definitions show build/typecheck and targeted PostgreSQL/security tests; no explicit CodeQL, Dependabot configuration or dependency vulnerability scan step was identified in the reviewed repository/workflow scope. GitHub organization settings were not inspected. No scan, CI run, penetration test, secret rotation, deployment or UAT was performed. Security acceptance remains open.


## 20. Data privacy, classification, retention, consent and secure erasure

Added `DATA-PRIVACY-CLASSIFICATION-RETENTION-AND-ERASURE.md`, `DATA-PRIVACY-RETENTION-ERASURE-CONTROLS.csv` (30 controls) and editable `diagrams/privacy-data-subject-rights-and-erasure-flow.mmd`. The source review covers identity/session records, customer lifecycle, application data, audit, customer assets and external object bytes, provider payloads/key lifecycle, remote-desktop consent, payments/immutable receipts, tickets and backups.

Scoped source mechanisms exist, including session revocation/expiry, consent expiry/revocation for Remote Desktop Sharing, asset lifecycle deletion metadata and upload expiry, and actor-authorized audited provider-payload tombstones. They are not a complete DSR or erasure programme. Provider-payload retention policy resolver and bounded purge runner remain open; unresolved expiry is not eligible for automatic deletion. Production backup retention/encryption/key custody/PITR and restore certification are not established by the runbook. No default retention periods are inferred.


## 21. Business continuity, operational resilience and incident recovery

Added `BUSINESS-CONTINUITY-OPERATIONAL-RESILIENCE-AND-INCIDENT-RECOVERY.md`, `BUSINESS-CONTINUITY-RESILIENCE-CONTROLS.csv` (32 controls) and editable `diagrams/business-continuity-incident-recovery-flow.mmd`. Assessment consolidates database failover/restore, backup/PITR, API health/readiness, worker supervision and lease recovery, workflow outbox/dead-letter operations, customer asset scan/expiry recovery, capacity/load testing, deployment rollback, incident command and business workarounds.

Database policy proposes RPO 0 for acknowledged financial/audit transactions and RTO 15 minutes, but explicitly requires approval and timed rehearsal. The failover checklist is NOT RUN; production backup destination, key custody, retention, PITR and restore certification are not established. Worker supervision/dispatch/metrics and alerting remain host/operator responsibilities. RC4 deployment gate is HOLD; rollback rehearsal is not executed. No measured capacity guarantee or staffed incident response was evidenced.


## 22. Governance, risk, compliance and approval authority

Added `GOVERNANCE-RISK-COMPLIANCE-AND-APPROVAL-AUTHORITY.md`, `GOVERNANCE-RISK-COMPLIANCE-CONTROLS.csv` (36 controls) and editable `diagrams/governance-risk-compliance-approval-flow.mmd`. Defines proposed governance forums, decision records, delegated authority matrix, risk lifecycle, policy exceptions, compliance obligations, control assurance, evidence classification/freshness and policy/change lifecycle.

Existing source evidence includes the G1–G14 risk register/evidence index, versioned product requirements change control, mainline delivery policy, audit release gate checklist, owner decision log, and action approval contracts. The approval code binds approval to exact proposal hash/version/tenant/application and enforces human maker-checker, expiry/revocation, current authorization and audit/independent-control availability. Host-supplied policy must still define eligible approver roles, delegation, thresholds and dual-control requirements. This package proposes governance; it does not ratify authority, accept risk, grant exceptions or certify compliance.


## 23. Master data, configuration governance, tenant lifecycle and data ownership

Added `MASTER-DATA-CONFIGURATION-GOVERNANCE-TENANT-LIFECYCLE-AND-DATA-OWNERSHIP.md`, `MASTER-DATA-CONFIGURATION-CONTROLS.csv` (36 controls) and editable `diagrams/master-data-tenant-configuration-governance-flow.mmd`. Covers tenant/application lifecycle and assignment, customer-vs-application configuration, master/reference data ownership, schema/catalogue versioning, secrets references, data quality/lineage, tenant offboarding, archival and decommissioning.

Source review found durable customer lifecycle and tenant-application assignment stores; tenant-scoped admin and customer/application settings with optimistic concurrency/audit; module/price/entitlement and commercial tariff version/acceptance structures; provider connection/application policies; and immutable peripheral schema catalogue versions. Gaps include canonical lifecycle-state mapping, enterprise data owner/steward register, common data dictionary/lineage and quality framework, complete configuration schema governance, tenant decommission orchestration, and domain retention/erasure mapping. Source/test presence is not test execution or live DB evidence.


## 24. Enterprise integration governance and provider lifecycle

Added `ENTERPRISE-INTEGRATION-GOVERNANCE-PROVIDER-LIFECYCLE-AND-INTEROPERABILITY.md`, `ENTERPRISE-INTEGRATION-GOVERNANCE-CONTROLS.csv` (40 controls) and editable `diagrams/enterprise-integration-provider-lifecycle-and-dispatch.mmd`. Covers Product Admin vs Customer Admin authority, provider catalogue, tenant/application bindings, synthetic-only connection validation, secret references, encrypted payload handoff, idempotency, leases/fencing, outbox retries/dead letters/replay, webhook gaps, payload retention/key lifecycle and vendor dependency inventory.

The provider connection API slice remains synthetic-only and disabled in production; no real provider network call or production secret-manager write is implemented there. Workflow outbox is at-least-once and requires provider-side idempotency; worker remains disabled until approved dispatcher, restricted DB login and process supervision are configured. Webhook signature verification/durable processing and payload retention resolver/bounded purge remain open. No tests were executed in this documentation increment.


## Workflow orchestration, process lifecycle, approvals and SLA

The canonical F-001 business capability scope is **Workflow Orchestration, Business Process Lifecycle, Approvals, SLA Management and Exception Handling**. The execution-routing and capability-family material above remains a related platform architecture dimension; it must not be treated as a substitute for the business-process lifecycle requirements.

The detailed governed design is maintained in:
- [Workflow orchestration, lifecycle, approvals, SLA and exception design](WORKFLOW-ORCHESTRATION-LIFECYCLE-APPROVAL-SLA-EXCEPTION-DESIGN.md)
- [Editable business-process lifecycle workflow](workflows/business-process-lifecycle.mmd)
- [Workflow orchestration control and validation catalogue](WORKFLOW-ORCHESTRATION-CONTROLS.csv)
- [Workflow orchestration UX/UI design package](WORKFLOW-ORCHESTRATION-UX-UI.md)
- [Workflow orchestration architecture infographic](diagrams/workflow-orchestration-infographic.svg)
- Responsive editable wireframes: desktop, tablet and mobile under wireframes/workflow-orchestration-*.svg

The orchestration design introduces no new approval thresholds, SLA targets, calendar authority, route names or schema changes without the relevant owner and architecture decisions. The package is design-only; no implementation, test execution, deployment or Business UAT acceptance is asserted.


## Human-in-the-loop governance extension — 19-Dec-2026

Human-reserved decisions are governed by the dedicated design package `HUMAN-IN-THE-LOOP-GOVERNANCE-APPROVAL-AND-INTERVENTION.md`, the proposed control catalogue `HUMAN-IN-THE-LOOP-CONTROLS.csv` and editable workflow `diagrams/human-in-the-loop-approval-governance-flow.mmd`.

The extension requires explicit decision authority, maker/checker separation where configured, quorum and delegation validation, immutable subject/scope binding, execution-time revalidation, fail-closed behavior and append-only decision evidence. AI/automation may recommend or prepare but cannot approve its own proposed action. All 15 HITL scenarios are proposed and NOT RUN; no implementation or acceptance is claimed.


## Governance compliance operating cycle — 20-Dec-2026

The governance framework is now accompanied by the proposed [compliance operating playbook](GOVERNANCE-COMPLIANCE-OPERATING-PLAYBOOK.md), [obligation register template](COMPLIANCE-OBLIGATION-REGISTER-TEMPLATE.csv), [control effectiveness review register template](CONTROL-EFFECTIVENESS-REVIEW-REGISTER-TEMPLATE.csv), and editable [compliance operating-cycle workflow](diagrams/governance-compliance-operating-cycle.mmd). The existing [governance/risk/compliance authority design](GOVERNANCE-RISK-COMPLIANCE-AND-APPROVAL-AUTHORITY.md) and [GOV control catalogue](GOVERNANCE-RISK-COMPLIANCE-CONTROLS.csv) are extended with GOV-037–GOV-044.

The package makes source intake, qualified applicability review, obligation-to-control-to-requirement mapping, named ownership, evidence population/sampling, independent effectiveness review, event-driven reassessment and overdue escalation operationally traceable. Templates contain placeholder rows only; no jurisdiction or legal obligation is presumed. Eight controls are proposed and remain OPEN. No compliance conclusion, legal opinion, control test, certification or UAT/release authorization is asserted.


## Risk appetite, authority and governance accountability — 20-Dec-2026

Added the [risk appetite and tolerance decision register](RISK-APPETITE-AND-TOLERANCE-DECISION-REGISTER-TEMPLATE.csv), [owner/delegation register](GOVERNANCE-OWNER-AND-DELEGATION-REGISTER-TEMPLATE.csv), [exception authority and risk acceptance register](EXCEPTION-AUTHORITY-AND-RISK-ACCEPTANCE-REGISTER-TEMPLATE.csv), [governance review/action tracker](GOVERNANCE-REVIEW-AND-ACTION-TRACKER-TEMPLATE.csv), and editable [risk appetite/authority workflow](diagrams/risk-appetite-authority-and-exception-governance.mmd). The governance operating playbook and authority specification define how these records are to be populated, approved, reviewed and expired. GOV-045–GOV-050 extend the control catalogue; all six controls remain OPEN.

No appetite values, named owner appointments, delegated authority, exception authority or review cadence are approved. Templates are placeholders, not live governance records. The package does not change the 228-requirement baseline, G1–G14, release criteria or UAT status.


## Governance decision management and auditability — 20-Dec-2026

Added the [governance decision register](GOVERNANCE-DECISION-REGISTER-TEMPLATE.csv), [decision minutes/evidence register](GOVERNANCE-DECISION-MINUTES-AND-EVIDENCE-REGISTER-TEMPLATE.csv), [challenge/dissent register](GOVERNANCE-DECISION-CHALLENGE-AND-DISSENT-REGISTER-TEMPLATE.csv), [audit-export manifest](GOVERNANCE-DECISION-AUDIT-EXPORT-MANIFEST-TEMPLATE.csv) and editable [decision record/audit workflow](diagrams/governance-decision-record-and-audit-flow.mmd). The governance playbook and authority design specify the lifecycle, and the architecture decision inventory now links to the enterprise governance decision log without superseding source ADRs. GOV-051–GOV-056 extend the control catalogue; all six remain OPEN.

No meeting, quorum, approval, decision, challenge disposition, audit export or implementation closure is asserted. Authority, forum terms and voting rules remain pending explicit owner approval.

## Governance policy lifecycle and change control — 20-Dec-2026

The policy lifecycle package defines the Level 3 design target: policy taxonomy/catalogue, stable identity and immutable versioning, authority-bound approval, impact assessment, source/requirement/control traceability, publication, acknowledgement, exception linkage, review, withdrawal and retirement. See [policy lifecycle design](GOVERNANCE-POLICY-LIFECYCLE-AND-CHANGE-CONTROL.md), [catalogue template](GOVERNANCE-POLICY-CATALOGUE-AND-LIFECYCLE-TEMPLATE.csv), [review/approval/acknowledgement template](GOVERNANCE-POLICY-REVIEW-APPROVAL-AND-ACKNOWLEDGEMENT-REGISTER-TEMPLATE.csv), [traceability template](GOVERNANCE-POLICY-REQUIREMENT-CONTROL-TRACEABILITY-TEMPLATE.csv) and [editable workflow](diagrams/governance-policy-lifecycle-and-change-flow.mmd). GOV-057–GOV-062 are added and remain OPEN.

This defines design requirements only. It does not approve or publish policies, establish legal applicability or authority, implement enforcement, execute tests or change any UAT/release gate. Level 3 design completion and Level 4 operational verification remain separate.


## Level 3 completion programme and Level 4 boundary — 20-Dec-2026

The agreed target is to complete F-001 through **Level 3 — implementation-ready design** before Business UAT. The baseline assessment and evidence tracker are:
- [Level 3 design readiness and gap assessment](LEVEL-3-DESIGN-READINESS-AND-GAP-ASSESSMENT.md)
- [Level 3 design gap and evidence tracker](LEVEL-3-DESIGN-GAP-AND-EVIDENCE-TRACKER.csv)

Level 3 requires consistent business rules, approved taxonomy/decision disposition, role and permission rules, API/data/event contracts, security and operational design, role-based responsive UX/UI, editable assets/exports, requirement-level acceptance oracles, cross-artifact review and exact-scope design sign-off. A file or test source existing is not proof of design completeness or execution.

Level 4 is explicitly deferred until after Level 3 and separate UAT entry authorization. It includes implementation verification, executed tests, operational evidence, independent acceptance and Business UAT. No current documentation status authorizes UAT, deployment or release.


## Taxonomy reconciliation proposal — 20-Dec-2026

The six working business-domain groupings in Section 2 are a **business-domain classification axis**. The controlled requirement registry defines a separate **execution-pattern axis**: XX01 authoritative-records, XX02 authorization, XX03 business-validation, XX04 audit-evidence, XX05 exception-handling and XX06 governed-reporting. The router dispatches using the requirement's XX pattern; the domain labels are not router dispatch keys.

The proposed relationship is orthogonal and potentially many-to-many. No one-to-one mapping or requirement-to-domain assignment is assumed. The 228-row `TAXONOMY-REQUIREMENT-CROSSWALK.csv` preserves the controlled registry binding and explicitly marks domain assignment pending. The proposal and decision choices are in `TAXONOMY-RECONCILIATION-AND-DESIGN-AUTHORITY-DECISION.md`; the editable two-axis diagram is `diagrams/f001-two-axis-taxonomy.mmd`.

**Status: PROPOSED — DESIGN AUTHORITY DECISION REQUIRED.** The six business-domain labels remain working labels, not approved canonical names. L3-01 remains blocked until the decision is recorded. No requirement ID, chapter, pattern, service or contract identifier is changed.
