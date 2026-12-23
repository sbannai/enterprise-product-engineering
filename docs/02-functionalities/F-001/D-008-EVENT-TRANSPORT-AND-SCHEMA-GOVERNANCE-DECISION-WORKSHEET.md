# D-008 — Event Transport and Schema Governance Owner Decision Worksheet

**Decision ID:** D-008  
**Applies to:** L3-05 API contracts; L3-07 Events  
**Decision owners:** Architecture Owner / Integration Owner (role labels from the owner register; named appointments/delegations remain to be evidenced)  
**Priority:** P0  
**Status:** PENDING — no architecture or owner approval recorded  
**Evidence baseline:** Existing F-001 event, workflow-command, API-interoperability and design-review artifacts on the documentation branch, 20-Dec-2026.  
**Purpose:** Obtain explicit owner decisions for transport, schema governance, producer/consumer responsibility and end-to-end event behavior. This worksheet does not select a broker or authorize implementation.

## 1. Decision boundary and current evidence

The source-mapped event design establishes a partial implementation baseline, not a complete event platform:

- The requirement registry carries six event-contract identifiers: `EVENT:material-lifecycle`, `EVENT:authorization-audit`, `EVENT:validation-outcome`, `EVENT:audit-material-event`, `EVENT:exception-lifecycle` and `EVENT:report-refresh`. These are identifiers, not approved schemas.
- Selected governed capability mutations write business state, capability audit evidence and capability outbox rows in one tenant transaction. Observed event names include authoritative-record create/update/delete, authorization-policy creation, exception create/transition and governed-report publication.
- The workflow outbox persists immutable event facts separately from mutable delivery state and has source-present claim/lease/fencing, bounded retry and dead-letter controls. The workflow design describes at-least-once delivery.
- The generic capability outbox is a distinct model; the inspected sources do not establish that it shares the workflow outbox's complete worker, lease, fencing or dead-letter contract.
- The generic typed EventPublisher interface does not establish a configured broker, schema registry, production transport or consumer estate.
- Aggregate ordering, durable consumer inbox/deduplication, complete producer/consumer ownership, retention, replay authorization, webhook inbox behavior and operational thresholds remain open.
- Event applicability for XX02/XX03/XX04/XX06 is incomplete. D-011 remains the separate decision for pattern/requirement-level event applicability.

**Non-inference rule:** Do not infer a broker, registry product, deployment topology, active consumer, external connection, event guarantee or named owner from interfaces, outbox tables, proposed diagrams or type declarations.

## 2. Owner decision register

For each row, the owner must record: **Decision = APPROVE / REJECT / DEFER / NOT_APPLICABLE**, exact rationale, alternatives considered, scope, effective date, accountable approver/reviewer, supporting evidence links and any conditions. Blank means pending; no default is implied.

