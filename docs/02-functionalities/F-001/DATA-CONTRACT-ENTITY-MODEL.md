# F-001 — Data Contracts and Entity Relationship Design

**Status:** Source-mapped data model with proposed logical contracts; architecture/security/data-owner review required.  
**Source baseline:** Mainline repository source and migrations inspected on 18-Dec-2026.  
**Execution boundary:** Source inspection only. No migration was applied, no database was queried and no test was run for this document.  
**Persistence decision:** PostgreSQL is the target for local development and integration-test scope. This document does not authorize cloud provisioning or production database changes.

## 1. Modeling rules

1. Tenant-owned records carry a tenant key. Application-owned records carry both tenant and application keys.
2. Composite keys and foreign keys must preserve tenant/application scope; do not create cross-tenant relationships through globally guessed IDs.
3. Runtime queries must set the transaction-local tenant/application context required by PostgreSQL row-level security (RLS), and include explicit scope predicates where the store does so.
4. Append-only ledgers are distinct from mutable operational projections (for example, immutable outbox event facts versus mutable delivery status).
5. Use optimistic versions for mutable aggregates and retain immutable transition/audit evidence.
6. JSONB is used for extensible payload/data objects in several current tables. It does not replace per-operation schema validation, versioning or field-level governance.
7. A migration file proves a schema definition exists in source; it does not prove that migration has been applied to a particular database.

## 2. Six execution patterns and persistence mapping

The XX01–XX06 values below are the observed executable requirement patterns in `eper/packages/requirements/registry.ts`. They are not the separate six working business-domain groupings in the F-001 draft taxonomy.

| Pattern | Registry capability / service | Current persistence mapping | Data-contract status |
|---|---|---|---|
| XX01 | `authoritative-records` / `AuthoritativeRecordService` | `authoritative_records`; governed writes also create `audit_evidence` and `transactional_outbox` records | Implemented SQL shape and PostgreSQL store source observed |
| XX02 | `authorization` / `AuthorizationService` | `authorization_policies`; governed policy writes also create audit evidence and outbox events | Implemented SQL shape and store source observed |
| XX03 | `business-validation` / `BusinessValidationService` | `BusinessValidationEngine` evaluates supplied rules/input; no dedicated XX03 persistence table established in inspected capability migration | Service contract source; persistence not evidenced as required |
| XX04 | `audit-evidence` / `AuditEvidenceService` | `audit_evidence` (capability evidence) and separate `eper_audit_events`/chain-head ledger (cross-cutting API/workflow audit) | Two distinct audit stores; do not conflate their schemas or integrity models |
| XX05 | `exception-handling` / `ExceptionHandlingService` | `workflow_exceptions` | Implemented SQL shape and PostgreSQL store source observed |
| XX06 | `governed-reporting` / `GovernedReportingService` | `governed_reports` | Implemented SQL shape and PostgreSQL store source observed |

### Important distinction: two audit systems

- `audit_evidence` is the capability-family evidence table. It is tenant-scoped and stores requirement ID, action, principal, correlation ID, occurrence time, JSON payload, canonicalization version and integrity hash.
- `eper_audit_events` is the cross-cutting audit event ledger. It includes tenant/application, environment, actor type/ID, effective roles, action/outcome/reason, resource and operation references, correlation/request IDs, source, service version, approval/parent/idempotency references, schema version, before/after hashes, payload and hash-chain pointers.
- The cross-cutting ledger has a singleton chain-head table and append-only update/delete triggers in migration source. Do not claim the two tables are interchangeable or that every capability operation is covered by both.

## 3. Current SQL entities: capability persistence

The following entities are defined by `eper/packages/capabilities/migrations/001_capability_persistence.sql`:

### 3.1 `authoritative_records`

| Field | Type / constraint | Meaning |
|---|---|---|
| tenant_id | text, NOT NULL | Tenant scope |
| record_id | text, NOT NULL | Record identity within tenant |
| version | integer, > 0 | Optimistic concurrency version |
| state | text, NOT NULL | Domain state |
| data | jsonb object, NOT NULL | Record attributes |
| created_at / updated_at | timestamptz | Lifecycle timestamps |

Primary key: `(tenant_id, record_id)`.

The governed PostgreSQL store uses expected-version updates and records audit evidence plus an outbox event in the same tenant transaction for create/update/delete paths. The store also exposes lower-level create/update/delete methods; use of those methods does not itself establish the same audit/outbox guarantees. F-001 execution must route protected writes through governed operations.

### 3.2 `authorization_policies`

