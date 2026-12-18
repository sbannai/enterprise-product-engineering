# F-001 — Master Data, Configuration Governance, Tenant Lifecycle and Data Ownership

**Assessment date:** 18-Dec-2026  
**Source baseline:** Read-only review of EPER `main`  
**Status:** Multiple durable tenant, assignment, settings, catalogue and lifecycle mechanisms exist; enterprise-wide data ownership and master-data governance remain incomplete  
**Authority:** Documentation only. No tenant, assignment, setting, tariff, catalogue, entitlement, credential, database or production record was changed.

## 1. Executive assessment

EPER contains several important data-governance building blocks:
- A tenant lifecycle capability defines onboarding, operation, suspension, reactivation, archive and decommissioning as business lifecycle stages.
- Customer/tenant lifecycle persistence uses explicit status, reason, effective time, version and updater identity. Status changes use expected-version checks and durable audit.
- Tenant-to-application assignment is a durable allowlist with active/revoked states, version and actor/timestamp provenance. Actor membership is an additional authorization layer, not a substitute for tenant ownership.
- Customer-wide settings and application-scoped settings have separate persistence keys and contracts. Application-specific configuration must not be global or shared across tenants.
- Admin configuration is tenant-scoped, versioned and audited transactionally. Cross-resource version checks and tenant-wide serialization guard configuration races.
- Customer/application settings reject raw secret material and excessively deep configuration before persistence. Credential references are scoped to tenant/application/integration/environment; the secret value is not stored in configuration.
- Product/module catalogues, versioned price records, tenant entitlements and permissions are represented separately.
- Commercial tariff catalogue includes publication metadata, approval state, effective dates and customer tariff acceptance history.
- Provider catalogue, tenant provider connections, application bindings, application policies and operations are separate, tenant/application scoped records. Provider secret material is referenced rather than stored.
- Peripheral type catalogue uses immutable schema versions, separate draft/published/deprecated lifecycle, append-only catalogue events, and binds application configuration snapshots to exact schema versions.
- Tests exist for lifecycle, tenant isolation, configuration version conflicts, secret rejection, entitlement and catalogue behaviors. This assessment inspected source and test definitions; it did not execute tests or query a live database.

**Conclusion:** The codebase has durable patterns for several domains, but these are not yet one coherent enterprise master-data management capability. A canonical data-owner/steward model, enterprise data classification/lineage register, common metadata catalogue, complete data-quality rules, retention mapping, and fully evidenced operating governance remain gaps.

## 2. Scope and terminology

- **Tenant/customer:** legal or commercial customer boundary represented by a trusted tenant identity.
- **Application:** product/application registered for or assigned to a tenant.
- **Master data:** relatively stable shared business entities that identify parties, products, services, locations, organizational structures or other governed subjects.
- **Reference data:** controlled codes, enumerations, types, categories and lookup values used to classify or validate records.
- **Configuration data:** settings controlling product behavior, integrations, workflows, policies or tenant/application experience.
- **Transactional data:** business events and records created by day-to-day operations (payments, tickets, workflow instances, audit events).
- **Derived data:** aggregates, reports, search indexes and projections derived from authoritative records.
- **Credential material:** secret values/tokens/private keys; must be stored in an approved secret manager, not ordinary settings or master-data fields.

These categories have different owners, access rules, lifecycle, retention and recovery requirements. A catalogue entry is not automatically a master record; a configuration setting is not a customer-owned master record; and a derived report is not an authoritative system of record.

## 3. Tenant and application lifecycle

### 3.1 Business lifecycle model

The CP-001 tenant lifecycle draft describes the journey:

`Request → Review → Provision → Activate → Operate → Suspend → Archive → Decommission`

The lifecycle document lists Draft, Pending Approval, Provisioning, Active, Suspended and Archived states. The durable customer lifecycle store separately models account status as `active`, `inactive`, `suspended` and `disabled`, with reason, effective time, version, updated time and updater.

