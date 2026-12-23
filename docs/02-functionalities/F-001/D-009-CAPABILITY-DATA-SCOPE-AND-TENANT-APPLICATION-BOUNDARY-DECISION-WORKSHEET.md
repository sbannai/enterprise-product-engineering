# D-009 — Capability Data Scope and Tenant/Application Boundary Decision Worksheet

**Decision ID:** D-009  
**Applies to:** L3-06 — Data model and persistence; cross-dependencies L3-04, L3-05, L3-07, L3-08 and L3-09  
**Decision owners:** Data Owner / Architecture Owner (role labels from the owner register; named appointments/delegations remain to be evidenced)  
**Priority:** P0  
**Status:** PENDING — no scope decision or migration approval recorded  
**Evidence baseline:** F-001 logical/physical data model and source-level data review on 20-Dec-2026.  
**Purpose:** Decide the authoritative ownership and isolation scope of capability-family data, and define consistent keys, authorization, RLS, API/UI behavior and migration impact. This worksheet does not authorize a schema migration or database change.

## 1. Executive finding

The reviewed source documents establish a real difference in persistence scope:

- Capability persistence tables for authoritative records, authorization policies, capability audit evidence, workflow exceptions, governed reports and the generic capability outbox are tenant-scoped in the reviewed capability migrations.
- Workflow definitions, instances, transitions, idempotency, workflow role assignments and workflow outbox records use tenant-plus-application composite scope and corresponding RLS/FORCE RLS controls.
- Application-data models, records and idempotency are tenant-plus-application scoped.
- Customer asset repository visibility distinguishes application-restricted assets from explicitly linked customer-shared assets.
- Identity has a service-context exception; cross-cutting audit, payments and ticketing require separate isolation/grant reconciliation and must not be assumed secure merely because tenant/application columns exist.
- Capability `authorization_policies` has no `application_id` column in the inspected capability migration.
- Capability `audit_evidence` and cross-cutting `eper_audit_events` are separate stores. Capability and workflow outboxes are also distinct.

This is not permission to normalize every table to one scope. The decision must be made per entity family, with explicit reasons for tenant-wide, tenant-plus-application, shared, service-only or other approved boundaries.

## 2. Decision principles and constraints

1. Tenant and application identity must derive from trusted server-side identity/assignment context, never from caller-controlled payload fields.
2. A tenant-wide entity is not automatically visible to every actor or application in that tenant. Application access, business purpose and permissions still require explicit authorization.
3. An application-scoped entity must be bound to the tenant/application pair in keys, foreign keys, RLS context, service methods and API/UI access checks.
4. Shared data must have an explicit sharing model, owner, eligible recipient applications, revocation semantics and audit evidence; “shared” is not a bypass of tenant boundaries.
5. Preserve existing source facts until an approved decision and migration impact assessment exist. Do not silently add `application_id`, widen access, rewrite keys or claim RLS that is not evidenced.
6. Distinguish database row isolation from authorization policy, service-level access, field-level restrictions and UI visibility. Each is a separate control.
7. Keep the capability and workflow outboxes separate unless a separately approved architecture explicitly defines a bridge and its guarantees.
8. Keep capability `audit_evidence` and cross-cutting `eper_audit_events` separate unless a controlled decision explicitly changes their responsibilities.
9. PostgreSQL remains the target for local development and integration-test scope only. No cloud provisioning or production database change is authorized.
10. Source migration definitions do not prove live catalog state, effective grants, RLS runtime behavior, migration-ledger state or deployed isolation.

## 3. Owner decision matrix

For every row, record **APPROVE / REJECT / DEFER / NOT_APPLICABLE**, rationale, alternatives considered, affected entities, security implications, owner/reviewer, effective date and evidence links. Blank entries remain pending.

