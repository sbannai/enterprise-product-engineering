# F-001 — API Contract and Error-Response Catalogue

**Status:** Source-mapped contract inventory; draft for API/security review  
**Source baseline:** `main`, `eper/apps/api/server.ts`, `eper/apps/api/api-response.ts`, `eper/packages/requirements/registry.ts`, `eper/packages/capability-router.ts`  
**Evidence class:** Read-only source inspection. No endpoint was called and no tests were run for this document.

## 1. Contract conventions and boundaries

- All routes below are implemented in the API server source. Their presence does not prove they are enabled, deployed or reachable in any environment.
- JSON request bodies are parsed as JSON objects, not arrays or primitives. The shared reader rejects bodies larger than 1 MiB with `REQUEST_BODY_TOO_LARGE`.
- Bearer authentication uses the `Authorization: Bearer <token>` header. The configured token must be at least 32 characters; comparison uses equal-length, timing-safe byte comparison.
- The API server supports a versioned JSON response envelope when the request's `Accept` header positively opts into the versioned JSON media type. Without that opt-in, these routes preserve legacy JSON body shapes. Confirm exact media-type negotiation in `acceptsVersionedJson` before publishing client SDK behavior.
- The shared response helpers set `Cache-Control: no-store`, `X-Content-Type-Options: nosniff` and `X-Request-Id`. A valid incoming `X-Correlation-Id` is reused as request ID; otherwise a server UUID is generated.
- Registry success bodies include `apiVersion: "1.0.0"`. This is a response field, not evidence of URL versioning or a complete compatibility/deprecation policy.
- The registry and execution routes currently use legacy `sendJson` responses, not a single mandatory envelope for all clients.

## 2. Endpoint inventory

| Method and path | Purpose | Gate | Auth | Evidence status |
|---|---|---|---|---|
| `GET /v1/requirements` | List/filter canonical requirement bindings | `EPER_REQUIREMENTS_API_ENABLED=true` | Requirements API bearer token | Implemented in source; runtime not verified |
| `GET /v1/requirements/{requirementId}` | Read one canonical binding | Same as list | Same token | Implemented in source; runtime not verified |
| `POST /internal/requirements/{requirementId}/execute` | Local capability execution | `EPER_LOCAL_CAPABILITY_API=true` | Local bearer token | Implemented in source; local-only intent; runtime not verified |
| `POST /uat/requirements/{requirementId}/execute` | Controlled UAT capability execution | `EPER_UAT_API_ENABLED=true` plus explicit public endpoint acknowledgement | UAT bearer token and mandatory entitlement check | Implemented in source; not enabled or approved by this document |

There is no source evidence in this review for a public F-001 execution-history/list/detail API, a general capability health endpoint, or a standard cancellation endpoint. These remain proposed contracts, not existing endpoints.

## 3. Requirement registry read API

### 3.1 List

**Request**

`GET /v1/requirements?q={text}&limit={n}&offset={n}&chapter={n}&capability={key}&pattern={XX01..XX06}&srs={id}`

All query parameters are optional.

| Parameter | Source validation / behavior |
|---|---|
| `q` | Defaults to empty; maximum 200 characters; trimmed and case-insensitive substring match across requirement ID, BRD, SRS, capability, service, pattern and data/API/event contract identifiers |
| `limit` | Defaults to 25; integer from 1 through 100 |
| `offset` | Defaults to 0; non-negative safe integer |
| `chapter` | Optional positive safe integer |
| `capability` | Exact capability key match |
| `pattern` | Optional exact match from XX01, XX02, XX03, XX04, XX05, XX06 |
| `srs` | Exact SRS identifier match |

Results are sorted by chapter then sequence. Pagination is offset-based. The source does not expose a next-page cursor or total-page count.

**Observed success body (legacy shape)**

```json
{
  "apiVersion": "1.0.0",
  "source": "requirement-registry",
  "total": 0,
  "limit": 25,
  "offset": 0,
  "requirements": []
}
```

The example shows the response shape, not a live result count.

### 3.2 Detail

**Request**

`GET /v1/requirements/{requirementId}`

The path segment is URL-decoded and matched exactly against `requirementBindings[].id`.

**Observed success body (legacy shape)**

```json
{
  "apiVersion": "1.0.0",
  "source": "requirement-registry",
  "requirement": {
    "id": "REQ-46301",
    "brd": "BRD-001-REQ-46301",
    "srs": "SRS-FR-2323",
    "chapter": 463,
    "sequence": 1,
    "pattern": "XX01",
    "capability": "authoritative-records",
    "service": "AuthoritativeRecordService",
    "dataContract": "DATA:authoritative-domain",
    "apiContract": "API:capability-resource",
    "eventContract": "EVENT:material-lifecycle"
  }
}
```

The binding shape is sourced from the TypeScript registry. Clients should treat new fields as additive only after a formal compatibility policy is approved.

