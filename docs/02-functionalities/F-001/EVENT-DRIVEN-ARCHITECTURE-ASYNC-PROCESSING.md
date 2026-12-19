# F-001 — Event-Driven Architecture and Asynchronous Processing Governance

**Assessment date:** 18-Dec-2026  
**Assessment type:** Read-only source, migration, operational-document and test-source review  
**Status:** PostgreSQL workflow outbox/worker foundation exists; production dispatch remains disabled pending external approvals and host controls  
**Authority:** Documentation only. No worker, dispatcher, database, migration, provider, cloud resource or deployment was changed.

## 1. Executive assessment

EPER has a substantive PostgreSQL-backed workflow outbox:
- Immutable, tenant/application-scoped event records and a separate mutable delivery projection.
- Atomic claim batches using row locks and `FOR UPDATE SKIP LOCKED`.
- At-least-once delivery with bounded attempts, lease expiry and exponential capped retry.
- Monotonic claim-generation fencing to prevent stale workers acknowledging a later takeover.
- Lease renewal and cancellation-aware worker dispatch.
- Dead-letter state for exhausted attempts and denied dispatch approvals.
- Tenant/application-scoped, permission-checked, idempotent dead-letter replay with immutable event identity, replay ledger and global audit event in one transaction.
- A separate long-running worker host with restricted database-role startup checks and explicit dispatcher module loading.
- Two-phase dispatch authorization checks, with adapter-level revalidation required immediately before the external side effect.

This is a strong implementation foundation, not a production event-bus certification. The worker documentation states it remains disabled until an approved dispatcher, restricted PostgreSQL login and external process supervision are configured. No concrete provider dispatcher, production secret resolver or external integration SDK is bundled. At-least-once delivery cannot guarantee exactly-once external side effects; receiver-side idempotency keyed by immutable event ID is mandatory.

## 2. Event and outbox data model

The workflow outbox migration defines:
- Immutable event record keyed by tenant, application and event ID.
- Event type and event version.
- Tenant/application, workflow instance and transition references.
- JSON object payload and occurrence timestamp.
- Uniqueness for a transition/event-type pair.
- Separate delivery state with pending, processing, delivered and dead-letter statuses.
- Attempt count, availability time, lease owner/time, last error and delivered timestamp.
- Tenant/application RLS policies on event and delivery records.
- Update/delete protection for immutable event content.

The separate delivery projection permits operational state changes without mutating the original event. The replay migration adds a separate append-only replay ledger with tenant/application-scoped idempotency key, reason, prior attempts and prior error context.

### Governance requirements

Every event contract must identify:
- Stable event ID, event type and schema version.
- Producer and owning domain/capability.
- Trigger and authoritative transaction boundary.
- Tenant/application and resource/aggregate references.
- Occurred-at timestamp and correlation/causation identifiers.
- Data classification, payload schema and redaction policy.
- Consumer(s), delivery expectation and idempotency behavior.
- Ordering/partition scope and compatibility policy.
- Retention, replay and dead-letter ownership.

The migration's event type allowlist is an implementation catalogue for workflow events, not a complete enterprise-wide event catalogue. Chapter 463 event candidate documents are explicitly draft/candidate and must not be treated as approved schemas or event names.

## 3. Transactional outbox boundary

The outbox pattern exists to avoid the dual-write failure where business state commits but event publication is lost, or publication occurs when the business transaction rolls back.

Required invariant:
1. Validate command and authorization.
2. Commit business state, audit evidence and outbox event intent in the same database transaction.
3. Worker claims committed outbox work independently.
4. Worker dispatches through an explicitly approved adapter.
5. Delivery state is acknowledged only while the worker still owns the valid lease/fencing generation.

The current outbox schema links events to workflow transition and instance references. Before acceptance, map every event-producing mutation and verify the event insert is in the same transaction as the authoritative state and audit record. The existence of the outbox table alone does not prove every business mutation uses it.

No external broker is required by the current PostgreSQL outbox implementation. Do not add Kafka, RabbitMQ, SQS or another broker as an assumption; broker selection is a separate architecture decision based on measured throughput, retention, fan-out and operational requirements.

## 4. Delivery semantics and concurrency

### At-least-once

