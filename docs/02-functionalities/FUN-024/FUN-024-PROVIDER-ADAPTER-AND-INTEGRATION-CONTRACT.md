# FUN-024 — Provider adapter and external integration contract

**Status:** Proposed host/provider integration contract; no provider implementation or activation.  
**Source-grounded boundary:** The current `ActionExecutionDispatcher` accepts proposal, approval ID, execution ID, idempotency key and worker ID, and returns a result hash. Its contract explicitly requires receiver-side idempotency and treats ambiguous network outcomes as uncertain. No provider/CRM adapter is supplied. The workflow outbox is tenant/application scoped and at-least-once, with leases, bounded attempts and claim-generation fencing.

## 1. Architecture boundary

Separate the following responsibilities:

1. **Action domain contract:** approved action type, schema version, target, payload and side-effect class.
2. **Policy/approval service:** authorization, approval and independent-control decisions.
3. **Execution coordinator:** durable execution identity, atomic claim and dispatch authorization.
4. **Provider adapter:** maps one approved action schema to one provider API; owns provider-specific protocol and error translation.
5. **Credential broker:** supplies short-lived, scoped credentials without exposing secrets to workflow payloads.
6. **Callback ingress:** authenticates provider events, validates signatures/replay windows and correlates provider operation IDs.
7. **Outcome/reconciliation service:** determines authoritative business result and resolves ambiguous states.
8. **Audit/evidence service:** preserves immutable request/result digests, actor/policy/provider identity and state transitions.

A provider adapter must not decide whether the business action is approved. It must not widen tenant/application scope, alter approved payload semantics, or substitute target/recipient/amount/content. It must execute only the immutable proposal passed by the execution coordinator.

## 2. Provider registration and capability discovery

Each provider integration requires an owner-approved registration record:

| Attribute | Required content |
|---|---|
| Provider ID | Stable platform-owned identifier |
| Provider name/version | Vendor/system and adapter version |
| Environment | Sandbox/test/production; never infer production from missing value |
| Supported action types | Explicit allow-list and action schema versions |
| Side-effect classes | Owner-approved mapping for every action |
| Operations | Create/update/send/publish/export/commit/cancel/refund/query/callback as applicable |
| Target model | Provider object type, identity mapping and tenant boundary |
| Authentication profile | Credential reference, auth method, scopes, audience and rotation owner |
| Idempotency | Header/field, scope, dedupe retention and same-key/different-body behavior |
| Rate limits | Provider-documented quotas and owner-approved local bounds |
| Timeout model | Connect/read/overall timeout and provider async behavior |
| Outcome model | Accepted, pending, completed, rejected, ambiguous and authoritative query source |
| Callback model | Signature scheme, event IDs, timestamp tolerance and replay protection |
| Reconciliation | Query API, lookup key, consistency delay and operator procedure |
| Data handling | Data categories, region/residency, retention, deletion and subprocessor review |
| Ownership | Business owner, integration owner, security owner and operations escalation |
| Certification | Contract tests, sandbox evidence, security/privacy approval and activation decision |

Capability discovery must be deterministic and versioned. At registration and periodically thereafter, verify the provider supports the exact operation, schema mapping, idempotency semantics, callback/query behavior and authentication scopes required. Discovery must not automatically enable newly discovered operations. Unknown or changed capabilities fail closed pending review.

## 3. Adapter interface (proposed)

A provider-neutral adapter should expose distinct methods rather than a generic unrestricted HTTP proxy:

- `describeCapabilities()` — returns registered provider/adapter version and supported operation/schema pairs.
- `validateRequest(request)` — local, side-effect-free validation against the approved mapping.
- `dispatch(request)` — performs exactly one approved operation using the stable execution/idempotency identity.
- `getOperationStatus(providerOperationId)` — authoritative or explicitly non-authoritative status lookup.
- `verifyCallback(headers, rawBody)` — authenticates provider callback before parsing/trusting its claims.
- `normalizeOutcome(providerResponse)` — maps provider-specific states to the canonical outcome vocabulary.
- `healthCheck()` — dependency health only; must not mutate business data.

This is an interface proposal, not a current repository interface. The current dispatcher is narrower and only declares `dispatch`; any extension requires a separately reviewed implementation change.

## 4. Authentication and credential boundaries

