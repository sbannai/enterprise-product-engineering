# External-system integration, event-driven orchestration and provider action contracts

**Functionality:** F-001 — Workflow Orchestration, Business Process Lifecycle, Approvals, SLA Management and Exception Handling  
**Status:** Proposed integration design contract — owner ratification and implementation evidence pending  
**Date:** 18-Dec-2026

## 1. Purpose and integration boundaries

This supplement defines the contracts by which workflow instances consume external events and invoke external systems: HTTP APIs, webhooks, message brokers, enterprise applications, payment or identity providers, document systems and other business services.

Integration is an explicit, versioned workflow capability. External systems are untrusted boundaries even when operated by a trusted partner. A provider response is not authoritative merely because it is syntactically valid. Every integration operation is scoped, authenticated, authorized, validated, correlated, idempotent where possible and auditable.

Core invariants:
1. Inbound events are authenticated, schema-validated, scope-validated and deduplicated before they can affect workflow state.
2. Outbound actions are explicit workflow nodes with version-pinned connector contracts and action-time authorization.
3. A timeout or lost response is an **unknown outcome**, not proof of failure. Reconcile before retry when duplicate side effects are possible.
4. Delivery is at-least-once unless a specific end-to-end exactly-once guarantee is proven; idempotency and deduplication provide safe logical effects.
5. External systems cannot choose tenant/application scope, actor identity, workflow target or authorization by supplying headers or payload fields.
6. Secrets are referenced through approved secret management, never embedded in definitions, logs, events or exported evidence.
7. Provider callbacks and asynchronous completion events are correlated to a pending operation and verified before state transition.
8. Integration failure is isolated and bounded; it must not cause uncontrolled retries, unbounded queue growth or cross-tenant impact.

## 2. Integration inventory and ownership

Every connector/provider integration has a registered identity, owner, risk classification, environment, supported operations, scope model, authentication profile, contract version, data classification, rate/timeout budgets, retry/reconciliation policy, idempotency capability, webhook profile, availability expectations and retirement policy.

Each operation is separately catalogued:
- operation ID and immutable contract version;
- purpose and business owner;
- input/output schemas and data classification;
- allowed workflow node types and authorized scopes;
- endpoint/provider identity resolved from trusted configuration;
- authentication and credential reference;
- timeout, concurrency and rate limits;
- idempotency key semantics and provider retention window;
- response/error mapping;
- callback correlation and signature profile;
- reconciliation query and operator recovery path;
- audit and evidence requirements.

Connector contracts are versioned and immutable once published. Workflow definitions pin the connector operation version, schema, mapping and relevant security policy. Updating a connector does not silently change active workflows.

## 3. Inbound event and webhook contract

An inbound event envelope contains:
- event ID and event type;
- producer identity and contract/schema version;
- producer occurrence time and receiver ingestion time;
- producer sequence/version where available;
- authenticated delivery context;
- correlation and causation IDs;
- signed payload digest or equivalent integrity metadata;
- payload and declared classification;
- optional provider operation/reference ID.

The receiving service derives trusted tenant/application scope from a registered producer binding, endpoint registration or authenticated service membership. Payload-supplied tenant IDs, application IDs, user IDs, role names and workflow IDs are treated as untrusted claims and must be independently resolved against an authorized correlation record.

Ingress pipeline:
1. Enforce TLS and approved endpoint/method/content-size limits.
2. Authenticate producer and verify webhook signature over the exact raw body and required timestamp/nonce fields.
3. Enforce replay window, nonce/delivery ID policy and clock-skew tolerance.
4. Resolve producer registration, environment, tenant/application scope and permitted event types.
5. Validate schema, content type, required fields, classification and size/depth limits.
6. Verify event-to-operation correlation and allowed lifecycle transition.
7. Deduplicate using stable producer/event identity and payload digest rules.
8. Persist durable inbox receipt before acknowledging acceptance.
9. Dispatch accepted event through the workflow command/event contract with idempotency and expected-version safeguards.
10. Record rejection, duplicate, accepted, quarantined and processing outcomes without leaking protected data.

A successful HTTP acknowledgement means the event was durably accepted by the ingress boundary; it does not mean the workflow completed. Response codes and retry guidance must be documented per provider. Invalid signatures, scope mismatch, schema failure, expired replay window and unauthorized event types are rejected or quarantined under explicit policy; they never mutate workflow state.

