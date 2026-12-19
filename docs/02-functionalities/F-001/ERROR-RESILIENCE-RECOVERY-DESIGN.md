# F-001 — Error Handling, Resilience and Recovery Design

**Status:** Source-mapped implementation inventory and target resilience design. Not an operational readiness certification.  
**Evidence baseline:** Mainline source and migrations inspected on 18-Dec-2026.  
**Scope:** Documentation-only; no tests, worker, database, provider or deployment were run.

## 1. Executive summary

EPER has several concrete resilience mechanisms:
- Versioned API success/error envelopes with request IDs, bounded error details and safe message lengths.
- Tenant-scoped exception records with idempotent creation, request fingerprints, explicit state transitions and optimistic concurrency.
- Transactional outbox records written in the same database transaction as governed capability changes.
- Workflow outbox workers using at-least-once delivery, bounded batches, exponential backoff, maximum attempts, renewable leases, claim-generation fencing, graceful interruption and dead-letter parking.
- An audited, permission-gated, idempotent dead-letter replay path.

These mechanisms are not universal circuit-breaker or retry infrastructure. The reviewed sources do not establish a general circuit breaker, API-wide request timeout policy, global retry policy, provider health model or service-wide SLO. Those remain target requirements or separate implementation evidence gates.

## 2. Error taxonomy and API contract

The shared API response helper supports:
- HTTP status 400–599 for error envelopes.
- Error codes matching `^[A-Z][A-Z0-9_]{1,63}$`.
- Safe fallback message when empty; message length capped at 500 characters.
- At most 50 structured details; detail field/code values are validated.
- Request ID in response metadata and `x-request-id`.
- `cache-control: no-store` and `x-content-type-options: nosniff`.
- Legacy JSON responses remain supported alongside negotiated versioned envelopes.
- Shared request body parsing rejects bodies above 1 MiB and requires a JSON object.

### Recommended stable mapping

| Class | Typical status | Examples | Client action |
|---|---:|---|---|
| Invalid request / schema | 400 | `INVALID_JSON_BODY`, invalid field/body | Correct request; do not retry unchanged |
| Authentication required | 401 | `UNAUTHENTICATED` | Re-authenticate |
| Authorization denied | 403 | `FORBIDDEN`, missing admin permission, CSRF failure | Do not retry without access change |
| Resource not found | 404 | `APPLICATION_NOT_FOUND`, `EXECUTION_NOT_FOUND` | Confirm reference/scope |
| Conflict / concurrency / idempotency | 409 | version conflict, invalid transition, idempotency key reused with different payload | Refresh state; retry only with corrected version/key |
| Request too large | 413 | `REQUEST_BODY_TOO_LARGE` | Reduce payload |
| Unexpected internal failure | 500 | unclassified server failure | Retry only if operation is safe and policy allows |
| Dependency/configuration unavailable | 503 | `WORKFLOW_EXECUTION_UNAVAILABLE`, authorization/persistence unavailable | Bounded retry with backoff when operation is safe |

This is a design mapping, not a claim that every route currently maps every domain error consistently. Existing route handlers use route-specific mappings; the outbox admin handler also derives a bounded status/code from caught errors. A full route-by-route consistency review remains open.

## 3. Exception lifecycle

The capability exception model contains:
- `tenantId`, `exceptionId`, `requirementId`, `code`, `message`, `state`, `retryCount`, `idempotencyKey`, `requestFingerprint`, `owner`, `version`, timestamps.
- States: `OPEN`, `RETRYING`, `RESOLVED`, `ESCALATED`.
- Tenant-scoped unique idempotency key in PostgreSQL.
- A request fingerprint; reuse of the same idempotency key with different request content fails with `IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_REQUEST`.
- Optimistic version checks and explicit allowed transition validation.
- A transition event is written to the transactional outbox by the Postgres store.

The in-memory and JSON-file stores are not equivalent evidence to durable PostgreSQL operation. Runtime mode and configured persistence must be identified for each environment.

### Recovery rules

1. Preserve the original failure code, request/correlation reference and safe diagnostic context.
2. Classify retryable versus permanent failures before changing an exception to RETRYING.
3. Require an expected version for state transitions.
4. Record owner/reason and each retry attempt; do not erase prior failure evidence.
5. RESOLVED means the owning operation has been independently verified, not merely retried.
6. ESCALATED requires a named operational owner and next action.
7. Never auto-retry authorization denial, invalid input, schema mismatch or deterministic policy failure.

## 4. Transaction boundaries and consistency

Capability Postgres stores use a transaction-local tenant context. Governed authoritative-record create/update/delete operations write the record change, audit evidence and outbox event in the same database transaction. This prevents a successful commit from omitting its associated evidence/event insert, subject to the database transaction and configured stores behaving as expected.

