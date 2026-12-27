# F-001 — Events and Asynchronous Behavior Design Review

**Review date:** 20-Dec-2026  
**Criterion:** L3-07 — Events and asynchronous behavior  
**Review type:** Source-mapped cross-artifact design review  
**Disposition:** READY FOR REVIEW — EVENT ARCHITECTURE / INTEGRATION / SECURITY / OPERATIONS OWNER REVIEW REQUIRED  
**Authority boundary:** This is not a broker selection, schema approval, consumer certification, delivery test, production readiness assessment or UAT authorization.

## 1. Sources inspected

- `EVENT-CONTRACTS-INTEGRATION-DESIGN.md`
- `WORKFLOW-ORCHESTRATION-RUNTIME-COMMANDS-AND-EVENT-CONTRACTS.md`
- `EVENT-DELIVERY-RELIABILITY-CONTROLS.csv`
- `WORKFLOW-ORCHESTRATION-OBSERVABILITY-DASHBOARDS-ALERTING-AND-SERVICE-LEVEL-REPORTING.md`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`

## 2. Executive assessment

The source and design assets establish meaningful asynchronous foundations:
- Selected governed capability mutations insert business state, capability audit evidence and capability outbox intent in one PostgreSQL transaction.
- Workflow event facts are immutable and distinct from mutable delivery projections.
- Workflow outbox source documents scoped claims, `FOR UPDATE SKIP LOCKED`, leases, monotonic claim-generation fencing, retry/dead-letter state and replay authorization/idempotency/audit controls.
- The documented delivery contract is at-least-once; consumer idempotency is required. A database commit or publisher acknowledgement is not proof of consumer completion.
- Workflow command design separates command submission, durable acceptance, state transition, event publication and consumer receipt.

These foundations do not establish a complete enterprise event architecture, deployed broker, canonical event registry, approved producer/consumer inventory, production dispatcher or live external delivery.

## 3. Pattern-level event applicability reconciliation

| Pattern | Registry event label | Source-observed publication | Review disposition |
|---|---|---|---|
| XX01 authoritative records | `EVENT:material-lifecycle` | Governed create/update/delete events | Selected governed paths source-present; not universal requirement-level event coverage |
| XX02 authorization | `EVENT:authorization-audit` | Policy creation event; authorization decision publication not identified in reviewed store | Partial; D-011 decision required for decision event vs audit-only |
| XX03 business validation | `EVENT:validation-outcome` | Validation service exists; no producer identified in reviewed capability implementation | Applicability and required/not-required decision pending |
| XX04 audit evidence | `EVENT:audit-material-event` | Capability evidence writes exist; standalone evidence publication not identified | Decide event replication vs authoritative audit retrieval |
| XX05 exception handling | `EVENT:exception-lifecycle` | Exception create/transition events | Selected paths source-present; verify full lifecycle/consumer mapping |
| XX06 governed reporting | `EVENT:report-refresh` | Report publication event | Refresh-start/failure lifecycle not established; applicability decision pending |

The six registry labels are classification identifiers, not complete event schemas. No event should be added or omitted by inference. D-011 must explicitly decide each unresolved applicability question and record payload minimization, privacy, idempotency, consumers and evidence obligations.

## 4. Separate outbox responsibilities

| Dimension | Capability transactional outbox | Workflow outbox |
|---|---|---|
| Source scope | Selected capability mutations | Workflow instance/transition lifecycle |
| Atomicity | Business state, capability audit evidence and outbox intent in same tenant transaction for governed paths | Workflow transition and immutable event fact are transactionally linked by workflow persistence design |
| Event identity | Capability event IDs; several governed paths derive ID from matching evidence ID | Immutable workflow event ID and transition linkage |
| Delivery state | Capability table includes availability/attempt/delivery/error fields; complete generic worker lifecycle only partial in reviewed inventory | Separate mutable delivery projection with leases, claim generation, attempts and terminal dead-letter state |
| Consumer/transport | Not fully established | Workflow dispatcher adapter interface/source exists; approved destination/consumer estate not established |
| Replay | Do not assume workflow replay contract applies | Explicit replay ledger, authorization and audit source controls documented |

These stores must not be conflated or treated as a single shared worker/transport. Their common operational semantics, if desired, require an approved architecture decision.

## 5. Delivery and reliability controls — source versus evidence

The reliability-control register records source presence for:
- immutable event protection;
- tenant/application RLS and scoped worker context;
- concurrent claims using row locks and `SKIP LOCKED`;
- lease fencing using claim generation;
- at-least-once delivery and event-ID deduplication requirement;
- bounded retry attempts and capped backoff;
- expired-lease recovery and dead-letter sweep;
- cancellation/lease-loss handling;
- host/adapter authorization checks;
- restricted worker database role design;
- explicit dispatcher isolation;
- scoped dead-letter inspection;
- replay authorization, idempotency ledger and audit transaction.

It also marks these areas partial or open:
- event catalogue and producer/consumer ownership;
- schema compatibility and consumer CI;
- producer-by-producer transaction proof;
- live RLS/grant and restricted-worker verification;
- exact-head concurrent claim, fencing, replay and crash/restart evidence;
- strict aggregate ordering (claim ordering by availability/event ID is not proof of aggregate order);
- production receiver durable deduplication and provider idempotency;
- approved dispatcher and external credential resolver;
- operational dead-letter ownership, alert routing and runbooks;
- webhook signature verification and durable inbox/replay protection;
- retention/legal hold;
- measured capacity and provider quota;
- non-skipped end-to-end tests on exact commit;
- responsive delivery-operations UX;
- production deployment/release gate.

A source-present control is not a passed runtime test or production operational control. Every control in `EVENT-DELIVERY-RELIABILITY-CONTROLS.csv` remains status OPEN pending its specified evidence.

## 6. Required event envelope and consumer contract

The command/event design proposes event identity, type, contract version, tenant/application scope derived from trusted context, aggregate identity/version, correlation/causation references, payload and occurrence time. The exact canonical event schema and field-level rules still require owner approval.

Each event family needs:
1. Stable event name and schema identity/version.
2. Producer and accountable owner.
3. Aggregate/resource identity and ordering scope.
4. Required, optional, nullable and forbidden payload fields.
5. Tenant/application derivation and consumer authorization.
6. Data classification, minimization, redaction and size limits.
7. Occurred/recorded/ingested timestamps and correlation/causation.
8. Compatibility/deprecation and unknown-version behavior.
9. Delivery guarantee, retryability and terminal-failure classification.
10. Consumer identity, durable inbox/deduplication key and retention.
11. Replay authority, audit, reason and evidence.
12. Exact producer/consumer contract tests and operational dashboards.

Event payloads must not contain credentials, access tokens, raw secrets or unrestricted business data. Consumers independently authenticate the producer and enforce their own tenant/application and resource access. Event metadata does not grant authority.

## 7. Ordering, duplication, retries and uncertain outcomes

- Delivery is at-least-once; duplicates are expected and must not cause duplicate consumer side effects.
- Event ID deduplication must be durable at the consumer boundary. It is not equivalent to exactly-once external execution.
- Strict global ordering is not established. If order is required, define per-aggregate sequence/partition key and behavior for gaps, late events and poison messages.
- A bounded retry budget and capped backoff are source-described, but provider/event-specific classification and approved values remain owner decisions.
- Unknown external outcome requires reconciliation before replay or compensation.
- A stale worker must not acknowledge after lease/fence takeover.
- A dead-letter item is unresolved operational work, not success or automatically safe-to-replay.
- Replay preserves event identity/causation as designed, requires active authorization, idempotency and audit; exact production receiver behavior remains unproven.
- Outbox publication, transport acknowledgement and consumer business completion must be separately represented in UI, metrics and evidence.

## 8. Observability and operational ownership

The observability design appropriately distinguishes command acceptance, event publication, consumer acknowledgement, business completion, unresolved provider outcome, retry exhaustion, dead-letter state and data freshness.

Required dashboards and alerts need named owners, approved thresholds, recipient/escalation routes, freshness/coverage semantics and runbooks. Do not invent thresholds or claim alert delivery based on metric callback interfaces. Event backlog, oldest pending age, attempts, lease expiry, consumer lag, dead-letter count, replay activity, invalid schema, missing correlation/scope and telemetry gaps should be measurable with bounded dimensions and sensitive-data exclusion.

## 9. Owner decisions and dependencies

| Decision | Register ID | Status | Required evidence |
|---|---|---|---|
| Event transport and schema governance | D-008 | PENDING | Broker/transport or approved alternative, schema governance, producer/consumer ownership, ordering, delivery and compatibility |
| Event applicability | D-011 | PENDING | Explicit required/not-required decisions for authorization decisions, validation outcomes, standalone audit evidence and report refresh start/failure |
| API contract authority | D-007 | PENDING | Route/event contract ownership, compatibility and conformance profile |
| Audit coverage and evidence custody | D-013 | PENDING | Authoritative audit source, event coverage, retention/legal hold, access/export and custody |
| Recovery and replay authority | D-014 | PENDING | Operator/consumer replay, reconciliation, quarantine and external redispatch authority |
| Security risk and data classification | D-012 | PENDING | Approved classification, redaction and risk acceptance method |
| Reporting lineage | D-010 | PENDING | Report refresh lifecycle, freshness, correction and consumer ownership |

## 10. Verification plan (not executed)

When explicitly authorized, use the existing local/integration test bed only:
- Run producer atomicity/rollback tests for each governed producer.
- Run two-worker claim contention, lease expiry/takeover and stale-ack fencing tests.
- Exercise crash/restart, abort, retry budget, poison event and dead-letter recovery.
- Run concurrent replay and durable consumer deduplication tests.
- Verify per-tenant/application RLS and restricted worker grants with non-owner roles.
- Verify schema compatibility and unknown-version quarantine.
- Verify aggregate ordering/gap handling for each event family where ordering is approved.
- Verify provider idempotency and ambiguous-outcome reconciliation using controlled test doubles.
- Capture exact commit, database identity, non-skipped test output, CI run IDs and evidence references.

No such test was executed in this review.

## 11. Review disposition and non-actions

L3-07 remains **READY FOR REVIEW**. The design has credible outbox, fencing, at-least-once, replay and audit foundations, but canonical event schemas, transport/consumer ownership, event applicability, ordering, consumer durable dedupe, provider idempotency, retention, operational thresholds and exact-head evidence remain open. D-008 and D-011 are critical owner decisions.

No event was published, worker started, broker/provider configured, consumer activated, database queried or changed, migration applied, test run, deployment created or cloud resource provisioned. Business UAT remains **HOLD — NOT AUTHORIZED**.
