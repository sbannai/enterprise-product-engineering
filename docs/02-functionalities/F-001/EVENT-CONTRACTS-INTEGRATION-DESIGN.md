# F-001 — Event Contracts and Integration Design

**Status:** Source-mapped event inventory; registry contract identifiers are present, but canonical payload schemas and approved producer/consumer catalogue are incomplete.  
**Evidence baseline:** Mainline source and migration files inspected on 18-Dec-2026.  
**Scope:** Documentation/source review only. No worker was run, no event was dispatched, no database was queried and no migration was applied.

## 1. Executive finding

The requirement registry carries six event contract identifiers, but these identifiers are labels, not complete event schema definitions. The inspected implementation does contain concrete PostgreSQL outbox events for selected governed capability mutations and a separate workflow outbox with a typed event-name union, immutable event facts, mutable delivery state and an at-least-once worker.

Do not infer that every XX01–XX06 operation emits an event. Current source evidence is uneven:

| Pattern | Registry eventContract | Source-observed event behavior | Status |
|---|---|---|---|
| XX01 authoritative records | `EVENT:material-lifecycle` | Governed create/update/delete emits AUTHORITATIVE_RECORD_CREATED / UPDATED / DELETED | Implemented in governed PostgreSQL store |
| XX02 authorization | `EVENT:authorization-audit` | Governed policy creation emits AUTHORIZATION_POLICY_CREATED; policy decision path itself has no outbox event in inspected store | Partial; decision event applicability unresolved |
| XX03 business validation | `EVENT:validation-outcome` | Validation engine/service exists; no outbox event producer identified in inspected capability implementation | No event publication evidenced |
| XX04 audit evidence | `EVENT:audit-material-event` | Capability audit evidence can be appended/read; governed mutations append evidence, but no separate audit-evidence outbox producer identified for standalone append | Partial; distinguish audit write from event publication |
| XX05 exception handling | `EVENT:exception-lifecycle` | EXCEPTION_CREATED and EXCEPTION_TRANSITIONED | Implemented in PostgreSQL exception store |
| XX06 governed reporting | `EVENT:report-refresh` | GOVERNED_REPORT_PUBLISHED on publication | Implemented publication event; refresh-start/failure events not established |

## 2. Registry contract identifiers

The canonical registry maps the six patterns as follows:

| Pattern | eventContract |
|---|---|
| XX01 | `EVENT:material-lifecycle` |
| XX02 | `EVENT:authorization-audit` |
| XX03 | `EVENT:validation-outcome` |
| XX04 | `EVENT:audit-material-event` |
| XX05 | `EVENT:exception-lifecycle` |
| XX06 | `EVENT:report-refresh` |

These IDs are repeated across requirement bindings by pattern. They are not themselves a schema catalogue: the inspected registry does not declare required payload fields, event name/version, producer, consumers, compatibility policy or delivery guarantee for each ID. A controlled event catalogue and schema files remain required.

## 3. Implemented capability outbox events

The following names and payload fields are directly present in `eper/packages/capabilities/postgres-stores.ts`.

| Aggregate | Event type | Payload fields observed | Producer path |
|---|---|---|---|
| authoritative_record | `AUTHORITATIVE_RECORD_CREATED` | recordId, version | createGoverned |
| authoritative_record | `AUTHORITATIVE_RECORD_UPDATED` | recordId, version | updateGoverned |
| authoritative_record | `AUTHORITATIVE_RECORD_DELETED` | recordId, version | deleteGoverned |
| authorization_policy | `AUTHORIZATION_POLICY_CREATED` | policyId, effect | addPolicyGoverned |
| workflow_exception | `EXCEPTION_CREATED` | exceptionId, state, requirementId | ExceptionStore.create |
| workflow_exception | `EXCEPTION_TRANSITIONED` | exceptionId, from, to, requirementId | ExceptionStore.transition |
| governed_report | `GOVERNED_REPORT_PUBLISHED` | reportId, publicationId, sourceRequirementIds | GovernedReportingStore.publish |

The capability outbox row also carries eventId, tenantId, aggregateType, aggregateId, eventType, eventVersion (default 1), correlationId, optional causationId, payload and occurredAt. The table stores delivery metadata: available_at, attempts, delivered_at and last_error.