## 4. Capability execution APIs

### 4.1 Shared request body

Both execution routes require a JSON object containing an own `payload` property:

```json
{
  "payload": {}
}
```

The payload is passed to the selected capability service as part of an execution input with trusted server-configured context. The exact payload schema is capability/requirement-specific and is not defined by the HTTP route itself. The router dispatches to the service indexed by the requirement's XX01–XX06 pattern.

No idempotency key, caller-selected tenant/principal, API contract version, timeout, cancellation token or retry count is accepted by these two route handlers in the inspected implementation. Do not add these to client requests until an explicit contract and implementation exist.

### 4.2 Local route

**Request:** `POST /internal/requirements/{requirementId}/execute`

Required environment configuration observed:
- `EPER_LOCAL_CAPABILITY_API=true`
- `EPER_LOCAL_CAPABILITY_TOKEN` with at least 32 characters
- `EPER_LOCAL_TENANT_ID`
- `EPER_LOCAL_PRINCIPAL_ID`

The tenant and principal are read from server configuration, not trusted from the request body. If `EPER_CAPABILITY_ENTITLEMENTS_REQUIRED=true`, the route additionally requires the module entitlement service, local application and role configuration, a requirement-to-module mapping and an allowed `capability.execute` decision. This conditional gate fails closed when its required configuration/service is absent.

### 4.3 Controlled UAT route

**Request:** `POST /uat/requirements/{requirementId}/execute`

Required configuration observed:
- `EPER_UAT_API_ENABLED=true`
- `EPER_UAT_API_TOKEN` with at least 32 characters
- `EPER_UAT_TENANT_ID` and `EPER_UAT_PRINCIPAL_ID`
- `EPER_UAT_PUBLIC_ENDPOINT_ACK=I_ACCEPT_PUBLIC_BEARER_UAT_RISK`
- `EPER_CAPABILITY_ENTITLEMENTS_REQUIRED=true`
- `EPER_UAT_APPLICATION_ID`, `EPER_UAT_ROLE_KEY`
- Valid `EPER_REQUIREMENT_MODULE_MAP_JSON` mapping the requirement ID to a non-empty module key
- Configured entitlement service

The entitlement check uses permission key `capability.execute`. Missing/disabled enforcement, missing configuration or entitlement-service failure returns a 503-class failure; a denied decision returns 403. This route's presence does not authorize UAT activation.

### 4.4 Execution success

**Observed success body (legacy shape)**

```json
{ "result": {} }
```

The result is the capability service's returned value; no stable common result schema is established by the router interface.

## 5. Error-response catalogue

### 5.1 Registry API errors

| HTTP | Error value | Condition |
|---:|---|---|
| 404 | `not_found` | Registry API feature disabled |
| 503 | `requirements_api_unconfigured` | Registry bearer token missing or shorter than 32 characters |
| 401 | `unauthorized` | Bearer token mismatch |
| 400 | `invalid_requirement_id_encoding` | Detail path segment cannot be URL-decoded |
| 404 | `requirement_not_found` | Decoded ID not in canonical registry |
| 400 | `invalid_query_parameters` | Invalid q length, limit, offset or chapter |
| 400 | `invalid_pattern` | Pattern not in XX01–XX06 |

### 5.2 Execution route errors

| HTTP | Error value | Condition |
|---:|---|---|
| 404 | `not_found` | Route feature disabled |
| 503 | `local_capability_api_unconfigured` | Local token/tenant/principal configuration incomplete |
| 503 | `uat_api_unconfigured` | UAT token, tenant, principal or explicit public endpoint acknowledgement missing |
| 401 | `unauthorized` | Bearer token mismatch |
| 400 | `invalid_requirement_id_encoding` | Requirement path segment cannot be decoded |
| 404 | `requirement_not_found` | Requirement ID is not in registry |
| 503 | `capability_entitlement_enforcement_required` | UAT route has not enabled mandatory entitlement enforcement |
| 503 | `capability_entitlement_enforcement_unconfigured` | Entitlement service, application, role or module mapping missing |
| 403 | `capability_entitlement_denied` | Entitlement decision denies execution; response also includes decision reason |
| 503 | `capability_entitlement_check_failed` | Entitlement service throws/fails |
| 400 | `payload_required` | Request object has no own payload property |
| 413 | `REQUEST_BODY_TOO_LARGE` | JSON body exceeds 1 MiB |
| 400 | `invalid_requirement_id_encoding`, `CAPABILITY_OPERATION_REQUIRED`, `*_UNSUPPORTED`, `JSON_OBJECT_REQUIRED`, or JSON parse error | Invalid route input / malformed JSON / unsupported operation |
| 403 | `TENANT_CONTEXT_MISMATCH` | Capability execution reports tenant context mismatch |
| 422 | `capability_execution_failed` | Other capability execution exception; internal message is not returned |

