# F-001 — Runtime Command, Response and Event Contracts

**Status:** Proposed contract for product, API, architecture, security and operations review.  
**Evidence boundary:** Reference design only; not deployed routes, OpenAPI, runtime implementation or executed tests. No API, database, worker, broker, migration or deployment is authorized.

## 1. Contract boundaries

F-001 interactions separate three channels:
1. **Command:** authenticated request for one state transition or durable scheduling action.
2. **Command result:** synchronous rejection or durable acceptance receipt. Acceptance means recorded durably, not that downstream work completed.
3. **Event:** immutable fact emitted after the corresponding transition commits. Delivery is at least once; consumers deduplicate.

Queries/read models are separate and non-mutating. A command must not return accepted unless command and idempotency state are durable.

## 2. Common command envelope

Illustrative JSON:

```json
{
  "commandId": "cmd_01JEXAMPLE0000000000000001",
  "commandType": "workflow.instance.start",
  "contractVersion": "1.0",
  "idempotencyKey": "stable-client-retry-key",
  "correlationId": "corr_01JEXAMPLE0000000000000001",
  "causationId": null,
  "aggregate": {
    "type": "workflow-definition",
    "id": "purchase-approval",
    "expectedVersion": 7
  },
  "payload": {
    "definitionVersion": 7,
    "inputSchemaVersion": "1.0.0",
    "input": {
      "requestReference": "REQ-2026-001",
      "requestedAmount": "12500.00",
      "currency": "INR"
    }
  }
}
```

Trusted tenant ID, application ID, actor/service identity, roles and permissions are deliberately absent. The server derives them from authenticated execution context and authoritative assignments. Caller-supplied scope/identity fields never override trusted context.

Common rules:
- `commandId` uniquely identifies one submitted command; `idempotencyKey` remains stable across retries of the same intended mutation.
- Idempotency scope includes trusted tenant, application, command type and authenticated principal/service as approved policy requires. Cross-scope collisions must not reveal record existence.
- Store a canonical request digest. Same key and same digest returns original receipt/result; same key with a different digest returns conflict.
- Mutations against an existing aggregate require `expectedVersion`; start binds to an exact published definition version and digest.
- Correlation/causation IDs are trace metadata, not authorization.
- Server timestamps establish acceptance/commit ordering; client timestamps are informational.
- Unknown fields and unsupported contract versions fail closed. Payload size is bounded.
- Authorization is checked at receipt and again when delayed work executes.
- A durable acceptance receipt does not imply business completion.

## 3. Command catalogue

| Command | Purpose | Preconditions | Durable result |
|---|---|---|---|
| StartInstance | Start a process | Start permission; enabled immutable definition; valid input schema; idempotency | Instance ID and pinned versions |
| EvaluateNode | Evaluate pure condition/transformation | Trusted engine identity; pinned AST/evaluator/schema; bounded budget | Typed result or stable error; no external side effect |
| ScheduleTimer | Persist deadline/timer | Engine authority; valid policy/calendar version; unique timer identity | Timer ID and due-policy reference |
| CompleteTask | Complete human task | Current assignment; action-time permission; expected task version; valid output/evidence | Task transition and resulting event |
| SuspendInstance | Stop new scheduling | Suspend authority; reason; expected version | Suspended state and record |
| ResumeInstance | Resume eligible scheduling | Resume authority; expected version; revalidation | Runnable/waiting state and record |
| CancelInstance | Request cancellation/cleanup | Cancel authority; reason; expected version | Accepted cancellation; cleanup may remain pending |
| RetryAttempt | Retry eligible failure | Retry authority/policy; budget; stable operation identity; reconcile ambiguity first | New attempt or denial |
| ReconcileException | Resolve uncertain external outcome | Reconciliation authority; authoritative evidence reference; current operation version | Reconciled state or NEEDS_ATTENTION |
| Compensate | Execute approved compensating action | Separate authority; approved plan; idempotency; reconciled target state | Compensation action record/outcome |

This catalogue does not imply that every command is a public HTTP endpoint. Internal commands require trusted service identities. Routes, roles and command availability need API registry and authority-matrix approval.

## 4. Command payload examples

### StartInstance

```json
{
  "definition": {
    "definitionId": "purchase-approval",
    "version": 7,
    "digest": "sha256:illustrative-digest"
  },
  "inputSchema": {
    "id": "eper.f001.process-input",
    "version": "1.0.0",
    "digest": "sha256:illustrative-schema-digest"
  },
  "input": {
    "requestReference": "REQ-2026-001",
    "requestedAmount": "12500.00",
    "currency": "INR"
  }
}
```

Start must pin definition, schema, expression/evaluator/function and policy versions. Retries cannot silently resolve to a newer version.

### CompleteTask