The generic capability outbox has tenant-scoped claim, mark-delivered and mark-failed operations. The inspected helper defaults retry delay to 30 seconds and allows a bounded configured delay; this path is distinct from the richer workflow outbox worker.

Workflow outbox has a separate immutable event table and mutable delivery projection. Event facts and delivery state must not be conflated. Event creation is tied to workflow instance/transition records, while worker lease/attempt/delivery state is maintained separately.

## 5. Workflow outbox delivery and retry policy — implemented defaults

Observed worker defaults and bounds:

| Setting | Default | Validated range |
|---|---:|---:|
| Batch size | 20 | 1–100 |
| Maximum attempts | 8 | 1–100 |
| Base retry delay | 5 seconds | 0–86,400 seconds |
| Maximum retry delay | 3,600 seconds | At least base delay, up to 86,400 seconds |
| Lease duration | 60 seconds | 10–3,600 seconds |
| Idle poll | 1,000 ms | 50–60,000 ms |
| Contexts per pass | 1,000 | 1–10,000 |

Retry delay uses capped exponential backoff:
`min(baseDelay × 2^(attempts−1), maxDelay)`.

Further controls:
- Delivery is at-least-once; dispatcher must treat eventId as idempotency key.
- Claims are tenant/application scoped.
- A lease heartbeat runs at approximately one-third of the lease interval.
- Claim generation is incremented on takeover; renew/ack/fail must match worker ID, live lease and claim generation.
- Stale workers cannot acknowledge a newer claim.
- Crashes/expired leases consume the finite attempt budget.
- A missing human approval is deterministic and is parked for review rather than repeatedly retried.
- Shutdown aborts in-flight dispatch; ambiguous outcomes are left for lease-expiry recovery.
- One failed item is captured without detaching sibling processing in the batch.
- Worker process discovers only authorized tenant/application contexts and bounds work per pass.

## 6. Dead-letter inspection and replay

Implemented workflow outbox behavior:
- Dead-letter inspection is read-only and tenant/application scoped.
- Replay requires an active actor with `workflow:admin` in the relevant tenant/application scope.
- Replay requires an operator reason and an idempotency key.
- Replay is serialized for the tenant/application/idempotency key.
- A replay audit record and cross-cutting audit event are written in the same transaction as requeueing.
- Original immutable event payload and event identity are retained; prior attempt count and last error are captured in replay audit.
- Replay does not reset the original attempts count.
- Replaying a non-dead-letter event fails.
- A repeated replay request with the same key and same event is idempotent; reuse against another event conflicts.

Replay is a privileged recovery action, not a generic retry button. The operator must inspect the failure, resolve the underlying cause and record a reason before requeueing.

## 7. Failure classes and recovery policy

| Failure class | Example | Automatic handling | Human action |
|---|---|---|---|
| Validation/permanent | Invalid body, schema, unsupported transition | Reject; no retry | Correct input/config |
| Authentication/authorization | Missing identity, denied role/entitlement | Fail closed; no retry | Restore approved access |
| Optimistic concurrency | Expected version mismatch | Return conflict | Reload and reconcile |
| Idempotency conflict | Same key, different fingerprint | Reject | New key only for a genuinely new operation |
| Transient dependency | Temporary dispatcher/network failure | Bounded exponential retry in workflow outbox | Monitor; intervene if exhausted |
| Missing approval | Dispatch approval not granted | Immediate dead-letter park | Authorized approver action, then audited replay |
| Worker crash/lease expiry | Worker exits before acknowledgement | Lease takeover; attempt budget advances | Monitor repeated expiry |
| Exhausted attempts | Retry budget reached | Dead-letter | Diagnose and explicitly replay or close |
| Persistence/audit unavailable | DB/transaction failure | Transaction rollback; request fails | Restore dependency; reconcile ambiguous external effects |
| Unknown/unclassified | Unexpected exception | Safe generic error; no blind retry | Triage and classify |

No automatic retry should occur for a non-idempotent external side effect unless the provider supports an idempotency contract or the result can be reconciled safely.

## 8. Timeouts, cancellation and circuit breakers

Observed:
- Workflow dispatcher receives an AbortSignal.
- Worker handles shutdown and lease-loss cancellation.
- Worker process supports bounded batches and polling.
- Lease duration limits ownership; it is not itself a hard execution timeout.
- A dispatcher may be non-cooperative; the worker pass can stop waiting after abort, while eventual dispatch rejection is observed.

Not established in reviewed F-001 source:
- A universal per-request or per-provider timeout.
- A general circuit breaker with closed/open/half-open states.
- Provider-specific concurrency bulkheads or global rate limits.
- A system-wide retry budget shared across services.
- A common transient/permanent error classifier across all modules.

