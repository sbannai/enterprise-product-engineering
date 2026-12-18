# F-001 — Exception, Recovery, Reconciliation and Compensation Contract

**Status:** Proposed functional and technical contract for product, operations, security, finance and architecture review.  
**Evidence boundary:** This document defines target behavior and proposed acceptance scenarios. It does not assert that exception services, retry orchestration, reconciliation workers, dead-letter queues or compensation execution are implemented.

## 1. Purpose and safety principles

This contract governs failures and uncertain outcomes throughout workflow execution. It establishes a safe path from detection to classification, containment, recovery and verified closure.

Non-negotiable principles:
- **Unknown is not failure:** a timeout or lost response does not prove that a side effect did not occur.
- **Reconcile before replay:** when an external outcome is ambiguous, query authoritative evidence or use an approved reconciliation path before retrying.
- **No blind retry:** retries require a classified, retryable failure, bounded policy, idempotency key and current authorization.
- **No false rollback:** compensation is a new business action, not deletion of history or a guaranteed inverse.
- **Preserve evidence:** original error, attempts, external references, state transitions and operator decisions remain auditable.
- **Contain blast radius:** retries, fan-out, concurrency and recovery batches are bounded and tenant/application scoped.
- **Human intervention is controlled:** privileged actions require explicit permission, reason, preconditions and, where required, independent approval.
- **Recovery is resumable:** durable state and idempotency permit safe continuation after worker/process restarts.
- **Fail closed:** if required audit, scope, policy or persistence guarantees are unavailable, do not perform a protected side effect.

## 2. Exception taxonomy

Every exception is classified using a stable, versioned category and reason code. Proposed classes:

| Class | Examples | Default disposition |
|---|---|---|
| VALIDATION | Invalid schema, missing required field, invalid transition | Terminal until input corrected |
| AUTHORIZATION | Denied permission, expired delegation, scope mismatch | Terminal; security review if suspicious |
| CONFLICT | Stale expected version, duplicate conflicting command | Refresh/re-evaluate; never blind retry |
| TRANSIENT_INFRASTRUCTURE | Temporary network/DB/queue unavailability | Bounded retry where safe |
| RATE_LIMIT | Provider throttling or quota | Retry only with provider guidance and bounded backoff |
| DEPENDENCY_UNAVAILABLE | Downstream service unavailable | Retry only if operation is idempotent/reconcilable |
| EXTERNAL_REJECTION | Provider/business rule rejects request | Usually terminal; route to correction or review |
| EXTERNAL_OUTCOME_UNKNOWN | Timeout/disconnect after request may have reached provider | Reconcile before replay |
| INTEGRITY | Checksum mismatch, duplicate identity, invariant violation | Quarantine and investigate; no automatic retry |
| POLICY | SLA/approval/guardrail precondition not met | Wait for authorized state/policy change |
| RESOURCE_EXHAUSTION | Bounded capacity or storage limit reached | Backpressure; controlled recovery |
| INTERNAL_DEFECT | Unhandled exception, invariant breach | Stop affected operation; incident and remediation |
| CANCELLED | Authorized cancellation or superseded work | Terminal disposition, preserve history |

A classification record includes error class, stable reason code, safe operator message, retryability decision, classifier/version, dependency and operation identifiers, correlation/causation IDs, first/last occurrence, sensitivity label and evidence references. Raw secrets, tokens, payment credentials or unrestricted payloads must never be copied into logs or exception text.

## 3. Exception lifecycle and state model

Proposed lifecycle states:
- DETECTED — failure or uncertainty recorded.
- CLASSIFIED — taxonomy, severity and safe disposition assigned.
- CONTAINED — unsafe automatic progression stopped.
- RETRY_ELIGIBLE — policy permits bounded retry.
- RETRY_SCHEDULED — durable retry intent recorded.
- RETRYING — worker owns a valid lease/fencing token.
- RECONCILIATION_REQUIRED — external outcome may already have occurred.
- RECONCILING — authoritative evidence lookup is in progress.
- AWAITING_OPERATOR — automated safe recovery exhausted or human decision required.
- COMPENSATION_PROPOSED — separate compensating action prepared.
- COMPENSATION_PENDING_APPROVAL — required independent approval outstanding.
- COMPENSATING — authorized compensation executing.
- RESOLVED — terminal outcome verified and recorded.
- CLOSED — required operational review/evidence complete.
- ABANDONED — only through explicit authorized disposition; never a silent discard.

