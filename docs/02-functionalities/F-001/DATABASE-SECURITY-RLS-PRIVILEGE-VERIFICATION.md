# F-001 — Database Security, RBAC, RLS and Privilege Verification Matrix

**Status:** Source-derived privilege contract and verification plan. Not a live database security attestation.  
**Baseline inspected:** Main-branch migration and test sources.  
**Scope:** Capability, identity, workflow, application data, assets, audit, provider catalogue, peripherals, payments and ticketing.

## 1. Executive assessment

EPER has meaningful database least-privilege patterns in several worker and privileged-service paths: NOLOGIN group roles, NOBYPASSRLS, column-scoped UPDATE grants, append-only audit/event ledgers, FORCE RLS and tenant/application transaction context.

This does **not** establish uniform database security across every subsystem. Initial migrations for the cross-cutting audit store, payments and ticketing do not themselves define RLS policies. Some roles are created as NOLOGIN groups whose login memberships and secrets must be provisioned by an operator. Integration test source is present, but source presence is not evidence that tests executed against the current target database.

The companion `DATABASE-ROLE-PRIVILEGE-MATRIX.csv` lists eight dedicated privilege groups found in the reviewed sources.

## 2. Role model and privilege matrix

| Group role | Intended service | Positive grant boundary | Key denial boundary |
|---|---|---|---|
| `eper_platform_admin_access` | Product Admin credential store | Credential SELECT/INSERT; UPDATE only last_used_at/revoked_at; audit append | No credential delete or identity/permission/hash/expiry mutation; no provider/payment access |
| `eper_provider_catalogue_access` | Provider catalogue/connection/operation store | Provider CRUD-with-column-limited updates, tenant defaults, operation lease/status fields, audit append | No delete; application policy override read-only; no platform-admin credentials or payment access |
| `eper_customer_asset_upload_expiry_worker_access` | Asset upload expiry | Execute tenant-bound definer routine; append audit | No direct asset/session read/update; no payment/provider reads |
| `eper_workflow_outbox_worker_access` | Workflow outbox delivery | Read event/delivery and assignment scope; update delivery state columns only | No event insert/update/delete; no delivery insert/delete |
| `eper_application_data_reconcile_access` | Workflow/application-data reconciliation | Read assignment/workflow/intent; limited state/lease updates; append transitions/outbox/audit | No broad ownership/definition mutation |
| `eper_application_data_executor_access` | Durable application-data execution | Read model/authorization context; mutate application records; idempotency insert/read; audit/outbox append | No model writes; authorization metadata read-only apart from narrow version-lock grant |
| `eper_peripheral_type_catalogue_access` | Platform peripheral type catalogue | Catalogue/schema lifecycle writes with restricted columns; append catalogue and audit events | No broad schema-version mutation/delete |
| `eper_application_peripheral_access` | Tenant/application peripheral persistence | Peripheral create/read and limited configuration/lifecycle/version updates; append-only configuration history and audit | No configuration-history update/delete grant |

All eight are created as NOLOGIN privilege groups with non-superuser and NOBYPASSRLS attributes in the reviewed role migrations. Dedicated LOGIN identities, group membership, secret rotation and production grants are operator responsibilities and are not established by the source migrations.

## 3. Privileged role contracts

### 3.1 Platform Admin and provider catalogue

Sources:
- `eper/packages/audit/migrations/016_privileged_database_access_roles.sql`
- `eper/packages/audit/migrations/020_provider_dispatch_access_roles.sql`
- `eper/docs/PRIVILEGED_POSTGRES_ROLES.md`
- `eper/docs/PRIVILEGED_POSTGRES_ROLE_CONTRACT.md`

Migration 016 creates two NOLOGIN, NOINHERIT, NOBYPASSRLS groups. Login roles are created out of band and granted group membership. The documented application uses separate database URLs and pools; it must not fall back to the payment/general database credential.

Platform Admin may issue/read credentials and update only `last_used_at` and `revoked_at`. Provider catalogue receives only enumerated mutable columns for definitions, connections and bindings. Migration 020 extends provider access to tenant defaults and operation queue/lease fields; application policy overrides are read-only. Both can append audit events and advance only the audit chain-head hash/timestamp.

### 3.2 Worker roles

- Workflow outbox: migration 015 limits assignment discovery to selected columns, reads immutable outbox events/delivery rows, and updates only delivery projection fields.
- Application-data reconciliation: migration 022 limits assignment discovery and grants selected workflow/intent state transitions plus transition/outbox/audit append.
- Application-data execution: migration 023 grants model read, application record CRUD, idempotency SELECT/INSERT, and audit/outbox INSERT. Migration 024 persists the authorizing role/permission on the intent; migration 025 supplies narrow version-column UPDATE privileges for authorization row locks.
- Customer asset expiry: migration 029 permits a dedicated worker group to execute a tenant-bound SECURITY DEFINER function and append audit. It deliberately withholds direct table read/update grants on customer asset/session tables.
- Peripheral catalogue and application peripheral: migrations 058 and 061 define separate group roles with column-scoped lifecycle/configuration updates and append-only history/audit patterns.