## 4. Outbound action contract

An outbound connector action is represented as a typed workflow operation, not arbitrary code or a user-controlled URL. It declares:
- connector and operation version;
- approved destination/service identity;
- input mapping and schema;
- output schema and allowed response fields;
- authentication profile/secret reference;
- scope and data classification;
- timeout, concurrency, rate and payload limits;
- idempotency policy and key derivation;
- retryable/non-retryable/unknown outcome classes;
- reconciliation operation and callback correlation;
- compensation capability, if any;
- audit and redaction policy.

Destination resolution must use allowlisted provider identities and environment-specific trusted configuration. Block arbitrary URL schemes, redirects to unapproved hosts, private/link-local metadata endpoints, DNS rebinding, untrusted proxy settings and caller-controlled host headers. Enforce egress policy, TLS certificate validation, request size and response size limits. No connector may access a broader network or secret scope than its explicit grant.

Input mappings use the F-001 typed expression/data contract. Only allowlisted data fields flow to the provider. Outputs are validated against the pinned schema and mapped into a restricted result object; unrecognized fields are not automatically persisted. Provider error text is untrusted and must be sanitized before display/logging.

## 5. Authentication, authorization and credential lifecycle

Supported authentication profiles must be explicitly approved, such as mTLS, OAuth client credentials, signed request/webhook, workload identity or provider-specific scoped tokens. The profile defines issuer/audience, scopes, token lifetime, rotation, revocation and clock tolerance.

Credentials are stored outside workflow definitions and runtime payloads. Definitions reference a logical secret binding whose resolution is constrained by tenant/application and connector policy. Secret access is service-identity-bound, least-privilege, audited and environment-specific. Secret values must never enter traces, metrics, logs, error messages, test fixtures or exports.

Authorization is evaluated before dispatch and rechecked for sensitive asynchronous continuations where policy requires. Workflow actor approval does not automatically authorize a connector to disclose every process field. Delegation and service identities cannot expand the human or workflow's permitted data scope. Credential rotation must support overlap and expiry without silently changing connector identity or granting broader scopes.

## 6. Idempotency, delivery and duplicate handling

For outbound operations, derive a stable idempotency key from immutable workflow instance identity, node/operation identity, logical attempt group and operation version. Bind the key to a canonical request payload digest and provider account/scope. Reusing the same key with a different payload is an integrity conflict, not a new attempt.

Persist an operation ledger with states such as CREATED, DISPATCHING, ACCEPTED, SUCCEEDED, REJECTED, RETRYABLE_FAILURE, UNKNOWN_OUTCOME, RECONCILIATION_REQUIRED, RECONCILED and CLOSED. The ledger records provider reference, attempt, request digest, response digest, dispatch/receipt times and causation links.

The orchestration outbox ensures the command to dispatch is durable with the workflow transition. The connector worker may deliver more than once. The provider's idempotency support and retention window must be documented; if absent or expired, use reconciliation or manual review before another side-effecting request. Local deduplication alone cannot guarantee exactly-once external effects.

For inbound events, the inbox records producer/event identity and payload digest. Same event ID and same digest is a duplicate acknowledgement; same event ID with a different digest is a security/integrity conflict and must be quarantined. Distinct event IDs describing the same business operation may require a domain-level uniqueness key.

## 7. Timeouts, retries and unknown outcomes

Classify outcomes:
- **DEFINITE_SUCCESS:** authenticated/validated provider result proves the operation completed.
- **DEFINITE_REJECTION:** provider contract proves no side effect occurred.
- **RETRYABLE_NO_EFFECT:** transport/provider evidence proves request was not applied.
- **UNKNOWN_OUTCOME:** timeout, connection reset, malformed/lost response or ambiguous provider status where side effect may have occurred.
- **PERMANENT_FAILURE:** invalid request, revoked authorization, unsupported contract or terminal provider rejection.

Only retryable-no-effect and explicitly idempotent operations may enter automatic bounded retry policy. Unknown outcome transitions to reconciliation. A timeout must never be mapped to definite failure solely for convenience.

Retry policy defines max attempts, total elapsed budget, exponential backoff with jitter, retryable status/error taxonomy, provider rate limits, circuit-breaker behavior and dead-letter/quarantine threshold. Retries are bounded and observable. Respect provider Retry-After only within approved limits. Avoid synchronized retry storms and per-tenant starvation.