**Atomicity:** These producer paths insert business state, capability audit evidence and the outbox event inside the same tenant transaction. A failure before commit rolls the unit of work back. The transaction helper explicitly prohibits external side effects inside the business transaction; it enqueues an outbox event instead.

**Event ID note:** For several governed capability events, eventId is derived from the matching audit evidence ID. Do not treat this as a universal event-ID policy for other event families.

## 4. Workflow outbox event catalogue

The workflow outbox defines the following event types in both migration and TypeScript source:

- `workflow.instance.started`
- `workflow.instance.submitted`
- `workflow.instance.approved`
- `workflow.instance.rejected`
- `workflow.instance.cancelled`
- `workflow.instance.completed`

The persisted event fact includes tenantId, applicationId, eventId, instanceId, transitionId, eventType, eventVersion, JSON object payload and occurredAt. The event fact is append-only and references the workflow instance and transition using tenant/application-scoped foreign keys.

Delivery state is held separately in `eper_workflow_outbox_delivery`: delivery_status, attempts, available_at, locked_at, locked_by, last_error, delivered_at, updated_at and claim_generation (added in later migrations). This projection can change without mutating the immutable event fact.

The store exposes tenant/application-scoped claim, lease renewal, delivered acknowledgement, failure handling and dead-letter inspection. Claims use row locks with SKIP LOCKED. Claim generation is a fencing token; stale workers cannot acknowledge a later worker's claim.

## 5. Delivery guarantees and failure behavior

### Workflow outbox

Source documents an **at-least-once** delivery model. Dispatchers are explicitly required to treat eventId as an idempotency key.

Observed controls:
- Default claim batch limit 20; store validates 1–100.
- Default lease 60 seconds; valid range 10–3600 seconds.
- Default maximum attempts 8; valid range 1–100.
- Worker renews leases while dispatch is in progress.
- Lease ownership is checked when marking delivered or failed.
- Claim generation fences stale claims.
- Retry delay is configurable; worker defaults base delay 5 seconds and max delay 3600 seconds.
- Exhausted attempts transition the delivery projection to dead_letter.
- Dead-letter inspection is tenant/application scoped.
- A bounded worker pass reports claimed, delivered, retried, deadLettered, leaseLost and interrupted counts.
- Host process owns scheduling/lifecycle; one runOnce is a bounded pass, not a scheduler.

### Capability outbox

The generic capability transaction helper provides:
- Claim of pending rows by tenant, ordered by occurred_at/event_id, using FOR UPDATE SKIP LOCKED.
- Default claim limit 100, maximum 1000.
- Delivery acknowledgement by tenant + event ID.
- Failure recording with retry delay and attempts metadata.

The inspected helper/store source does not establish the same complete worker/lease/fencing/dead-letter contract as the workflow outbox. Do not copy workflow delivery guarantees onto the generic capability outbox without inspecting and approving its worker/consumer implementation.

### Consumer obligations

For at-least-once delivery, every consumer must:
1. Deduplicate by stable eventId within the correct tenant/application boundary.
2. Make the business effect idempotent or record a durable inbox/receipt before applying it.
3. Reject tenant/application mismatch before processing.
4. Validate eventType and eventVersion against a registered schema.
5. Treat unknown additive fields according to the compatibility policy; reject unsupported major versions safely.
6. Avoid assuming event arrival order unless an explicit aggregate ordering contract exists.
7. Persist processing outcome and correlation references for support/audit.

These are required integration design controls; not every consumer implementation was verified in this source review.

## 6. Generic event envelope

`eper/packages/events/index.ts` defines:

| Field | Type | Notes |
|---|---|---|
| eventId | string | Stable event identity |
| eventType | string | Event name |
| eventVersion | number | Event schema/version marker |
| occurredAt | string | Event occurrence timestamp |
| producer | string | Producer identity |
| tenantId | optional string | Optional in generic TypeScript interface; should be mandatory for tenant-owned EPER events |
| aggregateId | optional string | Aggregate identity |
| correlationId | string | Required correlation reference |
| causationId | optional string | Optional causal predecessor |
| payload | generic | Event-specific body |