State transitions are explicit, versioned and audited. A state label alone does not establish an external business outcome. RESOLVED requires evidence of the terminal disposition: completed, safely not applied, rejected, cancelled, compensated or otherwise owner-approved. CLOSED additionally requires all mandated review and evidence tasks.

## 4. Retry eligibility and policy

Retry is permitted only when all conditions are satisfied:
1. The error class/reason is explicitly retryable under the pinned policy version.
2. The operation is idempotent or its outcome is authoritatively known not applied.
3. A stable idempotency key and operation identity are present.
4. The process/aggregate is still in an eligible state and expected version matches.
5. Tenant/application/resource scope and current authorization are rechecked.
6. Retry budget, attempt limit, elapsed window and dependency-specific rate limits permit another attempt.
7. Required audit and durable scheduling writes can succeed.
8. No unresolved external outcome, integrity failure, cancellation or conflicting operator decision exists.

Retry policy fields include max attempts, total retry window, initial delay, exponential multiplier, maximum delay, jitter strategy, retryable class/reason allowlist, provider retry-after handling, concurrency cap, per-tenant/dependency budget, terminal route and policy version. Values must be explicitly configured and bounded; no universal numeric default is inferred here.

Backoff should use bounded exponential delay with jitter to avoid synchronized retry storms. Honor a valid provider Retry-After value subject to policy maximum. Retry budgets are scoped so one tenant or failing dependency cannot consume all shared capacity. Attempts are durable records; a worker crash must not reset the attempt count or extend the retry window silently.

A retry is a new attempt against the same logical operation identity, not a new business request. A changed payload or material business intent requires a new operation identity and, where applicable, new approval.

## 5. Idempotency and external side-effect safety

Each side-effecting operation has:
- stable logical operation ID;
- idempotency key with documented scope and retention;
- canonical request/payload digest;
- tenant/application and resource binding;
- provider/dependency identity;
- first submission and latest attempt timestamps;
- external request/reference IDs when available;
- expected aggregate version and workflow/node execution identity.

The same key with the same canonical request returns/reconciles the same logical outcome. Reuse of the key with a different request digest is a conflict and must be rejected. Idempotency retention must cover the maximum retry/reconciliation window plus relevant provider settlement/duplicate windows, as owner-approved. A local idempotency ledger cannot guarantee provider-side exactly-once execution; provider capabilities and reconciliation evidence must be documented explicitly.

## 6. Unknown external outcome and reconciliation protocol

An outcome is unknown when the request may have reached a downstream system but the workflow did not receive a conclusive response. Examples include timeout after transmission, connection loss after provider acceptance, worker crash after external call and before local commit, or ambiguous provider response.

Required protocol:
1. Persist EXTERNAL_OUTCOME_UNKNOWN with logical operation ID, idempotency key, request digest, provider and correlation references.
2. Freeze automatic replay and dependent actions that assume success or failure.
3. Query provider status using a stable external reference or idempotency key where supported.
4. Validate returned evidence against tenant/application, amount/quantity, beneficiary/resource, operation digest and expected business intent.
5. Record evidence source, observation time, provider status/version and reconciliation actor/service.
6. Resolve to CONFIRMED_APPLIED, CONFIRMED_NOT_APPLIED, CONFIRMED_REJECTED or STILL_UNKNOWN.
7. If applied, continue workflow from the verified outcome without resubmitting the side effect.
8. If not applied, retry only after policy and action-time authorization checks.
9. If rejected, route to correction/terminal handling; do not retry unchanged rejected intent.
10. If still unknown, keep contained and route to bounded later reconciliation or authorized operator intervention.

A provider lookup returning “not found” is conclusive only if the provider contract defines consistency and lookup guarantees sufficient to prove non-application. Otherwise retain STILL_UNKNOWN. Reconciliation must never fabricate a success based solely on local timeout absence or a missing callback.