| ID | Decision area | Required owner decision | Current status |
|---|---|---|---|
| D008-01 | Transport topology | Choose/confirm transport boundary: database-outbox polling only, broker-backed, managed queue, direct delivery, or a documented hybrid. Identify which event families use which path. | PENDING |
| D008-02 | Broker and deployment boundary | If a broker/queue is selected, identify product/service, ownership, environment boundary, network trust, tenancy/isolation, availability and operational responsibility. Explicitly decide whether any broker is out of scope for Level 3. | PENDING |
| D008-03 | Schema source of truth | Select the authoritative schema repository and format (for example JSON Schema, Avro, Protobuf, AsyncAPI-linked schemas, or another approved standard); define how registry identifiers map to concrete versions. | PENDING |
| D008-04 | Schema registry | Decide whether a runtime schema registry is required, which system owns it, whether producers/consumers validate at build time, publish time and/or consume time, and how registry outages behave. | PENDING |
| D008-05 | Versioning and compatibility | Define major/minor/patch semantics, backward/forward/full compatibility, unknown-field behavior, breaking-change process, deprecation windows, sunset and consumer migration evidence. | PENDING |
| D008-06 | Canonical envelope | Approve required envelope fields, field types, naming, uniqueness scope, serialization and evolution rules. | PENDING |
| D008-07 | Identity and scope stamping | Decide trusted producer authentication and mandatory tenant/application scope by event family. Define how consumers validate producer identity and reject scope mismatch. | PENDING |
| D008-08 | Producer ownership | Assign accountable service/team/role, code location, schema owner, operational owner and change authority to every event type. | PENDING |
| D008-09 | Consumer ownership | Assign each consumer, business purpose, service identity, allowed event types, tenant/application boundary, idempotency/inbox mechanism and support owner. | PENDING |
| D008-10 | Naming and catalogue | Approve canonical event naming, aggregate naming, domain ownership, registry-ID mapping and deprecation/alias rules. | PENDING |
| D008-11 | Ordering and partitioning | Define whether ordering is required globally, per tenant, per aggregate or not guaranteed; select partition/key and sequence/version strategy; specify out-of-order handling. | PENDING |
| D008-12 | Delivery semantics | Approve delivery semantics separately for each transport/outbox path. Do not use “exactly once” unless the end-to-end boundary and proof obligations are precisely defined. | PENDING |
| D008-13 | Outbox boundaries | Confirm whether capability and workflow outboxes remain separate, their producer domains, dispatch ownership, transaction guarantees and any approved bridge between them. | PENDING |
| D008-14 | Consumer deduplication | Define durable inbox/receipt schema, event-ID uniqueness scope, retention, transactional side-effect boundary and duplicate/replay behavior. | PENDING |
| D008-15 | Retry and poison messages | Approve retry classification, backoff/jitter, attempt/time limits, poison-message quarantine/dead-letter behavior, operator intervention and safe redrive. | PENDING |
| D008-16 | Replay authorization | Define who may replay, scope and filters, approval/SoD, audit trail, rate limits, replay idempotency and evidence required before/after replay. | PENDING |
| D008-17 | Payload classification | Approve data classification, minimization, field allowlists, size limits, encryption, redaction and prohibition of secrets/credentials/payment data or unnecessary personal data. | PENDING |
| D008-18 | Webhook boundaries | Decide inbound/outbound webhook applicability, signature/authentication, timestamp/replay window, dedupe, tenant resolution, inbox durability and failure response. Coordinate with D-007; no live webhook is implied. | PENDING |
| D008-19 | Retention and deletion | Set event, schema, delivery-attempt, inbox, dead-letter and replay-evidence retention; define legal hold, deletion, archival and restore requirements. | PENDING |
| D008-20 | Operations and observability | Assign service ownership and approve backlog/lag/failure/age thresholds, dashboards, alert routing, runbooks, capacity and incident escalation. | PENDING |
| D008-21 | Restore and rebuild | Define recovery of transport, schema registry, outbox/inbox, dead-letter and consumer projections; determine replay/rebuild order and integrity checks. | PENDING |
| D008-22 | Six-pattern mapping | Confirm which event families are required for each XX01–XX06 pattern, while leaving requirement-level applicability and exceptions to D-011. | PENDING / D-011 DEPENDENCY |

## 3. Canonical envelope — proposal for decision, not an approved contract

The following is a candidate envelope for owner review. It must not be treated as an implementation requirement until D-008 and relevant dependent decisions are approved.

