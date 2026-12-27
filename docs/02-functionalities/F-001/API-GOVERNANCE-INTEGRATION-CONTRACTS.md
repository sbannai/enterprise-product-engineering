# F-001 — API Governance and Integration Contracts

**Assessment date:** 18-Dec-2026  
**Assessment type:** Read-only source, contract-document and test-source review  
**Status:** Shared response contract and selected API-family contracts exist; universal API conformance is OPEN  
**Authority:** Documentation only. No API behavior, provider configuration, secrets, database, migration, deployment or external integration was changed.

## 1. Executive assessment

EPER has a documented and partially implemented JSON response standard:
- Opt-in versioned envelope using `Accept: application/vnd.eper.v1+json`.
- Legacy response bodies preserved by default.
- Stable machine-readable error codes and safe messages.
- Validated/generated correlation/request ID returned in both response metadata and `X-Request-ID`.
- `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, bounded error details and bodyless 204/205 behavior.
- Contract tests exist for response helpers and shared negotiation.

The standard explicitly says the shared bridge does not automatically cover handlers that bypass `sendJson()`. The conformance matrix records route families still needing dedicated verification. Therefore EPER does not have evidence of universal endpoint conformance.

A read-only OpenAPI 3.1 document exists for the requirements registry API, but it is a narrowly scoped read-only contract, not a complete OpenAPI description of the EPER platform. Chapter 463 contract packs are explicitly candidates/drafts and not approved contracts.

Idempotency exists for selected durable mutations (workflow start, ticket creation, customer asset metadata and application-data operations). It is not established as a universal API behavior. Rate limiting is described in the normative response standard as a target status behavior “where configured”; this review did not locate a common platform rate-limiting implementation. Provider webhook signature verification and durable event processing are explicitly deferred in the provider connection contract.

## 2. API versioning and compatibility

### Current source behavior

The shared JSON path supports content negotiation:
- Client opts in with `Accept: application/vnd.eper.v1+json`.
- Shared `sendJson()` routes return the standardized success/error envelope when negotiated.
- Unversioned clients retain the legacy success/error shape.
- Specialized response writers (HTML, health/build probes, PDF/binary receipts and handlers bypassing the shared writer) require separate contracts and tests.

The requirements registry has a separate `/v1/requirements` OpenAPI resource with `apiVersion: 1.0.0`, bearer authentication, bounded limit/offset and explicit response schemas. This endpoint's version path and schema are not evidence of a platform-wide `/api/v1` convention.

### Governance rules

1. New public JSON APIs MUST publish a versioned contract before implementation.
2. Breaking changes require a new major contract version or explicitly approved migration plan; do not silently change unversioned response bodies.
3. Additive changes must still be reviewed for generated clients, strict schema validators and event consumers.
4. Deprecation requires named consumers, migration guide, sunset date, telemetry/evidence of migration and rollback plan.
5. Record API owner, consumer owner, contract ID/version, requirement IDs, security classification, approval/change reference and compatibility impact.
6. Do not mark a family standardized until every route and every response writer in that family is mapped and tested.

## 3. Request and response contract

### Standard JSON success

```json
{
  "success": true,
  "data": {},
  "meta": { "requestId": "opaque-request-id" }
}
```

### Standard JSON error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid.",
    "details": [{ "field": "name", "code": "REQUIRED" }]
  },
  "meta": { "requestId": "opaque-request-id" }
}
```

Rules:
- HTTP status is authoritative; never return 2xx for a failed operation.
- Error codes are stable uppercase machine-readable identifiers; clients must not branch on message text.
- Never disclose stack traces, SQL, internal paths, credentials, secrets, tokens or tenant-private data.
- Error message maximum 500 characters; field details maximum 50 entries; field names maximum 128 characters.
- Correlation ID accepts 1–128 safe ASCII characters; otherwise the server generates a UUID. Header and body metadata must match.
- 204/205/304 responses are bodyless.
- JSON responses use explicit content type, no-store cache policy and nosniff header.
- Validation errors should use bounded, safe field/code pairs; do not echo arbitrary request bodies.