## 7. Dead-letter and quarantine handling

Dead-letter handling is a controlled terminal route for exhausted, malformed, repeatedly failing or unprocessable work—not a trash bin. Records retain original event/command identity, payload digest, safe redacted payload/reference, schema/version, attempts, failure history, timestamps, tenant/application scope, correlation IDs and disposition.

Quarantine is mandatory for integrity failures, schema incompatibility, signature/checksum failure, scope mismatch, suspected tampering and unknown poison messages. Quarantined items cannot be replayed until an authorized review establishes safe interpretation and remediation.

Replay from dead-letter requires:
- explicit permission and resource scope;
- reason and linked incident/change reference;
- validated schema and compatible consumer version;
- dedupe/idempotency check;
- current process state and expected version;
- policy approval if the replay may cause business side effects;
- immutable record of operator, payload digest, selected action and outcome.

Replay must not rewrite the original event, reset original attempt history or bypass normal command authorization. A replay creates a new delivery/replay attempt linked to the original logical operation.

## 8. Compensation contract

Compensation is a distinct, forward-moving business operation intended to mitigate or counteract an earlier completed side effect. It is not a database rollback and may be partial, delayed, unavailable or itself fail.

A compensation proposal binds:
- original logical operation and verified outcome;
- proposed compensating action and canonical payload digest;
- business reason and expected effects;
- affected tenant/application/resource;
- dependencies and ordering constraints;
- idempotency key and retry/reconciliation strategy;
- policy/approval version and maker/checker result;
- reversibility/irreversibility and residual risk;
- evidence and customer/finance/legal notification requirements.

Rules:
- Reconcile the original operation before proposing compensation.
- Do not compensate an operation confirmed not applied.
- Require explicit compensation permission and separate approval where policy requires.
- The original maker/executor cannot be sole checker for the compensation.
- Compensation has its own operation ID, idempotency key, attempts and reconciliation path.
- Preserve original and compensating records; never erase the original outcome.
- Model partial compensation and residual exposure explicitly.
- Compensation ordering follows declared dependencies; do not parallelize dependent reversals.
- If compensation outcome is unknown, reconcile before retrying compensation.
- Compensation failure escalates to operator/incident handling; it does not imply original operation was reversed.

A saga may define forward recovery, compensation or manual resolution per step. Compensation is not assumed to be mathematically inverse or universally available.

## 9. Operator intervention and incident control

Operator actions are privileged commands, not direct database edits. Proposed actions include classify/reclassify, hold, release, retry, reconcile, mark confirmed outcome with evidence, propose compensation, approve compensation, replay, abandon and close.

Each action requires:
- authenticated actor/service and trusted tenant/application scope;
- explicit permission and action-time policy evaluation;
- expected version and valid state preconditions;
- reason code and human-readable justification;
- incident/change/ticket reference where applicable;
- evidence attachment/reference where outcome is asserted;
- maker/checker separation for high-risk actions;
- idempotency key for state-changing command;
- before/after state and immutable audit reference.

Operators must see what is known, unknown and inferred, with evidence provenance and last checked time. The UI must not present a suggested recovery as completed. High-risk or irreversible actions require a preview of affected operations and explicit confirmation. Bulk actions are disabled by default; if introduced, require bounded selection, dry run, per-item authorization and partial-result reporting.

## 10. Recovery orchestration and worker safety

Recovery workers use dedicated service identities and narrowly scoped permissions. They claim work with bounded leases and fencing tokens; stale workers cannot commit after lease loss. Workers must:
- read durable attempt and policy state;
- verify expected version and idempotency ledger;
- check cancellation, containment and operator hold;
- re-evaluate current policy and authorization;
- execute one bounded step;
- persist outcome and evidence before acknowledging delivery;
- emit correlated events through the approved outbox boundary;
- release/expire leases safely and expose stuck work.

At-least-once delivery is assumed. Exactly-once business effect is not claimed unless a specific end-to-end provider contract proves it. Recovery scans reconcile active process state, attempt ledger, outbox, timer records and provider references. Backpressure, fairness and per-tenant limits prevent retry storms.

## 11. Observability, audit and evidence

