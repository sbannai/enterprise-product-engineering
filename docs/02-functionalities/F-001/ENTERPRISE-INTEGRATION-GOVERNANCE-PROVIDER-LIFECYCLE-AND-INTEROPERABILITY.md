# F-001 — Enterprise Integration Governance, Provider Lifecycle and Interoperability

**Assessment date:** 18-Dec-2026  
**Source baseline:** Read-only review of EPER `main`  
**Status:** Provider catalogue, scoped connections, validation lifecycle, encrypted payload handoff and worker foundations exist; real provider integrations and operational release controls remain gated  
**Authority:** Documentation only. No credentials, providers, connections, operations, queues, databases, external services or deployments were changed.

## 1. Executive assessment

EPER has a substantial provider integration foundation:
- Platform Product Admin owns a global provider catalogue; Customer Admin owns tenant connections and application bindings. These are separate authority domains.
- Provider definitions identify stable provider key, adapter key/version, supported capabilities/authentication modes, configuration schema, lifecycle state and optimistic version.
- Tenant-owned provider connections and application bindings are distinct records. Application role grants do not confer platform catalogue or tenant-wide provider administration.
- Connection reads expose safe metadata only; credentials and secret references are not returned.
- Current connection lifecycle API slice is explicitly synthetic-only. It does not perform real provider network calls, ingest real credentials or write to a production secret manager.
- Provider validation history and state/audit updates are durable and scoped.
- Provider operations use durable queue state, idempotency, encrypted payload references, leases and fencing tokens. Provider dispatch must revalidate binding/policy and resolve credentials server-side.
- Workflow outbox delivery is at-least-once; provider-side idempotency is mandatory. Worker host code exists, but no production dispatcher, restricted login, external process supervision, metrics sink or alerting is established by code alone.
- Dead-letter inspection and audited replay are available as an operator pattern. Requeue is not delivery proof.
- Encrypted provider payload storage supports AES-256-GCM envelope/keyring patterns and audited tombstones. Retention policy resolution and bounded purge remain open.
- Vendor dependency inventory stores tenant/application-scoped dependency policy, installation metadata and immutable notice evidence. It does not install, download or execute packages.

**Conclusion:** Integration architecture and several strong safety primitives are present. Real production interoperability remains deliberately disabled until a concrete approved adapter, secret manager, durable payload handoff, dispatch authorization, external idempotency, runtime operations and exact-head evidence are complete.

## 2. Authority and trust boundaries

### 2.1 Product Admin vs Customer Admin

**Product Admin** owns the platform-wide provider catalogue:
- Stable provider identity and display metadata.
- Allowlisted adapter identity and version.
- Supported capabilities and authentication modes.
- Configuration schema and platform restrictions.
- Provider lifecycle: ACTIVE, SUSPENDED, DEPRECATED.

**Customer Admin** owns customer connections and application bindings:
- Tenant-owned provider connection.
- Application-specific binding and policy.
- Connection validation, credential-reference lifecycle and application-scoped use.
- Only providers/capabilities currently permitted by Product Admin may be selected.

Application roles authorize operations on an application's existing binding. They do not grant global catalogue administration or tenant-wide provider administration. Platform catalogue authority is resolved from a server-validated Product Admin principal and durable permission store, not OIDC role claims, customer roles, UI visibility or request JSON.

### 2.2 Scope and identity

Every provider operation must be bound to trusted:
- Tenant identity.
- Application identity and active tenant/application assignment.
- Actor/service identity and durable permission.
- Provider key, connection ID and connection version.
- Capability and environment.
- Correlation/request/operation identity.

Never accept tenant, actor or role authority from request body. Recheck active application assignment and actor/application permission for each mutation. Use same-origin CSRF protection for browser mutations. A stale UI catalogue is not authority; server-side policy must be rechecked at connection creation, bind, workflow publication and dispatch.

## 3. Provider catalogue governance

Canonical provider definition includes:
- Immutable stable `providerKey`.
- Display name and non-secret metadata.
- `adapterKey` and `adapterVersion` registered in an allowlist.
- Declared capabilities and authentication modes.
- Supported schema subset for configuration.
- Lifecycle state and monotonic version.
- Created/updated actor and timestamps.

Catalogue writes require platform-admin permission, expected-version concurrency, validation against adapter/capability/auth registries, correlation ID and durable audit.

Lifecycle rules:
- ACTIVE: eligible for new connections/bindings subject to authorization.
- SUSPENDED: blocks new connection/binding and new dispatch; existing connections become unavailable until an explicit safe recovery decision.
- DEPRECATED: blocks new connections/bindings but preserves historical connection/operation records and requires explicit customer-visible migration.
- No hard delete; stable keys/adapter identity remain for audit and referential integrity.
- Capability removal while active bindings or non-terminal operations depend on it requires a separately audited migration plan.
- Adapter version changes require compatibility validation; never reinterpret stored configuration silently.