| ID | Decision area | Required owner decision | Status |
|---|---|---|---|
| D009-01 | Canonical scope vocabulary | Approve scope classes and definitions: tenant-wide, tenant+application, explicitly shared across applications within a tenant, service-only, platform/global, and any justified additional class. | PENDING |
| D009-02 | Capability default scope | Decide whether each capability family is tenant-wide or tenant+application scoped; do not assume one answer applies to all six patterns. | PENDING |
| D009-03 | Authoritative records | Decide ownership and visibility of `authoritative_records`: tenant-wide source of truth, application-owned records, or a governed shared model with explicit ownership/linkage. | PENDING |
| D009-04 | Authorization policies | Decide whether `authorization_policies` are tenant-wide, application-specific, or support both with explicit policy scope and conflict precedence. Address the current absence of `application_id` in the inspected capability migration. | PENDING |
| D009-05 | Capability audit evidence | Decide whether capability `audit_evidence` remains tenant-scoped, is application-attributed, or needs a separate application ownership/linkage model; preserve its distinction from the cross-cutting audit ledger. | PENDING |
| D009-06 | Exceptions | Decide scope and uniqueness of `workflow_exceptions`, including idempotency-key namespace, owner assignment, visibility and cross-application escalation. | PENDING |
| D009-07 | Governed reports | Decide whether reports/publications are tenant-wide or application-owned; define source data scope, publication visibility and consumer access. Coordinate with D-010. | PENDING |
| D009-08 | Capability outbox | Confirm tenant scope, global event-ID uniqueness, publisher/consumer access and any application attribution needed without silently changing current source model. Coordinate with D-008. | PENDING |
| D009-09 | Workflow and application data | Confirm existing tenant+application scope remains authoritative for workflow, workflow roles, application-data records and workflow outbox. Identify any justified exception. | PENDING |
| D009-10 | Identity and assignment | Confirm tenant/application/actor assignment is the authoritative source for customer access and document the identity-service-only context exception. | PENDING |
| D009-11 | Customer assets | Confirm application-restricted vs explicitly customer-shared repository semantics, owner application, link/revocation rules and metadata/object-storage boundary. | PENDING |
| D009-12 | Payments and webhooks | Decide order/receipt tenant binding, provider-global webhook identity handling, tenant resolution, RLS/grants and cross-application access. Coordinate with payment integration owners. | PENDING |
| D009-13 | Ticketing/support | Decide tenant/application ownership, creator/assignee visibility, cross-application support access and service-role boundary. | PENDING |
| D009-14 | Cross-cutting audit | Decide tenant/application read and export isolation, global chain verification boundary, writer/reader/verifier privileges and RLS/grants. Coordinate with D-013. | PENDING |
| D009-15 | Keys and constraints | Approve primary/unique/foreign/check constraints and composite tenant/application keys for each scope class; distinguish real FKs from logical references. | PENDING |
| D009-16 | RLS and grants | Approve per-table RLS policy, FORCE RLS, role/grant model, owner/BYPASSRLS boundaries, SECURITY DEFINER review and connection-pool context reset. | PENDING |
| D009-17 | Service/API authorization | Define trusted scope resolution, explicit predicates, application membership checks, service identities, worker/webhook/admin behavior and fail-closed handling. | PENDING |
| D009-18 | UI scope disclosure | Define how tenant, application, ownership, shared status and access-denied states are displayed and how UI filters remain non-authoritative. | PENDING |
| D009-19 | JSONB data governance | Assign entity-level schema owner, schema/version, validation, classification, redaction, indexing, compatibility and migration rules. | PENDING |
| D009-20 | Audit/outbox atomicity | Define per-entity transaction boundary and mandatory audit/outbox writes; preserve distinct evidence stores and outbox delivery models. | PENDING |
| D009-21 | Retention and legal hold | Define per-domain retention, archival, deletion, legal-hold and backup/replica residual handling; do not infer a universal lifecycle. Coordinate with D-013. | PENDING |
| D009-22 | Migration strategy | If scope changes are approved, define additive migration, backfill, dual-read/write (if any), cutover, rollback, compatibility and exact evidence. No migration is authorized by this worksheet. | PENDING |
| D009-23 | Requirement mapping | Require all 228 requirements to receive individually supported logical/physical mappings or approved N/A; no blanket pattern-to-table propagation. | PENDING |
| D009-24 | Acceptance and assurance | Approve tenant/application negative tests using restricted roles, cross-scope FK tests, pool-context reset, grant/RLS verification and exact database evidence. | PENDING |

