# ADR-EPER-DATA-002 — Database Login Classes and Privilege Separation

- **Status:** Accepted architectural direction; implementation and role migration pending
- **Decision date:** 2026-12-17
- **Recorded:** 2026-12-17
- **Decision owner:** EPER product owner
- **Scope:** EPER PostgreSQL login and privilege model for local development and integration testing. This ADR does not authorize production database deployment, cloud provisioning, production data migration, or Business UAT.
- **Related decisions:** `ADR-EPER-DATA-001-POSTGRESQL.md`; `ADR-EPER-IDENTITY-001-CUSTOMER-OIDC-AND-SESSIONS.md`

## Context

EPER uses PostgreSQL as its approved target persistence engine for local development and integration testing. The existing PostgreSQL decision requires least-privilege roles, row-level security (RLS), tenant/application isolation, and negative tests executed with restricted runtime identities.

The existing database already contains component-specific permission roles and specialized service identities. These controls must be preserved and rationalized rather than replaced with a broad shared application credential.

The inspected `eper_linux_verify` database also contains two login roles with superuser privilege: `eper` and `eper_verify_migrator_20261217`. The latter owns existing database objects. Superuser access can bypass ordinary privilege checks and RLS; therefore, `rolbypassrls = false` does not make a superuser safe for routine application use. Existing ownership, migration history, functions, triggers, grants and service dependencies must be considered before any role transition.

PostgreSQL roles and memberships are cluster-wide. Database-specific object grants and ownership changes must be scoped deliberately, and creating a login role is not itself limited to one database.

## Decision

EPER will use exactly three standard application login classes:

1. **Admin**
2. **Service**
3. **Lookup-only**

These classes define the permitted purpose and privilege boundary of an application login. Internal `NOLOGIN` roles may be used to group permissions, own database objects, and support controlled privilege delegation. Such internal roles are not additional login classes.

A separately controlled bootstrap or emergency superuser may be retained for instance recovery. It is outside the three standard application login classes, must not be used for routine application traffic or migrations, and must be subject to restricted custody, auditing and explicit break-glass procedures.

### 1. Admin login

An Admin login is for approved database administration and schema migration operations.

- It must not be a PostgreSQL superuser.
- It must not have `BYPASSRLS`, `CREATEDB` or `CREATEROLE` unless a separately approved and evidenced operational requirement explicitly requires a narrowly controlled exception.
- It may be granted membership in a dedicated `NOLOGIN` schema-owner role, with the ability to assume that role only for approved migration or schema-maintenance operations.
- Schema-owner privileges must not be inherited by routine application sessions. Use explicit role assumption for the approved operation.
- It must not be used by application request handlers, background workers or ordinary lookup operations.
- Administrative actions and migration execution must be attributable to the individual or controlled process that initiated them.
- The Admin migration credential must be available only to a controlled, approved migration process; it must not be distributed to application services or ordinary operators.
- The migration process must use an approved migration manifest or reviewed release artifact, record the initiating identity, database, migration versions and outcome, and retain execution evidence.
- Role membership alone does not restrict `SET ROLE` to migration activity. Enforce that boundary through credential custody, controlled execution, access logging and review. Do not describe role membership as a database-enforced migration-only restriction.

The exact Admin login name, membership options, connection policy and credential-management mechanism remain implementation decisions.

### 2. Service login

A Service login is for a specific EPER application component, worker or integration.

- Each independently deployable service or worker must have its own identity where separate credentials and authorization boundaries are required.
- A Service login must not be a superuser, must not have `BYPASSRLS`, `CREATEDB` or `CREATEROLE`, and must not be a member of the schema-owner role.
- It must not own application schema objects or perform schema migrations.
- It receives only the component-specific `NOLOGIN` permission roles and object privileges required for its documented operations.
- Tenant and application context must be established from trusted server-side identity and authorization data.
- RLS or an explicitly reviewed equivalent control must enforce tenant/application isolation.
- A service must fail closed when required authorization, audit or persistence controls are unavailable.