- Use a credential broker or host-managed secret reference; never put raw credentials in proposals, outbox payloads, logs, UI, CSV exports or audit metadata.
- Prefer short-lived, least-privilege credentials scoped to provider, tenant/application, action and environment where provider supports it.
- Separate sandbox and production credential namespaces and identities.
- Bind token audience, issuer, scopes and tenant/provider account mapping; reject mismatches.
- Rotate credentials without changing the approved business payload or idempotency identity.
- Do not permit arbitrary user-supplied URLs, headers, authorization schemes, callback destinations or certificate bypass.
- Apply TLS certificate and hostname verification; disallow insecure downgrade.
- Secret retrieval failure, expired credential, invalid scope or provider-account mismatch fails closed.
- Record credential reference/version metadata, never the secret value.
- Define emergency revocation and incident response before production activation.

## 5. Request integrity and provider mapping

The adapter must:
1. Load exact approved proposal version and verify its payload hash.
2. Verify tenant/application, action type, side-effect class, target and approval/execution identities.
3. Validate provider registration and schema compatibility.
4. Map only allow-listed fields; reject unsupported fields rather than dropping or inventing values.
5. Bind the outbound request digest to provider ID, adapter version, operation, target, canonical payload and idempotency key.
6. Preserve stable business semantics: amount/currency, recipient, destination, content digest, audience, purpose and effective time.
7. Use an explicit provider account/tenant mapping derived from trusted configuration.
8. Persist the provider operation reference and request digest before marking dispatch as accepted, where protocol allows.
9. Never follow arbitrary redirects or send credentials to a different host.
10. Return only a normalized result and safe diagnostic reference; redact sensitive provider response fields.

## 6. Idempotency and delivery semantics

- EPER outbox delivery is at-least-once; an outbox claim is not proof that a provider action occurred.
- Provider dispatch must use the same stable idempotency key for all retries of one logical execution.
- The provider's idempotency scope and retention period must cover the maximum retry/reconciliation horizon.
- Same key + same request digest should return the original provider operation/result or a documented equivalent.
- Same key + different digest must be treated as an integrity conflict and quarantined.
- If provider does not support idempotency, the action cannot be safely auto-retried after an ambiguous outcome. Require provider-side lookup or manual reconciliation before any replay.
- Outbox claim generation fences stale workers from acknowledging current delivery state; it does not guarantee provider-side deduplication.
- A worker crash after provider acceptance but before local result persistence is an ambiguous outcome, not a safe fresh dispatch.

## 7. Timeout and outcome semantics

| Condition | Canonical disposition | Retry rule |
|---|---|---|
| Local validation fails before network call | Rejected locally | No retry until corrected/new proposal |
| Credential lookup fails before network call | Not dispatched | Retry only after credential service recovers and policy still valid |
| Connect failure proven before request bytes sent | Not dispatched | Bounded same-key retry if execution claim/revalidation permits |
| Request sent; response timeout | Ambiguous | Query provider/reconcile; no new key |
| Provider returns accepted/queued | Pending / transport accepted | Await authoritative completion |
| Provider returns completed with authoritative evidence | Completed | No retry |
| Provider returns definitive rejection | Rejected | Correct via new proposal; do not mutate original |
| Provider status API unavailable | Unknown | Retain ambiguous state and escalate/retry read-only query |
| Provider returns contradictory results | Conflict | Quarantine and operator/domain resolution |

A 2xx HTTP status, message broker acknowledgement or accepted job ID is not automatically proof of business completion. Each provider/action mapping must identify its authoritative completion evidence.

## 8. Callback/webhook security contract

Before trusting a callback:
- Preserve raw request bytes for signature verification; do not parse/re-serialize first.
- Verify signature/MAC using provider-specific documented algorithm and active key version.
- Validate timestamp/nonce within approved tolerance and reject replay.
- Validate provider account, environment, tenant mapping and event type.
- Deduplicate by provider event ID and retain event digest.
- Correlate provider operation ID to the expected execution and request digest.
- Reject callbacks for unknown operations, wrong provider, wrong environment or mismatched target.
- Validate event schema/version and reject unknown critical fields.
- Treat callback payload as untrusted data; it cannot authorize a new action or alter the approved proposal.
- Record callback receipt and verification outcome before applying any workflow transition.
- Handle out-of-order events through provider sequence/version or authoritative status query.
- Never expose callback endpoints that permit arbitrary destination selection or unauthenticated state changes.

If the provider cannot authenticate callbacks, use a documented authenticated polling/reconciliation method; do not trust unsigned callback content.

## 9. Reconciliation state machine