Required operational signals include exception counts by class/reason/dependency, unknown-outcome backlog and age, retry attempts/budget consumption, reconciliation success/unknown rates, dead-letter/quarantine volume and age, compensation state and residual exposure, worker lease expiry/fencing failures, recovery lag and operator intervention volume.

Audit records are append-only and correlated across workflow instance, node execution, command, event, logical operation, provider reference, attempt, reconciliation, compensation and incident. Sensitive payloads are redacted or referenced through controlled storage; logs must not leak credentials or private data.

Evidence package for closure includes original failure, classification, attempts, reconciliation results, external references, authorization decisions, approvals, compensation records if any, final verified state and operator/incident review. Retention and access follow approved data classification and legal requirements.

## 12. Proposed acceptance scenarios (not executed)

| ID | Scenario | Expected result |
|---|---|---|
| EXC-001 | Validation error is classified | Terminal/correction route; no blind retry |
| EXC-002 | Transient dependency failure occurs | Bounded policy-controlled retry |
| EXC-003 | Retry budget is exhausted | Await operator or configured terminal route |
| EXC-004 | Provider timeout occurs after request transmission | Outcome marked unknown; replay frozen |
| EXC-005 | Reconciliation confirms operation applied | Workflow continues without duplicate side effect |
| EXC-006 | Reconciliation confirms operation not applied | Retry considered only after eligibility checks |
| EXC-007 | Provider lookup is eventually consistent and returns not found | Remains unknown unless provider contract proves non-application |
| EXC-008 | Same idempotency key is reused with different payload digest | Conflict; no second operation |
| EXC-009 | Worker crashes after provider success before local persistence | Reconciliation discovers applied outcome |
| EXC-010 | Duplicate retry delivery arrives | One logical operation outcome |
| EXC-011 | Authorization is revoked before retry worker runs | Action denied at execution time |
| EXC-012 | Process is cancelled while retry is scheduled | Retry suppressed and history retained |
| EXC-013 | Integrity/checksum failure occurs | Quarantine; no automatic replay |
| EXC-014 | Poison event exceeds retry policy | Dead-letter with complete provenance |
| EXC-015 | Unauthorized operator attempts replay | Denied and audited |
| EXC-016 | Authorized replay uses incompatible schema | Rejected before side effect |
| EXC-017 | Compensation is proposed before original outcome is reconciled | Proposal blocked |
| EXC-018 | Compensation is proposed for confirmed-not-applied operation | Rejected |
| EXC-019 | Compensation maker attempts sole approval | Denied by separation of duties |
| EXC-020 | Compensation provider outcome is unknown | Reconcile before compensation retry |
| EXC-021 | Compensation partially succeeds | Partial state and residual exposure recorded |
| EXC-022 | Compensation fails | Incident/operator path; original outcome retained |
| EXC-023 | Stale worker commits after lease expiry | Fencing rejects commit |
| EXC-024 | Recovery batch exceeds per-tenant budget | Backpressure and fair scheduling |
| EXC-025 | Operator marks outcome applied without evidence | Denied or remains unresolved |
| EXC-026 | Operator closes exception with open dependent work | Closure blocked |
| EXC-027 | Sensitive provider payload appears in error/log | Redaction prevents disclosure |
| EXC-028 | Recovery service cannot persist audit record | Protected side effect fails closed |

## 13. Decisions required

Owners must ratify exception taxonomy and severity mapping; retryable reason allowlists and numeric budgets; provider idempotency/lookup guarantees and retention; unknown-outcome aging and escalation; dead-letter retention and replay authority; quarantine review roles; compensation approval thresholds and ordering; operator permissions and dual-control rules; incident integration; evidence retention; recovery worker concurrency, fairness and operational SLOs.

Provider-specific reconciliation guarantees must be documented per integration. No global claim of exactly-once execution is permitted.

## 14. Non-actions

Documentation/design only. No exception service, retry policy, queue, dead-letter store, quarantine, reconciliation worker, compensation handler, operator command, incident integration, API, database schema, migration, test, CI, deployment or cloud resource was changed or executed. Proposed scenarios are not executed evidence. Business UAT remains HOLD — NOT AUTHORIZED.