| Field | Type / constraint | Meaning |
|---|---|---|
| tenant_id, policy_id | text, composite PK | Tenant-scoped policy identity |
| principal_id | nullable text | Optional policy subject |
| actions | non-empty JSON array | Actions covered |
| resources | non-empty JSON array | Resources covered |
| effect | ALLOW or DENY | Policy effect |
| version | integer, > 0 | Policy version |
| created_at | timestamptz | Creation time |

The table has no application_id column in the inspected capability migration. Do not silently add application scoping to the existing physical schema in documentation; application-level policy scope is an open contract decision unless enforced by another layer.

### 3.3 `audit_evidence`

Composite primary key: `(tenant_id, evidence_id)`.

Fields: requirement_id, action, principal_id, correlation_id, occurred_at, JSON object payload, canonicalization_version and 64-character integrity_hash. An index supports tenant + requirement + descending occurrence time. Migration 002 forces RLS and adds update/delete rejection triggers.

### 3.4 `workflow_exceptions`

Composite primary key: `(tenant_id, exception_id)`; unique `(tenant_id, idempotency_key)`.

Fields: requirement_id, code, message, state (OPEN / RETRYING / RESOLVED / ESCALATED), retry_count, idempotency_key, 64-character request_fingerprint, optional owner, optimistic version and created/updated timestamps.

This is an exception record, not a full execution history. Do not infer attempt-by-attempt trace coverage from retry_count alone.

### 3.5 `governed_reports`

Composite primary key: `(tenant_id, report_id, publication_id)`.

Fields: JSON object values, non-empty JSON array of source_requirement_ids and generated_at. This is a persisted report publication projection; the inspected table does not define a full report definition/catalogue, access-control model, retention policy or refresh job ledger.

### 3.6 `transactional_outbox`

Fields: event_id primary key, tenant_id, aggregate_type/id, event_type, event_version, correlation_id, optional causation_id, JSON object payload, occurred_at, available_at, attempts, delivered_at and last_error. Pending-delivery index covers available_at/occurred_at where delivered_at is null.

This capability outbox is distinct from the workflow-specific outbox entities described below. Its source migration includes tenant RLS; migration 002 forces RLS.

## 4. Current SQL entities: workflow, roles, approvals and delivery

The following tables are defined by workflow migrations and are related but are not automatically part of the six capability persistence tables.

### 4.1 Workflow definition and execution ledger

| Entity | Key / important fields | Purpose |
|---|---|---|
| `eper_workflow_definition_versions` | PK tenant/application/workflow/version; definition JSON, digest, publication status, publisher/time | Immutable published workflow definition versions |
| `eper_workflow_instances` | PK tenant/application/instance UUID; workflow/version/digest FK; status, current activity, business reference, data JSON, version, creator/time | Mutable workflow instance state |
| `eper_workflow_transitions` | PK tenant/application/transition UUID; FK to instance; action, actor/role, expected/resulting version, idempotency key, request fingerprint, correlation ID, payload digest | Append-only transition history |
| `eper_workflow_idempotency` | PK tenant/application/instance/idempotency key; fingerprint, transition ID, response JSON | Durable transition replay receipt |

Migration 001 defines tenant/application composite foreign keys, row-level security with FORCE RLS and append-only triggers on definition versions, transitions and idempotency receipts. Migration 005 adds instance-start idempotency key and request fingerprint with a unique tenant/application/start-key index.

### 4.2 Role catalogue and membership

| Entity | Key / important fields | Purpose |
|---|---|---|
| `eper_workflow_role_definition` | PK tenant/application/role; name, description, permissions JSON, status, delegable, scope_type, version, created/updated actor/time | Application-scoped role catalogue |
| `eper_workflow_actor_role_assignment` | PK tenant/application/actor/role; active/revoked state, assigned/revoked actor/time, version | Actor-to-role membership |

Foreign keys bind role membership to tenant/application assignment, actor/application assignment and role definition. Both tables use tenant/application RLS with FORCE RLS. Role definition writes use expectedVersion and append a cross-cutting audit event in the same transaction. Role permission catalogue changes across migrations; consumers must use the current controlled permission list, not hard-code the initial six-value SQL check as the latest catalogue.

### 4.3 Action approval and execution

Migration 007 defines:
- `eper_action_proposals`: immutable proposal identity/version, action/side-effect class, target, requester, payload/hash, idempotency key, correlation ID and expiry.
- `eper_action_approval_grants`: human approver, proposal binding/hash, policy version, decision and expiry; database check prevents requester self-approval.
- `eper_action_approval_decisions`: approve/reject/revoke decision history bound to proposal and optional grant.
- `eper_action_execution_claims`: one execution claim per approval and scoped idempotency key, status, attempts, worker/lease, timestamps, result hash and last error code.
- `eper_action_execution_events`: appendable event history for claim, lease renewal, success, failure and reclaim.