Service identities must not be combined into one universal credential merely for convenience.

### 3. Lookup-only login

A Lookup-only login is for explicitly authorized read-only access, such as approved reference or published catalogue data.

- It must not be a superuser, must not have `BYPASSRLS`, `CREATEDB` or `CREATEROLE`, and must not be a member of the schema-owner role.
- It must not own application schema objects or perform migrations.
- It receives only explicit `SELECT` privileges on approved tables or views.
  - Views exposed to Lookup-only identities must not unintentionally bypass base-table authorization or RLS. Prefer PostgreSQL security-invoker views where supported; otherwise document and test the view owner's privileges, underlying grants, RLS behavior and row exposure before approval. Do not expose privileged `SECURITY DEFINER` functions as indirect read paths.
- It must not receive `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER`, or DDL privileges.
- RLS and tenant/application restrictions remain applicable wherever the data is tenant- or application-scoped.
- Published/reference-data access must not imply access to draft, private, tenant-specific or administrative records.

Lookup-only is a privilege class, not permission to read every table in the database.

## Role architecture

Use separate login roles and internal permission/ownership roles.

The intended pattern is:

- Admin login → explicit, controlled ability to assume a dedicated schema-owner `NOLOGIN` role for approved migrations.
- Service login → only the relevant component-specific permission `NOLOGIN` roles.
- Lookup-only login → only approved read-only permission `NOLOGIN` roles.
- Bootstrap/emergency account → separately controlled break-glass access; not used as a routine application identity.

The schema-owner role must own only the intended schema objects. It must not be a superuser and must not have `BYPASSRLS`. Service and Lookup-only logins must not be able to assume it, inherit its privileges, or acquire equivalent DDL privileges through another membership path. Admin migration tests must verify the behavior of schema-owner operations against protected tables with `FORCE ROW LEVEL SECURITY`; any required data-migration behavior must be explicitly designed and tested rather than achieved by granting RLS bypass.

Existing component permission roles, RLS policies and narrowly scoped grants should be retained unless a separately reviewed change demonstrates that a correction is necessary.

## Required security controls

1. **Least privilege:** Grant only the minimum permissions needed for each documented service or lookup operation.
2. **RLS:** Enable and force RLS on protected tables where applicable. Test using the actual restricted runtime identities and the proposed schema-owner role. PostgreSQL table owners normally bypass RLS unless `FORCE ROW LEVEL SECURITY` applies; superusers and roles with `BYPASSRLS` bypass RLS regardless. Neither is valid evidence of tenant isolation.
3. **Tenant and application context:** Derive authorization context from trusted server-side identity and assignment records. Do not accept caller-supplied tenant, actor, role or application identifiers as authority.
4. **No service DDL:** Service and Lookup-only identities must not create, alter, drop, own or migrate schema objects.
5. **Controlled migration:** Schema changes must use the approved migration runner, deterministic versioned migrations, checksum validation, review and recorded execution evidence.
6. **Credential separation:** Admin, Service and Lookup-only credentials must be distinct. Credentials must be independently rotatable and must not be embedded in source code, logs or client-visible artifacts.
7. **Auditability:** Record privileged operations, migration execution, authorization denials and credential/role lifecycle events without recording passwords, tokens or other secrets.
8. **Connection controls:** Define connection limits, idle-session controls, credential expiry/rotation and secret custody as part of implementation. Values must be based on measured service needs rather than invented defaults.
9. **Fail closed:** Missing database authorization, RLS context, required audit persistence or required service dependencies must not silently fall back to broader credentials or unscoped access.
10. **Role membership review:** Review direct and indirect memberships, inherited privileges, `SET ROLE` capability, object ownership, default privileges and grants to `PUBLIC`.

## Existing identity and ownership transition

The current database contains existing service identities, specialized worker identities, component permission roles and object ownership that must not be broken by this decision.

Before changing any existing login or object owner:

1. Inventory all login roles, internal roles, direct and indirect memberships, role attributes, connection settings and credential consumers.
2. Map each login to Admin, Service, Lookup-only or the separately controlled bootstrap category.
3. Identify unclassified, orphaned or ambiguous identities and establish their purpose with code/configuration evidence.
4. Inventory object, sequence, function, schema and database ownership; grants; default privileges; RLS policies; triggers; and `SECURITY DEFINER` dependencies.
5. Verify migration-runner behavior when executed by the proposed non-superuser Admin path.
6. Prepare a reversible, database-scoped transition plan and test it in a disposable/approved verification database.
7. Run the full relevant regression suite using the restricted identities.
8. Obtain explicit approval before changing cluster-wide login roles or memberships, changing object ownership, revoking grants, rotating credentials or modifying any database.

Do not drop, rename, disable or strip privileges from existing identities until their consumers and owned objects have been migrated and verified. In particular, preserve `eper_verify_migrator_20261217` and its existing owned objects until a reviewed, tested ownership-transfer and migration-runner transition has been approved. Do not casually alter or drop this identity. Its current superuser status remains a security risk to be addressed through a separately approved transition, not ignored because it is not used for routine application traffic.

## Acceptance criteria

- **DB-LOGIN-01:** The three standard application login classes and their permitted operations are documented and consistently applied.
- **DB-LOGIN-02:** No routine application login is a superuser or has `BYPASSRLS`.
- **DB-LOGIN-03:** Admin can execute approved migrations through controlled schema-owner role assumption without superuser privileges.
- **DB-LOGIN-04:** Service logins cannot perform DDL or assume schema-owner privileges.
- **DB-LOGIN-05:** Lookup-only logins can read only explicitly approved data and cannot modify data or schema objects.
- **DB-LOGIN-06:** Service and Lookup-only identities have no direct or indirect RLS-bypass path.
- **DB-LOGIN-07:** Cross-tenant and cross-application negative tests pass using actual restricted runtime identities.
- **DB-LOGIN-08:** Existing component-specific permission roles, RLS policies, triggers, functions, grants and audit behavior remain valid after any approved transition.
- **DB-LOGIN-09:** Migration clean-install, upgrade, replay and checksum-drift tests pass through the approved Admin migration path.
- **DB-LOGIN-10:** Credential rotation, connection controls, privileged-operation audit and break-glass procedures are documented and tested.
- **DB-LOGIN-11:** Existing service integrations continue to work with their assigned Service identities and least-privilege grants.
- **DB-LOGIN-12:** No production deployment, cloud provisioning, production data migration or Business UAT is inferred or authorized by completion of this ADR.

## Explicit non-goals

- Provisioning or authorizing a production/cloud PostgreSQL instance.
- Creating or changing login roles, passwords, grants, memberships or object ownership merely by accepting this ADR.
- Replacing existing component-specific permission roles with a single broad role.
- Changing the approved product requirement baseline.
- Authorizing production data migration, cutover or Business UAT.

## Open implementation decisions

The following require implementation design and, where they change database state, explicit approval:

- Exact names and attributes for the Admin login and schema-owner role.
- Whether and how the bootstrap account is retained, isolated and audited.
- Per-service login inventory and mapping of existing worker identities.
- Lookup-only data catalogue, including approved views and row filters.
- Membership options and controlled `SET ROLE` behavior for Admin migrations.
- Credential storage, rotation, expiry and connection-limit policy.
- Object ownership and default-privilege migration sequence.
- Disposition of existing superuser migration identities after ownership and migration compatibility are proven.

## Related work

- `docs/architecture/ADR-EPER-DATA-001-POSTGRESQL.md` — PostgreSQL target persistence engine.
- `docs/architecture/ADR-EPER-IDENTITY-001-CUSTOMER-OIDC-AND-SESSIONS.md` — customer authentication, trusted identity and session management.
- Existing component-specific PostgreSQL permission roles, RLS policies and migration runners — implementation evidence to be inventoried during the transition.