The status mapping above is from the route catch block. Some error values are passed through as legacy `error` strings; others are normalized to `capability_execution_failed`. Do not expose raw internal exception messages to end users.

### 5.3 Versioned error envelope

When the request opts into the versioned JSON response mode, the shared response helper emits:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Safe, user-facing message."
  },
  "meta": {
    "requestId": "server-or-client-correlation-id"
  }
}
```

Optional `error.details` is an array of up to 50 `{ "field": "...", "code": "..." }` entries. The helper truncates field names to 128 characters and safe messages to 500 characters. The current registry/execution routes call `sendJson`; with versioned response negotiation, legacy error strings are normalized into this envelope. Without negotiation, clients receive the legacy `{ "error": "..." }` style (and some errors include additional fields).

## 6. Request identity and correlation

- The shared API response helper resolves request ID from a valid `X-Correlation-Id` header matching `[a-zA-Z0-9._:-]{1,128}`; otherwise it creates a UUID.
- The response includes the resolved ID in `X-Request-Id`; versioned envelopes also include `meta.requestId`.
- The inspected local and UAT execution route handlers separately create `randomUUID()` for the capability execution context. This is not visibly the same value as the response helper's request ID.
- **Required correction:** pass one resolved request/correlation ID into execution context and response/audit/logging, preserving a clear distinction only if a separate trace ID is intentionally designed. Add exact-head tests proving the same ID is propagated end-to-end.

## 7. API maturity and contract gaps

| Concern | Current source evidence | Required decision / work |
|---|---|---|
| API versioning | Registry body says 1.0.0; versioned response negotiation exists | Define supported media type, compatibility rules, deprecation and breaking-change policy |
| Request schema | Execution route requires object with own payload; 1 MiB limit | Publish per-requirement payload schemas and validation/error details |
| Response schema | Registry binding shape is explicit; execution result is opaque | Define stable result envelope and per-capability response contracts |
| Pagination | Registry uses limit/offset, max 100 | Decide stable ordering under concurrent registry changes and whether cursor pagination is needed |
| Authentication | Configured bearer tokens; UAT explicit public-risk acknowledgement | Define token rotation, expiry, audience, secret storage and approved identity integration |
| Authorization | UAT module entitlement gate; local route conditional entitlement gate | Bind authenticated actor to durable role/permission checks; do not assume entitlement alone is complete authorization |
| Idempotency | Not accepted by these execution route handlers | Define idempotency key scope, retention, payload binding and replay semantics before enabling retries |
| Timeouts/cancellation | No route-level timeout/cancellation contract established here | Define deadline propagation, cancellation semantics and safe handling of late completion |
| Error model | Legacy errors plus negotiated standard envelope | Standardize error codes, retryability, field details and safe messages |
| Correlation | Response request ID and execution-context UUID generated separately | Propagate a single trace context end-to-end |
| Execution history | No customer-facing trace/history read API established by this review | Define query/detail/receipt APIs and access/redaction policy |
| Rate limits | No route-specific limit contract established in inspected handlers | Define limits and 429 behavior before public exposure |
| Content type | JSON parser is used; explicit content-type enforcement not established in inspected reader | Require and validate `Content-Type: application/json` |
| Method errors | Shared helper supports 405 responses; exact Allow contract is route-specific | Define route-wide method behavior and tests |

## 8. Acceptance scenarios (not executed)

1. Registry list returns stable chapter/sequence ordering and correct total/limit/offset.
2. Every supported query filter is exact and rejects invalid bounds/patterns.
3. Registry detail decodes the path safely and returns 404 for unknown IDs.
4. Disabled feature gates do not expose the registry or execution routes.
5. Missing/short configured bearer tokens fail closed; invalid tokens return 401.
6. Malformed JSON, non-object JSON and oversized bodies return documented 400/413 responses.
7. Missing payload returns 400; supported payload is validated by its capability contract.
8. Unknown requirement ID is rejected before service dispatch.
9. UAT entitlement missing/denied/unavailable states fail closed before dispatch.
10. Local entitlement enforcement, when enabled, cannot be bypassed.
11. Each XX01–XX06 binding dispatches only to its mapped service.
12. Request ID and execution correlation ID are propagated consistently after the proposed correction.
13. Legacy and versioned response modes both remain backward-compatible with their documented schemas.
14. Internal exception details and sensitive payloads are not leaked.
15. Retry/replay tests prove idempotency only after the idempotency contract is implemented.

## 9. Explicit non-actions and evidence gates

This increment changes documentation only. No endpoint was invoked; no tests, migrations, database changes, deployment or provider calls were made. No cloud resources were provisioned. The source-mapped route inventory is not a runtime health check or UAT approval. Business UAT remains **HOLD — NOT AUTHORIZED**.

F-001 remains open until the API contracts, authorization integration, correlation propagation, idempotency/retry semantics, test evidence and UI/UX review gates are closed.
