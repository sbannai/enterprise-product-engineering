# F-001 — API and Integration Contract Design Review

**Review date:** 20-Dec-2026  
**Criterion:** L3-05 — API contracts and interoperability  
**Review type:** Authoring-level cross-artifact and source-inventory consistency review  
**Disposition:** READY FOR REVIEW — API / ARCHITECTURE / SECURITY / INTEGRATION OWNER REVIEW REQUIRED  
**Authority boundary:** This is not an API conformance test, independent architecture approval, external interoperability test, production readiness assessment or UAT authorization.

## 1. Sources inspected

- `API-CONTRACT-INTEGRATION-INTEROPERABILITY-DESIGN.md`
- `API-CONTRACT-ERROR-CATALOGUE.md`
- `WORKFLOW-ORCHESTRATION-RUNTIME-COMMANDS-AND-EVENT-CONTRACTS.md`
- `EVENT-CONTRACTS-INTEGRATION-DESIGN.md`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`

The source inventory in the API design identifies the OpenAPI registry contract, response helpers, provider connection/payload handoff contracts, typed event and integration interfaces, storage-provider driver contract, runtime deployment policy and API server. Findings below preserve the distinction between source presence, approved contract, route conformance, test execution and live integration.

## 2. Executive disposition

The current documentation supports a **layered contract architecture**, not a single universal API contract:

1. HTTP transport and content negotiation.
2. Authentication, trusted identity and authorization.
3. Domain request/response schema and validation.
4. Durable command, idempotency and operation status.
5. Event schema, publication, delivery and consumer processing.
6. Provider adapter, credential and external side-effect contract.
7. Audit, correlation and evidence contract.

Some concrete pieces exist, including an OpenAPI 3.1.0 read-only Requirement Registry API, shared response helpers, typed integration/event interfaces, selected provider APIs, PostgreSQL outbox implementations and workflow command design. They do not establish complete conformance across every route family or live external interoperability.

## 3. API route inventory and contract gaps

The source-mapped error catalogue lists these route families:

| Route | Purpose | Source-mapped gate | Review disposition |
|---|---|---|---|
| GET `/v1/requirements` | List/filter registry bindings | `EPER_REQUIREMENTS_API_ENABLED=true` and requirements bearer token | Source implementation documented; runtime and full OpenAPI conformance not established |
| GET `/v1/requirements/{requirementId}` | Read one registry binding | Same registry gate/token | Source implementation documented; runtime not verified |
| POST `/internal/requirements/{requirementId}/execute` | Local capability execution | Local capability feature flag and local bearer token | Local-only intent; not a public API contract |
| POST `/uat/requirements/{requirementId}/execute` | Controlled UAT execution | UAT feature gate, explicit public-endpoint acknowledgement, UAT bearer token and entitlement check | Source implementation documented; enablement and runtime behavior not authorized by this review |

The inspected catalogue does not establish a public F-001 execution-history/list/detail API, general capability health API or standard cancellation endpoint. These are design candidates, not existing routes. Do not publish SDK/client promises for them until an owner approves and an implementation exists.

### HTTP and response compatibility

- The registry API has an OpenAPI 3.1.0 document with a v1.0.0 contract marker.
- Shared response helpers support a versioned JSON envelope when the client explicitly opts in through the accepted media type.
- Legacy JSON shapes remain in use; the registry and execution routes are documented as using legacy `sendJson` response bodies rather than a mandatory common envelope.
- A response `apiVersion` field is not equivalent to URL versioning or an approved compatibility/deprecation policy.
- The request body reader is documented as accepting JSON objects and enforcing a 1 MiB body limit. Explicit `Content-Type` enforcement is not established in the inspected reader.
- Pagination is offset-based in the registry API; a continuation cursor and total-page contract are not established.

**Required:** publish per-route request/response schemas, error responses, content-type and media negotiation rules, pagination behavior, compatibility/deprecation policy and exact route owner. Do not assume the registry API's OpenAPI contract automatically covers capability execution or other endpoint families.

## 4. Identity, authorization and machine callers

The documented route inventory includes configured bearer-token boundaries. The wider identity design has durable customer OIDC sessions and tenant/application membership, but the API review explicitly identifies APIs that use shared-token boundaries rather than a complete tenant-aware identity model.

Required contract distinctions:
- Customer browser session identity.
- Machine/service identity for service-to-service calls and workers.
- Provider identity/credentials held by server-side adapters.
- Trusted tenant/application/actor context resolved server-side.
- Operation-specific permission, entitlement and approval decisions.

A caller-supplied tenant, actor, role or application field is never proof of authority. Correlation IDs are not authorization. Event tenant metadata is not proof that the producer is trusted or that a consumer may access the tenant's data.

**Open:** D-007 must identify route-by-route identity mode, trusted context resolution, authorization enforcement and service identity. D-006 remains the RBAC policy dependency. No blanket claim of tenant-aware authorization across all endpoints is supported.

## 5. Durable command and idempotency contract

The HTTP execution route catalogue documents a payload object but does not establish a client idempotency key, payload fingerprint, retention scope, replay/conflict behavior, operation status resource, timeout/deadline, cancellation or retry contract for those route handlers.

The separate workflow runtime command document proposes:
- a command envelope with command identity/type/version and idempotency key;
- durable acceptance distinct from completion;
- immutable event facts after committed transitions;
- at-least-once delivery and consumer deduplication;
- expected-version checks for mutable commands; and
- reconciliation before replay when an external outcome is uncertain.

These are proposed workflow contracts, not proof that the HTTP capability execution routes implement them.

**Required:** decide the API-to-command mapping, idempotency scope and key format, payload binding/fingerprint, retention, duplicate response, conflict behavior, durable acceptance receipt, operation-status query, deadline/cancellation behavior and late-completion semantics. Until implemented and tested, clients must not assume retrying a POST is safe.

## 6. Correlation, observability and errors

The error catalogue records that shared response helpers return `X-Request-Id` and may reuse a valid incoming `X-Correlation-Id`; otherwise the server generates an identifier. It separately notes that execution context generates its own UUID and that request and execution correlation are not yet proven to propagate as one trace context.

Required trace chain:
- inbound request and authenticated principal reference;
- tenant/application and authorization decision reference;
- command/operation ID and aggregate version;
- capability/provider operation reference;
- event ID, causation/correlation reference and delivery attempt;
- consumer receipt/deduplication reference;
- audit/evidence reference and terminal outcome.

The stable error model must define machine code, safe message, HTTP status, retryability, field-level validation details, correlation reference and whether a durable operation exists. SQL, stack traces, provider response bodies, credentials and tenant-private records must not leak. Legacy and versioned response modes need explicit compatibility tests.

## 7. Event contracts and interoperability

The event review identifies six registry event contract labels: material lifecycle, authorization audit, validation outcome, audit material event, exception lifecycle and report refresh. These labels are not complete schema definitions.

Source-observed implementation is uneven:
- XX01: governed authoritative-record create/update/delete events.
- XX02: authorization-policy creation event; authorization decision publication is not evidenced in the inspected store.
- XX03: no validation outcome event producer identified in the inspected capability implementation.
- XX04: audit evidence writes exist; a separate standalone audit-evidence outbox producer is not identified.
- XX05: exception created/transitioned events.
- XX06: report publication event; refresh-start/failure events are not established.

Selected capability mutation events are inserted transactionally with business state and audit evidence. Workflow outbox source has immutable event facts, separate mutable delivery state, lease/claim-generation fencing and at-least-once delivery behavior. This does not establish a deployed broker, approved transport, complete generic dispatcher/consumer estate or end-to-end delivery.

**Required:** approve event applicability for each pattern; define canonical event names, payload schemas, versions, owners, producer/consumer catalogue, ordering scope, delivery and deduplication guarantees, retention, schema compatibility/deprecation, privacy classification, replay authorization and dead-letter operations. D-008 is the architecture decision gate; D-011 records unresolved event applicability choices.

## 8. Provider and webhook boundary

Typed provider integration/storage contracts and provider payload handoff design exist. Synthetic adapters and interfaces are not live provider connectivity. Provider dispatch must remain behind authorization, provider binding, credential resolution, payload validation, idempotency and safe timeout/retry classification.

Inbound webhook signature/replay protection and outbound callback delivery/acknowledgement contracts remain open in the API design action list. No real provider, payment, webhook or external message was activated or sent during this review.

## 9. Required contract conformance profile

For each endpoint family, the API owner should produce an approved and testable record containing:

1. Route/method, owner, lifecycle state and exposure class.
2. OpenAPI/JSON Schema request, response and error definitions.
3. Authentication mode, trusted principal and tenant/application context.
4. Permission, entitlement and approval checks.
5. Validation, payload size, content type and pagination limits.
6. Idempotency, concurrency, version and durable-operation semantics for mutations.
7. Correlation, audit, trace and safe error behavior.
8. Timeout, cancellation, retry and rate-limit behavior.
9. Event/provider side effects and their transactional boundary.
10. Positive, negative, boundary, concurrency, failure and recovery tests.
11. Compatibility/deprecation and consumer migration plan.
12. Exact commit, test run, environment and evidence references.

A contract is not marked conformant because an OpenAPI file exists. Conformance requires approved scope, route/schema correspondence and passing exact-head contract tests. Runtime and external interoperability claims require their own environment-specific evidence.

## 10. Owner decisions and dependencies

| Decision | Register ID | Status | Required evidence |
|---|---|---|---|
| API authority and conformance | D-007 | PENDING | Approved route inventory, API owners, auth mode, schemas, version/deprecation policy and route conformance profile |
| Event transport/schema governance | D-008 | PENDING | Approved architecture decision, transport/broker choice, schema registry or equivalent, producer/consumer owners, ordering and delivery contract |
| Event applicability | D-011 | PENDING | Required/not-required disposition for authorization decisions, validation outcomes, standalone audit evidence and report refresh start/failure |
| Canonical RBAC and entitlement | D-006 | PENDING | Approved permission/entitlement boundary and route authorization mapping |
| Approval and SoD | D-004 | PENDING | Approved host policy and approval contract where commands have governed side effects |
| Capability data scope | D-009 | PENDING | Approved tenant/application scope for keys, RLS, API and UI |
| Recovery authority | D-014 | PENDING | Approved replay, reconciliation, compensation and external redispatch authority |

## 11. Review disposition and non-actions

**L3-05 remains READY FOR REVIEW.** The architecture is sufficiently described to support owner review, but route-by-route contract freeze, machine identity, common idempotency/operation status, correlation unification, error/media compatibility, event schemas/consumer ownership and provider/webhook contracts remain open.

This review changed documentation only. No route, schema, handler, event producer/consumer, broker, provider adapter, credential, database, migration, test, deployment or cloud resource was changed or run. No external call or side effect was performed. Business UAT remains **HOLD — NOT AUTHORIZED**.