Product Admin catalogue source/API slice is implemented; some follow-on concerns remain, including catalogue filters/cursor pagination and full tenant-wide administration/default-management model.

## 4. Tenant connections and application bindings

The schema separates:
- Platform-global provider definition.
- Tenant-owned connection and secret reference.
- Application binding with ACTIVE/SUSPENDED/REVOKED state.
- Application-specific provider policy.
- Provider operation and validation history.

A tenant connection may be explicitly bound to multiple applications. This is deliberate sharing, not automatic policy inheritance. Each application binding is separately authorized and audited.

Current connection contract has a fail-closed limitation: rotation/revocation of a connection shared across multiple applications is rejected because no tenant-wide provider-administration grant exists. Do not allow one application's administrator to interrupt another application's integration.

Connection state transitions include pending validation, active, degraded, suspended and revoked. Application binding has its own state. Connection version and binding version must not be treated as interchangeable.

## 5. Credential and secret lifecycle

- Provider credentials, tokens and private keys must never be stored in catalogue metadata, ordinary settings, operation rows, audit events or browser-visible responses.
- Persist opaque secret references only; scope by tenant/application/integration/environment.
- Secret resolver runs server-side and receives the exact tenant/application/provider/connection context.
- Secret resolution failure is normalized to a stable safe error; resolver exception text is not propagated because it may disclose secret or infrastructure data.
- Never fall back to another tenant's or application's secret.
- Rotation/revocation is explicit, version-checked and audited; a rotated connection returns to pending validation and affected binding is suspended until validation.
- A successful validation must be tied to exact connection version and application binding.
- Production secret-manager implementation, real credential ingestion and rotation are not established by the synthetic-only connection slice.

## 6. Validation and activation

Validation should establish:
1. Provider definition is ACTIVE and adapter version is allowlisted.
2. Connection and application binding are active or in the permitted pending state.
3. Auth mode and config schema are supported.
4. Credential reference resolves under exact tenant/application scope.
5. Provider endpoint and TLS policy are approved.
6. Capability is declared and permitted.
7. Validation result is attributable to connection version, actor, environment and timestamp.

On success, validation history and state transition are committed with audit. On failure, the binding remains unavailable/suspended; never silently activate on timeout or ambiguous result.

Current documented validation API is enabled only in synthetic mode and disabled in production. No live provider verification or real provider network call is evidenced by that slice.

## 7. Dispatch and interoperability contract

### 7.1 Durable operation envelope

A provider operation should persist:
- Stable operation ID and idempotency key.
- Tenant/application scope.
- Capability and provider/connection identity.
- Request digest and opaque encrypted payload reference.
- Bounded state, attempt count, availability time and safe error code.
- Lease owner, expiry and monotonic fencing token.
- Correlation and audit references.

Do not put raw request bodies, provider responses, credentials or access tokens in operation rows, audit events, logs or free-text provider references.

### 7.2 Encrypted payload handoff

The documented contract requires:
1. Caller stores request body in an approved encrypted payload store.
2. Store returns opaque reference; enqueue persists reference + digest + idempotency tuple atomically.
3. Same idempotency key/digest/reference returns the same operation; any differing digest or reference conflicts.
4. Worker claims within tenant/application scope using bounded `SKIP LOCKED` and database-time lease.
5. Claims increment fencing token; only current owner/token may renew or record outcome.
6. Worker authorizes payload read against tenant, application, capability and operation; digest must match.
7. Worker re-resolves current provider policy, connection, binding, capability and secret immediately before dispatch.
8. Adapter receives only authorized payload, safe policy and server-resolved credentials.
9. Adapter outcome maps to bounded status; raw provider body and exception text are discarded.
10. Retention and legal hold govern payload deletion independently from operation completion.

A digest alone cannot reconstruct the request. Do not bypass the encrypted payload handoff by storing plaintext in operation metadata.

### 7.3 Effective provider selection

Provider dispatch configuration resolves:
- Application override first.
- Tenant default only when no application override exists.
- Explicit NONE when no permitted policy exists.

Selection must be unique and active. If an expected connection ID is supplied, pin to it; never fall back to a different eligible connection. Reject ambiguous bindings, policy scope mismatch, unsupported capability, secret-bearing policy fields and inactive connection/binding. Missing policy means no adapter invocation.

### 7.4 Webhooks and inbound events

Provider webhook signature verification and durable event processing/outbox dispatch are explicitly listed as follow-on work in the current provider contract. Do not claim a complete inbound webhook integration platform. Before enabling any inbound webhook:
- Verify provider-specific signature using a rotating, scoped secret.
- Enforce timestamp/nonce/replay window and bounded body size.
- Validate event schema/version and provider/account binding.
- Persist raw payload only through approved encrypted retention path.
- Deduplicate provider event ID and idempotency key.
- Commit accepted event + processing/outbox record atomically.
- Return safe acknowledgement only after durable acceptance.
- Quarantine invalid/replayed events and audit the disposition.
- Keep signature keys and payload out of logs.

