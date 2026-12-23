# F-001 — API Contract, Integration and Interoperability Design

**Status:** Source-reconciled design; endpoint conformance and production external integrations are not universally established.  
**Source baseline:** EPER main branch inspected 18-Dec-2026.  
**Purpose:** Define a consistent contract boundary across browser/API clients, capability services, identity, workflows, event producers/consumers, payment/provider adapters and external systems.

## 1. Executive summary

EPER already contains several concrete contracts:
- OpenAPI 3.1.0 for the opt-in, read-only Requirement Registry API v1.0.0.
- Shared HTTP response helpers and opt-in versioned JSON envelopes.
- A provider-neutral IntegrationPort with correlation, operation identity and optional cancellation.
- A typed event envelope interface.
- Application-scoped customer provider-connection APIs with durable OIDC identity and permission checks; current validation/credential lifecycle slice is synthetic-only.
- Encrypted provider payload handoff, operation idempotency, leases/fencing and worker-side secret resolution requirements.
- Typed storage-provider driver contracts for upload, lookup, renew, verify, download, malware scan and optional internal object reads.

These are not one complete, universal API platform. Existing routes use a mixture of shared and legacy response writers; route conformance is partial. Some APIs use shared-token boundaries rather than full tenant-aware identity. Provider interfaces and synthetic adapters do not establish live provider connectivity. The generic event interface does not prove a deployed broker, schema registry or consumer estate.

**Design decision:** Treat the API contract as layered: transport contract, identity/authorization contract, domain request/response contract, durable operation contract, event contract and provider adapter contract. Each endpoint family must publish and test all applicable layers.

## 2. Contract principles

1. **Contract before implementation:** Every public or partner-facing endpoint has a versioned OpenAPI/AsyncAPI-equivalent specification and owner.
2. **Compatibility:** Never silently break a deployed consumer. Additive changes first; breaking changes require a new API major version or explicitly negotiated media type.
3. **Trusted identity:** Tenant, actor, role and application authority derive from authenticated server-side context, not caller-controlled request fields or headers.
4. **Authorization per operation:** Check current tenant/application membership and specific permission at request time; fail closed on unavailable identity/authorization stores.
5. **Idempotent mutation:** State-changing commands define idempotency scope, key format, payload fingerprint and conflict behavior.
6. **Traceable execution:** Request, correlation, causation, operation, event and provider references propagate consistently.
7. **Bounded execution:** Requests, payloads, retries, timeouts, pagination, concurrency and result metadata have explicit bounds.
8. **Safe errors:** Stable machine codes and safe messages; never leak SQL, stack traces, credentials, provider response bodies or tenant-private records.
9. **Explicit async semantics:** Acknowledgement is not completion. Accepted operations expose a durable status/read model and terminal outcome.
10. **External side-effect discipline:** No adapter dispatch until authorization, policy, payload, credential, provider binding and idempotency checks pass.
11. **Observable contracts:** Every family has positive and negative tests, conformance status, owner and exact commit/run evidence.
12. **No implied activation:** A contract, interface, mock, synthetic adapter or configuration entry does not authorize a live external connection.

## 3. API layers and trust boundaries

| Layer | Caller → owner | Contract responsibilities |
|---|---|---|
| Browser/API edge | Browser, mobile or integration client → EPER API | TLS, HTTP method/path, content negotiation, request size, auth/CSRF, safe response |
| Identity and authorization | API → identity/assignment/permission services | Tenant, actor, application, role, permission, entitlement, revocation |
| Domain service | API → domain/capability service | Validated command/query, invariants, transaction and state transition |
| Durable operation | Domain/API → operation repository and worker | Idempotency, payload reference, lease/fencing, retries, terminal result |
| Event integration | Producer → event transport → consumer | Envelope, schema/version, ordering scope, delivery and deduplication |
| Provider adapter | Worker → provider driver/secret resolver | Capability negotiation, credential isolation, timeout, retry classification, safe result |
| Evidence and audit | Each layer → audit/evidence service | Actor, scope, action, outcome, reason, request/correlation/operation/event references |

### Trust-boundary rules
- Client JSON must not supply authoritative tenantId, actorId, effective roles or trusted application membership.
- The API must derive tenant/actor from a durable identity session or explicitly approved machine identity.
- Service-to-service identity and authorization must be separate from customer browser authentication.
- Provider credentials and payload plaintext are server-only and must never be returned to the API caller or included in events/logs.
- Correlation identifiers are for traceability, not authorization.
- Event tenant IDs are metadata; consumers must independently authenticate producer and enforce tenant/application scope.

