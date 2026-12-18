# F-023 — Asset and Evidence Status

**Canonical source:** Issue #461, “feat(peripherals): application-scoped peripheral management (F-023)”.  
**Repository reviewed:** sbannai/enterprise-product-engineering, main (tree and selected source files read during this package pass).  
**Status:** Documentation package draft. No tests, migrations or deployment were executed for this package.

## Current-main source observations

| Area | Source evidence | Assessment |
|---|---|---|
| Application registry/service | eper/packages/peripherals/application-peripheral-service.ts, postgres-peripheral-repository.ts | Registration/configuration/lifecycle foundation present |
| Authorization | eper/packages/peripherals/peripheral-authorization.ts | Application-scoped action authorization foundation present |
| Synthetic adapter | eper/packages/peripherals/synthetic-peripheral-adapter.ts | Synthetic adapter foundation; not real hardware |
| Customer UI | eper/apps/api/customer-peripheral-management-ui.ts | Customer-facing management UI source present |
| Platform catalogue route | eper/apps/api/platform-peripheral-type-catalogue-route.ts | Feature-gated platform-admin route source present |
| Catalogue schema storage | audit migrations 057 and 058 | Platform catalogue/version/lifecycle and admin group role defined in source |
| Application binding/read role | audit migration 060 | Published schema binding and reader policy source present |
| Application runtime role | audit migration 061 | Dedicated least-privilege runtime group role source present |
| Existing peripheral persistence | audit migration 034; related 035–038 | Registration/configuration and lifecycle foundations |
| Workflow authorization | workflow migration 028 | Peripheral authorization integration source |
| Dependency/mandatory update | Issue #461 and shared dependency package references | Existing shared dependency evaluator/inventory is to be reused; verify exact current-head wiring and DB state |

## Confirmed gaps from Issue #461 review history

- Registered gateway identity, certificate lifecycle and application allowlist.
- Physical instance pairing/fingerprinting.
- Trusted time-bounded assignments to user/workstation/location/workflow. Current optional context IDs are not proof of identity; no canonical workstation/location/device/gateway registry was found in the inspected tree.
- Authenticated heartbeat and event ingestion with idempotency, sequence/replay protection and conflicting-payload rejection.
- Health freshness/offline model, encrypted bounded buffering and reconciliation.
- Schema-driven connection test/diagnostics and workflow invocation/manual fallback.
- Full inventory, assignment, health and event-history UX.
- Customer-managed edge gateway packaging and real hardware/vendor adapters.
- Full vendor compulsory-upgrade notice verification, impact, communication, staged rollout, enforcement and recovery.
- Exact-head local PostgreSQL migration/role/RLS integration evidence and browser accessibility evidence.

## Migration inventory seen on main

- 034_application_peripherals.sql
- 035_peripheral_remote_desktop_addons.sql
- 036_peripheral_active_adapter_consistency.sql
- 037_peripheral_disconnect_in_progress.sql
- 038_peripheral_disconnecting_configuration_guard.sql
- 057_peripheral_type_catalogue.sql
- 058_peripheral_type_catalogue_access_role.sql
- 060_application_peripheral_catalogue_binding.sql
- 061_application_peripheral_access_role.sql
- 028_application_peripheral_authorization.sql (workflow migrations)

The gap at 059 is not interpreted as an error; migration numbering must be reconciled with the complete current migration tree and ledger before any execution. Never renumber or edit historical migrations.

## Proposed validation evidence — not executed

- Build and focused unit/contract tests for service, authorization, UI, catalogue route, schema validation and adapter lifecycle.
- Disposable local PostgreSQL integration for migration repeatability, dedicated login/group-role grants, database identity, RLS, catalogue publication visibility, immutable configuration, assignment constraints and audit rollback.
- Synthetic gateway integration for certificate identity, event authentication, idempotency, replay/sequence handling, heartbeat freshness, bounded offline replay and workflow handoff.
- Browser E2E for role-based configure/test/activate/assign/monitor/suspend/retire and vendor update journey.
- Security evidence for cross-tenant/app isolation, secret redaction, gateway revocation and fail-closed identity resolution.

## Change boundary

No application code, database, migration ledger, role/credential, hardware, gateway, vendor adapter, provider, deployment, cloud resource or UAT state was changed by this documentation package. Business UAT remains HOLD — NOT AUTHORIZED.


## Responsive design source update — 18-Dec-2026

Added editable SVG wireframes for desktop, tablet and mobile under `wireframes/`, supplementing the original conceptual wireframe. They are not production components or high-fidelity approved screens. Rendered visual inspection, native design project, PNG/PDF exports, browser/accessibility validation and design-owner approval remain outstanding.

The responsive variants preserve Customer → Application → Peripheral Management, explicit activation, trusted gateway identity and verified assignment principals. Real hardware/vendor adapters, gateway/certificate lifecycle, assignment registry and replay-safe event ingestion remain open; additive requirement status remains subject to formal change control.
