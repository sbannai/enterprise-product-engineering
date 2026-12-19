# F-023 — Application Peripheral Management

**Package status:** Draft / evidence-led completion plan  
**Canonical ID and title:** F-023 — Application peripheral management (Issue #461)  
**Priority:** P1 candidate; confirm against the current controlled portfolio tracker  
**Implementation baseline:** Partial implementation exists on main. No numeric percentage is asserted because the controlled inventory's numeric estimate was not established in the reviewed issue record.  
**Requirement status:** Additive product-requirement candidate. It is not part of the approved 228 requirements / 38 chapters until formal traceability and change control record its mapping.

## 1. Outcome and scope

Enable an authorized customer application administrator to register, configure, test, activate, assign, monitor, suspend, transfer and retire multiple peripherals for one selected customer application. Authorized operators may invoke only an active peripheral that is assigned to their application and permitted workflow.

Initial catalogue categories: document/image scanners, barcode/QR readers, environmental/proximity sensors, RFID/NFC readers, weighing/measurement devices and validated custom types. Vendor-specific behavior belongs behind versioned adapters.

**Navigation hierarchy:** Customer → Application → Peripheral Management. This is an application child capability, not a new top-level customer module.

## 2. Explicit exclusions and guardrails

- Do not create a second asset repository or malware-scanning service. Document capture uses F-012's asset upload and F-020's scan path.
- Do not confuse F-023 device peripherals with F-020's malware scanner child process, F-014 video conferencing or optional Remote Desktop Sharing.
- No automatic hardware discovery, connection, polling or command on application creation, feature enablement or adapter resolution. Only an explicitly configured and activated peripheral may connect.
- Browser USB/serial/Bluetooth APIs are optional and permissioned; default hardware connectivity is through a customer-managed edge gateway.
- Synthetic adapters only until hardware/vendor/provider selection and deployment authorization.
- No production device capture, cloud provisioning, production credentials or Business UAT is authorized by this package.
- Preserve the approved 228/38 baseline; additive requirement traceability/change control is required before baseline promotion.

## 3. Current-main implementation observed

Read-only source inspection on current main identified:
- Application-scoped registration and immutable versioned configuration snapshots, secret references, optimistic version checks and durable PostgreSQL tenant/application isolation.
- Service-level authorization, activation/suspension lifecycle and exact adapter key/version resolution.
- Shared dependency compatibility checks before activation; vendor-mandated update policy can block activation before state transition or device I/O.
- Synthetic adapter and customer-facing application peripheral management UI/API.
- Platform peripheral type catalogue foundations: immutable schema versions, draft/published/deprecated lifecycle, catalogue events, platform-admin permission and a feature-gated route.
- Application peripheral configuration may bind to a published catalogue schema; dedicated catalogue-read and application-runtime role groups are defined in migrations.

Source presence is not proof that migrations are applied, database roles are provisioned, tests pass on the current candidate, or the capability is deployed.

## 4. Remaining completion scope

1. Tenant gateway registration, certificate identity/rotation and application allowlists.
2. Physical instance pairing/fingerprinting and trusted device lifecycle.
3. Assignment model for verified target principals (user/workstation/location/workflow) with effective dates, revocation, uniqueness and transactional overlap protection.
4. Authenticated gateway heartbeat/event ingestion, event schema version, idempotency, sequence/replay protection and conflicting-payload rejection.
5. Derived health/freshness/offline status, bounded encrypted offline buffering, reconciliation and sanitized diagnostics.
6. Schema-driven connection tests, operator fallback and workflow invocation contract.
7. Full responsive inventory, assignment, health, event and lifecycle-history UX.
8. Customer-managed edge gateway packaging and vendor adapter compatibility evidence.
9. Durable vendor compulsory-upgrade lifecycle: installed dependency inventory, verified notices, impact/deadline analysis, customer communication, compatibility, staged rollout, enforcement and recovery. Reuse the shared dependency service; do not create a second updater.
10. Multi-user administration through existing EPER RBAC and audited configuration; do not create a parallel identity/role store.

## 5. Data and trust boundaries

Platform-owned catalogue definitions and immutable schema versions are separate from tenant/application-owned peripheral registrations. Existing peripheral records remain tenant/application scoped. A published catalogue schema is read-only to customer applications.

Do not treat optional caller-supplied actorId, workstationId or gatewayId as authenticated identity. Actor application membership is not proof of a provisioned human identity. No canonical workstation, location, physical-device or gateway registry was found in the reviewed main tree. Do not create assignment foreign keys to arbitrary IDs. Verify authoritative identity/provisioning contracts before adding assignment persistence.

Gateway identity must derive from verified credentials/certificates and a registered gateway record. Bind certificates to tenant and allowlisted application scopes. Authenticate and validate event-to-device/assignment binding before events can reach workflows.

## 6. Lifecycle and operational behavior

Catalogue: DRAFT → PUBLISHED → DEPRECATED. Published schema content is immutable; changes create a new version.

Peripheral: DRAFT → CONFIGURED → TESTING → ACTIVE → DEGRADED/OFFLINE → QUARANTINED/DISABLED → RETIRED. Activation is explicit. Disable/suspend/revoke/retire prevents new commands and closes the adapter session. Retired identities cannot silently reactivate.

Events: authenticated → schema/binding validation → replay/idempotency check → durable acceptance → workflow handoff. Same event ID and same payload is idempotent; same ID with changed payload is rejected and audited. Offline replay is bounded, ordered, TTL-limited and replay-safe.

## 7. Roles and permissions

- Platform Admin: manage type catalogue, schema lifecycle and adapter allowlist with dedicated least-privilege permission.
- Tenant Admin: manage tenant gateway inventory and tenant policy.
- Application Admin: configure, test, activate, assign, suspend and retire peripherals within authorized applications.
- Operator/User: invoke only assigned active peripherals through authorized workflows.
- Support: sanitized health/diagnostics, no raw secrets or captured content by default.
- Auditor: read-only configuration, assignment, event and lifecycle evidence.

Use existing EPER RBAC, tenant/application context and audit services.

## 8. Vendor-enforced compulsory upgrades

Treat vendor-mandated updates as a first-class operational dependency, not a generic “latest version” preference. Record component/vendor/version, minimum required version, support status, enforcement deadline, verified notice source/evidence, affected applications/gateways/devices, compatibility and downgrade prohibition. Calculate impact and urgency, notify affected admins, validate compatibility and stage/canary rollout where permitted. Never silently download or execute vendor packages. At cutoff, block/quarantine incompatible components according to approved policy and provide a controlled recovery path. Reuse the shared dependency inventory/evaluator and audit chain.

## 9. Proposed API capabilities

Existing application peripheral routes and platform catalogue routes are the baseline. Remaining proposed interfaces include gateway registration/rotation/revocation, authenticated heartbeat and event ingestion, assignment lifecycle, health/history, schema-driven connection test, and workflow invocation. Exact paths and payloads must follow existing API conventions and be specified only after trusted principal contracts are approved. All writes require authorization, idempotency/version preconditions, correlation IDs and audit.

## 10. Validation and acceptance catalogue

Proposed scenarios (NOT RUN by this documentation package):
1. Cross-tenant and cross-application reads/writes/invocations fail closed.
2. Catalogue draft/publish/deprecate requires platform permission; customer sees published compatible versions only.
3. Published schema and configuration history are immutable; rollback creates a new version.
4. Adapter resolution causes no hardware I/O before explicit activation.
5. Failed/blocked vendor dependency prevents activation and connect.
6. Multiple admins obey existing RBAC and changes are audited.
7. Gateway certificate rotation/revocation and app allowlist are enforced.
8. Unregistered, revoked, wrong-tenant and wrong-app gateway identities are rejected.
9. Pairing verifies device fingerprint and replacement is auditable.
10. Assignment target must resolve through an authoritative registry; arbitrary IDs are rejected.
11. Assignment time windows cannot overlap incompatibly; transfer closes prior assignment.
12. Duplicate identical events are idempotent; conflicting event ID reuse is rejected.
13. Stale, out-of-order, malformed, replayed and wrong-device events are rejected.
14. Heartbeat freshness transitions online/degraded/offline correctly.
15. Offline queue bounds, encryption, TTL, ordered replay and dead-letter behavior are validated.
16. A hung adapter cannot block unrelated peripherals or workflows.
17. Secrets never appear in API responses, logs, audit details or UI.
18. Scanner capture reuses F-012/F-020 asset path.
19. Manual fallback is available when device unavailable and does not report false success.
20. Vendor compulsory upgrade notice evidence, affected-scope analysis, communication, staged rollout, enforcement and recovery are auditable.
21. Responsive desktop/tablet/mobile, keyboard and screen-reader UX is validated.
22. Synthetic API + UI + PostgreSQL + workflow integration passes on exact candidate commit with disposable local DB and dedicated least-privilege logins.

## 11. Dependencies and open decisions

Dependencies: F-002 tenant/application administration; F-003 workflow runtime; F-004 RBAC; F-009 audit/evidence; F-012 asset repository; F-013 encrypted payload/worker runtime; F-020 scan runtime; F-022 release/UAT governance; shared dependency inventory/evaluator.

Open decisions: authoritative user/workstation/location/gateway/device registries; gateway certificate authority and rotation owner; supported initial hardware/adapter matrix; customer edge packaging/OS support; health thresholds and retention; event payload privacy; vendor notice verification authority; upgrade enforcement and downgrade policy; assignment target semantics; product-owner approval and formal 228/38 change-control mapping.

## 12. Release gates

No production rollout until principal registries, gateway identity, event replay controls, database role/migration evidence, synthetic end-to-end evidence, security review, operational recovery, customer communications and deployment ownership are approved. Business UAT remains HOLD — NOT AUTHORIZED; release remains NO-GO.