These are related but not identical state vocabularies. They must be reconciled into a canonical state model before UI/API/DB mappings or status equivalence are claimed. Do not silently map Archived to Disabled or Decommissioned to Deleted.

### 3.2 Tenant lifecycle control requirements

- Tenant identity is unique and immutable after creation; legal-name changes are versioned and audited.
- Onboarding requires identity validation, authorized request, approved commercial/service terms, tenant owner and initial application/role assignments.
- Activation requires required configuration, identity boundary, audit readiness and approved entitlements.
- Suspension must block authentication and new protected operations according to approved policy, while preserving records needed for financial, legal, audit and support obligations.
- Reactivation requires explicit authorization, review of outstanding risks, entitlements, credentials and pending operations.
- Archive is a governed inactive state, not deletion.
- Decommission requires a documented impact assessment across applications, users, provider connections, assets, payments, audit, tickets, retention/legal holds, backups and external dependencies.
- Decommission and data erasure are distinct processes; immutable/regulated records and legally retained records follow approved policy.
- Lifecycle transitions require expected-version concurrency, reason, effective timestamp, actor, correlation ID, audit event and idempotency where retries can occur.

The current customer lifecycle store implements versioned status changes and durable audit. It does not by itself prove the complete business onboarding-to-decommission workflow or approved legal retention behavior.

## 4. Tenant/application ownership boundary

The durable tenant-to-application assignment table is an explicit ownership allowlist:
- Composite identity is `(tenant_id, application_id)`.
- Assignment states are active/revoked.
- Version, assigned/revoked actor and timestamps are retained.
- Mutations require trusted platform-admin identity.
- Reads are tenant scoped.
- Actor membership remains a separate authorization layer.

Every application-scoped read, write, validation, connection test, export and background job must verify both:
1. The application is assigned to the tenant.
2. The actor/service is authorized for that tenant/application and operation.

A tenant ID supplied in request JSON is not authority. Resolve actor and tenant from trusted server-side authentication and validate assignment at the service boundary. Reject cross-tenant identifiers without disclosing whether another tenant's object exists.

### 4.1 Customer-wide vs application-specific settings

The customer settings architecture makes an explicit separation:
- Customer settings: tenant-wide defaults and customer controls.
- Application settings: settings for one assigned application.
- Integration credential reference: scoped to tenant, application, integration key and environment.
- Configuration audit event: actor, scope, action, outcome, correlation ID, timestamp and before/after digests.

Expected uniqueness:
- Customer setting: `(tenant_id, setting_key)`.
- Application setting: `(tenant_id, application_id, setting_key)`.
- Credential reference: `(tenant_id, application_id, integration_key, environment)`.

Application-level settings must not leak to other applications in the same tenant or to other tenants. Reusing a provider project does not share application policies, recipients, secrets or delivery history.

## 5. Master data and reference data governance

The reviewed repository contains specific catalogues (module, provider, peripheral type, role/permission, tariff and other domain enumerations). It does not evidence a single canonical enterprise master-data catalogue covering all master entities.

Proposed minimum master-data register:

| Data domain | Candidate authoritative owner | Record steward | Authoritative source | Key quality controls |
|---|---|---|---|---|
| Tenant/customer identity | Customer Operations / Business Owner | Tenant Data Steward | Tenant lifecycle store | Unique ID, legal identity validation, duplicate detection |
| Application registry/assignment | Product Operations | Application Steward | Tenant-application assignment store | Tenant ownership, lifecycle, no orphan assignment |
| User/actor identity | Identity/Security Owner | Identity Steward | Identity provider + EPER identity binding | Issuer/subject uniqueness, lifecycle, least privilege |
| Module/capability catalogue | Product Owner | Product Catalogue Steward | Module catalogue | Stable key, dependencies, lifecycle, compatibility |
| Provider catalogue | Integration Architecture | Provider Catalogue Steward | Provider catalogue repository | Adapter/schema compatibility, support lifecycle |
| Peripheral type/schema | Peripheral Product Owner | Peripheral Catalogue Steward | Immutable type/schema catalogue | Schema validation, version binding, deprecation |
| Commercial tariff | Finance/Commercial Owner | Pricing Steward | Tariff plan and version history | Effective dates, approval, accepted version, currency |
| Workflow/role configuration | Product/Security Owner | Configuration Steward | Admin configuration store | Schema validation, version, policy review, audit |
| Customer/application settings | Customer/Application Owner | Configuration Steward | Settings store | Scope isolation, no secrets, optimistic concurrency |
| Audit evidence | Audit/Assurance Owner | Evidence Steward | Durable audit ledger | Append-only integrity, scope, retention and verification |