| Field | Candidate rule | Owner disposition |
|---|---|---|
| eventId | Stable immutable event identity; define global vs tenant/application-scoped uniqueness and storage constraint. | PENDING |
| eventType | Canonical namespaced domain event name; immutable once published. | PENDING |
| eventVersion | Explicit schema version; distinguish schema version from producer build version. | PENDING |
| occurredAt | UTC RFC 3339 occurrence time; define source clock and precision semantics. | PENDING |
| producer | Authenticated service identity; never trust an arbitrary payload claim. | PENDING |
| tenantId | Mandatory for tenant-owned events; stamped from trusted server context. | PENDING |
| applicationId | Mandatory only for application-scoped domains; do not force it into tenant-only capability contracts without D-009 alignment. | PENDING |
| aggregateType / aggregateId | Typed aggregate identity; decide whether a monotonic aggregate sequence/version is required. | PENDING |
| correlationId / causationId | Trace request and causal predecessor; metadata is never authorization. | PENDING |
| requirementId | Include where approved requirement-level lineage exists; do not assume every event maps to one requirement. | PENDING |
| payload | Event-specific schema with explicit classification, minimization, limits and compatibility policy. | PENDING |

Candidate envelope JSON:

```json
{
  "eventId": "stable-unique-id",
  "eventType": "domain.event.name",
  "eventVersion": 1,
  "occurredAt": "2026-12-20T12:00:00.000Z",
  "producer": "authenticated-service-identity",
  "tenantId": "trusted-tenant-id",
  "applicationId": "when-domain-is-application-scoped",
  "aggregateType": "domain-aggregate",
  "aggregateId": "aggregate-id",
  "aggregateVersion": 1,
  "correlationId": "request-correlation-id",
  "causationId": "optional-parent-event-id",
  "requirementId": "when-approved-and-applicable",
  "payload": {}
}
```

## 4. Event catalogue and ownership matrix to complete

No producer or consumer owner is inferred below. Owners must populate exact service/team, accountable role, source path, schema reference, consumer identity and operational contact.

| Registry family | Source-observed position | Required catalogue disposition |
|---|---|---|
| XX01 — EVENT:material-lifecycle | AUTHORITATIVE_RECORD_CREATED / UPDATED / DELETED observed in governed capability store. | Confirm canonical names, schema, producer, consumers, aggregate sequence and lifecycle coverage. |
| XX02 — EVENT:authorization-audit | AUTHORIZATION_POLICY_CREATED observed; authorization decision event not established in inspected store. | Decide policy-change vs allow/deny decision event vs audit-only records; map owners and consumers. |
| XX03 — EVENT:validation-outcome | No outbox producer identified in inspected capability implementation. | D-011 applicability decision; if required, define event producer, validation/rule-set version and stable issue-code schema. |
| XX04 — EVENT:audit-material-event | Audit evidence append/read exists; no dedicated standalone append event producer established. | Decide minimized notification vs authoritative retrieval-only model; preserve audit store as evidence authority. |
| XX05 — EVENT:exception-lifecycle | EXCEPTION_CREATED / EXCEPTION_TRANSITIONED observed. | Confirm lifecycle vocabulary, schema, sequence, resolution/compensation outcomes and consumer responsibilities. |
| XX06 — EVENT:report-refresh | GOVERNED_REPORT_PUBLISHED observed; refresh-start/failure events not established. | Confirm publication-only vs full refresh lifecycle, freshness semantics, lineage and consumers. |

Required event catalogue columns: registryContractId; canonicalEventType; schemaId; schemaVersion; producerService; producerOwner; aggregateType; tenant/application scope; classification; consumers; consumerOwner; orderingKey; deliveryPath; deliverySemantics; idempotency/inboxKey; retry/dead-letter policy; retention; replay policy; observability/runbook; lifecycle status; approval evidence.

## 5. Transport and delivery contract questions

### 5.1 Transport selection
- Is the durable outbox the authoritative handoff, with transport adapters downstream?
- Does each event family remain database-polled, or is a broker/queue required?
- Is transport internal-only, cross-service, partner-facing or external?
- Which component owns credentials, network policy, encryption, availability and incident response?
- What is the behavior when transport or schema registry is unavailable?