Target requirements:
1. Set explicit connect, request and total-operation deadlines per dependency.
2. Propagate cancellation through API, service, DB and provider boundaries where supported.
3. Do not treat caller cancellation as proof that a remote side effect did not occur.
4. Add circuit breakers only for dependencies with a defined failure signal, thresholds, cool-down and half-open probe policy.
5. Use bulkheads and concurrency caps for slow or failure-prone dependencies.
6. Keep retries bounded and jittered; coordinate retry budgets to prevent retry storms.
7. Provide reconciliation for ambiguous outcomes before reissuing side effects.

## 9. Operational observability

The worker reports counters: claimed, delivered, retried, dead-lettered, leaseLost and interrupted. The long-running process exposes onPass/onError callbacks and protects delivery from observability callback exceptions.

Minimum operational dashboard requirements:
- Outbox oldest pending age and pending count by tenant/application.
- Delivery success/failure/retry/dead-letter rates.
- Attempt distribution and retry-delay distribution.
- Lease expiry/takeover and stale-ack counts.
- Worker heartbeat, last successful pass, active contexts and process restarts.
- Exception counts by state, code, age and owner.
- API error rate by stable error code/status/route.
- Dependency latency, timeout and circuit-breaker state (when implemented).
- Audit/outbox persistence failures and correlation to originating requests.
- Replay count, actor, reason and replay result.

Alert thresholds, paging windows, SLOs and on-call ownership require operational approval; none are invented here.

## 10. Proposed acceptance scenarios — not executed

1. Invalid request returns a stable 4xx envelope with request ID and no sensitive detail.
2. Oversized request returns 413.
3. Unexpected server error returns a safe message, not stack trace or secret.
4. Same exception idempotency key and same fingerprint returns the original exception.
5. Same key with different fingerprint is rejected.
6. Invalid exception state transition is rejected.
7. Stale expected version cannot overwrite a newer exception state.
8. Record update, audit evidence and outbox event commit or roll back atomically.
9. Transient workflow dispatch failure is retried with capped exponential delay.
10. Retry budget exhaustion parks the event in dead-letter.
11. Worker crash/lease expiry consumes an attempt and permits safe takeover.
12. Stale worker cannot renew, acknowledge or fail a newer claim generation.
13. Shutdown leaves ambiguous delivery recoverable without falsely marking delivered.
14. Missing approval parks the event immediately.
15. Duplicate consumer delivery does not duplicate side effects.
16. Unauthorized actor cannot inspect or replay another tenant/application dead letters.
17. Replay requires reason and idempotency key and creates audit evidence.
18. Repeated replay with same key/event is idempotent; same key/different event conflicts.
19. Replaying a non-dead-letter event is rejected.
20. Dependency timeout/cancellation is distinguishable from a confirmed provider failure.
21. Circuit breaker/bulkhead behavior is validated if and when implemented.
22. Dashboard counters reconcile with durable delivery and exception state.

## 11. Open decisions and evidence gates

| Gate | Status | Closure evidence |
|---|---|---|
| Route-by-route error/status consistency | OPEN | API inventory and contract tests |
| Shared transient/permanent error taxonomy | OPEN | Approved error catalogue and mappings |
| Generic capability outbox retry policy and dead-letter semantics | PARTIAL | Store/worker integration and recovery tests |
| Provider/API timeout policy | NOT EVIDENCED | Dependency matrix and enforced deadlines |
| Circuit breaker/bulkhead policy | NOT EVIDENCED | Approved thresholds, implementation and tests |
| Consumer idempotency for every event consumer | OPEN | Consumer inventory and duplicate-delivery tests |
| Exception ownership, SLA and escalation policy | OPEN | Named owners and operational runbook |
| Retry/replay authorization and dual-control policy | PARTIAL | Host policy decision and negative tests |
| Metrics, alert thresholds and on-call routing | NOT EVIDENCED | Dashboard, alerts and runbook |
| Disaster recovery and ambiguous side-effect reconciliation | OPEN | Tested recovery procedures |

## 12. Source files inspected

- `eper/apps/api/api-response.ts`
- `eper/apps/api/server.ts`
- `eper/packages/capabilities/exception-handling.ts`
- `eper/packages/capabilities/postgres-stores.ts`
- `eper/packages/capabilities/postgres-transaction.ts`
- `eper/packages/workflows/workflow-outbox-errors.ts`
- `eper/packages/workflows/workflow-outbox-worker.ts`
- `eper/packages/workflows/workflow-outbox-process.ts`
- `eper/packages/workflows/postgres-workflow-outbox-store.ts`
- `eper/packages/workflows/workflow-outbox-dead-letter-replay.ts`
- `eper/packages/workflows/migrations/016_workflow_outbox_claim_generation.sql`
- `eper/packages/workflows/migrations/026_application_data_reconciliation_dead_letter.sql`

## 13. Explicit non-actions

No tests, worker process, provider dispatch, database query, migration, replay, deployment, alert configuration or cloud resource was executed or changed. This design is not operational approval or UAT evidence. Business UAT remains **HOLD — NOT AUTHORIZED**.