## 4. Entity-family scope disposition worksheet

The current scope column records source-observed design, not the final approved target. The owner must complete the target decision and rationale.

| Entity family / source | Source-observed scope | Target decision | Critical boundary |
|---|---|---|---|
| `authoritative_records` | Tenant | PENDING | Determine tenant-wide authority vs application ownership/shared visibility. |
| `authorization_policies` | Tenant; no application_id in inspected migration | PENDING | Define policy scope and precedence; do not imply app-level RLS. |
| Capability `audit_evidence` | Tenant | PENDING | Keep separate from cross-cutting audit ledger. |
| `workflow_exceptions` | Tenant | PENDING | Decide application ownership, escalation and idempotency namespace. |
| `governed_reports` | Tenant | PENDING | D-010 owns report definition/publication lineage and access design. |
| Capability `transactional_outbox` | Tenant; globally keyed event ID | PENDING | Distinct from workflow outbox; D-008 owns transport/schema governance. |
| Workflow definitions/instances/transitions/idempotency | Tenant + application | PENDING confirmation | Composite keys/FKs and RLS/FORCE are source-present design controls. |
| Workflow role definitions/assignments | Tenant + application | PENDING confirmation | Assignment and role authority remain subject to D-006. |
| Application-data models/records/idempotency | Tenant + application | PENDING confirmation | Record schema_version does not establish FK to exact model-version row in reviewed migration. |
| Customer assets and application links | Tenant with application ownership/restricted or explicit shared links | PENDING confirmation | Preserve restricted-owner vs customer-shared link semantics. |
| Identity/session | Tenant/actor binding plus identity-service context | PENDING confirmation | Service-context exception must remain narrowly controlled. |
| Cross-cutting audit ledger | Tenant/application columns; RLS not shown in migration 001 | PENDING | Verify later migrations, grants and runtime access before asserting isolation. |
| Payments | Tenant order/receipt fields; provider-global webhook identity | PENDING | Provider webhook tenant binding and isolation require explicit design. |
| Ticketing | Tenant/application fields; RLS/FK not shown in migration 001 | PENDING | Fields alone do not prove database-enforced isolation. |

## 5. Required logical-to-physical scope contract

For every entity and table, the approved data dictionary must record:

- Entity name, business purpose, authoritative owner and source-of-truth designation.
- Scope class and exact tenant/application ownership semantics.
- Whether the entity is tenant-wide, application-owned, shared, service-only or platform/global.
- Primary key, unique constraints, foreign keys, checks, indexes and whether each relationship is physically enforced or only logical.
- Trusted scope source and transaction-local RLS context variables.
- RLS enabled/forced status, policy expressions, applicable roles, grants, table owner and BYPASSRLS exposure.
- Service/store methods and whether they require explicit tenant/application predicates.
- API route/worker/webhook entry points and the identity/authorization decision for each.
- UI journey and visibility behavior, including denial and unavailable states.
- Audit and outbox side effects, transaction boundary and idempotency scope.
- JSONB/schema identity, version, validation, classification and redaction.
- Retention, legal hold, archive, deletion, backup/replica and restore rules.
- Migration locator and exact database evidence once execution is authorized.

A column named tenant_id or application_id is not sufficient evidence of isolation. A migration policy is not proof of effective grants or deployed runtime context.

## 6. Critical cross-subsystem questions

### 6.1 Tenant-wide capability data accessed by multiple applications
If capability records remain tenant-wide, decide:
- Which applications may discover or mutate each record?
- Is application membership sufficient, or is a resource-level grant required?
- How is the originating/owning application recorded?
- Can one application mutate data created by another?
- How are conflicts, ownership transfer, sharing revocation and audit attribution handled?
- Does the API expose tenant-wide data only through application-filtered authorization?