Recommended provider operation states:

`NOT_DISPATCHED → DISPATCHING → ACCEPTED/PENDING → COMPLETED | REJECTED | AMBIGUOUS`

Additional governed states: `RECONCILIATION_REQUIRED`, `CONFLICT`, `COMPENSATION_PENDING`, `COMPENSATED`, `PARTIALLY_COMPENSATED`.

Reconciliation procedure:
1. Load execution and immutable proposal identity.
2. Confirm current tenant/application scope and operator/worker authorization.
3. Query provider using stored provider operation reference or stable idempotency identity.
4. Validate provider account/environment and response authenticity.
5. Compare provider operation/request digest/target with EPER execution record.
6. Apply only authoritative evidence; keep status ambiguous if provider cannot establish result.
7. Persist reconciliation decision, evidence reference, operator/worker identity and timestamp.
8. Resume or close the outbox/execution only under a fenced, idempotent state transition.
9. If corrective action is needed, create a separate compensation proposal and approval chain.
10. Escalate conflicting or irrecoverable cases to the named domain owner.

No operator should manually edit database state to force success or release a claim without an approved recovery procedure.

## 10. Rate limiting, circuit breaking and isolation

- Apply per-provider, per-account and tenant/application limits; prevent one tenant from exhausting shared provider capacity.
- Respect provider Retry-After and documented quota headers where trustworthy.
- Use bounded retry with jitter only for proven pre-dispatch failures or idempotent reads.
- Open circuit on repeated dependency failures; do not bypass policy or dispatch gates.
- Bound concurrency, payload size and response size.
- Use separate pools/queues or fair scheduling to avoid noisy-neighbor starvation.
- Dead-letter poison messages after owner-approved attempt policy; preserve original payload digest and safe error.
- Dead-letter inspection/replay must be separately authorized and audited.
- Provider outage must not silently convert external action to local success.

## 11. Observability and audit

Record, with sensitive values redacted:
- provider ID, adapter version, environment and capability-registry version;
- tenant/application, action type/schema version, proposal ID/version/hash;
- approval ID, execution ID, outbox event ID and claim generation;
- provider operation/event IDs and request/response digests;
- idempotency-key reference or protected digest (avoid exposing raw key if sensitive);
- credential reference/version, never secret;
- attempt count, timeout class, latency and normalized outcome;
- callback signature/replay verification result;
- reconciliation and compensation references;
- policy/authorization decision, actor identity and audit correlation.

Logs must not become a second data store for full customer payloads, message bodies, payment data, secrets or exported datasets.

## 12. Provider certification gate

Before an adapter can be considered production-ready, require:
- Provider documentation and contract version pinned.
- Business/domain owner confirms operation semantics and target mapping.
- Security review of auth, scopes, TLS, callback verification and credential rotation.
- Privacy/data review of data categories, residency, retention and deletion.
- Sandbox contract tests for valid/invalid payloads, idempotency, same-key conflict, rate limit, timeout, callback replay and out-of-order events.
- Fault injection around request-send/response-persist crash window.
- Proof of authoritative status query and dedupe retention horizon.
- Tenant/application isolation and noisy-neighbor tests.
- Reconciliation and compensation runbooks with named owners.
- Observability, redaction, alerting and dead-letter access controls.
- Exact commit SHA and CI evidence.
- Explicit release approval, provider account authorization and separately approved dispatch enablement.

## 13. Open provider decisions

| Decision | Owner | Status |
|---|---|---|
| Provider inventory and business account mapping | Domain/integration | OPEN |
| Provider capability and schema version registry | Platform/integration | OPEN |
| Authentication mechanism, scopes and rotation | Security/integration | OPEN |
| Idempotency scope and retention | Integration/provider | OPEN |
| Authoritative completion signal and query API | Domain/integration | OPEN |
| Callback signature/replay contract | Security/integration | OPEN |
| Rate/concurrency limits | Integration/operations | OPEN |
| Data residency/retention/subprocessor review | Privacy/legal | OPEN |
| Compensation and reconciliation ownership | Domain/operations | OPEN |
| Production activation and dispatch approval | Business/security/release owners | NOT AUTHORIZED |

## 14. Explicit status

No provider was selected or connected. No credentials, endpoint, callback URL, adapter implementation, network call, test fixture, migration, deployment or production activation was created. This document defines proposed requirements only. Business UAT remains **HOLD — NOT AUTHORIZED**.