These grants are least-privilege intentions in migration source. Actual effective privilege depends on login membership, inherited roles, PUBLIC grants, ownership, schema privileges, default privileges, SECURITY DEFINER ownership/search_path, and any superuser/BYPASSRLS path. Those require catalog inspection against the target database.

## 4. RLS coverage matrix

| Subsystem/table family | Policy evidence in reviewed source | FORCE RLS evidence | Scope | Assessment |
|---|---|---|---|---|
| Capability: authoritative_records, authorization_policies, audit_evidence, workflow_exceptions, governed_reports, transactional_outbox | tenant_isolation policy in migration 001 | migration 002 | tenant | Explicitly tenant-scoped |
| Workflow definitions, instances, transitions, idempotency | tenant_application_isolation in migration 001 | migration 001 | tenant + application | Explicitly dual-scoped |
| Workflow outbox events/delivery | tenant_application_isolation in migration 006 | migration 006 | tenant + application | Explicitly dual-scoped |
| Workflow actor-role assignment | tenant_application_isolation in migration 003 | migration 003 | tenant + application | Explicitly dual-scoped |
| Identity subject bindings, sessions, identity events | identity-service-or-tenant policy | migration 001 | tenant or identity service | Service-context exception; login transaction service-only |
| Application data models, records, idempotency | tenant/application policies | migration 001 | tenant + application | Explicitly dual-scoped |
| Customer assets, application links, upload sessions | tenant/application visibility policies | migration 021 | tenant + application visibility rules | Shared-link and restricted-owner checks |
| Encrypted provider payloads | tenant/application policy | migration 040 | tenant + application | Explicitly dual-scoped |
| Provider connections/bindings/operations and related provider tables | documented existing policies in privileged-role contract; inspect individual creating migrations and later policy changes | contract states FORCE RLS | tenant and, where applicable, application | Verify exact per-table policy against live catalog |
| Cross-cutting eper_audit_events / chain head | migration 001 has no RLS policy | not in migration 001 | tenant/application columns, global chain head | **OPEN: explicit isolation evidence required** |
| Payment orders / receipts / webhook events | no RLS policy in payments migration 001 | not in migration 001 | tenant columns on orders/receipts; provider-global webhook identity | **OPEN: explicit isolation evidence required** |
| Support tickets / replies | no RLS policy in ticketing migration 001; reply visibility added in migration 005 | not shown in reviewed initial migration | tenant/application columns | **OPEN: verify later policies and effective role grants** |

**Important:** RLS being enabled is not the same as FORCE RLS. A table owner can ordinarily bypass non-forced RLS; superusers and BYPASSRLS roles bypass RLS regardless. A security review must inspect table ownership and role attributes, not merely find a CREATE POLICY statement.

## 5. Transaction context and authorization boundary

Expected database context keys in the reviewed source include:
- `eper.tenant_id`
- `eper.application_id`
- `eper.identity_service`

The application must set scope transaction-locally before accessing scoped tables. A missing or empty setting should fail closed. Never accept tenant/application context directly from untrusted request payloads without deriving and authorizing it from authenticated server-side identity and membership.

Application authorization and database RLS are complementary:
- RLS limits which tenant/application rows the connection can reach.
- Service/API authorization determines whether the authenticated actor may perform the requested business action.
- Narrow database grants limit what a compromised or misconfigured service process can do.
- Audit and immutable ledgers provide evidence; they do not independently authorize the action.

Workflow permission catalogue includes `workflow:view`, `workflow:act`, `workflow:approve`, `workflow:admin`, `role:assign`, and `access:manage`, plus feature-specific permissions. The workflow admin permission must not be assumed to imply approval, role assignment or access management.

## 6. SECURITY DEFINER and privileged function review

The asset expiry worker calls `eper_expire_customer_asset_upload_sessions(varchar,integer,uuid)` through EXECUTE grant only. Before deployment, inspect:
- Function owner is a dedicated NOLOGIN, non-superuser, non-BYPASSRLS role.
- Function is SECURITY DEFINER only where required.
- `search_path` is fixed to trusted schemas (or all object names are schema-qualified).
- Input tenant scope is checked against an operator-controlled worker-to-tenant authorization record.
- Dynamic SQL is absent or safely parameterized/quoted.
- Function cannot mutate another tenant or perform unrelated DDL/DML.
- Execution and audit append share a transaction; failures roll back the operation.
- PUBLIC has no unintended EXECUTE privilege.