### 6.2 Application-scoped capability data
If any capability family becomes application-scoped, decide:
- Composite key and foreign-key changes.
- RLS policies using both trusted tenant and application context.
- Existing rows' application ownership and authoritative backfill source.
- Behavior for rows with unknown or multiple application owners.
- Idempotency and uniqueness namespace changes.
- API, worker, reporting, audit and event contract changes.
- Safe rollout, compatibility, rollback and evidence requirements.

### 6.3 Authorization policy scope
The current capability policy table is tenant-keyed. The owner must choose whether policies are:
- tenant-wide and applicable across applications;
- application-specific;
- layered (tenant baseline plus application overrides); or
- another explicitly specified model.

If layered, define precedence, deny/allow conflict behavior, policy versioning, cache invalidation and revocation semantics. No choice is assumed.

### 6.4 Audit and outbox separation
Maintain distinct models unless an approved architecture changes them:
- Capability `audit_evidence`: requirement/capability evidence, tenant scope, per-entry integrity.
- Cross-cutting `eper_audit_events` and chain head: broader activity envelope with tenant/application fields and hash-chain design.
- Capability `transactional_outbox`: tenant-scoped capability publication intent.
- Workflow outbox event facts: tenant/application-scoped immutable facts.
- Workflow outbox delivery: separate mutable delivery projection.

The scope decision must identify read/write ownership, access boundary, atomicity, retention and operational responsibility for each. Do not claim a shared schema, chain, RLS policy or delivery guarantee.

## 7. Proposed acceptance scenarios — not executed

| ID | Scenario | Expected result to approve |
|---|---|---|
| D009-AT-01 | Tenant A attempts to read tenant B's record by guessed ID | No existence disclosure; database and service boundaries deny. |
| D009-AT-02 | Actor assigned to Application A requests Application B data in same tenant | Denied unless an explicit approved shared/tenant-wide grant applies. |
| D009-AT-03 | Caller supplies forged tenant/application IDs | Trusted context controls scope; mismatch is rejected and audited. |
| D009-AT-04 | Connection pool reuses a session after a tenant/application request | Transaction-local scope is reset; no prior context leaks. |
| D009-AT-05 | App A attempts to mutate an app-restricted record owned by App B | Denied unless an approved ownership/share rule authorizes it. |
| D009-AT-06 | Shared customer asset link is revoked | Recipient application loses access; owner and evidence remain intact. |
| D009-AT-07 | Tenant-wide record is visible to two applications | Each access is independently authorized and attributed to actor/application. |
| D009-AT-08 | Authorization policy is evaluated across two applications | Approved tenant/app policy precedence is applied consistently. |
| D009-AT-09 | Cross-scope FK is attempted for workflow/application data | Composite key/FK rejects the relationship. |
| D009-AT-10 | Cross-tenant exception or idempotency-key collision is attempted | No cross-tenant disclosure or duplicate effect. |
| D009-AT-11 | Cross-application idempotency-key collision occurs | Behavior matches the approved scope namespace and does not leak record existence. |
| D009-AT-12 | Cross-tenant outbox event lookup is attempted | Event and delivery visibility remain scoped to authorized tenant boundary. |
| D009-AT-13 | Capability evidence is queried through cross-cutting audit API | Stores remain distinct; access follows each approved store's policy. |
| D009-AT-14 | Cross-tenant audit search/export is attempted | Denied by effective least-privilege access and server-side filters. |
| D009-AT-15 | Payment webhook arrives with provider-global identity | Signature/replay validation and trusted tenant/order binding prevent cross-tenant association. |
| D009-AT-16 | Support user accesses a ticket from another application | Allowed only under an explicit support authority and audited scope. |
| D009-AT-17 | RLS is enabled but runtime role has owner/BYPASSRLS privilege | Assurance test detects and rejects the unsafe privilege boundary. |
| D009-AT-18 | JSONB payload violates entity schema/version | Validation rejects or quarantines according to approved compatibility policy. |
| D009-AT-19 | A requirement has no supported physical table mapping | It remains OPEN or receives an explicitly approved, reasoned N/A. |
| D009-AT-20 | Approved scope migration is proposed | No execution until owner approval, impact assessment, test plan and migration authorization are recorded. |

