# F-001 — Physical Data Model and Database Traceability

**Status:** Source-derived PostgreSQL schema inventory; implementation and migration execution are separate evidence states.  
**Source:** Main branch repository migrations and matching store implementations inspected for this design increment.  
**Scope:** Six capability patterns plus identity, workflows, audit, application data, customer assets, payments and ticketing.

## 1. Purpose and scope

This document records physical tables and database controls that are present in repository migration source. It does not assert that every migration is applied to any particular database, that all tables are used by active production routes, or that every requirement has an approved physical schema mapping.

The companion CSV, `PHYSICAL-DATA-MODEL-TRACEABILITY.csv`, is the table-level inventory. It captures table, migration, key, tenant/application scope, RLS/integrity notes and evidence status.

## 2. Capability pattern to physical model

| Pattern | Capability/service | Physical persistence | Interpretation |
|---|---|---|---|
| XX01 | authoritative-records / AuthoritativeRecordService | `authoritative_records` | Tenant-keyed authoritative record with version, state and JSONB data |
| XX02 | authorization / AuthorizationService | `authorization_policies` | Tenant-keyed policy, principal, action/resource arrays and ALLOW/DENY |
| XX03 | business-validation / BusinessValidationService | No dedicated table in capability migration 001 | Validation is stateless at this persistence boundary; do not invent a validation table |
| XX04 | audit-evidence / AuditEvidenceService | `audit_evidence`; cross-cutting `eper_audit_events` is a distinct store | Two audit representations with different schemas/semantics; not interchangeable |
| XX05 | exception-handling / ExceptionHandlingService | `workflow_exceptions` | Tenant-keyed lifecycle, idempotency and optimistic version |
| XX06 | governed-reporting / GovernedReportingService | `governed_reports` | Tenant-keyed published report snapshot and source requirement IDs |
| Cross-cutting | Capability transactional event publication | `transactional_outbox` | Event publication intent committed with capability state and audit evidence |

**Critical boundary:** Registry DATA contract identifiers describe logical contract families. They are not physical table names, column mappings, schema approvals or requirement-specific data locators.

## 3. Detailed schema inventory

### 3.1 Six capability-family tables

Migration: `eper/packages/capabilities/migrations/001_capability_persistence.sql`

- `authoritative_records`: PK `(tenant_id,record_id)`; version > 0; state; JSONB object data; created/updated timestamps.
- `authorization_policies`: PK `(tenant_id,policy_id)`; optional principal; non-empty JSONB action/resource arrays; ALLOW/DENY; version and creation time.
- `audit_evidence`: PK `(tenant_id,evidence_id)`; requirement/action/principal/correlation/time/payload; canonicalization version and SHA-256 integrity hash; indexed by tenant, requirement and descending occurred time.
- `workflow_exceptions`: PK `(tenant_id,exception_id)`; tenant-scoped unique idempotency key; request fingerprint; OPEN/RETRYING/RESOLVED/ESCALATED; retry count, owner and version.
- `governed_reports`: composite PK `(tenant_id,report_id,publication_id)`; JSONB report values and non-empty source requirement ID array.
- `transactional_outbox`: global event_id PK; tenant/aggregate/type/version/correlation/causation/payload/occurrence/availability/attempt/delivery/error fields; partial index for undelivered events.

Migration 002 enables FORCE RLS across all six tables and adds an UPDATE/DELETE rejection trigger to `audit_evidence`. The initial migration creates tenant RLS policies using transaction-local `eper.tenant_id`.

### 3.2 Workflow execution and outbox

Migrations:
- `eper/packages/workflows/migrations/001_workflow_execution.sql`
- `eper/packages/workflows/migrations/003_workflow_actor_role_assignments.sql`
- `eper/packages/workflows/migrations/006_workflow_outbox.sql`
- `eper/packages/workflows/migrations/017_workflow_role_permission_catalogue.sql`

Core tables:
- `eper_workflow_definition_versions`: tenant/application/workflow/version key; JSONB definition and digest; publisher and publication state.
- `eper_workflow_instances`: tenant/application/instance key; FK to exact workflow definition version+digest; status, activity, business reference, JSONB data and optimistic version.
- `eper_workflow_transitions`: tenant/application/transition key; actor, action, expected/result versions, idempotency key, request fingerprint, correlation and payload digest; append-only.
- `eper_workflow_idempotency`: tenant/application/instance/idempotency key; request fingerprint and response; FK to instance and transition; append-only.
- `eper_workflow_outbox_events`: immutable event envelope scoped by tenant/application, linked to instance and transition.
- `eper_workflow_outbox_delivery`: mutable delivery projection with pending/processing/delivered/dead_letter, attempts, lease and delivery timestamps.
- `eper_workflow_actor_role_assignment`: actor-role assignment scoped to tenant/application, FK to tenant/application and actor/application assignments, active/revoked lifecycle.
- Migration 017 constrains the persisted role permission vocabulary.