## 4. HTTP API conventions

### 4.1 Resource and method semantics

- Use resource-oriented paths and plural collections.
- GET is read-only and safe; POST creates/commands; PUT replaces a versioned resource; PATCH applies documented partial changes; DELETE follows explicit deletion semantics.
- Use 201 for synchronous creation, 202 for accepted asynchronous work, 204 for successful bodyless operations, and 409 for state/version/idempotency conflicts.
- Use 401 for unauthenticated, 403 for authenticated but unauthorized, and non-disclosing 404 where existence must not be revealed.
- Every request/response body has a schema, maximum size and unknown-field policy.
- Pagination uses stable ordering and bounded limit/offset or opaque cursors; large result sets must not be unbounded.
- Time values use RFC 3339 UTC timestamps; identifiers are opaque and not overloaded with user data.

### 4.2 Request correlation

Current helper behavior:
- Accepts `X-Correlation-ID` only when it matches `[a-zA-Z0-9._:-]{1,128}`; otherwise generates UUID.
- Reuses request ID for response `X-Request-ID` and negotiated response `meta.requestId`.
- Applies `Cache-Control: no-store` and `X-Content-Type-Options: nosniff` to shared JSON responses.

Required target:
- Preserve inbound trusted trace context separately from caller-supplied correlation metadata.
- Propagate a single canonical correlation ID into the execution context, audit event, operation row, event envelope and provider invocation.
- Record parent/causation relationships for asynchronous work.
- Do not let correlation ID affect access decisions.

Source review previously identified a possible mismatch between execution-context correlation UUID and HTTP response request ID in the capability execution path. This must be resolved or explicitly documented before end-to-end trace conformance is claimed.

### 4.3 JSON response compatibility

Current shared standard:
- Success: `{ success: true, data: {}, meta: { requestId } }`.
- Error: `{ success: false, error: { code, message, details? }, meta: { requestId } }`.
- Clients opt in using `Accept: application/vnd.eper.v1+json`.
- Legacy response bodies remain default for compatibility on shared `sendJson()` routes.
- 204/205/304 responses are bodyless.
- Error code format is uppercase machine-readable; message is safe and bounded; details are bounded field/code pairs.

**Conformance is partial.** Shared helpers and a response conformance matrix exist, but direct response writers, specialized health/readiness probes, HTML and PDF responses require their own contract. A shared bridge does not prove every route migrated.

## 5. Authentication, authorization and tenant isolation

### Browser/customer APIs
- Use the durable OIDC browser session and server-side tenant/actor resolution.
- Validate active tenant-application assignment, actor-application assignment and required application role permission for each operation.
- Mutations require same-origin CSRF checks.
- Do not accept role claims from browser JSON as authority.
- Session/assignment failures deny access; no fallback to bearer identity maps in durable mode.

### Machine/service APIs
- Define service identity, issuer/audience, credential rotation, workload identity, scopes and revocation.
- Shared bearer token routes must be labelled as such; do not imply they are equivalent to tenant-aware OIDC/RBAC.
- API keys/tokens must be stored through approved secret management and never logged or returned.
- Service-to-service calls require audience restriction and explicit operation permission.

### Authorization contract
Every operation declares:
- Required permission and entitlement.
- Tenant and application scope.
- Resource ownership and sharing semantics.
- Actor/system identity requirements.
- Approval/dual-control requirements where applicable.
- Denial code and non-disclosure behavior.
- Audit event action and minimum evidence.

Authorization is checked before side effects and, for long-running operations, rechecked at critical transition boundaries.

## 6. Idempotency, concurrency and asynchronous operations

For every mutating API, specify:
- Idempotency key required/optional, syntax and retention.
- Key scope (tenant, application, actor, operation family).
- Canonical request fingerprint.
- Same key/same payload behavior.
- Same key/different payload behavior (409 conflict).
- Result replay behavior and status code.
- Concurrency/version control (ETag/If-Match or expectedVersion).
- Timeout and cancellation semantics.
- Durable operation ID and status endpoint, if asynchronous.

Provider operation source contract establishes:
- Persist SHA-256 request digest and opaque encrypted payload reference atomically with enqueue.
- Same idempotency key requires same digest and payload reference.
- Tenant/application-scoped payload resolution and digest verification before dispatch.
- Bounded worker lease and monotonically increasing fencing token.
- Stale workers cannot renew or record outcomes.
- Effective provider configuration and active binding are rechecked immediately before dispatch.
- Adapter receives credentials and plaintext only within the server-side boundary.
- Provider response bodies and exception text are discarded; stable safe error codes are retained.