### Status semantics

| Status | Meaning | Governance |
|---|---|---|
| 200 | Successful read/update | Include contract-defined payload |
| 201 | Resource created | Include stable resource reference |
| 202 | Accepted for asynchronous processing | Return operation/resource ID and status lookup contract |
| 204 | Successful no-content operation | No body |
| 400 | Malformed request / invalid syntax | Stable client-safe code |
| 401 | Missing/invalid authentication | Do not disclose credential details |
| 403 | Authenticated but not authorized | Consistent non-disclosing response |
| 404 | Resource absent or intentionally concealed | Avoid cross-tenant existence leaks |
| 409 | State, version or idempotency conflict | Return current safe version/state where contract allows |
| 413 | Request body too large | Enforce bounded body size before parsing |
| 415 | Unsupported media type | State accepted media types |
| 422 | Syntactically valid but semantically invalid | Structured field errors |
| 429 | Rate limit exceeded | Include retry guidance only when reliable |
| 500 | Unexpected internal error | Generic safe response and request ID |
| 503 | Required dependency/configuration unavailable | Distinguish transient dependency from permanent invalid input |

## 4. Authentication and authorization contract

Every protected operation must:
- Resolve identity through a trusted server-side authentication boundary.
- Derive tenant, actor, application and roles from authoritative session/assignment stores, never caller-supplied identity headers or request JSON.
- Check the specific permission for the resource and operation.
- Apply tenant/application scope to both reads and writes.
- Fail closed on missing/invalid identity, authorization-store failure, unknown permission or ambiguous ownership.
- Apply CSRF protection to unsafe cookie-authenticated browser requests.
- Recheck authorization at asynchronous side-effect boundaries, not only at initial request admission.
- Return consistent safe denial semantics and record correlated audit evidence.

For each operation, contract metadata should identify authentication scheme, required permission, tenant/application scope, resource ownership rules, CSRF requirement, audit action, approval requirements and expected denial behavior.

## 5. Idempotency, concurrency and retry behavior

Idempotency is a per-operation contract, not an assumption that all POST/PUT/PATCH calls are safe to retry.

Source evidence includes:
- Workflow start: tenant/application-scoped unique idempotency key plus request fingerprint.
- Ticket creation: tenant/application/creator/key uniqueness; legacy requests without a key remain supported.
- Customer asset metadata creation: concurrent identical retries return the same durable asset; changed payload under the same operation identity conflicts.
- Application-data create/update/delete: canonical request fingerprints and key validation for supported operations.
- Provider connection rotation/revocation: optimistic `expectedVersion` checks and transactional audit; stale versions conflict.

Required contract for each retryable mutation:
- Header or operation field name, format, maximum length and required/optional status.
- Key scope (tenant, application, actor, resource and operation).
- Retention/expiry and uniqueness semantics.
- Canonical request fingerprint rules and included/excluded fields.
- Same key + same intent returns the original result without repeating side effects.
- Same key + different intent returns 409 and does not mutate.
- Concurrent duplicate requests have one committed effect and deterministic replay result.
- Persistence record, business mutation and audit/outbox record commit atomically where required.
- Explicit behavior after timeout when the server may have committed but the response was lost.

Concurrency control is separate from idempotency. Use expected-version/ETag/If-Match for stale-resource protection where applicable. A retry key must not silently override a stale version.

## 6. Pagination, filtering and resource bounds

The requirements registry contract demonstrates bounded offset pagination (`limit` 1–100, default 25; non-negative offset) and bounded search query length. Other API families need their own reviewed limits.

Every list/query contract must define:
- Maximum page size and default.
- Offset vs cursor strategy; stable sort and tie-breaker.
- Filter allowlist, type, length and cardinality limits.
- Maximum date range and export size.
- Tenant/application enforcement before pagination/counting.
- Whether total count is exact, approximate or omitted.
- Timeout and cancellation behavior.
- Response-size and nested-object bounds.

For large or mutable datasets, prefer cursor pagination with opaque, scope-bound cursors and deterministic ordering. Do not treat an offset contract as proof of cursor support.