Workflow tables use composite tenant/application keys and FORCE RLS with both `eper.tenant_id` and `eper.application_id`. Definition, transition and idempotency ledgers have append-only triggers; workflow outbox event records are append-only, while delivery state is mutable.

### 3.3 Identity and browser sessions

Migration: `eper/packages/identity/migrations/001_customer_oidc_sessions.sql`

- `eper_customer_oidc_subject_bindings`: issuer+subject PK; tenant/actor binding; active/revoked state, version and revocation actor/time.
- `eper_customer_oidc_login_transactions`: state-hash PK, nonce hash, encrypted PKCE verifier, issuer/redirect URI, expiry and consumption.
- `eper_customer_browser_sessions`: session-hash PK; issuer/subject FK; tenant/actor; idle and absolute expiry; revocation and rotation lineage.
- `eper_customer_identity_events`: append-only identity event log with tenant/actor/action/outcome/resource hash/correlation/metadata.

RLS is FORCE-enabled. Subject bindings, sessions and identity events permit identity-service context or matching tenant context; login transactions require identity-service context only. Identity events reject UPDATE/DELETE.

### 3.4 Application data

Migration: `eper/packages/application-data/migrations/001_application_data.sql`

- `eper_application_data_models`: tenant/application/entity/version PK; DRAFT/ACTIVE/RETIRED model state; JSONB fields and relationships; one ACTIVE version per tenant/application/entity via partial unique index.
- `eper_application_data_records`: tenant/application/entity/record PK; schema version, record version, ACTIVE/ARCHIVED state and JSONB object; query index and GIN index.
- `eper_application_data_idempotency`: tenant/application/key PK; request hash and JSONB response.

All three have FORCE RLS with tenant and application context.

### 3.5 Customer assets

Migration: `eper/packages/audit/migrations/021_customer_asset_repository.sql`

- `eper_customer_assets`: tenant+asset PK; customer_shared/application_restricted scope; owner application; metadata, opaque storage adapter/object reference, size/checksum, upload/scan/lifecycle state, version and actor timestamps.
- `eper_customer_asset_application_links`: tenant+application+asset PK; explicit customer_shared link; idempotency; FK includes repository_scope to prevent linking restricted assets.
- `eper_customer_asset_upload_sessions`: tenant+session PK; application, asset, actor, expected/received bytes, opaque provider upload reference, status, idempotency and expiry.

RLS is FORCE-enabled. Asset reads/updates distinguish restricted owner application from explicitly linked shared assets. Migration comments explicitly state that object bytes remain in external provider storage; schema existence alone does not prove upload dispatch, scanning or download is operational.

### 3.6 Audit, payments and support

- `eper_audit_events` and `eper_audit_chain_head` are created in `eper/packages/audit/migrations/001_audit_events.sql`. The event contains tenant/application, environment, actor, effective roles, action/outcome, resource/operation/correlation/request, approval, idempotency, before/after hashes, payload and event-chain hashes. The migration adds UPDATE/DELETE rejection triggers. No RLS policy is defined in that migration; verify later migrations and role grants before asserting isolation.
- Payment tables `eper_payment_orders`, `eper_payment_webhook_events`, `eper_payment_receipts` are created in `eper/packages/payments/migrations/001_payment_transactions.sql`. The first migration defines tenant-scoped order idempotency, unique provider identifiers, webhook event identity and receipt constraints. Migration 005 adds receipt immutability. The initial payment migration explicitly states production routes remain fail-closed until a real pool, authoritative invoice source and integration tests are wired. No RLS policy is shown in migration 001.
- `eper_support_tickets` is created in `eper/packages/ticketing/migrations/001_support_tickets.sql`, with tenant/application/creator, type, title/description/business impact, status/severity/assignee and tenant indexes. No RLS policy is shown in migration 001; verify later migrations and role grants.

## 4. Isolation and integrity comparison

| Subsystem | Database isolation scope visible in reviewed migration | Integrity controls |
|---|---|---|
| Capability persistence | Tenant | RLS + FORCE; audit append-only |
| Workflow execution/outbox | Tenant + application | RLS + FORCE; append-only ledgers/events; delivery projection mutable |
| Identity | Tenant or identity-service; login transaction identity-service only | RLS + FORCE; identity events append-only |
| Application data | Tenant + application | RLS + FORCE; active-model uniqueness; idempotency key |
| Customer assets | Tenant + application visibility rules | RLS + FORCE; explicit shared links; restricted ownership checks |
| Cross-cutting audit events | Tenant/application columns; no RLS in migration 001 | UPDATE/DELETE triggers; chain-head design |
| Payments | Tenant column on orders/receipts; provider-global webhook identity | unique/idempotency constraints; receipt immutability in later migration |
| Ticketing | Tenant/application columns | unique/index constraints; RLS not visible in migration 001 |