### 5.2 Atomicity and outbox separation
- Preserve the existing distinction between the tenant-scoped capability outbox and tenant+application-scoped workflow outbox.
- Do not collapse their tables, event facts, delivery state or guarantees by documentation shorthand.
- Confirm each producer's business transaction/outbox atomicity and identify any event that is not transactionally coupled to its source mutation.
- Define dispatch ownership and any bridge/republisher as a separately authorized component.
- A committed outbox row means durably queued, not externally delivered or consumed.

### 5.3 Delivery and consumer effects
- Define the guarantee at each hop: database → dispatcher, dispatcher → transport, transport → consumer, consumer → business side effect.
- If at-least-once, require stable event identity and durable consumer deduplication.
- Define the atomic boundary between recording an inbox receipt and applying the consumer side effect.
- Define duplicate, delayed, reordered, expired, malformed and unknown-version behavior.
- Do not claim exactly-once end-to-end merely because a broker or database has a local transaction feature.

### 5.4 Retry, dead-letter and replay
- Distinguish transient, permanent, policy-denied and ambiguous failures.
- Approve bounded retry schedule, jitter, attempt and elapsed-time caps, quarantine, alerting and manual remediation.
- Require tenant/application-scoped dead-letter visibility and replay authorization.
- Replay must retain original event identity and provenance or explicitly define a new replay identity; consumer side effects must remain idempotent.
- Audit who requested, approved, executed and verified a replay, with reason and result.

## 6. Security, privacy and trust controls

Owners must decide and evidence:
1. Authenticated producer identity, key/credential custody and rotation.
2. Consumer authentication and per-event authorization.
3. Trusted tenant/application stamping and independent consumer-side scope checks.
4. Field-level classification, minimization and explicit payload allowlists.
5. Exclusion of secrets, credentials, access tokens, payment-card/bank data and unnecessary personal data.
6. Payload size, schema validation, canonical serialization and injection-safe handling.
7. Encryption in transit and at rest, key ownership and access logging.
8. Cross-tenant isolation for delivery, inbox, dead-letter, replay, metrics and support tooling.
9. Audit of schema changes, subscriptions, access changes, replay and administrative actions.
10. Retention, legal hold, erasure and backup/restore alignment with D-013 and data governance.

Event metadata such as tenantId or producer name is not proof of identity or authorization. Consumers must validate trusted transport identity and scope before processing.

## 7. Ordering and concurrency

Owner must choose the ordering scope and define:
- Partition/key derivation (for example aggregate identity, only if approved).
- Aggregate sequence source and behavior for missing/duplicate sequence.
- Concurrent publisher and consumer behavior.
- Whether events from different aggregates may interleave.
- Out-of-order detection, buffering, retry or reconciliation.
- Whether consumers may process concurrently within one aggregate.
- How aggregate version conflicts are surfaced and repaired.

No global or per-aggregate ordering guarantee is claimed by current source inventory.

## 8. Proposed acceptance scenarios — not executed

