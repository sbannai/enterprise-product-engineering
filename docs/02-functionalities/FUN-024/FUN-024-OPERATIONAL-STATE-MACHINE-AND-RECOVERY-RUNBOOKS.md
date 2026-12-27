# FUN-024 — Operational state machine, recovery and runbooks

**Status:** Proposed operational design; owner decisions and implementation evidence pending.
**Classification:** Supplemental FUN-024 package; outside the controlled 46-item register pending portfolio-owner decision.
**Business UAT:** HOLD — NOT AUTHORIZED.

## 1. Purpose and boundary

This document defines the operational control plane required to run workflow-driven business actions safely: execution claims, lease expiry, worker takeover, bounded retry, dead-letter handling, reconciliation, manual intervention, escalation and evidence preservation.

This is a design/runbook specification only. It does not assert that a dedicated reconciliation service, operator console, provider adapter, alerting integration, pause control or compensation workflow currently exists. Existing source observations are limited to the workflow outbox lease/attempt/fencing model and action-approval execution claim/lease contracts described in the parent specification.

No runtime, database, queue, worker, credential, provider, network, deployment or cloud changes are included. Retry ceilings, lease durations, backoff schedules, retention windows, alert thresholds and service-level objectives must be set by accountable owners; no numeric defaults are invented here.

## 2. Operational invariants

1. A durable execution or outbox identity is retained across delivery attempts and recovery.
2. A lease grants temporary ownership, not permission to bypass authorization or approval.
3. Claim generation/fencing prevents an expired worker from committing acknowledgements or outcomes after takeover.
4. Every retry is bounded by an owner-approved policy and uses the same idempotency identity and immutable request digest.
5. A timeout after a possible external side effect is UNKNOWN, not FAILED.
6. Unknown outcomes enter reconciliation; they are not blindly retried or assigned a new idempotency key.
7. Provider acceptance/queued status is not business completion.
8. Dead-letter replay is a new authorized operator decision over the original event/execution identity, not a database edit.
9. Compensation is a separate business action with its own proposal, authorization, approval and audit chain, linked to the original.
10. Tenant/application scope, least privilege, privacy minimization and audit continuity apply to every operator and automated transition.
11. Operator controls cannot mutate canonical records directly or skip domain validation.
12. If mandatory policy, audit, provider evidence or scope checks are unavailable, hold/quarantine rather than dispatch.

## 3. Proposed execution and outbox state machines

See editable workflows/FUN-024-operational-state-machines.mmd.

Execution states (proposed): READY; CLAIMED; DISPATCHING; ACCEPTED_PENDING; SUCCEEDED; FAILED_FINAL; OUTCOME_UNKNOWN; RECONCILING; RECONCILED_SUCCEEDED; RECONCILED_NOT_APPLIED; DEAD_LETTERED; CANCELLED_BEFORE_DISPATCH; COMPENSATION_REQUIRED; COMPENSATED_PARTIAL; COMPENSATED_COMPLETE.

Outbox states (proposed): PENDING; CLAIMED; DELIVERED; RETRY_WAIT; DEAD_LETTERED; QUARANTINED. Delivery is at-least-once. Delivered means the consumer durably accepted/processed the event contract, not that a provider-side business action completed.

These labels are a target operational vocabulary. Map them to actual persisted enums only after code and schema owners approve an explicit compatibility map.

## 4. Lease, claim and fencing rules

- Claim acquisition is atomic and scoped by tenant, application and work identity.
- A claim records worker identity, claim generation, lease expiry, attempt identity and acquisition time.
- Each takeover increments a monotonic generation or uses an equivalently strong fencing token.
- Every heartbeat, state update, acknowledgement and result write proves ownership of the current generation.
- A stale worker may finish an in-flight network request, but cannot commit a result or acknowledgement after losing its claim.
- Lease expiry alone does not prove that the prior worker stopped or that an external request was not sent.
- Before takeover dispatch, determine whether the prior attempt crossed the external-send boundary. If it may have, reconcile first.
- Clock source, lease duration, heartbeat interval, grace period and maximum claim age are owner-defined and tested under clock skew and worker pause.

## 5. Retry and backoff policy