```json
{
  "taskId": "task_01JEXAMPLE0000000000000001",
  "expectedTaskVersion": 4,
  "outcome": "COMPLETED",
  "outputSchemaVersion": "1.0.0",
  "output": {
    "reviewNote": "Supporting evidence checked",
    "evidenceReferences": ["evidence_01JEXAMPLE0000000000000001"]
  }
}
```

Server resolves actor/assignment from trusted context, rechecks permission and assignment, validates evidence scope/schema and commits transition/audit/outbox consistently where supported. Stale version returns conflict and must not destroy safe user-entered content.

### RetryAttempt

```json
{
  "operationId": "op_01JEXAMPLE0000000000000001",
  "failedAttempt": 2,
  "retryReasonCode": "TRANSIENT_DEPENDENCY_FAILURE",
  "evidenceReference": "incident-evidence_01JEXAMPLE0000000000000001"
}
```

Validation, authorization, permanent schema and policy failures are not retryable. If a side effect may have occurred, reconcile first. Retry is not a new business iteration unless explicitly modeled.

### ReconcileException

```json
{
  "operationId": "op_01JEXAMPLE0000000000000001",
  "observedOutcome": "CONFIRMED_SUCCEEDED",
  "authoritativeEvidenceReference": "provider-status_01JEXAMPLE0000000000000001",
  "reconciliationReasonCode": "AUTHORITATIVE_STATUS_CONFIRMED"
}
```

Evidence must resolve through an authorized scope-checked evidence service. Caller assertion alone is not authoritative. Conflicting/unavailable evidence leaves the operation unresolved.

### Compensate

```json
{
  "compensationPlanId": "purchase-reversal-plan",
  "compensationPlanVersion": 2,
  "targetOperationId": "op_01JEXAMPLE0000000000000001",
  "approvedActionReference": "approval_01JEXAMPLE0000000000000001",
  "reasonCode": "BUSINESS_REQUEST_REVERSED"
}
```

Compensation is a separate business action, not hidden rollback. It requires separate authority, policy approval, idempotency and reconciled target state. Partial completion remains visible.

## 5. Command result contract

A durable acceptance receipt (illustrative):

```json
{
  "commandId": "cmd_01JEXAMPLE0000000000000001",
  "commandStatus": "ACCEPTED",
  "acceptedAt": "2026-12-18T10:00:00Z",
  "operationId": "op_01JEXAMPLE0000000000000001",
  "aggregate": {
    "type": "process-instance",
    "id": "pi_01JEXAMPLE0000000000000001",
    "version": 1
  },
  "correlationId": "corr_01JEXAMPLE0000000000000001"
}
```

Accepted is not completed. Caller follows an authorized read model or receives subsequent events. Proposed stable errors: VALIDATION_FAILED, CONTRACT_VERSION_UNSUPPORTED, AUTHENTICATION_REQUIRED, AUTHORIZATION_DENIED, SCOPE_NOT_FOUND (avoid existence disclosure), IDEMPOTENCY_CONFLICT, VERSION_CONFLICT, INVALID_STATE_TRANSITION, POLICY_UNAVAILABLE, DEPENDENCY_UNAVAILABLE, OUTCOME_UNKNOWN, RETRY_NOT_PERMITTED, RECONCILIATION_REQUIRED, COMPENSATION_NOT_APPROVED and RESOURCE_BUDGET_EXCEEDED.

Responses expose safe codes/correlation IDs only; no secrets, restricted values, stack traces or cross-tenant existence. HTTP mappings remain governed by platform API standards.

## 6. Event envelope and delivery

Illustrative event:

```json
{
  "eventId": "evt_01JEXAMPLE0000000000000001",
  "eventType": "workflow.instance.started",
  "eventVersion": "1.0",
  "occurredAt": "2026-12-18T10:00:00Z",
  "recordedAt": "2026-12-18T10:00:00Z",
  "producer": "eper.workflow-orchestrator",
  "tenantScope": "server-stamped-scope-reference",
  "applicationScope": "server-stamped-scope-reference",
  "aggregate": {
    "type": "process-instance",
    "id": "pi_01JEXAMPLE0000000000000001",
    "version": 1
  },
  "correlationId": "corr_01JEXAMPLE0000000000000001",
  "causationId": "cmd_01JEXAMPLE0000000000000001",
  "data": {
    "definitionId": "purchase-approval",
    "definitionVersion": 7,
    "definitionDigest": "sha256:illustrative-digest"
  },
  "dataClassification": "INTERNAL"
}
```

Scope is stamped by trusted producer infrastructure, never copied from caller payload. Event data is purpose-limited; sensitive values are excluded or replaced with authorized evidence references.