| ID | Scenario | Expected result to approve |
|---|---|---|
| D008-AT-01 | Producer submits event with forged tenant/application identity | Trusted context wins or request is rejected; no cross-scope event is persisted. |
| D008-AT-02 | Producer identity is unknown or revoked | Publication is denied and security evidence is recorded. |
| D008-AT-03 | Event payload contains prohibited secret/PII field | Schema/classification control rejects or safely redacts according to approved policy. |
| D008-AT-04 | Producer writes business mutation and outbox insert fails | Source transaction rolls back where atomicity is required. |
| D008-AT-05 | Schema registry unavailable during publish/consume | Approved fail-closed/cache policy is followed; no unvalidated event silently passes. |
| D008-AT-06 | Consumer receives unsupported major schema version | Event is quarantined/rejected safely with traceable reason. |
| D008-AT-07 | Additive optional field is introduced | Existing consumers behave according to approved compatibility policy. |
| D008-AT-08 | Same event delivered more than once | Durable inbox/idempotency prevents duplicate business effect. |
| D008-AT-09 | Events for one aggregate arrive out of order | Consumer follows approved sequence/reconciliation policy; no silent state regression. |
| D008-AT-10 | Two workers race to claim one outbox event | Only valid claim owner can acknowledge; stale claim is fenced where applicable. |
| D008-AT-11 | Transient transport failure occurs | Bounded retry and backoff operate; failure is observable. |
| D008-AT-12 | Poison event exhausts retry budget | Event is quarantined/dead-lettered and routed to the approved owner. |
| D008-AT-13 | Unauthorized operator requests replay | Replay is denied and audited. |
| D008-AT-14 | Authorized replay is approved | Scope, reason, approver, original identity, attempt and result are recorded; duplicate effects are prevented. |
| D008-AT-15 | Consumer is unavailable beyond retention window | Recovery behavior is explicit; no silent data loss or unbounded retention. |
| D008-AT-16 | Cross-tenant user queries inbox/dead-letter data | No cross-tenant disclosure or replay is possible. |
| D008-AT-17 | Schema deprecation reaches its sunset | Consumer inventory and migration evidence satisfy approved retirement gate. |
| D008-AT-18 | Broker/transport is restored from outage | Backlog drains within approved targets and ordering/dedupe invariants hold. |
| D008-AT-19 | Capability and workflow outbox events are processed | Their separate scope, persistence and delivery contracts remain intact. |
| D008-AT-20 | XX02/XX03/XX04/XX06 candidate event is produced | Behavior matches the separately approved D-011 applicability disposition. |

All scenarios are design proposals. None is execution evidence or UAT evidence.

## 9. Dependencies and decision sequencing

| Decision | Dependency |
|---|---|
| D-007 API contract authority/conformance | Producer/consumer API identity, webhook boundaries, external contract and route ownership. |
| D-009 data scope | Tenant-only capability vs tenant+application workflow boundaries and persistence/inbox scope. |
| D-011 event applicability | Which requirements/patterns actually require events; D-008 must not decide this implicitly. |
| D-012 security risk method | Classification, threat controls, risk acceptance and security review. |
| D-013 audit custody | Event evidence, replay audit, retention, integrity, export and legal hold. |
| D-014 recovery/compensation | Retry, poison event, reconciliation, replay and compensation authority. |
| D-019 acceptance mapping | Requirement-specific event acceptance oracles and test mapping. |

## 10. Owner disposition record

Complete for the decision as a whole and attach per-row decisions where necessary.

- Decision outcome: **PENDING**
- Approved transport and deployment boundary: **NOT RECORDED**
- Approved schema source/registry and version policy: **NOT RECORDED**
- Approved canonical envelope: **NOT RECORDED**
- Approved producer/consumer catalogue: **NOT RECORDED**
- Approved ordering/delivery/deduplication/replay policy: **NOT RECORDED**
- Approved classification/retention/operations policy: **NOT RECORDED**
- Architecture Owner (name, authority evidence): **PENDING**
- Integration Owner (name, authority evidence): **PENDING**
- Security/Privacy reviewer (where required): **PENDING**
- Data/Audit/Operations reviewers (where required): **PENDING**
- Decision date/effective version: **PENDING**
- Evidence links and conditions: **PENDING**

No approval is implied by preparing or committing this worksheet.

## 11. Explicit non-actions and exit criteria

No broker or schema registry was selected, provisioned or configured. No event was published; no worker, dispatcher, broker, webhook or consumer was activated; no database was queried or changed; no migration, test, external integration or deployment was run; no owner decision or approval was recorded; no cloud resource was provisioned.

D-008 can be closed only when the accountable owners record decisions for applicable rows, attach an approved event catalogue and schema/version policy, assign producer/consumer and operational ownership, reconcile D-011 applicability and dependent security/data/audit/recovery decisions, and identify exact implementation/test evidence required. This worksheet alone does not close L3-05 or L3-07.

**Business UAT remains HOLD — NOT AUTHORIZED. Level 4 remains deferred until after UAT.**
