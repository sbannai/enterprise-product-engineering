# F-001 — Data Model and Persistence Design Review

**Review date:** 20-Dec-2026  
**Criterion:** L3-06 — Data model and persistence  
**Review type:** Source-derived logical/physical consistency and design-gap review  
**Disposition:** OPEN — DESIGN GAP; source inventory is useful but scope/ownership decisions and requirement-level mappings remain unresolved  
**Authority boundary:** Documentation review only. No database was queried, no migration applied, no schema changed and no test executed.

## 1. Sources inspected

- `DATA-CONTRACT-ENTITY-MODEL.md`
- `PHYSICAL-DATA-MODEL-DATABASE-TRACEABILITY.md`
- `PHYSICAL-DATA-MODEL-TRACEABILITY.csv` (referenced by the physical model)
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`
- `LEVEL-3-DESIGN-GAP-AND-EVIDENCE-TRACKER.csv`

The review reconciles documented source facts and open decisions. It does not assert that the source migration inventory is a live database catalog or that migrations are applied in any environment.

## 2. Executive findings

1. PostgreSQL is the target for local development and integration-test scope. This does not authorize cloud provisioning, production database changes or another deployment.
2. Capability-family records are generally tenant-scoped; workflow execution, workflow roles and application-data structures are tenant-plus-application scoped. This is a real source-level difference, not an inconsistency that may be silently normalized.
3. The two audit stores have different responsibilities: capability `audit_evidence` and cross-cutting `eper_audit_events`. Their schemas, integrity and coverage are not interchangeable.
4. Capability JSONB records provide extensibility but do not supply approved requirement-specific schemas, field ownership, validation, indexes or retention.
5. Capability `authorization_policies` has no `application_id` column in the inspected migration. Whether policy is tenant-wide or application-scoped remains a decision, not an assumed migration.
6. The generic capability outbox and workflow outbox have distinct schemas and delivery models. Do not combine their ownership or claim one common delivery lifecycle without an approved architecture.
7. Payment webhook identity is provider-scoped in the reviewed physical inventory; tenant binding, signature/replay controls and processing scope require service-level verification.
8. Source migration definitions do not establish live migration state, RLS catalog state, grants, data quality, backup/restore or retention execution.

## 3. Scope reconciliation

| Subsystem | Documented physical scope | Observed controls / boundary | Review disposition |
|---|---|---|---|
| Capability records, policies, evidence, exceptions, reports | Tenant-scoped keys in capability migration | Transaction-local tenant context and RLS; FORCE RLS added in later capability migration | Preserve current scope pending D-009; do not assume application isolation inside each capability table |
| Workflow definitions, instances, transitions, idempotency, outbox | Tenant + application composite keys | Composite FKs, scoped RLS and append-only event/transition facts; mutable delivery projection separate | Scope is explicit in reviewed workflow migrations; verify actual DB catalog and restricted-role behavior separately |
| Workflow actor-role assignments | Tenant + application | FKs to tenant/application and actor/application assignment boundaries; RLS | Preserve the independent assignment scope; no role grant inferred |
| Customer identity/session | Issuer/subject binding with tenant/actor linkage; service-context exception | FORCE RLS; identity-service context and matching tenant context according to source design | Verify service identity, policy behavior and actual route coverage; source does not prove deployed configuration |
| Cross-cutting audit | Tenant + application fields | Hash-chain and append-only design; physical inventory flags missing RLS policy in audit migration 001 | Reconcile later migrations, database grants and service boundary before acceptance; do not assume RLS exists |
| Application data | Tenant + application | Versioned model definitions and records; record schema_version does not FK to exact model-version row in reviewed migration | Decide model-version referential integrity and lifecycle; no FK is inferred |
| Customer assets | Tenant/asset/repository relationships | Composite application-link FK; upload session binds tenant/asset | Review complete later migration chain and object-store boundary; metadata does not prove bytes are in PostgreSQL |
| Payments | Tenant columns on orders/receipts; provider-global webhook identity | Later immutability/idempotency constraints noted; RLS not visible in migration 001 | Verify later migrations, webhook tenant binding, signature/replay, grants and service isolation |
| Ticketing | Tenant/application identifiers | Migration 001 has no displayed FK to tenant/application registry and no visible RLS policy | Verify later migrations and service boundary; do not claim database-enforced tenant isolation from columns alone |

## 4. Logical-to-physical data contract findings

### 4.1 Six capability patterns

- **XX01 authoritative records:** `authoritative_records` uses tenant + record key, version, state and JSONB data. Governed writes are documented to append audit evidence and transactional outbox intent in the same tenant transaction. Lower-level store methods must not be assumed to provide identical governance.
- **XX02 authorization:** `authorization_policies` uses tenant + policy key and action/resource arrays. The inspected capability migration does not include `application_id`; application scope remains unresolved.
- **XX03 business validation:** no dedicated capability persistence table is established in the inspected migration. Do not create a table solely because the pattern exists.
- **XX04 audit evidence:** capability `audit_evidence` is distinct from cross-cutting `eper_audit_events`. A complete event coverage map and authoritative write/read responsibilities remain open.
- **XX05 exception handling:** `workflow_exceptions` uses tenant + exception key, tenant-scoped idempotency and optimistic version. Whether retry_count is sufficient or a separate immutable attempt ledger is needed remains open.
- **XX06 governed reporting:** `governed_reports` stores tenant-scoped published snapshots and source requirement identifiers. Report definition ownership, publication lineage, freshness, retention and export authority remain unapproved.

These are pattern-level mappings. They must not be copied as approved table assignments to all 228 requirements.

### 4.2 Audit and event stores

Maintain explicit distinctions among:
- capability evidence records;
- cross-cutting audit events and hash-chain head;
- capability transactional outbox events;
- workflow immutable outbox event facts; and
- workflow mutable delivery projections.

Required closure includes coverage, source of truth, transactional write boundary, integrity verification, retention/legal hold, read/export permission, event publication applicability and reconciliation of RLS/grants. A table name or hash column alone does not prove complete audit coverage or verified chain integrity.

### 4.3 JSONB schema governance

For each JSONB payload that is externally or operationally significant, the owning contract must define:
- schema identity and version;
- required, optional, nullable and forbidden fields;
- validation and canonicalization rules;
- sensitivity/classification and redaction;
- compatibility and migration behavior;
- query/index requirements supported by an actual workload;
- retention and deletion/legal-hold behavior.

Do not invent a universal JSONB schema or index set. The correct contract is domain- and requirement-specific.

## 5. Key, transaction and integrity observations

- Composite tenant/application primary and foreign keys are used where documented, especially for workflow entities. Keep logical references distinct from declared database FKs.
- Capability outbox uses a global event ID primary key and does not declare a generic aggregate FK to every domain table.
- Workflow event facts are immutable while delivery state is mutable. This separation is intentional and must remain explicit.
- Governed capability state, audit evidence and outbox intent are documented as one transaction; external side effects must remain outside that transaction.
- Optimistic versions, expected-version checks and idempotency constraints are present in selected stores/migrations, not universally across every data entity.
- Migration files are source artifacts. Actual migration order, checksum ledger, applied version, RLS policy, role grants and trigger behavior require exact database-specific evidence.

## 6. Requirement-level traceability gap

The 228-row requirement registry and pattern-level DATA contract identifiers do not constitute a requirement-specific physical data dictionary.

For every applicable requirement, the traceability record still needs an authoritative source locator and approved disposition for:
1. owning logical entity and data owner;
2. physical table/column and migration locator, or explicit approved N/A;
3. primary/unique/foreign/check constraints and indexes;
4. tenant/application ownership and RLS policy;
5. service/store method and transaction boundary;
6. idempotency, audit and outbox side effects;
7. sensitive fields, retention, archive, legal hold and deletion;
8. schema/version compatibility and migration strategy;
9. exact database migration-ledger and test evidence once executed.

No blanket pattern-to-table mapping is to be copied across all 228 requirements. Generated requirement stubs are not business semantics or approved data contracts.

## 7. Owner decisions and dependencies

| Decision | Register ID | Status | Required evidence |
|---|---|---|---|
| Capability tenant vs tenant/application scope | D-009 | PENDING | Data/Architecture decision; entity/key/RLS/API/UI crosswalk; impact assessment before any migration |
| Reporting ownership and lineage | D-010 | PENDING | Report catalogue, definition/publication owner, source authority, freshness, retention and export policy |
| Audit coverage and evidence custody | D-013 | PENDING | Audit event coverage, authoritative stores, RLS/grants, retention/legal hold, custody and export roles |
| Event transport and schema governance | D-008 | PENDING | Ownership and boundary of capability vs workflow outbox, consumers and delivery contract |
| API contract authority | D-007 | PENDING | Route/data contract binding, schema version and compatibility policy |
| Security risk and tenant isolation assurance | D-012 | PENDING | Approved risk method, policy review and database/service isolation evidence |
| Requirement-specific acceptance | D-019 | PENDING | Approved requirement-to-data oracle and execution evidence specification |

## 8. Required verification plan (not executed)

When explicitly authorized, on the existing local/integration test bed only:

- Reconcile migration source and ordering at the exact commit with the database migration ledger and checksums.
- Inspect PostgreSQL catalog for tables, PK/unique/FK/check/index definitions, RLS enabled/forced flags, policies, triggers, grants and effective runtime roles.
- Execute tenant/application negative tests with restricted non-owner roles; verify no cross-scope read/write or aggregate leakage.
- Verify optimistic concurrency and idempotency conflict behavior.
- Verify governed state + audit + outbox atomic rollback and immutable ledger behavior.
- Verify outbox delivery projection changes cannot mutate immutable event facts.
- Verify backup/restore, retention and deletion only against approved policy and controlled test data.
- Capture exact database identity, commit, schema ledger, commands, results and evidence references.

This plan does not authorize running migrations or changing a database now.

## 9. Review disposition and non-actions

L3-06 remains **OPEN — DESIGN GAP**. Existing source inventories are valuable but the canonical capability scope decision, requirement-specific physical mappings, audit/RLS reconciliation, JSONB schema governance, report lineage, retention and live database evidence remain unresolved.

No database was queried or modified. No migration, schema, role, grant, data, code, test, deployment or cloud resource was changed or executed. PostgreSQL remains the target for local development/integration-test scope only. Business UAT remains **HOLD — NOT AUTHORIZED**.