The generic EventPublisher interface exposes `publish(event): Promise<void>`. This interface alone does not prove a configured production broker, transport, delivery guarantee, consumer registry or schema validation. The workflow outbox event type is a separate persisted contract and does not include the generic producer field.

## 7. Proposed canonical event envelope — review required

The following is a **target contract proposal**, not a statement that all producers currently emit this shape:

```json
{
  "eventId": "stable-unique-id",
  "eventType": "domain.event.name",
  "eventVersion": 1,
  "occurredAt": "2026-12-18T12:00:00.000Z",
  "producer": "service-name",
  "tenantId": "trusted-tenant-id",
  "applicationId": "trusted-application-id",
  "aggregateType": "domain-aggregate",
  "aggregateId": "aggregate-id",
  "correlationId": "request-correlation-id",
  "causationId": "optional-parent-event-id",
  "requirementId": "canonical-requirement-id",
  "payload": {}
}
```

Review decisions:
- Require tenantId on all tenant-owned event families.
- Require applicationId only where the owning domain is application-scoped; do not invent it for existing tenant-only capability tables.
- Standardize aggregateType + aggregateId rather than relying on aggregateId alone.
- Include requirementId when event lineage is requirement-specific.
- Define eventVersion as schema version, not merely a producer build version.
- Define UTC timestamp serialization and clock semantics.
- Define whether eventId is globally unique or unique within tenant/application, and make storage constraints match.
- Keep secrets, credentials, payment card/bank data and unnecessary personal data out of event payloads. Audit event store already redacts sensitive-key names; outbox payloads require equivalent explicit validation/redaction before publication.

## 8. Proposed event contracts for XX01–XX06

| Registry ID | Implemented names / candidate event | Minimum logical data | Decision |
|---|---|---|---|
| EVENT:material-lifecycle | AUTHORITATIVE_RECORD_CREATED / UPDATED / DELETED | recordId, version, state or transition summary, tenant, correlation, occurredAt | Map these concrete events to the canonical material lifecycle catalogue; approve naming and schema |
| EVENT:authorization-audit | AUTHORIZATION_POLICY_CREATED; decision outcome is candidate only | policyId, effect, actor, action/resource references, decision outcome/reason where approved | Decide whether allow/deny decisions are events, audit-only records, or both |
| EVENT:validation-outcome | No producer established | requirementId, rule-set/version, accepted/rejected outcome, stable issue codes | Event publication and persistence are unimplemented/unverified; approve whether needed |
| EVENT:audit-material-event | No dedicated event producer established for standalone evidence append | evidenceId, action, principal reference, integrity hash, correlation, occurredAt | Avoid broad replication of sensitive audit payloads; approve narrow event vs retrieval-only model |
| EVENT:exception-lifecycle | EXCEPTION_CREATED / EXCEPTION_TRANSITIONED | exceptionId, requirementId, from/to state, version, correlation | Define canonical lifecycle state/event mapping, retry and resolution outcomes |
| EVENT:report-refresh | GOVERNED_REPORT_PUBLISHED | reportId, publicationId, sourceRequirementIds, generatedAt, correlation | Current publication event exists; refresh-start/failure/freshness events need separate approval |

## 9. Integration and traceability sequence

Editable sequence source: `diagrams/event-integration-sequence.mmd`.

Expected governed flow:
1. API authenticates caller and resolves trusted tenant/application/principal context.
2. Capability service validates requirement binding and payload contract.
3. Store begins scoped database transaction and sets RLS context.
4. Store applies business mutation.
5. Store writes required audit evidence.
6. Store appends outbox event fact.
7. Database transaction commits.
8. Worker claims event and obtains lease/fencing generation.
9. Dispatcher publishes to the approved consumer boundary.
10. Consumer validates scope/schema and deduplicates by eventId.
11. Worker acknowledges delivery only while lease/fencing token remains valid; otherwise retry/dead-letter policy applies.
12. Correlation and evidence references connect command, audit record, outbox event, delivery attempt and consumer receipt.

A successful database commit means the event is durably queued, not that an external consumer has processed it.

## 10. Proposed acceptance scenarios — not executed