A database fencing token cannot cancel a remote request already accepted by a provider. The external adapter must use the stable operation idempotency key where supported and reconcile ambiguous outcomes.

## 7. Event contract and interoperability

### 7.1 Existing generic envelope

The source interface contains:
- `eventId`
- `eventType`
- `eventVersion`
- `occurredAt`
- `producer`
- optional `tenantId`, `aggregateId`, `causationId`
- `correlationId`
- `payload`

This is a TypeScript interface, not evidence of a deployed event broker or schema registry.

### 7.2 Required event metadata

Target envelope adds/standardizes:
- Stable event ID and globally namespaced event type.
- Integer schema version and content type.
- Producer service and producer version.
- Tenant and application scope where applicable.
- Aggregate type/ID and aggregate sequence/version where ordering matters.
- Occurred-at and published-at timestamps.
- Correlation ID and causation/parent ID.
- Trace context where approved.
- Payload schema reference and compatibility classification.
- Data classification and retention policy reference where appropriate.

### 7.3 Delivery semantics

- At-least-once delivery must be assumed unless a transport proves otherwise.
- Consumers deduplicate by immutable event ID and record processing outcome transactionally with their state change where possible.
- Define ordering scope; do not promise global ordering.
- Poison events go to bounded dead-letter handling with operator reason and audited replay.
- Replay preserves original event identity and payload; replay action gets its own audit record.
- Schema changes are backward-compatible within a major version or require a controlled consumer migration.
- Consumers authenticate the producer and independently validate tenant/application authorization.

### 7.4 Current source boundary

Capability and workflow outbox implementations have their own event types and delivery guarantees. Registry eventContract labels are identifiers, not full payload schemas. The generic EventEnvelope does not establish broker, schema registry, universal publisher or all consumers. The source review previously found no concrete XX03 validation-outcome publisher and no standalone XX04 audit-material-event publisher. Those gaps remain visible until implemented and evidenced.

## 8. Provider and external integration contract

### 8.1 Provider-neutral invocation

The current `IntegrationPort<I,O>` contract accepts request, correlation ID, optional operation ID and optional AbortSignal. Its outcome can include success, value, retryability, definitive rejection, rejection code and external reference.

Target behavior:
- Explicit request/response schema and capability declaration.
- Explicit timeout/deadline and cancellation propagation.
- Stable operation idempotency key.
- Retryable vs permanent failure classification.
- Safe error code mapping and redaction.
- External reference and reconciliation status.
- Provider-specific rate limits, concurrency limits and circuit-breaker policy.
- Health/readiness and credential validity checks.

### 8.2 Storage-provider driver

The typed storage driver currently defines upload grant, lookup, renew, object verification, download grant, malware scan and optional internal byte-read operations. Capability declarations are validated against required methods. Malware scan capability does not imply internal object-read capability. Provider drivers receive tenant/application/connection context and credentials within the server-side adapter boundary.

### 8.3 Provider connection lifecycle

Current customer provider-connection API routes:
- `GET /customer/applications/{applicationId}/provider-connections`
- `POST .../{connectionId}/bind`
- `POST .../{connectionId}/validate`
- `POST .../{connectionId}/rotate`
- `POST .../{connectionId}/revoke`

They derive identity from durable OIDC sessions, enforce application-scoped permissions, use CSRF for mutations and return safe metadata only. Rotation/revocation use expectedVersion and fail closed for shared multi-application bindings unless tenant-wide authority exists.

**Critical boundary:** The current validation/credential lifecycle slice is synthetic-only and production-disabled. Synthetic validation does not prove live provider credentials, real network dispatch or production secret-manager integration.

### 8.4 Payment and other regulated/side-effect integrations

- Payment API/provider configuration currently keeps production enablement false; non-sandbox provider selection is planning-only in reviewed admin configuration.
- Payment requests must use trusted invoice/transaction amount sources and durable idempotency; webhook authenticity and provider reconciliation require provider-specific contracts.
- Do not activate real payment, messaging, AI, storage or scanner provider calls from documentation or configuration alone.
- Scanner is a deployment-dependent use case; do not treat it as a live production provider integration before POS deployment and approved activation.

## 9. Error, retry, timeout and circuit-breaker standards