These entities implement an approval/side-effect ledger. They do not imply that every F-001 capability operation must pass through the approval subsystem; host policy decides which side effects require approval.

### 4.4 Workflow outbox

Migration 006 defines:
- `eper_workflow_outbox_events`: immutable event facts tied to tenant/application, workflow instance and transition.
- `eper_workflow_outbox_delivery`: mutable delivery projection with pending/processing/delivered/dead_letter status, attempts, availability, worker lease and error.

The event facts are append-only; delivery state is mutable. Both are tenant/application scoped and protected by RLS with FORCE RLS.

## 5. Cross-cutting logical data contract

The following is a **proposed logical envelope**, not a claim that every current table or API already uses one common object.

| Logical field | Required meaning | Source mapping / rule |
|---|---|---|
| tenantId | Trusted tenant boundary | Required in all tenant-owned capability rows and request execution context |
| applicationId | Trusted application boundary | Required in workflow/role/approval records; capability persistence tables currently do not all include it |
| actorId / principalId | Authenticated human/service/system actor | Capability services currently use principalId; audit ledger uses actorType + actorId |
| requirementId | Canonical registry requirement reference | Registry ID and audit/exception/report references |
| operationId | Stable operation instance identifier | Present in cross-cutting audit schema; not universal in capability route contract |
| correlationId | End-to-end request/trace correlation | Required by capability service context and several ledgers |
| requestId | HTTP request/response identifier | Cross-cutting audit field; API response helper emits X-Request-Id |
| idempotencyKey | Caller operation replay identity | Present in workflow transitions, action proposals and exception records; not accepted by F-001 HTTP execution routes today |
| contractVersion | Explicit request/response schema version | Registry returns apiVersion 1.0.0; no universal per-payload contractVersion field established |
| payload | Validated operation data | JSON object at API boundary; per-requirement schema validation is required |
| result/status | Stable operation outcome | Workflow and approval ledgers have explicit status; capability execution result remains opaque at HTTP boundary |
| occurredAt | UTC event/transition time | timestamptz columns; serialize as ISO-8601 UTC |
| evidence references | Links to audit, event, transition and result hashes | Use scoped IDs/hashes; never use unscoped global lookups |

### Data ownership

- Requirement registry owns canonical requirement bindings and contract identifiers.
- Capability domain services own capability-specific business state.
- Workflow service owns workflow definitions, instances, transitions, role membership and workflow delivery.
- Approval subsystem owns proposals, grants, decisions and side-effect execution claims.
- Audit subsystem owns append-only audit events and chain integrity.
- Outbox delivery workers own delivery projections, not source business records.

## 6. Tenant/application isolation and transaction boundaries

### Observed database controls

- Capability migration 001 enables tenant RLS on authoritative_records, authorization_policies, audit_evidence, workflow_exceptions, governed_reports and transactional_outbox.
- Capability migration 002 forces RLS for those tables and makes capability audit_evidence append-only.
- Workflow migration 001 enables and forces tenant/application RLS on workflow definitions, instances, transitions and idempotency receipts.
- Role, actor-role assignment and workflow outbox migrations also apply tenant/application RLS with FORCE.
- Composite foreign keys preserve tenant/application ownership for workflow instances, role assignments, transitions, outbox and approval entities.

### Required runtime discipline

- Start each tenant-scoped operation in a transaction and set local RLS context before queries.
- Use explicit tenant/application predicates as defense in depth.
- Never accept tenantId/applicationId from untrusted payload as authority. If present for consistency, compare it with trusted context and reject mismatch.
- Keep business mutation, mandatory audit evidence and required outbox fact in the same transaction when the contract requires atomicity.
- Never report durable success until commit succeeds.
- Do not run migrations or change databases as part of this documentation work.

### Known scope gap

The six capability tables use tenant_id, but do not all include application_id. The workflow/role/approval tables are tenant-and-application scoped. The logical model must decide whether F-001 capability data is tenant-wide, application-scoped through a separate ownership relation, or needs a reviewed additive application_id migration. Do not invent a schema change or silently claim application-level RLS exists on every capability table.

## 7. Entity relationship overview

The editable Mermaid source is `diagrams/data-entity-relationships.mmd`. It separates:
- Capability domain records, policy, audit evidence, exceptions, reports and generic outbox.
- Workflow definition/instance/transition/idempotency.
- Application roles and actor-role assignments.
- Action proposal/approval/execution ledger.
- Cross-cutting audit events and hash-chain head.
- Workflow outbox event facts and delivery projections.