**Architecture observation:** capability tables are tenant-scoped, while workflow and application-data tables are tenant+application scoped. Identity has a service-context exception. This is an existing model difference, not an instruction to change it. A unified scope requires an explicit architecture/security decision and migration plan.

## 5. Relationship and key observations

- Capability tables generally use composite tenant keys, but the capability outbox uses a global event ID primary key and no FK from outbox aggregate fields to each domain table.
- Workflow uses composite tenant/application FKs to bind workflow instances to exact definition versions and transitions/idempotency/outbox to the same instance.
- Identity sessions reference issuer+subject bindings; the login transaction is a separate service-only state store.
- Application data separates versioned model definitions from records; records retain schema_version but do not FK to a specific model-version row in migration 001.
- Customer asset application links use composite FK to tenant/asset/repository scope; upload session binds to tenant/asset. Review all later migrations for new lifecycle relationships.
- Payment order/webhook/receipt associations use provider IDs and payment order FKs; webhook event table has provider-level identity, not tenant scope.
- Support tickets have tenant/application identifiers but migration 001 does not add a FK to tenant/application registry in the displayed schema.

Do not infer relationships that are not represented by a declared primary/foreign/unique constraint or verified application transaction.

## 6. Requirement-to-data traceability rules

For each of 228 requirements:
1. Keep the registry DATA contract ID as logical classification.
2. Identify exact owning table(s), columns, constraints and migration version only when the requirement-level design source explicitly supports the mapping.
3. Link service/store methods and transaction boundary.
4. Record tenant/application RLS policy and role grants separately.
5. Identify audit/outbox side effects and idempotency keys.
6. Record deletion/retention/legal-hold behavior and immutable fields.
7. Attach schema migration execution evidence: database identity, schema version ledger, migration checksums, commit, timestamp and run logs.
8. Mark approved N/A only with named design authority and rationale.
9. Keep unresolved requirement mappings OPEN; do not copy shared capability table names into all 228 rows as if each mapping were approved.

## 7. Data-model risks and gaps for owner review

- No complete approved requirement-by-requirement physical data dictionary was identified in the reviewed repository sources.
- Capability JSONB domain records are intentionally generic; domain-specific typed entities, field-level constraints and indexes require approved domain design.
- Cross-subsystem audit isolation needs reconciliation: `eper_audit_events` migration 001 has tenant/application columns but no RLS policy in that migration.
- Payment and ticketing migration 001 likewise show no RLS policies; verify later migrations, DB grants and service boundaries before any deployment.
- Application-data records include schema_version but no direct FK to a model version in the reviewed migration.
- Capability transactional_outbox has tenant_id and RLS, but globally keyed event_id and no aggregate FK; delivery lifecycle is not the same as workflow outbox delivery.
- Payment webhook event identity is provider-scoped, not tenant-scoped; tenant binding and signature/processing controls must be assessed in service/route code.
- Customer asset metadata and provider object reference do not mean bytes reside in PostgreSQL or that provider operations are active.
- Retention, archive, legal hold and secure deletion vary by domain and migration; do not infer one universal lifecycle.

## 8. Evidence and acceptance checklist

- [ ] Schema inventory reconciles with all package migration files at an identified commit.
- [ ] Migration order and migration-ledger status verified on the named local/integration database.
- [ ] Requirement-specific physical data locators approved for each applicable requirement.
- [ ] Every table's PK/unique/FK/check/index definitions captured.
- [ ] RLS enabled/forced policies and role grants verified against actual database catalog.
- [ ] Tenant/application negative tests executed using restricted runtime roles.
- [ ] Transactional audit/outbox rollback and idempotency tests executed.
- [ ] Migration checksum and drift review completed.
- [ ] Backup/restore evidence and retention/deletion tests accepted.
- [ ] DBA/security/design authority review recorded.

## 9. Explicit non-actions and disposition

This document is a source-code migration inventory, not a live database catalog dump. No migration was executed; no schema, role, data or database setting was changed; no database was connected or inspected; no cloud resource was provisioned.

**Disposition:** Physical schema source inventory documented. Requirement-level data mapping and live DB evidence remain OPEN. PostgreSQL remains the approved target for local development/integration scope only. Business UAT remains **HOLD — NOT AUTHORIZED**.
