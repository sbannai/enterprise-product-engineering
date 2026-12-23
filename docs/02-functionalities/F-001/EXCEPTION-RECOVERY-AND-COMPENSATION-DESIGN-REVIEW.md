# F-001 — Exception, Recovery and Compensation Design Review

**Review date:** 20-Dec-2026  
**Criterion:** L3-10 — Exception, recovery and compensation  
**Review type:** Source-mapped cross-artifact design review  
**Disposition:** READY FOR REVIEW — PRODUCT / OPERATIONS / SECURITY / INTEGRATION / ARCHITECTURE OWNER REVIEW REQUIRED  
**Authority boundary:** This review does not approve recovery authority, retry policy values, provider contracts, compensation permissions, incident thresholds or operational execution.

## 1. Sources inspected

- `ERROR-RESILIENCE-RECOVERY-DESIGN.md`
- `WORKFLOW-ORCHESTRATION-EXCEPTION-RECOVERY-RECONCILIATION-AND-COMPENSATION.md`
- `WORKFLOW-ORCHESTRATION-LIFECYCLE-APPROVAL-SLA-EXCEPTION-DESIGN.md`
- `WORKFLOW-ORCHESTRATION-RUNTIME-COMMANDS-AND-EVENT-CONTRACTS.md`
- `WORKFLOW-ORCHESTRATION-OBSERVABILITY-DASHBOARDS-ALERTING-AND-SERVICE-LEVEL-REPORTING.md`
- `WORKFLOW-LIFECYCLE-AND-RECOVERY-DESIGN-REVIEW.md`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`

## 2. Executive assessment

The design has a coherent safety model:
- Classify failures before recovery; distinguish permanent, transient, authorization, conflict, integrity, resource-exhaustion and unknown-outcome cases.
- Retry only under a pinned bounded policy, stable operation identity/idempotency and current authorization.
- Treat a timeout after possible external transmission as **unknown**, not as failure or success.
- Reconcile against authoritative provider evidence before replay or compensation.
- Preserve immutable failure/attempt history; quarantine integrity or schema ambiguity.
- Treat dead-letter replay as a privileged, reasoned, audited command.
- Treat compensation as a separate forward-moving business operation, not rollback.
- Keep human intervention explicit, scoped, authorized and evidence-backed.

The implementation and design evidence are mixed. Selected workflow outbox worker mechanics exist in source, including at-least-once delivery, bounded batches, capped exponential backoff, leases, heartbeat, claim-generation fencing, interruption and dead-letter replay. Tenant-scoped exception records and a generic capability outbox have their own, distinct source paths. These are not universal retry, reconciliation or compensation services.

**Conclusion:** recovery principles are implementation-oriented, but provider-specific reconciliation contracts, complete operation/consumer idempotency, authority matrix, exhaustive state transitions, numeric retry policy, timeout/circuit-breaker coverage, manual intervention UX and tested end-to-end recovery remain open.

## 3. Failure taxonomy and state model

The exception/recovery contract distinguishes:
- Validation/permanent and unsupported-schema failures.
- Authentication/authorization and missing approval.
- Optimistic concurrency and idempotency conflict.
- Transient infrastructure/dependency failure and rate limit.
- External outcome unknown.
- Integrity/tampering and scope mismatch.
- Resource exhaustion and unclassified failure.

The proposed exception lifecycle includes DETECTED, RETRY_ELIGIBLE, RETRY_SCHEDULED, RETRYING, RECONCILIATION_REQUIRED, RECONCILING, AWAITING_OPERATOR, COMPENSATION_PROPOSED, COMPENSATION_PENDING_APPROVAL and COMPENSATING. Terminal RESOLVED/CLOSED dispositions require evidence and mandated review, not merely a state label.

The older exception-record model separately lists OPEN, RETRYING, RESOLVED and ESCALATED. These are not necessarily contradictory: the documents describe a simpler persisted exception record and a richer recovery-operation lifecycle. But the mapping between the two state machines is not fully specified. A canonical state-transition matrix must identify aggregate ownership, allowed transitions, terminal states, concurrency version, actor/authority, side effects, emitted events and recovery from partial failure.

## 4. Retry safety and idempotency

The detailed contract correctly requires:
1. A retryable error class/reason under the pinned policy version.
2. An idempotent operation or authoritative proof that it was not applied.
3. Stable operation identity and idempotency key.
4. Current action-time authorization and tenant/application scope.
5. Remaining attempt/time/dependency budget.
6. No unresolved external outcome, integrity incident, cancellation or conflicting operator decision.

It also specifies request/payload digest binding, rejection of same-key/different-payload reuse, durable attempt history, bounded exponential backoff with jitter, provider Retry-After handling subject to policy, and per-tenant/dependency budgets.

The resilience design documents workflow outbox implementation defaults (base retry delay 5 seconds, maximum delay 3,600 seconds, lease duration 60 seconds, with bounds). These are source-level worker defaults, not approved universal business retry policy, provider timeout, external-operation retry guarantee or system-wide SLO. The generic capability outbox has a distinct helper default and delivery lifecycle. Do not merge the two contracts or assume a single retry configuration.

Open:
- Operation-by-operation idempotency identity and retention.
- Provider-specific idempotency guarantees, lookup consistency and settlement windows.
- Retry class/reason allowlist, total window, per-tenant/dependency budgets and approval authority.
- Durable idempotency across every command, consumer and external side effect.
- Exact behavior when a worker crashes after a provider side effect but before local commit.

## 5. Unknown external outcome and reconciliation

The design's strongest safety invariant is reconcile-before-replay:
1. Persist the unknown outcome with operation ID, idempotency key, request digest, provider and correlation references.
2. Freeze automatic replay and dependent actions that assume success/failure.
3. Query authoritative provider status using a stable external reference/idempotency key.
4. Record evidence source, observation time, provider status/version and reconciliation actor.
5. Resolve only to CONFIRMED_APPLIED, CONFIRMED_NOT_APPLIED, CONFIRMED_REJECTED or STILL_UNKNOWN.
6. Retry only after authoritative not-applied evidence and policy/authorization checks.
7. Keep STILL_UNKNOWN contained and route to bounded later reconciliation or authorized intervention.

A provider “not found” response is not conclusive unless the provider contract guarantees the relevant consistency and lookup semantics. Local timeout, missing callback or absence of a local receipt is not proof of non-application.

The command catalogue includes ReconcileException and separates command acceptance from downstream completion. However, provider-specific status APIs, external reference mapping, lookup authority, freshness/consistency guarantees and evidence schemas are not established for every integration. D-014 and provider contract approvals remain blockers.

## 6. Dead-letter, quarantine and replay

The workflow outbox source provides at-least-once delivery, bounded attempts, renewable leases, claim-generation fencing and dead-letter parking. The documented replay path is permission-gated, tenant/application scoped, serialized by scope/idempotency key, reasoned, audited and idempotent for the same event/key; key reuse against another event conflicts. Non-dead-letter replay is rejected.

The broader contract correctly distinguishes:
- **Dead-letter:** exhausted or unprocessable work awaiting controlled disposition.
- **Quarantine:** integrity, signature/checksum, scope, schema or suspected-tampering uncertainty; replay blocked until authorized review.
- **Replay:** a privileged command after diagnosis and remediation, not a generic retry button.

Remaining gaps include a complete producer/consumer and receiver idempotency inventory, canonical quarantine state/authority, replay scope/digest binding, cross-system receiver guarantees, operator dual-control policy and tested recovery from ambiguous acknowledgement.

## 7. Compensation and partial completion

Compensation is explicitly not database rollback or guaranteed inverse. The proposed contract requires:
- Reconcile the original action before proposing compensation.
- Do not compensate an operation confirmed not applied.
- Separate compensation permission and approval where policy requires.
- Prevent the original maker/executor from being the sole checker.
- Bind a compensation plan/version, payload digest, operation ID and idempotency key.
- Give compensation its own attempts, reconciliation and audit history.
- Preserve original history and expose partial compensation/residual exposure.
- Respect dependency ordering; reconcile ambiguous compensation outcome before retry.

This is sound target behavior, but canonical permitted compensation actions, role/approval matrix, maker-checker exception policy, monetary/operational limits, legal constraints and human authority remain unapproved. No compensation execution service or production integration is established by the design documents reviewed.

## 8. Human intervention, incident control and UX

Operators must see what is known, unknown and inferred, with evidence provenance and last checked time. Proposed actions include classify/reclassify, hold/release, retry, reconcile, mark a confirmed outcome with evidence, propose/approve compensation, replay, abandon and close. These are privileged commands, not direct database edits.

Every mutating action requires current authorization, scope checks, reason, idempotency/concurrency safeguards and audit evidence. High-risk/irreversible actions need an affected-operation preview and explicit confirmation. Bulk actions should be disabled by default unless separately governed. A recommendation must never be displayed as a completed recovery.

Observability design distinguishes unresolved external outcomes, reconciliation age, retry exhaustion, dead-letter/quarantine, failed compensation and operator actions. Dashboards must distinguish queued/accepted/proposed from completed, disclose freshness and coverage, and never turn missing data into zero or green. Alerts require approved thresholds, recipient/escalation authority and versioned runbooks.

Open UX evidence includes full role journeys and responsive states for unknown outcome, stale evidence, reconciliation in progress, still unknown, retry exhausted, quarantine, replay denied, compensation pending approval, partial compensation, failed compensation, incident hold and verified closure. Dedicated high-fidelity/editable assets and accessibility review remain governed by L3-12–L3-14.

## 9. Cross-document consistency and gaps

| Concern | Consistent principle | Remaining gap |
|---|---|---|
| Failure classification | Stable reason codes; no blind retry | Canonical taxonomy/state mapping and ownership |
| Retry | Bounded, idempotent, policy-gated | Per-operation/provider policy and approved values |
| Unknown outcome | Reconcile before replay | Provider lookup contracts and evidence quality |
| Worker safety | Lease, fencing, attempt history | Exact-head crash/race/recovery execution evidence |
| Dead-letter | Scoped, audited, idempotent replay | Full receiver dedupe, quarantine authority and dual control |
| Compensation | Separate business action; preserve history | Approved action/role/approval/limit matrix and runtime proof |
| Operator action | Authorized command with reason/audit | Named roles, escalation/on-call and detailed screen journeys |
| Observability | Unknown/partial/stale remain explicit | Approved SLO/alert thresholds, runbook owners and measured baselines |
| Data/events | Durable state, correlation and outbox | Store boundaries, provider event mapping, consumer idempotency and retention |

## 10. Required owner decisions

| Decision | Register ID | Status | Closure evidence |
|---|---|---|---|
| Lifecycle states, transitions and command scope | D-003 | PENDING | Canonical transition/command matrix and exception disposition |
| Approval authority and separation of duties | D-004 | PENDING | Approved role/action/resource/scope, quorum and maker-checker policy |
| SLA/calendar/timer policy | D-005 | PENDING | Approved time/calendar/escalation policy |
| Recovery and compensation authority | D-014 | PENDING | Reconcile/replay/quarantine/restore/compensation/redispatch authority matrix |
| Business service levels/workload | D-015 | PENDING | Approved SLI/SLO and workload model |
| Resilience/accessibility targets | D-016 | PENDING | Approved RTO/RPO and accessibility targets |
| API contract and event governance | D-007 / D-008 | PENDING | Provider-specific command, status and event contracts |
| Independent review and exact-scope sign-off | D-020 | PENDING | Reviewer findings/dispositions and Design Authority decision |

## 11. Verification plan (not executed)

When explicitly authorized, use the existing local/integration test bed and controlled provider test doubles:
1. Permanent/authorization/schema failures are never retried; transient eligible failures obey the pinned policy.
2. Same idempotency key/same digest returns or reconciles the same operation; changed digest conflicts without existence leakage.
3. Crash at each boundary: before send, after send/before response, after provider acceptance/before local commit, after commit/before acknowledgement.
4. Unknown outcomes freeze dependent actions; provider lookup consistency determines whether non-application is conclusive.
5. Concurrent workers, lease expiry, takeover, stale acknowledgement and claim-generation fencing preserve one authoritative state.
6. Attempt budgets, jitter, Retry-After, tenant/dependency quotas and dead-letter thresholds are bounded.
7. Quarantine blocks replay for integrity/schema/scope failures; authorized replay is audited and idempotent.
8. Compensation approval is independent where required; partial/unknown compensation remains visible and is reconciled before retry.
9. Operator authorization is rechecked at action time; unauthorized cross-tenant/application actions fail and are audited.
10. Dashboard/report states correctly distinguish queued, unknown, partial, stale, failed and verified outcomes.

No tests, workers, provider calls, replay, reconciliation, compensation or database operations were executed in this review.

## 12. Review disposition and non-actions

L3-10 remains **READY FOR REVIEW**. The safety principles are coherent and selected workflow outbox/replay mechanics exist in source, but provider-specific reconciliation, end-to-end idempotency, canonical state mapping, owner-approved recovery/compensation authority, policy values, timeout/circuit-breaker coverage, operational UX and exact-head execution evidence remain open. D-014 is the principal owner decision, with D-003/D-004 and integration/API dependencies.

Documentation-only review. No exception records, provider data, credentials, live database or deployment were accessed. No test, worker, retry, replay, reconciliation, compensation, migration, deployment or cloud resource was executed or provisioned. Business UAT remains **HOLD — NOT AUTHORIZED**.