Relationship arrows represent database foreign keys only where those constraints exist in the inspected migrations. Dotted or labelled references represent logical IDs without a declared FK; they must not be mistaken for referential integrity constraints.

## 8. Proposed validation and acceptance scenarios (not executed)

| ID | Scenario | Expected result |
|---|---|---|
| F001-DATA-01 | Tenant A queries tenant B record ID | No row disclosed; RLS and scoped predicates deny |
| F001-DATA-02 | Tenant A attempts insert with tenant B context | RLS WITH CHECK rejects |
| F001-DATA-03 | Workflow instance references definition from another tenant/application | Composite FK rejects |
| F001-DATA-04 | Transition references instance from another scope | Composite FK rejects |
| F001-DATA-05 | Duplicate workflow transition idempotency key for same instance | Unique constraint prevents duplicate |
| F001-DATA-06 | Same start idempotency key repeated within tenant/application | Unique index prevents duplicate instance start |
| F001-DATA-07 | Stale expectedVersion updates record/role | Version conflict; no lost update |
| F001-DATA-08 | Capability governed write cannot append required audit evidence | Transaction rolls back |
| F001-DATA-09 | Capability governed write cannot enqueue required outbox event | Transaction rolls back |
| F001-DATA-10 | Attempt to update/delete append-only audit evidence | Trigger rejects |
| F001-DATA-11 | Attempt to mutate workflow definition/transition/idempotency ledger | Trigger rejects |
| F001-DATA-12 | Workflow outbox delivery transitions to dead_letter | Event fact remains immutable; delivery projection retains terminal state |
| F001-DATA-13 | Cross-tenant role assignment | Composite FK/RLS rejects |
| F001-DATA-14 | Proposal creator attempts to approve own proposal | DB check rejects |
| F001-DATA-15 | Audit hash chain contains fork or hash mismatch | Verification reports invalid chain |
| F001-DATA-16 | Capability table application scope is ambiguous | Block application-scoped acceptance pending design decision |

These scenarios are proposed acceptance tests. They have not been executed by this documentation review.

## 9. Open data design decisions

| Decision | Status | Closure evidence |
|---|---|---|
| Are capability records tenant-wide or tenant+application scoped? | OPEN | Architecture/data owner decision; migration only if approved |
| Should authorization_policies include application_id? | OPEN | Policy ownership and cross-app reuse decision |
| Canonical contract schemas for each XX01–XX06 operation | OPEN | Versioned JSON Schema/OpenAPI or equivalent schemas linked to registry |
| Common audit model: capability evidence vs cross-cutting audit events | OPEN | Event coverage map and canonical write/read ownership |
| Correlation/request/operation ID relationship | OPEN | One end-to-end propagation contract and tests |
| Exception attempts and recovery history | OPEN | Decide whether retry_count suffices or separate immutable attempt ledger is required |
| Report definition, publication lineage and access controls | OPEN | Governed reporting owner approval |
| Capability generic outbox vs workflow outbox ownership | OPEN | Event taxonomy, publisher and consumer responsibility matrix |
| JSONB schema evolution and validation | OPEN | Per-entity contract version and compatibility policy |
| Retention, archival and deletion | OPEN | Legal/product/security policy; preserve append-only guarantees |

## 10. Source files inspected

- `eper/packages/requirements/registry.ts`
- `eper/packages/capabilities/postgres-stores.ts`
- `eper/packages/capabilities/postgres-services.ts`
- `eper/packages/capabilities/services.ts`
- `eper/packages/capabilities/postgres-transaction.ts`
- `eper/packages/capabilities/migrations/001_capability_persistence.sql`
- `eper/packages/capabilities/migrations/002_rls_force_audit_append_only.sql`
- `eper/packages/workflows/migrations/001_workflow_execution.sql`
- `eper/packages/workflows/migrations/003_workflow_actor_role_assignments.sql`
- `eper/packages/workflows/migrations/004_workflow_role_definitions.sql`
- `eper/packages/workflows/migrations/005_workflow_start_idempotency.sql`
- `eper/packages/workflows/migrations/006_workflow_outbox.sql`
- `eper/packages/workflows/migrations/007_action_approval_execution_ledger.sql`
- `eper/packages/audit/migrations/001_audit_events.sql`
- `eper/packages/audit/audit-event-store.ts`

## 11. Explicit non-actions

No SQL migration was applied, no schema/database was modified or queried, no data was created, changed or deleted, no code was changed, no tests were run and no cloud resources were provisioned. This is a source-mapped design document, not a database readiness certificate. Business UAT remains **HOLD — NOT AUTHORIZED**.