This is a proposed assignment model, not a statement that these roles or canonical source systems have been formally appointed.

### 5.1 Data ownership responsibilities

- **Data owner:** accountable for permitted use, definition, quality threshold, classification, sharing and lifecycle.
- **Data steward:** maintains definitions, metadata, quality rules, reference values and issue resolution.
- **Data custodian:** operates storage, access, backup, security, retention and recovery controls.
- **Data consumer:** uses data only for approved purpose and scope; reports quality defects.
- **System-of-record owner:** accountable for the authoritative source and conflict resolution.
- **Privacy/security reviewer:** approves access and handling for sensitive data.

Each entity must have one accountable data owner; shared responsibility must not become ownerless responsibility.

## 6. Configuration governance and version control

### 6.1 Configuration domains

Existing admin configuration resources include workflows, roles/access, price book, payment vendor and AI integrations. Customer/application settings have separate stores. Provider catalogue and tenant/application connection policies are also distinct. Peripheral type schemas are versioned immutable contracts.

Configuration records should carry:
- Stable key/type and scope (platform, tenant, application, environment).
- Schema and schema version.
- Configuration version and effective period.
- Lifecycle state (draft, pending review, active/published, deprecated, disabled, revoked).
- Owner, updater, reviewer/approver where required.
- Change reason and source request/decision ID.
- Before/after digest and audit/correlation IDs.
- Dependencies and compatibility constraints.
- Rollback/compensation strategy.
- Validation result and activation time.

### 6.2 Safe change protocol

1. Read current record and schema; capture expected version.
2. Validate actor, scope, permission and tenant/application assignment.
3. Validate configuration shape, bounds, enumerations and prohibited secret fields.
4. Validate dependent resources and expected related versions.
5. Require approval for policy-defined high-impact changes (e.g. access policy, financial tariff, provider routing, external dispatch).
6. Write configuration and audit event atomically where supported.
7. Reject stale version; never silently overwrite concurrent changes.
8. Record new version and safe digest; do not log secrets.
9. Activate only after policy and compatibility checks.
10. Verify behavior and retain rollback/compensation evidence.

The admin configuration store uses a tenant-wide transaction lock and expected versions, including cross-resource version checks. The application settings store uses expected versions and rejects secret material. These are implementation patterns; complete route coverage and deployed configuration correctness still require environment evidence.

### 6.3 Secrets and credential references

- Ordinary configuration and master-data stores must not contain raw credentials, tokens, private keys or connection secrets.
- Persist a reference to a managed secret, scoped by tenant/application/integration/environment.
- Rotation/revocation must be explicit, audited and verified.
- Secret lookup must fail closed; never fall back to another tenant/application's secret.
- UI may display configured/unconfigured and non-sensitive metadata only.
- Integration test operations must not return secret values.
- Access to secret manager and reference rotation requires separate authorization and audit.

## 7. Catalogue and reference-data lifecycle

### 7.1 Versioned peripheral schema catalogue