## 8. Reconciliation and provider callbacks

Reconciliation queries provider state using a trusted operation reference and authenticated channel. It records evidence for completed, rejected, pending, not-found-within-contract-window or still-unknown outcomes. "Not found" is definitive only where provider consistency and lookup semantics establish that conclusion.

Callback/webhook processing verifies signature, producer, operation reference, tenant/application binding, expected state and event sequence. Callbacks are idempotent and may arrive out of order. A callback cannot overwrite a terminal result with an older state. Conflicting terminal outcomes are quarantined for investigation.

Reconciliation must have a bounded schedule, escalation age, owner, provider query budget and manual-resolution path. It must not blindly repeat the original side effect. Where a provider offers no reliable status query or idempotency guarantee, the operation requires an explicit risk decision and may require human review before retry.

## 9. Rate limits, isolation and resilience

Enforce limits at platform, tenant, application, connector and provider-account levels where applicable. Fair scheduling and bulkheads prevent a noisy tenant or failing provider from starving unrelated workloads. Circuit breakers isolate repeated provider failures and recover with controlled probes. Queue age, concurrency, throttling, breaker state and per-scope saturation are observable.

A connector outage must not consume unbounded memory or block unrelated workflow classes. Durable queues need retention, backpressure and quarantine policies. When limits are exceeded, reject/defer with explicit retry guidance rather than silently drop events. Tenant/application isolation extends to connector credentials, queues, operation ledgers, callbacks, caches and logs.

## 10. Data minimization, privacy and compliance

Each connector operation has an approved data-flow manifest: source fields, purpose, destination, classification, retention, residency constraints where applicable, redaction and deletion/hold handling. Minimize fields and mask identifiers. Do not forward full process objects by default.

Provider responses are untrusted input and must be validated, bounded and sanitized. Do not place raw payloads, secrets, payment credentials, personal data or unrestricted provider error strings into logs/metrics/traces. Evidence should retain hashes, safe references and approved minimal fields. Data subject erasure, legal hold and retention obligations must be coordinated with authoritative records and external provider obligations; this design does not determine legal compliance.

## 11. Versioning, sandboxing and connector lifecycle

Connector operation versions are immutable. Lifecycle includes DRAFT, VALIDATED, REVIEW, APPROVED, PUBLISHED, DEPRECATED and RETIRED. Publishing requires security, data-owner and integration-owner review according to risk. Active workflow versions pin operation contracts; connector upgrades require an explicit compatibility assessment and workflow version/migration process.

Sandbox/test environments use isolated credentials, endpoints, data and callback registrations. Production secrets must never be copied into local fixtures. Test callbacks cannot resolve to production workflow instances. Connector retirement blocks new adoption and preserves safe continuation/reconciliation for existing operations until drained or formally migrated.

## 12. Audit and evidence

Record connector registration/change, credential binding/rotation metadata (never secret values), inbound receipt/verification/rejection, dedupe conflict, outbound dispatch, provider response, retry, circuit-breaker transition, callback, reconciliation, quarantine, manual resolution and retirement.

Evidence links operation ledger, workflow instance/node, pinned connector version, request/response digests, provider reference, actor/service identity, tenant/application scope, policy decision, correlation/causation IDs, timestamps and reconciliation decision. Preserve payload privacy and integrity. An HTTP 2xx response, message broker publish or local queue insertion is not proof of downstream business completion.

## 13. UX and operator experience

Integration catalogue shows provider owner, operation versions, scope, environments, authentication profile, data-flow classification, rate/timeout policy, idempotency and reconciliation capability. Workflow designer selects approved connector operations and maps only schema-allowed fields.

Operation detail shows durable state, request/response digest, provider reference, attempt history, delivery status, callback history, reconciliation status, next permitted action and evidence. Distinguish accepted, delivered, provider-completed, callback-confirmed and reconciled. Operators can inspect, reconcile, quarantine or request authorized replay; no generic "retry anyway" button for unknown outcomes.

Webhook administration shows endpoint identity, producer registration, signature key version, replay protection, schema version, delivery attempts, last receipt and safe test mode. Secret values are never displayed. All screens must support responsive desktop/tablet/mobile layouts and accessible error/status cues.

## 14. Owner decisions and implementation blockers