| Class | Examples | Required disposition |
|---|---|---|
| Permanent contract | Invalid schema, unsupported action, hash mismatch | No retry; reject/quarantine |
| Authorization/control | Denied policy, expired approval, consent withdrawn | No retry; return to owner/requester |
| Transient pre-dispatch | Dependency unavailable before request send is proven | Retry only within approved bounded policy |
| Rate limited | Provider explicitly rejects due to quota | Respect provider contract and tenant fairness policy |
| Ambiguous post-dispatch | Timeout, reset, crash after possible send | Reconcile first; no blind retry |
| Definitive provider failure | Authoritative terminal rejection | Final failure or owner-directed new proposal |
| Evidence/audit unavailable | Mandatory evidence store unavailable | Hold/fail closed; do not dispatch |

Retry policy must define retryable error allow-list; maximum attempts; elapsed-time budget; backoff and jitter; provider retry-after handling; per-tenant fairness; circuit-breaker interaction; dedupe-retention compatibility; alert thresholds; and terminal disposition. Values require service and integration owner approval.

The same idempotency key and request digest are retained. A changed body under the same key is a conflict. If receiver dedupe may have expired, automatic replay is blocked pending authoritative reconciliation and owner decision.

## 6. Reconciliation workflow

1. Create a reconciliation record linked to execution, proposal, approval, outbox event, provider operation and correlation/causation identities.
2. Acquire a scoped, fenced reconciliation claim; record operator or service actor.
3. Gather authoritative provider evidence through a certified query/callback or documented manual verification source.
4. Validate provider identity, account/tenant mapping, operation identity, request digest, event authenticity, freshness and evidence integrity.
5. Resolve only to a supported disposition: succeeded, not applied, still pending, conflicting, unverifiable or provider query unavailable.
6. Record evidence reference, source, observed time, reviewer, policy decision and rationale; redact secrets and unnecessary personal data.
7. If succeeded, record authoritative outcome and advance the linked workflow once.
8. If not applied, retry only if original idempotency/dedupe contract remains valid and current authorization/approval/controls are rechecked.
9. If pending, retain hold and schedule owner-defined recheck; do not present completion.
10. If conflicting or unverifiable, quarantine and escalate.
11. Repeated reconciliation of the same evidence is idempotent and does not create duplicate transitions.

## 7. Dead-letter inspection and replay

Inspection is read-only and scope-limited. Display event identity, action class, safe payload summary/digest, failure class, attempt history, claim generations, age, linked workflow/proposal/approval/execution, provider operation reference and reconciliation status. Never display secrets or unrestricted payloads by default.

Replay independently verifies operator identity and permission for tenant/application/action class; reason/ticket; any required second-person approval; original event and payload digest integrity; current proposal/approval validity, revocation/expiry, execution authorization and independent controls; provider idempotency retention and outcome; retry budget, tenant quota and circuit-breaker state; adapter/provider certification and mapping version; and absence of an active claim or conflicting reconciliation.

Replay preserves original event, execution and idempotency identity. It does not reset counters, change payload, bypass a denial, renew approval or synthesize a new provider operation. If a new business intent is needed, create a new proposal through the normal lifecycle.

## 8. Operator action permissions

| Operator action | Required control |
|---|---|
| View queue/summary | Tenant/application scoped read; aggregate view must not leak record details |
| View execution detail | Separate detail permission; redact sensitive fields |
| Pause automated dispatch | Explicit operational permission, scope and reason; does not cancel in-flight requests |
| Resume dispatch | Separate permission; readiness/backlog review; no implicit replay |
| Retry pre-dispatch transient | Scoped permission, current authorization and bounded retry policy |
| Start reconciliation | Scoped permission, claim fencing, reason and evidence source |
| Resolve reconciliation | Higher-trust permission; authoritative evidence and recorded disposition |
| Replay dead-letter | Dedicated permission; dual control where owner policy requires; immutable identity/digest |
| Cancel | Only before dispatch is proven; otherwise reconcile first |
| Request compensation | Create a new action proposal; never reverse original record in place |
| Export evidence | Auditor/compliance permission, purpose, minimization and export audit |
| Change provider/tenant configuration | Separate administrator/security workflow; not an operator queue action |

Conceptual personas are not canonical EPER roles. Product, identity and security owners must map these actions to actual policy grants. Emergency incident coordination does not confer business approval or dispatch authority.

## 9. Escalation and service objectives

Owners must define severity levels, response targets, business-hour coverage, escalation contacts, alert thresholds and service objectives. Do not infer numeric SLAs from this document.