The peripheral catalogue provides a useful reference pattern:
- Platform-owned type definition with lifecycle status.
- Immutable schema versions and adapter compatibility metadata.
- Separate lifecycle record for draft/published/deprecated.
- At most one published schema version per type.
- Append-only catalogue events.
- Trigger rejects update/delete of schema versions and catalogue events.
- Application configuration snapshots bind to an exact type/schema version.
- Tenant-facing read role is restricted to published schemas.

This provides an example of versioned reference data. It does not imply every EPER catalogue follows identical immutability, approval or publication semantics.

### 7.2 Module and commercial catalogue

Module catalogue stores status, dependencies and version. Price records have their own version, pricing model, effective period and lifecycle. Tenant entitlements reference accepted price versions and have their own status, limits and version. Permissions are tenant/module/role/permission scoped.

Commercial tariff lifecycle adds change reason, approval required/state, publication metadata and customer tariff acceptance history. Customer tariff acceptance records the accepted tariff version, amount/currency/billing interval, accepted actor/time/reference and assignment version.

Do not conflate:
- Catalogue publication with customer acceptance.
- Entitlement activation with a permission grant.
- Tariff status with payment settlement.
- Application assignment with user membership.
- Provider catalogue availability with tenant connection activation.

## 8. Data quality, validation and reconciliation

A common data-quality framework is not evidenced across all domains. Establish rules per entity:
- **Completeness:** required identifiers, owner, lifecycle and provenance present.
- **Uniqueness:** canonical key and duplicate detection.
- **Validity:** schema, enum, format, date, amount, currency and referential rules.
- **Consistency:** related settings/roles/workflows/catalogue versions remain compatible.
- **Timeliness:** effective/expiry dates and refresh cadence are respected.
- **Integrity:** source, audit, version and lineage references remain valid.
- **Scope:** tenant/application and environment boundaries are respected.
- **Reconciliation:** derived usage/entitlement/report values agree with authoritative source.

Quality defects must be recorded with entity/key, scope, rule ID, severity, source version, owner, correction proposal and retest evidence. Do not silently repair authoritative records or run bulk corrections without approved change, preview, rollback and audit plan.

## 9. Data lineage and system-of-record rules

For each field or entity, record:
- Business definition and canonical identifier.
- System of record and owning domain.
- Source/producer and downstream consumers.
- API/event/schema contract and version.
- Transformations, derivation logic and refresh schedule.
- Sensitivity/classification and permitted purposes.
- Tenant/application scope and access model.
- Retention, legal hold and erasure treatment.
- Backup/recovery tier and integrity validation.

When sources disagree, the designated data owner resolves the conflict using approved precedence rules. Do not use “latest timestamp wins” as a universal merge strategy. Derived caches/indexes must be rebuildable and must not become independent authority without an explicit decision.

## 10. Tenant offboarding, archival and decommissioning

Before suspension/archive/decommission:
1. Confirm authorized request, identity and legal/commercial authority.
2. Enumerate tenant applications, users, service identities, assignments, provider connections, integrations, assets, payments, tickets, workflows, outbox items, audit records, reports and exports.
3. Identify active transactions, in-flight external effects, financial obligations, disputes, legal holds and retention duties.
4. Block new sessions/actions as required; revoke application assignment and credentials in controlled order.
5. Drain or safely stop workers; reconcile pending outbox and payment operations.
6. Preserve audit evidence and required immutable records.
7. Archive eligible data using approved encrypted destination, access and retention policy.
8. Remove or tombstone eligible data only through separately authorized privacy/retention process.
9. Verify tenant isolation, object storage versions/replicas, derived indexes, backups and third-party copies per approved policy.
10. Reconcile final inventory and obtain owner/independent reviewer sign-off.

No general decommission/erasure workflow or approved tenant-wide retention matrix is established by the reviewed source. Account status changes are not proof that all data, credentials, integrations, copies or backups have been removed.

## 11. Key risks and gaps