Pending decisions: supported provider protocol/authentication profiles; connector ownership and review roles; approved endpoint/egress policy; provider idempotency capabilities and retention windows; reconciliation query guarantees; callback signing and replay window; retry/rate/timeout budgets; circuit-breaker thresholds; data-flow and retention approvals; sandbox isolation; operational on-call and manual resolution authority; and connector retirement windows.

No provider integration, endpoint, credential, webhook, network rule, queue, worker, schema, API or runtime action is configured or authorized by this design. Existing repository implementations must be separately inspected and tested before any implementation claim.

## 15. Proposed acceptance scenarios

These are design acceptance criteria, not executed tests.

| ID | Scenario | Expected outcome |
|---|---|---|
| INT-001 | Webhook signature is invalid | Reject; no workflow mutation |
| INT-002 | Webhook timestamp/nonce is outside replay policy | Reject or quarantine; no mutation |
| INT-003 | Same event ID and same digest is delivered twice | Idempotent duplicate acknowledgement |
| INT-004 | Same event ID arrives with a different digest | Integrity conflict; quarantine |
| INT-005 | Payload claims another tenant/application | Trusted registered scope prevails; mismatch rejected |
| INT-006 | Producer sends unregistered event type | Reject and audit |
| INT-007 | Inbound event schema version is unsupported | Reject/quarantine; no state transition |
| INT-008 | Ingress acknowledges before durable inbox receipt | Prohibited; acknowledgement follows durable acceptance |
| INT-009 | Event is durably accepted but downstream workflow is pending | Response/report distinguishes accepted from processed |
| INT-010 | Callback arrives before outbound operation correlation is committed | Safely defer/reconcile; no orphan transition |
| INT-011 | Callback is duplicated | Idempotent processing |
| INT-012 | Older callback arrives after terminal provider result | Ignore/quarantine stale event; preserve terminal state |
| INT-013 | Callback refers to another application's operation | Reject without cross-scope disclosure |
| INT-014 | Connector destination is arbitrary/unapproved URL | Block before network dispatch |
| INT-015 | Redirect resolves to private or unapproved host | Block egress |
| INT-016 | Provider TLS certificate validation fails | Fail closed; no credential disclosure |
| INT-017 | Connector input mapping includes disallowed field | Validation rejects mapping |
| INT-018 | Provider returns oversized or schema-invalid response | Bound, reject/quarantine and audit |
| INT-019 | Secret value appears in workflow definition or log | Reject/redact; no secret exposure |
| INT-020 | Same outbound idempotency key is reused with changed payload | Integrity conflict |
| INT-021 | Provider times out after request may have been applied | UNKNOWN_OUTCOME; reconciliation before retry |
| INT-022 | Transport evidence proves request never left trusted boundary | Bounded retry under policy |
| INT-023 | Provider rejects request definitively with no side effect | Record definite rejection; no blind retry |
| INT-024 | Provider idempotency retention window has expired | Reconcile/manual review before side-effecting retry |
| INT-025 | Provider returns Retry-After beyond approved limit | Apply bounded policy; no unbounded delay |
| INT-026 | Provider rate limit is reached for one tenant | Fair throttling; unrelated tenants remain isolated |
| INT-027 | One provider is failing repeatedly | Circuit breaker isolates provider; controlled recovery probes |
| INT-028 | Callback signature key rotates during overlap | Valid approved key versions accepted; revoked keys rejected |
| INT-029 | Reconciliation returns pending | Keep unresolved state and schedule bounded next check |
| INT-030 | Provider lookup returns ambiguous not-found | Remain UNKNOWN; no assumption of no side effect |
| INT-031 | Two conflicting terminal provider outcomes arrive | Quarantine and require investigation |
| INT-032 | Connector operation version is upgraded | Existing workflow pins remain unchanged |
| INT-033 | Production credential is referenced in local test fixture | Policy/secret scanning rejects exposure |
| INT-034 | Connector is retired with unresolved operations | New adoption blocked; safe reconciliation/continuation retained |
| INT-035 | Integration evidence report omits failed or quarantined deliveries | Report incomplete; cannot claim full success |

## 16. Traceability and status

- Control IDs: WF-362–WF-396.
- Scenario IDs: INT-001–INT-035.
- Status: PROPOSED.
- Execution evidence: none.
- Owner approval: pending.
- Connector/runtime implementation: not asserted.