## 8. Reliability, retries and delivery guarantees

### 8.1 At-least-once, not exactly-once

The workflow outbox contract is at-least-once. A provider may accept a request before the database acknowledgement is committed or before cancellation is observed. Therefore:
- Adapter must send immutable event/operation ID as provider idempotency key.
- Retry must reuse the same key and payload identity.
- A database lease/fencing token prevents stale database acknowledgement; it cannot cancel an external side effect already accepted by provider.
- Never describe this architecture as exactly-once external delivery.

### 8.2 Leases, retries and dead letters

Worker source supports bounded batches, time-limited leases, lease renewal, monotonic claim generation/fencing, expired-lease recovery, bounded retry budget, exponential capped backoff and dead-lettering. Stale workers cannot mutate a later claim. Exhausted operations move to NEEDS_ATTENTION/dead-letter state for review.

Graceful shutdown uses SIGINT/SIGTERM and AbortSignal. Ambiguous in-flight work is left for lease-expiry recovery rather than incorrectly marked delivered or failed.

### 8.3 Replay controls

Delivery Operations can inspect tenant/application-scoped dead letters and submit an audited requeue request:
- Current dead-letter state required.
- Mandatory reason and operator-generated idempotency key.
- Actor/tenant/application/role checks repeated inside transaction.
- Replay ledger + global audit-chain event + requeue commit atomically.
- Original event ID/payload retained; attempt counter not reset.
- Requeue is not proof of provider delivery; worker must later claim and dispatch.
- Confirm root cause and provider configuration before replay.

## 9. Payload encryption, retention and key lifecycle

The payload store uses AES-256-GCM envelopes with host-injected key material and version-aware keyring. PostgreSQL stores ciphertext only. Envelope AAD binds tenant, application, operation, capability, payload reference and version; key ID is metadata, never key material.

Audited terminal-operation tombstone:
- Requires actor-attributed authorization decision.
- Rejects non-terminal operations, active legal hold and unresolved/unexpired retention.
- Scrubs ciphertext, nonce and tag while preserving operation/payload reference, digest, scope, envelope/key/policy provenance.
- Tombstone and audit event commit in one transaction.
- Repeated deletion is idempotent; reads fail closed.

Still open:
- Versioned retention policy resolver and bounded purge runner.
- No implicit 90-day or other default expiry.
- Missing policy means no automatic purge eligibility.
- Legal hold overrides expiry.
- Key rotation sequence and retirement must preserve old decryptability until no retained reference remains.
- Orphan payload reconciliation must not delete without separate audited decision.

## 10. Vendor and external dependency governance

Migration 051 provides tenant/application-scoped dependency policy and installed inventory:
- Dependency/vendor/component identity.
- Supported versions and minimum required version.
- Support state: supported/deprecated/unsupported/unknown.
- Mandatory update and effective date.
- Downgrade policy.
- Compatible operating systems, runtimes and device models.
- Installation scope (application/workstation/device/user/gateway), installed version and verification state.
- Notice evidence with source/reference/digest; notice evidence is append-only.
- RLS/FORCE RLS tenant/application scope.

This is metadata inventory and policy, not a package installer, scanner, auto-updater or firmware deployment mechanism. Do not infer live installed inventory unless a trusted discovery source and verified timestamp exist.

Vendor risk register should additionally capture service criticality, data processed, sub-processors, data residency, SLA/support window, incident notification, security assurance, end-of-life dates, exit/portability plan and concentration risk. Those governance fields are not all evidenced in migration 051.

## 11. Integration health, monitoring and incident response

For each provider integration, operational telemetry should include:
- Provider/adapter/version and connection scope (safe identifiers only).
- Validation age/result and connection/binding state.
- Operation queue depth/oldest age, success/retry/failure/dead-letter rates.
- Latency/timeout and rate-limit response counts.
- Lease loss, worker restart and ambiguous outcome count.
- Secret resolution and keyring errors as safe codes.
- Provider availability and contract version.
- Correlation IDs linking operation, audit, payload and incident.

Host must export worker counters/errors to metrics/logging and alert on retry growth, lease loss, dead-letter accumulation, interrupted work, process exits and context discovery failures. No central monitoring/alerting/on-call configuration is established by worker source alone.