## 7. Rate limiting, quotas and abuse controls

The normative response standard defines 429/RATE_LIMITED semantics, but the reviewed source inventory did not establish a shared API rate limiter or global quota enforcement implementation. Mark this as an implementation/evidence gap, not as complete.

Required design:
- Limits by authenticated principal, tenant, application, route class and sensitive operation as appropriate.
- Separate burst and sustained windows; bounded concurrent requests and payload sizes.
- Higher-risk limits for login, password/credential operations, file uploads, provider validation, exports and expensive reports.
- Trusted proxy/client-IP configuration; do not trust arbitrary forwarded headers.
- Atomic/distributed counter behavior across application replicas.
- Consistent 429 body and carefully defined Retry-After behavior.
- Monitoring for rejected requests, abuse patterns and limit saturation.
- Explicit exemption list for health probes and internal service calls, with authentication and audit where appropriate.
- Documented override/exception approval and expiry.

Do not invent numerical quotas until workload assumptions, capacity evidence and abuse-risk review are approved.

## 8. Webhooks and asynchronous event contracts

The provider connection API contract explicitly lists provider webhook signature verification, durable event processing and outbox dispatch as deferred. No claim of a production webhook ingress contract is made here.

Before enabling a webhook:
- Authenticate sender using provider-approved signature verification (or mutually authenticated transport where supported).
- Verify signature over the exact raw request bytes, key ID, timestamp and algorithm; reject stale timestamps and unknown keys.
- Use constant-time signature comparison and a documented key-rotation process.
- Persist a unique provider event/delivery ID and payload hash before acknowledging.
- Enforce replay/deduplication and tenant/provider/connection binding.
- Acknowledge only after durable acceptance; process asynchronously.
- Define retryable vs terminal outcomes, ordering assumptions, bounded retry/backoff, dead-letter, operator replay and poison-message handling.
- Never trust tenant/application IDs from the webhook body without resolving the registered provider connection.
- Redact secrets and sensitive payload fields from logs and audit records.
- Publish schema version and compatibility policy for internal events.

Internal event contracts must define event ID/type/version, producer, tenant/resource scope, occurred time, correlation/causation, schema reference, transactional outbox semantics, at-least-once delivery, idempotent consumers, ordering, retry/DLQ and controlled replay. Chapter 463 contract candidates remain draft/not approved; requirement-level event names and payloads must come from controlled approved sources.

## 9. Provider integration boundary

The provider connection API contract documents customer-scoped list/bind/validate/rotate/revoke operations. The server derives trusted identity, checks tenant and actor membership and provider permissions, requires CSRF for browser mutations, returns safe metadata only and uses expected-version concurrency for rotation/revocation.

Critical limitation: the current lifecycle adapter is synthetic-only. It accepts synthetic references, is guarded by explicit non-production configuration and is disabled in production. No real provider network call, real credential ingestion or production secret-manager write is implemented by that slice. Shared-connection tenant-wide administration and provider webhooks are deferred.

Provider adapter contracts must define capabilities, timeout/cancellation, retry classification, idempotency, safe error mapping, credential-reference semantics, secret redaction, tenant/application context and compatibility. Capability mismatch or missing methods must fail closed.

## 10. OpenAPI and contract registry

The checked-in OpenAPI 3.1 artifact currently documents a read-only requirements registry API with bearer authentication, two GET operations and bounded pagination/filter schemas. It is not the complete EPER API definition.

Required platform contract registry:
- One canonical OpenAPI 3.1 document per API family or a controlled aggregate.
- Stable operation IDs, paths, methods, tags and requirement traceability.
- Reusable security schemes, parameters, error schemas and pagination definitions.
- Request/response schemas with bounds, enums, examples and data classification.
- Idempotency/concurrency headers and semantics.
- Webhook/event schemas versioned independently.
- Generated-client compatibility checks and schema linting in CI.
- Contract owner, approver, version, change ID and lifecycle state.
- Explicit marking of draft/candidate/approved/deprecated; no draft promoted by presence alone.