| ID | Scenario | Expected result |
|---|---|---|
| F001-EVT-01 | Governed record create commits | Record, audit evidence and outbox event commit atomically |
| F001-EVT-02 | Audit append fails during governed write | Entire transaction rolls back |
| F001-EVT-03 | Outbox insert fails during governed write | Entire transaction rolls back |
| F001-EVT-04 | Tenant mismatch supplied to outbox enqueue | Rejected before insert |
| F001-EVT-05 | Two workers claim same pending workflow event | Only one active claim; row lock/lease prevents simultaneous valid ownership |
| F001-EVT-06 | Worker lease expires and another worker reclaims | Claim generation increments; old worker cannot acknowledge |
| F001-EVT-07 | Dispatcher succeeds but acknowledgement is lost | Redelivery possible; consumer deduplicates by eventId |
| F001-EVT-08 | Attempts reach configured maximum | Delivery projection moves to dead_letter |
| F001-EVT-09 | Tenant A lists tenant B dead letters | No cross-tenant disclosure |
| F001-EVT-10 | Unknown event type/version reaches consumer | Safe quarantine/rejection according to approved compatibility policy |
| F001-EVT-11 | Consumer receives duplicate eventId | No duplicate business side effect |
| F001-EVT-12 | Correlation chain is followed end to end | Request, capability result, audit, event, delivery and receipt are traceable |
| F001-EVT-13 | XX03 validation result occurs | Behavior matches approved event applicability decision |
| F001-EVT-14 | XX04 audit evidence appended | Audit retrieval remains authoritative; event replication follows approved policy |
| F001-EVT-15 | Report publication occurs | Published report lineage and event refer to same publication ID |

These are proposed tests, not execution evidence.

## 11. Open decisions and blockers

| Item | Status | Required closure |
|---|---|---|
| Canonical event catalogue for six registry eventContract IDs | OPEN | Approved names, schemas, versions, owners and consumer list |
| Generic capability outbox worker/dispatcher lifecycle | PARTIAL | Verify complete worker source, schedule, leases, retry and dead-letter policy |
| Workflow outbox consumer registry and transport | OPEN | Host-approved destination and adapter contract |
| Event ordering guarantees | OPEN | Aggregate sequence/partition key and consumer behavior |
| Inbox/deduplication persistence standard | OPEN | Consumer receipt schema and retention |
| Event schema compatibility/deprecation policy | OPEN | Versioning rules and contract tests |
| Security classification and redaction | OPEN | Field allowlist, payload limits and privacy/security review |
| Authorization decision publication | OPEN | Event vs audit-only determination |
| Validation outcome publication | OPEN | Explicit required/not-required decision |
| Audit evidence publication | OPEN | Minimized event contract or retrieval-only decision |
| Reporting refresh lifecycle | OPEN | Refresh status and freshness contract |
| Operational alerting and replay authorization | OPEN | Owner, thresholds, approvals and evidence |

## 12. Source files inspected

- `eper/packages/requirements/registry.ts`
- `eper/packages/events/index.ts`
- `eper/packages/capabilities/postgres-transaction.ts`
- `eper/packages/capabilities/postgres-stores.ts`
- `eper/packages/capabilities/migrations/001_capability_persistence.sql`
- `eper/packages/workflows/postgres-workflow-outbox-store.ts`
- `eper/packages/workflows/workflow-outbox-worker.ts`
- `eper/packages/workflows/workflow-outbox-process.ts`
- `eper/packages/workflows/workflow-outbox-dispatcher-adapter.ts`
- `eper/packages/workflows/migrations/006_workflow_outbox.sql`
- `eper/packages/workflows/migrations/015_workflow_outbox_worker_access.sql`
- `eper/packages/workflows/migrations/016_workflow_outbox_claim_generation.sql`
- `eper/packages/audit/audit-event-store.ts`

## 13. Explicit non-actions

No event was published, no worker was started, no broker/provider was configured, no consumer was activated, no database was queried or modified, no migration was applied, no test was executed and no cloud resource was provisioned. This document is a source-mapped integration design, not event-delivery readiness evidence. Business UAT remains **HOLD — NOT AUTHORIZED**.