Every integration contract must define:
- Stable error taxonomy: validation, authentication, authorization, conflict, rate limit, dependency unavailable, timeout, definitive provider rejection, ambiguous/unknown outcome and internal failure.
- Retry policy by operation class; exponential backoff with jitter and bounded attempts/elapsed time.
- No blind retry of non-idempotent side effects.
- Per-call deadline and cancellation; worker lease must exceed or coordinate with adapter deadline.
- Circuit-breaker threshold, open duration, half-open probe policy and reset.
- Bulkhead/concurrency limit per provider, tenant and capability.
- Rate-limit response and Retry-After semantics.
- Dead-letter criteria and audited manual replay.
- Reconciliation process for provider timeout where outcome may have succeeded remotely.

A generic universal timeout, circuit breaker, shared retry budget and provider concurrency bulkhead were not established in the source review; they remain design/implementation gaps.

## 10. Security, privacy and audit

- Validate content type, request size, schema and field allowlists before side effects.
- Apply authentication, CSRF (browser mutation), authorization and tenant/application isolation.
- Do not return secret references or credentials in API read models.
- Encrypt provider payloads and bind ciphertext to tenant/application/operation/capability/reference scope.
- Audit high-risk commands with actor, roles, permission, reason, request/correlation/operation references and outcome.
- Keep audit evidence free of plaintext payloads, credentials and provider response bodies.
- Avoid logging request bodies by default; redact schema-aware sensitive fields.
- Define replay protection and webhook signature verification for inbound providers.
- Define outbound callback signing, timestamp tolerance, replay cache and destination allowlist if webhooks are introduced.
- Contract tests must assert denied requests do not persist or dispatch.

## 11. Versioning and change management

- OpenAPI version and endpoint version are explicit; event schema version is independent from API version.
- Additive optional fields are preferred; consumers must tolerate unknown fields where safe.
- Breaking path, semantics, enum removal, required-field addition or response-shape change requires a new major version or controlled negotiated media type.
- Deprecation requires owner, consumer inventory, announced date, migration guide, telemetry and removal approval.
- Provider driver capability changes require adapter contract and compatibility tests.
- Persisted event schemas and encrypted payload envelope versions have independent compatibility/retirement plans.
- Release evidence ties generated contract artifacts and tests to the exact commit SHA.

## 12. Contract inventory and current maturity

| Contract family | Source evidence | Current maturity |
|---|---|---|
| Requirement Registry API | OpenAPI 3.1.0, GET list/detail, bearer token, pagination/filtering | Implemented read-only slice; shared-token boundary, not tenant RBAC |
| Shared JSON response | Helpers, v1 media negotiation, conformance matrix | Partial adoption; legacy remains default |
| Customer OIDC/session | Durable session, assignment and CSRF controls | Implemented components; route-by-route conformance required |
| Provider connection | Application-scoped routes and expectedVersion | Implemented synthetic-only lifecycle slice |
| Provider payload handoff | Encrypted payload reference, digest, lease/fencing and worker authorization contract | Design prerequisite and component implementation; real dispatch gate remains closed |
| Generic IntegrationPort | Typed invocation outcome and optional cancellation | Interface exists; does not prove production adapter availability |
| Event envelope | Typed event interface | Interface only; broker/schema registry/consumer estate not established |
| Storage provider driver | Typed methods/capabilities and validator | Contract implemented; production adapter activation separately gated |
| Payment API | Durable store, sandbox constraints and amount authority | Sandbox/technical slices; production payments disabled |
| Error/retry/circuit breaker | Shared response helpers and component-specific retry systems | Partial; universal policy and route conformance open |

## 13. Required API contract artifact per endpoint family

Each family must maintain:
1. OpenAPI 3.1 document with path, method, auth, request/response schemas, statuses, examples and security.
2. Identity and permission matrix.
3. Data ownership/tenant/application scope and transaction boundary.
4. Idempotency and concurrency contract.
5. Async operation status, retry, cancellation and reconciliation semantics.
6. Event schema, producer/consumer inventory and delivery guarantees where applicable.
7. Error catalogue and safe response mapping.
8. Rate limits, request/response size, timeout and pagination bounds.
9. Audit evidence requirements and redaction policy.
10. Contract test suite, environment requirements and exact run evidence.
11. Deprecation/versioning plan and consumer migration.
12. Owner, reviewer, approval date and implementation maturity.

## 14. Proposed acceptance scenarios — not executed