Provider incident playbook:
1. Identify affected provider, adapter version, tenant/application scopes and capability.
2. Contain by suspending provider/connection or disabling dispatch under authorized control.
3. Preserve operation, audit, encrypted payload and vendor notice evidence.
4. Determine whether external side effect may have occurred; do not blindly replay ambiguous operations.
5. Coordinate with provider using correlation/idempotency references, never disclose other tenant data.
6. Restore only after adapter/credential/config compatibility and approval revalidation.
7. Reconcile in-flight, retrying, dead-letter and customer-visible outcomes.
8. Record incident timeline, impact, root cause, corrective actions and owner sign-off.

## 12. Current implementation vs operational readiness

| Area | Source evidence | Operational evidence in this increment |
|---|---|---|
| Product Admin provider catalogue | API/repository/contract | No live catalogue audit or production policy proof |
| Customer connections and bindings | API/store/contract | Synthetic-only lifecycle; no real provider |
| Credential references | Secret reference schema/resolver contract | No production secret manager integration |
| Validation | Durable history and synthetic adapter | No real provider validation |
| Provider dispatch | Queue, payload, lease and adapter foundations | Real external dispatch remains gated |
| Workflow outbox | Worker host, retry/lease/dead-letter source | Disabled until approved dispatcher, restricted login and process supervision |
| Replay | Audited requeue API/service | No delivery proof or production operations evidence |
| Payload encryption | AES-GCM/keyring/tombstone source | Retention resolver/purge and production key custody remain open |
| Webhooks | Explicit follow-on requirement | Signature verification/durable processing not evidenced |
| Vendor dependencies | Tenant/application policy and inventory schema | No live discovery/install verification evidence |
| Monitoring | Callback/counter contracts | No central sink, alerting or on-call evidence |

## 13. Acceptance gates

| Gate | Required evidence | Current assessment |
|---|---|---|
| INT-01 | Approved integration authority and RACI | Partial role boundary documented |
| INT-02 | Product Admin provider catalogue governance | Source contract present; production assurance pending |
| INT-03 | Tenant/application binding and cross-tenant isolation | Source controls present; full exact-head/live proof pending |
| INT-04 | Real secret-manager integration and key custody | Not evidenced |
| INT-05 | Provider-specific credential validation | Synthetic only |
| INT-06 | Adapter allowlist/version compatibility | Source registry/policy exists; production inventory pending |
| INT-07 | Real provider request/response adapter | Not enabled by current synthetic slice |
| INT-08 | Encrypted payload handoff atomic with operation enqueue | Contract and store source present; exact-head integration evidence pending |
| INT-09 | Idempotency and ambiguous outcome reconciliation | At-least-once design; provider-specific proof pending |
| INT-10 | Lease fencing and bounded recovery | Source and tests exist; tests not executed here |
| INT-11 | Provider dispatch approval recheck | Required contract; host/adapter deployment evidence pending |
| INT-12 | Inbound webhook signature/replay protection | Follow-on work; not evidenced |
| INT-13 | Retry/backoff/dead-letter policy | Source pattern present; production thresholds/alerts pending |
| INT-14 | Audited replay authorization | Source/API contract present; no production replay exercise |
| INT-15 | Retention/legal hold and bounded purge | Tombstones present; policy resolver/purge open |
| INT-16 | Vendor dependency inventory and notice evidence | Schema/source present; no live inventory verification |
| INT-17 | Integration health dashboards/alerts/on-call | Not evidenced |
| INT-18 | Provider incident and exit plan | Proposed playbook; approved vendor-specific plans not evidenced |
| INT-19 | Load/rate-limit/capacity certification | Not evidenced |
| INT-20 | Business UAT and production dispatch gates | Not authorized by this assessment |

## 14. Priority action plan

1. Ratify provider integration RACI and platform/customer administration boundaries.
2. Complete production secret-manager adapter, credential rotation and key custody.
3. Implement/approve one real provider adapter with provider-side idempotency and cancellation semantics.
4. Close encrypted payload handoff and exact operation enqueue/dispatch tests on exact commit.
5. Complete provider approval revocation checks immediately before external side effect.
6. Implement inbound webhook signature verification, replay protection and durable processing.
7. Finish retention policy resolver, bounded purge and legal-hold reconciliation.
8. Provision only explicitly approved restricted worker login and process supervision in an already authorized environment; no chargeable cloud resources without separate approval.
9. Connect worker/provider telemetry to approved metrics, logs, dashboards, alerts and on-call process.
10. Complete vendor risk/exit inventory and verify actual installed dependency evidence.
11. Exercise ambiguous delivery, lease expiry, retry, dead-letter, replay and provider outage in a disposable authorized test environment.
12. Preserve UAT/production release gates until all evidence is independently reviewed.

## 15. Non-actions and authority boundary

Documentation-only source assessment. No tests were executed, no provider endpoint called, no webhook accepted, no credential resolved/rotated, no secret manager accessed, no queue operation/replay performed, no worker launched, no database migration or live catalog query run, no package installed, no deployment/cloud resource created, and no Business UAT authorized.