These are proposed acceptance scenarios, not test execution evidence.

## 8. Evidence required before closure

1. Signed/approved scope decision for each applicable entity family.
2. Entity-to-scope matrix with owner, keys, constraints, RLS, grants, API and UI crosswalk.
3. Physical schema/migration impact assessment for every changed scope.
4. Requirement-specific mapping for all 228 requirements, with explicit approved N/A where applicable.
5. Reconciliation of authorization-policy scope and application assignment semantics.
6. Separate audit-store and outbox ownership/isolation decisions.
7. Cross-cutting audit, payment and ticketing RLS/grant/service-boundary reconciliation.
8. JSONB schema/version and retention/legal-hold ownership.
9. Exact-head migration and catalog verification plan, followed by execution evidence only after explicit authorization.
10. Independent Data, Architecture, Security and relevant domain-owner review.

## 9. Dependencies

| Decision | Relationship |
|---|---|
| D-004 approval/SoD | Approval authority and cross-application action restrictions. |
| D-006 RBAC/entitlement | Actor, application membership, role and permission evaluation. |
| D-007 API contract authority | Route-by-route trusted scope, identity and request/response contract. |
| D-008 event transport/schema governance | Event scope, producer/consumer identity, outbox separation and delivery. |
| D-010 reporting lineage | Report ownership, source scope, publication and export. |
| D-011 event applicability | Requirement-level event need; must not be inferred from D-009. |
| D-012 security risk method | Threat model, isolation assurance and residual-risk review. |
| D-013 audit custody | Audit store scope, RLS, access, retention and evidence custody. |
| D-019 acceptance mapping | Requirement-specific data and isolation oracles. |
| D-020 independent sign-off | Final exact-scope review and Design Authority disposition. |

## 10. Owner disposition record

- Decision outcome: **PENDING**
- Approved scope vocabulary: **NOT RECORDED**
- Capability-family target scope matrix: **NOT RECORDED**
- Authorization-policy scope and precedence: **NOT RECORDED**
- Entity/key/FK/RLS/grant crosswalk: **NOT APPROVED**
- API/UI/worker/webhook scope crosswalk: **NOT APPROVED**
- Migration impact assessment: **NOT PERFORMED**
- Data Owner (name and authority evidence): **PENDING**
- Architecture Owner (name and authority evidence): **PENDING**
- Security reviewer (name and authority evidence): **PENDING**
- Relevant domain owners (names and authority evidence): **PENDING**
- Decision date/effective version: **PENDING**
- Supporting evidence and conditions: **PENDING**

## 11. Explicit non-actions and closure rule

No schema or scope was selected. No migration, SQL, database query, role, grant, RLS policy, data backfill, API/UI change, test, deployment or cloud resource was executed or changed. PostgreSQL remains limited to local development and integration-test scope. No production or cloud database change is authorized.

D-009 remains **PENDING** until accountable owners approve the entity-by-entity scope matrix and the resulting key/RLS/API/UI/worker/audit/event implications. Any schema change requires a separate reviewed migration impact assessment and explicit authorization. This worksheet does not close L3-06 or establish database isolation evidence.

**Business UAT remains HOLD — NOT AUTHORIZED. Level 4 remains deferred until after UAT.**

## User design input captured — 21-Dec-2026

See [`USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md`](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md) Sections 5, 6 and 8–9 for the proposed Customer → multiple Applications → multiple Clients structure, central Client identity with separate per-application membership/permissions/assets, storage-folder separation, one-year flat-file archive/reactivation, backup handover and closure/purge direction. This is additional owner input for D009-09 and D009-11; it does not approve a universal data scope or authorize schema changes, storage provisioning or deletion. Per-entity scope, identity linkage, asset ownership and isolation decisions remain **PENDING**.