Escalate under owner-defined severity policy when cross-tenant/application data or provider-account mapping is suspected; credentials or personal data appear in logs/events/exports/audit; duplicate financial, communication, publication or customer mutations may have occurred; provider outcome conflicts with internal ledger/audit; stale worker commits after losing a claim; mandatory audit evidence is missing or suspect; dead-letter backlog/reconciliation age breaches approved threshold; provider capability/endpoint/credential scope/adapter mapping drifts; or replay/compensation is requested outside approved authority.

Every escalation records incident ID, affected scope, action class, known/unknown side-effect status, containment, evidence references, owner and next review time.

## 10. Operational runbooks

The companion FUN-024-OPERATIONAL-RUNBOOK-MATRIX.csv lists 12 scenarios, safe first response, prohibited shortcuts, owner handoff and closure evidence. Runbooks are operator guidance proposals, not executed incident procedures.

Common safe sequence: preserve evidence and stop unsafe progression if authorized; establish scope and whether dispatch may have occurred; do not change payload/idempotency/approval/canonical state; identify claim generation and fence stale workers; reconcile possible external effects before retry/cancel/compensate; obtain required owner/security/finance/privacy decision; act only through governed service interface; verify authoritative outcome and audit continuity; close with evidence and residual risk.

## 11. Operator UX and accessibility requirements

The operations console must provide permission-aware queue/detail views; filters for age/state/failure/attempt/provider/adapter/claim/reconciliation; a timeline of claim generations, attempts, policy checks, external request boundary, callbacks and evidence; clear queued/accepted/completed/unknown/quarantined/dead-lettered labels; explicit confirmation and reason capture; a dedicated reconciliation workspace with no ordinary Retry action for ambiguous outcomes; policy-driven dual control; responsive desktop/tablet/mobile layouts; keyboard and screen-reader support; accessible status/error announcements; and no direct database-edit affordances.

## 12. Required telemetry and audit fields

Define owner-approved telemetry for tenant/application references, workflow instance/transition, action/proposal/version/hash, approval/policy version, execution/outbox/reconciliation IDs, worker/service actor, claim generation, attempt, state transition, error class/code, adapter/provider version, provider operation reference, idempotency-key fingerprint (not raw secret), request/result digest, timestamps, trace/correlation/causation, operator reason, evidence reference and disposition.

Never log credentials, access tokens, full payment data, unnecessary personal data or unrestricted business payloads. Compliance/privacy owners define retention, access, integrity, export and deletion policy.

## 13. Owner decisions required before implementation

- Canonical execution/outbox/reconciliation state mapping to persisted enums.
- Lease duration, heartbeat, expiry, fencing and clock-skew assumptions.
- Retry allow-list, ceilings, elapsed budget, backoff/jitter and rate-limit policy.
- Provider idempotency retention and reconciliation evidence contract per adapter.
- Dead-letter retention, inspection visibility and replay authorization/dual-control.
- Pause/resume scope and behavior for in-flight actions.
- Cancellation cutoff and evidence required to prove pre-dispatch.
- Reconciliation operator/reviewer personas, escalation targets and service objectives.
- Compensation action catalogue and domain/finance approval.
- Telemetry schema, audit retention and evidence export controls.
- Operator console ownership, UX assets and accessibility review.

## 14. Acceptance evidence required

Before operational readiness can be claimed, produce approved state-transition table and persisted-enum mapping; lease/fencing concurrency tests and worker pause/crash/restart fault injection; retry/backoff tests for every classified error including rate-limit and dedupe-horizon boundaries; duplicate-delivery and idempotency tests; provider sandbox evidence for accepted/pending/completed/failed/unknown semantics; reconciliation replay/idempotency/conflict/outage tests; dead-letter access-control/dual-control/immutable replay/audit tests; tenant fairness and cross-scope negative tests; secret redaction, telemetry minimization, audit integrity and export tests; operator UX desktop/tablet/mobile and accessibility review; exact commit SHA and exact-head CI/test evidence; owner approvals and provider certification; and explicit business acceptance after all gates.

## 15. Non-actions and status

- Operational states, runbooks, permissions and retry policy are proposals.
- No numeric retry, lease, retention, alert or SLA thresholds are invented.
- No operator UI, worker, queue, reconciliation service, adapter, credential or provider is implemented or activated.
- No live dispatch, replay, cancellation, compensation or business record mutation occurred.
- No tests or CI checks were run for this documentation-only increment.
- Business UAT remains **HOLD — NOT AUTHORIZED**.