1. OpenAPI documents match actual method/path/auth/status behavior for each route.
2. Legacy clients retain current payloads while negotiated v1 clients receive standard envelopes.
3. Every JSON response has safe content type, no-store, nosniff and consistent request ID.
4. Invalid correlation IDs are replaced and never used for authorization.
5. Browser mutation without valid CSRF is rejected before persistence.
6. Tenant/application/actor/role fields in caller JSON cannot override trusted identity.
7. Revoked assignment or permission is denied on the next protected operation.
8. Same idempotency key and same fingerprint returns original outcome; changed payload/reference conflicts.
9. Concurrent expectedVersion updates produce one success and deterministic conflict.
10. 202/accepted operation exposes durable status and terminal outcome.
11. Worker cancellation, timeout and stale fencing token cannot record success.
12. Provider secret/payload never appears in API response, event, audit or logs.
13. Provider timeout/ambiguous outcome enters reconciliation rather than unsafe retry.
14. Event consumer deduplicates repeated event ID and preserves tenant/application isolation.
15. Event schema compatibility is tested for all registered producer/consumer pairs.
16. Missing event consumer or unsupported schema fails safely and is observable.
17. Dead-letter replay preserves original event identity and requires audited authority.
18. Storage driver cannot claim a capability without implementing the corresponding method.
19. Provider connection shared-binding rotation/revocation fails closed without tenant-wide authority.
20. Synthetic provider lifecycle remains impossible to mistake for real production connectivity.
21. Payment production routes remain disabled unless separately authorized and fully evidenced.
22. All route-family contract tests pass on one exact commit and CI run before conformance is marked PASS.

These are proposed acceptance criteria, not evidence of execution.

## 15. Open actions and decisions

| ID | Action | Owner | Priority | Status |
|---|---|---|---|---|
| API-01 | Publish endpoint-family OpenAPI inventory and conformance map | API owners | Critical | Open |
| API-02 | Reconcile execution correlation ID with HTTP request ID end-to-end | API + capability owners | High | Open |
| API-03 | Complete route-by-route v1 response migration and tests | API owners | High | Partial |
| API-04 | Define machine/service identity contract beyond shared bearer tokens | Security + Platform | Critical | Open |
| API-05 | Define common idempotency header/body and operation status contract | API + domain owners | High | Open |
| API-06 | Publish event schemas and producer/consumer catalogue | Event owners | Critical | Open |
| API-07 | Confirm broker, schema registry and consumer delivery architecture | Architecture authority | High | Not established |
| API-08 | Close missing XX03/XX04 event publishers or approve alternative mapping | Capability owners | High | Open |
| API-09 | Complete provider payload handoff and real-provider release gates | Integrations + Security | Critical | Not authorized |
| API-10 | Define shared timeout, retry budget, circuit breaker and bulkhead policy | Platform + Integrations | High | Open |
| API-11 | Define inbound webhook signature/replay and outbound callback contract | Integrations + Security | High | Open |
| API-12 | Complete contract test evidence on exact PR head and environment | QA + API owners | Critical | Not run in this documentation task |

## 16. Source inventory reviewed

- `eper/contracts/api/requirements-registry-v1.openapi.yaml`
- `eper/contracts/api/README.md`
- `eper/docs/api/api-response-standard.md`
- `eper/docs/API_RESPONSE_CONTRACT.md`
- `eper/docs/api/api-response-conformance-matrix.md`
- `eper/docs/PROVIDER_CONNECTION_API_CONTRACT.md`
- `eper/docs/PROVIDER_OPERATION_PAYLOAD_HANDOFF_CONTRACT.md`
- `eper/packages/api/api-response.ts` (actual path: `eper/apps/api/api-response.ts`)
- `eper/packages/events/index.ts`
- `eper/packages/integration/index.ts`
- `eper/packages/requirements/integration.ts`
- `eper/packages/integrations/provider-storage-driver-contract.ts`
- `eper/packages/integrations/provider-runtime-deployment-policy.ts`
- `eper/apps/api/server.ts`

## 17. Explicit non-actions and status

No API route, OpenAPI contract, event schema, provider adapter, webhook, credential, database schema or external integration was changed. No external provider was activated, no external message/payment was sent, and no deployment or cloud resource was created.

**Current decision:** API and integration contracts exist in several bounded slices; universal contract conformance and live external interoperability are NOT ESTABLISHED. Business UAT remains HOLD — NOT AUTHORIZED.