Proposed event catalogue:
- `workflow.instance.started`
- `workflow.instance.state_changed`
- `workflow.node.scheduled`
- `workflow.node.evaluated`
- `workflow.task.created`
- `workflow.task.completed`
- `workflow.approval.decided`
- `workflow.timer.scheduled`
- `workflow.timer.elapsed`
- `workflow.exception.raised`
- `workflow.exception.reconciled`
- `workflow.retry.scheduled`
- `workflow.instance.suspended`
- `workflow.instance.resumed`
- `workflow.instance.cancellation_requested`
- `workflow.compensation.updated`
- `workflow.instance.completed`
- `workflow.instance.needs_attention`

These names are proposals, not claims of existing producers.

Delivery rules:
- Persist event with aggregate transition in the same transaction/outbox boundary where supported.
- Delivery is at least once; consumers deduplicate by eventId and validate producer/type/version.
- Aggregate version gives per-aggregate ordering evidence, not global order.
- Consumers are idempotent; missing events are not inferred as success.
- Retry/dead-letter/replay retains eventId and causation; replay is audited.
- Outbox publication is not proof of consumer processing; acknowledgement is separate.
- Breaking schema changes require a new event version and consumer compatibility plan.
- Retention, encryption, archive and replay authority require separate governance.

## 7. Transaction, concurrency and security rules

- Aggregate mutation uses expected version and an atomic state transition.
- Idempotency record, command outcome and aggregate transition commit consistently; if stores differ, a documented recovery protocol is required.
- Rejected transitions emit no success event.
- Worker claim/lease uses fencing; stale workers cannot commit.
- A queued command is visibly pending; acceptance does not imply aggregate completion.
- Cancel/complete, timeout/complete and duplicate approval races resolve through one authoritative version/fence outcome.
- Timers have stable IDs and duplicate-delivery protection.
- Consumer side effects use their own idempotency identity; eventId alone does not promise external exactly-once behavior.
- Reconcile ambiguous external outcomes before retry or compensation.
- Recheck authorization at delayed execution; revocation after queueing must apply.
- Apply classification/redaction to commands, events, logs and read models. Correlation IDs are not identity or proof of delivery.

## 8. Proposed acceptance scenarios (not executed)

| ID | Scenario | Expected result |
|---|---|---|
| CMD-001 | Start repeats with same key and digest | Original receipt; one instance |
| CMD-002 | Same key reused with different payload | Conflict; no second mutation |
| CMD-003 | Caller forges tenant/application/actor | Trusted server context prevails |
| CMD-004 | Unpublished/changed definition digest submitted | Rejected; no version substitution |
| CMD-005 | CompleteTask uses stale expected version | Conflict; no overwrite |
| CMD-006 | Assignment revoked after task page opens | Denied at submission |
| CMD-007 | Command accepted while worker unavailable | Durable pending receipt; not completed |
| CMD-008 | Cancel races with task completion | One authoritative outcome |
| CMD-009 | Timer delivery duplicated | One logical timer transition |
| CMD-010 | Retry requested for permanent validation failure | Retry denied |
| CMD-011 | Retry requested while provider outcome unknown | Reconciliation required |
| CMD-012 | Reconciliation evidence missing/conflicting | Remains unresolved/NEEDS_ATTENTION |
| CMD-013 | Compensation lacks separate approval | Denied; no side effect |
| CMD-014 | Compensation partially completes | Partial state; not COMPENSATED |
| CMD-015 | Event delivered more than once | Consumer deduplicates by eventId |
| CMD-016 | Unsupported event schema version | Safe quarantine; no guessed interpretation |
| CMD-017 | Event published but consumer not acknowledged | UI does not claim consumer completion |
| CMD-018 | Stale worker commits after fence changes | Commit rejected |
| CMD-019 | Authorization revoked before delayed execution | Worker denies action |
| CMD-020 | Event/log includes restricted field | Excluded or redacted |
| CMD-021 | Unauthorized operator requests replay | Replay denied and audited |
| CMD-022 | Unsupported command contract version | Stable version error |
| CMD-023 | Mutable command omits expected version | Request rejected |
| CMD-024 | Command payload exceeds limit | Bounded rejection |

## 9. Decisions and implementation gates

Owners must ratify public/internal command boundaries, route names and HTTP mapping, idempotency scope, aggregate version ownership, command persistence/outbox transaction boundary, event registry/schema governance, event ordering/retention, consumer inventory/replay authority, service identities, authorization matrix, classification/redaction and API compatibility policy.

Before implementation claims require approved OpenAPI/JSON Schema, threat review, command/event registry entries, consumer contracts, exact-head CI, local PostgreSQL concurrency/idempotency/fencing evidence and observability/recovery evidence.

## 10. Non-actions

Documentation/design only. No API routes, handlers, producers/consumers, outbox workers, database schema, migrations, credentials, provider integrations, tests, CI, deployment or cloud resources were changed or run. Business UAT remains HOLD — NOT AUTHORIZED.