A worker can successfully cause a provider-side effect and crash before recording delivery acknowledgement. The event will later be reclaimed and delivered again. Therefore:
- The immutable event ID is the receiver idempotency key.
- Consumers must persist deduplication results durably.
- Same event ID with same payload must not repeat the side effect.
- Same event ID with a different payload must be rejected and surfaced as an integrity conflict.
- A timeout after a possible external commit is ambiguous, not automatically safe to retry without receiver idempotency.

Do not claim exactly-once delivery.

### Claims and fencing

The store claims bounded batches within a tenant/application scope using `FOR UPDATE SKIP LOCKED`, increments attempts and a monotonic `claim_generation`, and sets a time-limited lease. Lease renewal, acknowledgement and failure mutation compare the worker ID and generation. A stale process cannot acknowledge a newer takeover merely by reusing the same worker ID.

### Ordering

The reviewed claim query orders eligible work by availability time and event ID; it does not establish strict per-aggregate in-order delivery when multiple events are concurrently claimed or processed. If a domain requires order, define an explicit aggregate/partition key, sequence, predecessor gating and consumer gap handling. Do not infer strict ordering from the event version field or the SQL sort order alone.

## 5. Retry, timeout, cancellation and dead-letter

Worker source provides:
- Configurable maximum attempts, bounded between 1 and 100.
- Lease duration bounded between 10 and 3,600 seconds.
- Base and maximum retry delay bounded to 86,400 seconds.
- Exponential retry delay capped by the configured maximum.
- Claim-time dead-letter sweep for expired processing rows that have exhausted the attempt budget, including worker crashes before failure acknowledgement.
- Lease renewal during long dispatch.
- AbortSignal propagation for host shutdown and lease loss.
- Interrupted dispatch remains ambiguous and is not marked delivered or failed; lease expiry recovery handles it.
- A denied durable approval is parked for review, not treated as a transient provider failure.

Operational policy still needs approved per-provider timeouts, retryable/terminal classification, rate-limit handling, jitter strategy, maximum event age, poison-message threshold, operator escalation and recovery objective. The code's configurable defaults are not a business-approved SLO or provider-specific retry policy.

## 6. Authorization at the side-effect boundary

Worker runtime is separate from API request traffic and requires:
- A dedicated restricted PostgreSQL pool and separate LOGIN identity.
- A NOLOGIN least-privilege group with narrowly scoped grants.
- Startup verification of actual login role, role attributes, RLS, ownership/membership and allowed column-level writes.
- Tenant/application assignment discovery limited to required active-scope columns.
- RLS context set for every claim/renew/ack/failure mutation.
- An explicitly supplied dispatcher module; there is no default/no-op dispatcher.
- Durable approval for the exact event checked by the host and rechecked by the adapter immediately before external side effect.
- Event ID deduplication by the adapter/receiver.

The worker role must not receive ownership, SUPERUSER, BYPASSRLS, broad event mutation, assignment-write or delivery-table-wide privileges. Do not reuse API or human administrator database credentials.

A revocation can race dispatch. The final adapter authorization check narrows the window but does not make an external side effect transactionally atomic with the database authorization decision. Provider-side cancellation and idempotency are still required; sensitive actions may require stronger downstream authorization or an approval token with explicit expiry/scope.

## 7. Dead-letter inspection and controlled replay

The admin operations contract supports tenant/application-scoped dead-letter inspection and an audited replay request:
- Requires active tenant/application assignment and actor/application membership.
- Requires workflow administration permission.
- Rechecks authorization inside the database transaction.
- Accepts only an event currently in dead-letter state.
- Requires operator reason and 16–128 character idempotency key.
- Does not allow caller to override actor, tenant, application or worker identity.
- Retains original immutable event ID and payload and does not reset prior attempt count.
- Writes replay ledger and global audit-chain event atomically with requeue.
- Repeated same-key/same-event request returns prior result; key reuse for another event conflicts.

Replay is a request to requeue, not proof of delivery. Before replay, operator must identify root cause, confirm destination/provider health and approval, assess whether the prior side effect may already have happened, and confirm receiver idempotency. Replay of a non-idempotent external action can duplicate business effects.

## 8. Worker lifecycle and operational readiness

The independent worker process is a continuously running host, not a cron timer or API background task. It needs:
- Approved dispatcher and credential/secret resolver.
- Separate restricted database login and secure credential injection.
- Process supervisor with restart backoff and graceful SIGINT/SIGTERM handling.
- Bounded worker concurrency, batch size and per-provider concurrency/rate limits.
- Metrics/log export and alerts for backlog age/depth, retry growth, dead-letter accumulation, lease loss, interrupted dispatch, context discovery failures and process exit.
- Dead-letter operator and incident workflow.
- Runbook for provider outage, ambiguous delivery, replay, credential revocation and worker takeover.
- Deployment-specific health/readiness and shutdown verification.