Do not treat a SECURITY DEFINER routine as safe solely because a dedicated worker group is granted EXECUTE.

## 7. Privilege and isolation test requirements

The repository includes tests for:
- Dedicated platform-admin/provider-catalogue role attributes, group membership, table privileges and column-level UPDATE allow/deny checks.
- Privileged operations, audit failure rollback, credential issue/resolve/revoke, provider create/update/suspend and optimistic concurrency.
- Customer asset expiry worker denial of direct session/asset/payment/provider reads and successful scoped function/audit use.
- Application-data worker/executor integration and authorization-row locking.
- Tenant/application RLS boundaries in selected provider, application data and asset flows.

The tests are conditional on test database environment variables and some feature flags. A skipped test is not a pass. This documentation increment inspected test source only; it did not execute tests.

## 8. Required live catalog verification

Against the named local/integration database, capture a read-only evidence bundle containing:

1. Database identity, server version, database name, current user and session user.
2. `pg_roles`: rolcanlogin, rolsuper, rolcreatedb, rolcreaterole, rolreplication, rolinherit, rolbypassrls.
3. `pg_auth_members`: all login-to-group memberships, including transitive membership.
4. `pg_class` / `pg_tables`: owner, relrowsecurity, relforcerowsecurity, relkind for all protected tables.
5. `pg_policies`: command, USING and WITH CHECK expressions.
6. `information_schema.role_table_grants`, column privileges and effective has_table_privilege/has_column_privilege results.
7. Schema CREATE/USAGE, sequence privileges, default privileges, function EXECUTE and PUBLIC grants.
8. SECURITY DEFINER function owner, configuration/search_path, volatility and execute ACL.
9. Direct login and SET ROLE tests using each runtime identity.
10. Negative tests for cross-tenant, cross-application, missing context, stale role membership, owner connection, BYPASSRLS and unauthorized table/column operations.

Run these checks read-only and preserve raw SQL output, command, database identity, timestamp, commit and operator. Do not alter grants or role attributes as part of the evidence-gathering pass.

## 9. Open findings / remediation backlog

| ID | Finding | Required closure evidence | Status |
|---|---|---|---|
| DBSEC-001 | Cross-cutting audit RLS policy absent from reviewed migration 001 | Inspect all later migrations and live pg_policies/owner/grants; approved tenant/application chain model | OPEN |
| DBSEC-002 | Payment tables have no RLS in migration 001 | Inspect later migrations and effective runtime grants; prove tenant isolation and provider webhook trust boundary | OPEN |
| DBSEC-003 | Ticketing tables have no RLS in migration 001 | Inspect all migrations, grants and service query predicates; prove customer/internal reply separation | OPEN |
| DBSEC-004 | Dedicated login roles are provisioned out of band | Role membership, ownership, login attributes, secret custody/rotation evidence | OPEN |
| DBSEC-005 | SECURITY DEFINER expiry function boundary needs catalog proof | Function owner, search_path, EXECUTE ACL, tenant authorization and cross-tenant negative test | OPEN |
| DBSEC-006 | Role/RLS tests are conditional | CI run record with required variables and zero relevant skips | OPEN |
| DBSEC-007 | RLS policy/owner/ACL consistency across all migration-created tables | Machine-generated catalog report reconciled to migration inventory | OPEN |
| DBSEC-008 | Capability tenant-only versus identity/workflow tenant+application scope remains a design distinction | Explicit architecture decision; no scope broadening without approved design | OPEN |

## 10. Acceptance checklist

- [ ] Every migration-created table has a recorded owner, scope and RLS decision.
- [ ] Every protected table has expected ENABLE and FORCE state verified in live catalog.
- [ ] Every runtime login is non-superuser, non-owner, NOBYPASSRLS and has only intended group memberships.
- [ ] No unintended PUBLIC grants, default privileges, sequence grants or function EXECUTE rights.
- [ ] SECURITY DEFINER functions have approved owner, fixed search_path and tenant-safe behavior.
- [ ] Role-level positive and negative tests execute against disposable PostgreSQL.
- [ ] Cross-tenant and cross-application isolation tests pass using actual runtime logins.
- [ ] Audit rollback, append-only, outbox and idempotency tests execute and produce evidence.
- [ ] Database owner/security reviewer signs the privilege inventory.
- [ ] Requirement-specific security and data traceability links are approved.

## 11. Explicit non-actions and disposition

No role was created or altered. No grant, revoke, policy, function or database setting was changed. No migration or test was executed. No database was connected or inspected live. No production credential, secret or cloud resource was provisioned.

**Disposition:** Source-level privilege and RLS matrix documented. Live catalog attestation and open isolation findings remain OPEN. PostgreSQL remains approved for local development/integration scope only. Business UAT remains **HOLD — NOT AUTHORIZED**.