- Lifecycle vocabulary differs between CP-001 business draft and durable account status implementation; canonical mapping needs approval.
- Tenant identity/account, application assignment, actor membership and customer commercial agreement are separate domains; do not collapse them into a single active flag.
- Some migrations establish tenant/application keys and indexes but do not by themselves prove all tables have correct RLS, grants, foreign keys, owner privileges or runtime enforcement.
- Admin configuration JSON validation is resource-specific; no universal schema registry across all settings was evidenced.
- Customer/application settings store requires caller-side authentication and ownership enforcement; persistence layer alone is not the full authorization boundary.
- Catalogues have different lifecycle/version rules; common publication/deprecation governance is incomplete.
- No complete data-owner/steward roster, enterprise data dictionary, lineage catalogue, data-quality dashboard or master-data duplicate-resolution workflow was evidenced.
- Data retention and legal hold policies are domain-specific and incomplete; no default retention periods should be invented.
- Source/test files exist, but no test execution or live database catalog inspection occurred in this increment.

## 12. Acceptance gates

| Gate | Required evidence | Current assessment |
|---|---|---|
| MDM-01 | Approved canonical tenant/application lifecycle state model | Partial source; mapping not ratified |
| MDM-02 | Named data owner/steward/custodian for each master domain | Not evidenced |
| MDM-03 | Approved enterprise master/reference data catalogue | Partial domain catalogues; no enterprise-wide register |
| MDM-04 | Tenant/application ownership and actor membership separation | Source patterns exist; environment-wide proof pending |
| MDM-05 | Complete customer/application settings scope and authorization | Partial source; route/runtime verification pending |
| MDM-06 | Configuration schema registry and validation policy | Partial; peripheral schema catalogue only |
| MDM-07 | Versioned change, approval and rollback for high-impact configuration | Partial; host policy/route evidence required |
| MDM-08 | Secret-free settings and managed credential-reference handling | Source controls exist; deployed secret manager evidence pending |
| MDM-09 | Catalogue lifecycle, immutable versions and deprecation policy | Partial; peripheral schema catalogue is strong example |
| MDM-10 | Commercial tariff publication and customer acceptance reconciliation | Source/history structures exist; operational proof pending |
| MDM-11 | Enterprise data-quality rules and defect workflow | Not evidenced |
| MDM-12 | Data dictionary, lineage and authoritative source register | Not evidenced as complete |
| MDM-13 | Tenant suspension/archive/decommission orchestration | Partial lifecycle model/store; full orchestration not evidenced |
| MDM-14 | Retention, legal hold, backup and erasure mapping per domain | Not established as complete |
| MDM-15 | Live tenant isolation, RLS/grants and cross-tenant negative tests | Test source exists; no execution in this increment |
| MDM-16 | Independent master-data/configuration control review | Not evidenced |

## 13. Priority action plan

1. Ratify canonical tenant/application lifecycle vocabulary and transition matrix.
2. Appoint data owners, stewards and custodians for tenant, application, identity, catalogue, pricing, configuration, provider and audit domains.
3. Publish enterprise data dictionary and authoritative system-of-record/lineage register.
4. Inventory all master/reference/configuration entities and reconcile their key, scope, owner, schema and lifecycle.
5. Define common schema/version/validation and approval policy, while preserving domain-specific rules.
6. Complete tenant/application authorization, RLS, grants and actor-membership verification against exact current schema.
7. Define data quality rules, duplicate resolution and reconciliation workflows.
8. Complete tenant suspension/archive/decommission and data-rights orchestration, with retention/hold controls.
9. Verify exact-head tests and local integration evidence under approved authorization; do not touch shared/production DB.
10. Link each finding to an owner, priority, due date, dependency and evidence record.

## 14. Non-actions and authority boundary

Documentation-only assessment. No tests were executed, no migrations applied, no database catalog queried, no tenant or application changed, no settings or tariff altered, no catalogue published/deprecated, no credential rotated, no record archived/deleted, no production or cloud resource touched. No new master-data authority or Business UAT authorization is implied.