The Chapter 463 DATA/API/EVENT artifacts reviewed are candidate/draft documents and explicitly not approved. Exact requirement-level schema/operation/event mappings remain a controlled governance task.

## 11. Contract test and evidence requirements

Each route family needs:
1. Versioned and legacy success behavior, where legacy compatibility applies.
2. Error code/status/body/header contract.
3. Authentication missing/invalid and authorization denied.
4. Cross-tenant and cross-application isolation.
5. Schema validation, unknown fields/enum, malformed JSON, media type and body-size boundaries.
6. Idempotent replay, changed-payload conflict, concurrent duplicate and timeout-after-commit behavior.
7. Stale version/ETag conflict and no-side-effect assertion.
8. Dependency timeout/unavailable and safe retry classification.
9. Pagination, filters, ordering and response-size bounds.
10. Rate-limit and quota behavior when implemented.
11. Webhook signature/replay/deduplication behavior when implemented.
12. Audit/outbox persistence and no secret leakage.
13. Consumer compatibility and generated-client/schema validation.

Record exact commit SHA, CI workflow/run, environment, database migration state, test command, result, skipped tests and artifact/evidence reference. A test file existing is not a test pass; a skipped test is not a pass; a mock contract test is not proof of production provider interoperability.

## 12. UI/UX requirements for API governance

Provide an API catalogue with family/version/status/owner/consumer and requirement traceability; endpoint detail with method/path, schema, auth/permission, scope, idempotency and error contract; compatibility/deprecation dashboard; webhook subscriptions and delivery/replay history (only after secure webhook capability exists); provider connection state and safe diagnostics; API key/credential references without secret display; rate-limit/usage metrics when implemented; contract test and release evidence.

Desktop: searchable catalogue, endpoint detail and compatibility side panel. Tablet: grouped endpoint cards and compact schema preview. Mobile: read-only endpoint/health/status cards with safe copyable examples and no secret display.

Include draft/approved/deprecated badges only when backed by governed state, auth denied, validation error, version conflict, rate limited, provider unavailable, webhook signature failure, duplicate delivery, retry pending, dead letter, replay requested, schema mismatch and compatibility warning states.

Editable design source, role-based journeys, desktop/tablet/mobile variants, detailed interaction states and SVG/PDF/high-resolution PNG exports remain required; this specification is not a completed UI/UX design package.

## 13. Evidence gaps and acceptance gates

| Gate | Required evidence | Current assessment |
|---|---|---|
| API-01 | Complete route/response-writer inventory | Shared bridge partial; direct writers remain |
| API-02 | Approved versioning and deprecation policy | Target conventions documented; platform-wide approval/consumer map open |
| API-03 | Complete OpenAPI per API family | Only narrow requirements-registry OpenAPI located |
| API-04 | Route-family response conformance | Matrix exists; families remain open |
| API-05 | Trusted auth/permission/scope for every operation | Identity foundations exist; complete route map unverified |
| API-06 | Universal request schema/body/media limits | Per-route verification required |
| API-07 | Idempotency coverage and replay guarantees | Selected operations only |
| API-08 | ETag/If-Match/expected-version coverage | Selected operations; universal policy open |
| API-09 | Shared rate limiter/quota enforcement | Not evidenced in reviewed source |
| API-10 | Webhook signature, replay and durable intake | Explicitly deferred for provider connection slice |
| API-11 | Event schema registry and compatibility | Candidate/draft artifacts; approval/mapping open |
| API-12 | Real provider adapters and secret-manager lifecycle | Synthetic-only slice; production integration not implemented |
| API-13 | Contract tests executed on exact release head | Not run in this increment |
| API-14 | Consumer compatibility and deprecation evidence | Not evidenced |
| API-15 | Responsive API governance UI design assets | Conceptual requirements only |

## 14. Explicit non-actions

Documentation-only increment. No API code, schemas, contracts or tests were changed. No rate limiter, webhook, provider adapter, secret manager, credentials, database, migration, CI run, load test, deployment or UAT was executed. No cloud resources were provisioned.