Worker callbacks expose per-pass counters; callback failure is isolated from delivery. The host must connect these callbacks to an actual metrics/logging backend. Source callbacks are not proof of an installed telemetry sink or on-call alert.

## 9. Event schema evolution and consumer compatibility

For each event version:
- Maintain a schema registry/catalogue with owner, approval, effective date and compatibility classification.
- Additive optional fields may be compatible only if consumers tolerate unknown fields and producers maintain defaults.
- Renames, removals, type changes, semantic reinterpretations and changed idempotency meaning require a new major event version or explicit migration.
- Consumers must declare supported versions and reject unsupported schemas safely.
- Replay must use immutable original payload/schema version; do not silently rewrite old events to current schema.
- Keep event payloads minimal; reference sensitive data through scoped resource identifiers rather than embedding credentials or large/private documents.
- Test old/new producer-consumer combinations and replay of retained historical versions.

The workflow event version column exists, but a complete enterprise schema registry, consumer inventory and compatibility CI were not evidenced in the reviewed sources.

## 10. UI/UX requirements

Delivery Operations workspace:
- Tenant/application-scoped event delivery queue and health summary.
- Event ID/type/version, producer, resource reference, created time, age, attempts and delivery state.
- Worker lease/claim generation diagnostics visible only to authorized operators.
- Safe last-error classification; redact raw provider payloads, tokens and secrets.
- Dead-letter queue with root-cause, ownership and reason fields.
- Replay request with explicit impact warning, permission check, reason, idempotency key generation and confirmation.
- Replay history linked to global audit evidence.
- Consumer/provider health, backlog age and delivery latency only when telemetry is connected.
- Event catalogue with schema version, producer/consumer, compatibility and lifecycle state.

Desktop: queue table with event detail, delivery timeline and replay panel. Tablet: grouped event cards with compact history. Mobile: read-only status cards and carefully gated replay request only if security review approves. Include pending, processing, lease expired, retry scheduled, delivered, dead-lettered, replay pending, replay conflict, approval revoked, provider unavailable, duplicate delivery, ambiguous outcome and audit failure states.

Editable design sources, role journeys, responsive screens, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review remain required before UI/UX completion.

## 11. Evidence and acceptance gates

| Gate | Required evidence | Current assessment |
|---|---|---|
| EVT-01 | Approved enterprise event catalogue and owners | Not evidenced |
| EVT-02 | Approved schema registry and compatibility policy | Partial event version field; registry not evidenced |
| EVT-03 | Every producer transactionally commits event intent | Workflow pattern exists; complete producer map open |
| EVT-04 | Tenant/application isolation for all outbox operations | RLS and scoped store source present; live verification open |
| EVT-05 | At-least-once consumer idempotency | Required by contract; production receiver not supplied |
| EVT-06 | Per-aggregate ordering semantics | Not established |
| EVT-07 | Retry/timeout/backoff policy per provider | Bounded worker mechanism exists; policy not approved |
| EVT-08 | Dead-letter and replay authorization/audit | Source contract and implementation present; exact-head tests not run here |
| EVT-09 | Restricted worker database role provisioned and verified | Migration/source gate exists; deployment role not verified |
| EVT-10 | Approved dispatcher and secret resolver | Not supplied; worker remains disabled |
| EVT-11 | Process supervision, metrics and alerts | Host responsibilities documented; live sink not evidenced |
| EVT-12 | Worker revocation and side-effect race tests | Test sources exist; not executed in this increment |
| EVT-13 | Provider webhook ingress and inbox dedupe | Deferred in provider API contract |
| EVT-14 | Exact-head CI and concurrency/replay integration evidence | Not run in this increment |
| EVT-15 | Responsive Delivery Operations design assets | Conceptual requirements only |

## 12. Explicit non-actions

Documentation-only increment. No worker was enabled or started; no dispatcher or provider was configured; no database login, role, secret or credential was created; no migration, DB query, test, CI run, replay, event delivery, infrastructure or deployment was executed. No cloud resources were provisioned. Business UAT remains unauthorized.
