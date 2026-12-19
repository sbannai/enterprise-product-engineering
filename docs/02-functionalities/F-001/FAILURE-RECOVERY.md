# F-001 — Failure, Exception and Recovery Design

**Status:** Proposed control design; engineering and design-authority review required.  
**Scope:** Failure handling around requirement lookup, trusted context, contract validation, entitlement/policy, capability dispatch, persistence, audit/outbox and response.  
**Evidence boundary:** This document defines expected behavior. It does not claim that every state is implemented, exposed through an API, tested or deployed.

## 1. Governing principles

1. **Fail closed:** Missing identity, tenant/application scope, authorization, entitlement, required configuration or required audit capability must never be interpreted as permission.
2. **No false success:** A request is successful only when the operation's required state transition and required durable evidence have completed according to its contract.
3. **Stable, safe errors:** Return a stable error code and correlation ID. Do not disclose secrets, policy internals, cross-tenant existence or sensitive payloads.
4. **Idempotent recovery:** A retry must not create duplicate business effects. Require an idempotency key for operations whose contract can create or trigger side effects.
5. **Explicit ownership:** Each failure has an owner, state, retry rule, terminal disposition and evidence requirement.
6. **No silent fallback:** Do not fall back from PostgreSQL to memory/JSON, from entitlement enforcement to bypass, or from a failed provider to a different provider unless an approved policy explicitly allows it.
7. **Separate transport and business outcomes:** HTTP acceptance, queueing, provider acceptance and completed business outcome are distinct states.

## 2. Failure catalogue and expected behavior

| ID | Failure condition | Required system behavior | UI presentation | Retry / recovery |
|---|---|---|---|---|
| F001-E01 | Requirement ID malformed or unknown | Reject before dispatch; do not reveal unrelated registry data | “Request could not be matched”; safe 400/404 code | Correct request; no automatic retry |
| F001-E02 | Trusted identity/context missing or malformed | Reject before service execution | Sign-in/context-required state; no tenant data | Re-authenticate or restore trusted context |
| F001-E03 | Tenant/application scope mismatch | Deny; never substitute caller-supplied scope | Access denied; correlation reference only | Correct assignment/scope through authorized admin |
| F001-E04 | Contract/schema invalid or unsupported version | Reject before dispatch; return field-safe validation details | Invalid request with field-level messages | Correct payload or use supported contract version |
| F001-E05 | Authentication/token invalid or expired | Reject; rate-limit repeated failures; avoid token detail disclosure | Session expired / access denied | Re-authenticate; no blind retry |
| F001-E06 | Authorization or entitlement denied | Do not dispatch; record denial evidence where policy permits | “Not authorized” with safe reason category | Request access or entitlement review; no retry until state changes |
| F001-E07 | Registry/service binding missing or inconsistent | Fail closed; no default service or pattern fallback | Route unavailable / configuration issue | Engineering correction and reviewed release |
| F001-E08 | Capability service unavailable or times out | Mark outcome unknown unless non-execution is proven; preserve correlation/idempotency identity | “Outcome not yet confirmed”; do not show success | Query operation status if supported; bounded retry only with idempotency |
| F001-E09 | Business invariant / validation fails | Reject the requested transition without partial mutation | Explain correctable business validation | User corrects input; no infrastructure retry |
| F001-E10 | Database transaction fails before commit | Roll back; do not report persisted success | Save failed / retry later | Bounded retry for transient errors; conflict requires refresh |
| F001-E11 | Commit result is ambiguous (connection lost near commit) | Treat outcome as unknown; reconcile by idempotency/business key before retry | “Checking final status”; prevent duplicate submit | Reconciliation path; never blind replay |
| F001-E12 | Audit write required but unavailable | Fail closed for operations whose policy requires atomic audit; preserve transactional rollback | “Could not complete safely” | Restore audit persistence, then retry idempotently |
| F001-E13 | Outbox/event enqueue fails | If transaction is atomic, roll back state and event together; otherwise mark recovery-required and reconcile | “Action needs recovery”; no completed status | Outbox repair/replay with deduplication |
| F001-E14 | Duplicate idempotency key, same request | Return the original operation/result where contract permits | Existing request/result reference | No new execution |
| F001-E15 | Duplicate idempotency key, different request | Reject key reuse conflict | “Request reference already used” | New key after reviewing original request |
| F001-E16 | Retry budget exhausted / terminal failure | Stop automatic retry; create or retain actionable exception | “Needs attention” with owner and safe diagnostics | Authorized manual remediation |
| F001-E17 | Audit/trace query unavailable | Do not fabricate trace or infer success | Trace temporarily unavailable; operation status separate | Retry read; preserve source status |
| F001-E18 | Entitlement/policy service unavailable | Fail closed for protected operations | “Authorization service unavailable” | Retry after service health restored |
| F001-E19 | Response serialization/transport fails after commit | Preserve committed operation identity; do not rerun on client reconnect | “Response not received; check operation status” | Retrieve by idempotency/correlation reference |

## 3. Execution state model

Use the following conceptual lifecycle. Implementations may use more detailed internal states, but must preserve these externally meaningful distinctions:

- **RECEIVED** — request accepted for validation; not execution success.
- **REJECTED** — request failed before side effect/commit.
- **AUTHORIZED** — policy and entitlement checks passed for this request context.
- **DISPATCHED** — service invocation began; outcome may still be unknown.
- **COMMITTED** — required business state and atomic records committed.
- **PENDING_DELIVERY** — durable outbox work exists; external delivery is not confirmed.
- **COMPLETED** — contract-defined completion confirmed.
- **RETRYABLE_FAILURE** — transient failure proven safe to retry under idempotency.
- **OUTCOME_UNKNOWN** — execution/commit may have occurred; reconcile before replay.
- **RECOVERY_REQUIRED** — automated recovery stopped or evidence is incomplete.
- **TERMINAL_FAILURE** — no further automatic retry; authorized remediation required.

Do not collapse PENDING_DELIVERY, OUTCOME_UNKNOWN or RECOVERY_REQUIRED into COMPLETED.

## 4. Retry and idempotency policy

- Retry only errors classified transient by the owning service contract.
- Use bounded exponential backoff with jitter, a maximum attempt count, and an overall deadline. Concrete values are configuration decisions and must be documented per operation; this document does not invent them.
- Do not retry validation errors, authorization denials, tenant mismatches, unsupported contracts or idempotency-key conflicts.
- Every side-effecting command must define the idempotency-key scope, retention window, request fingerprint, duplicate response behavior and conflict behavior.
- If the client loses the response after a possible commit, reconcile using the existing operation/idempotency reference before any replay.
- Dead-letter or exhausted work must retain the original correlation ID, tenant/application scope, operation reference, attempt history and safe error category.

## 5. Audit, privacy and observability

- Record actor, trusted tenant/application scope, requirement/operation ID, correlation ID, idempotency reference, decision/outcome, timestamps and relevant state/version changes.
- Never log bearer tokens, credentials, raw secrets, full sensitive payloads or unredacted provider responses.
- Tenant/application scoping must apply to both execution data and trace/exception queries.
- Support and auditor views are read-only and must apply field-level redaction.
- Audit failure must follow the operation's declared audit atomicity policy; do not silently omit mandatory evidence.
- Operational metrics may include counts and latency by safe dimensions, but must not expose personal or tenant-confidential payloads.

## 6. UX behavior and copy

| State | Suggested user-facing message | Primary affordance |
|---|---|---|
| Denied | “You do not have permission to perform this action.” | Request access (if permitted) |
| Invalid request | “Review the highlighted fields and try again.” | Edit request |
| Service unavailable | “The service is temporarily unavailable. Your request has not been confirmed.” | Check status |
| Outcome unknown | “We could not confirm whether this request completed. Do not submit it again yet.” | Check status |
| Recovery required | “This request needs an authorized operator to review it.” | View permitted support reference |
| Completed | “The operation completed.” | View receipt/trace if available |

Show the correlation or request reference only where safe. Do not display internal stack traces, SQL errors, secret values, raw policy rules or cross-tenant identifiers.

## 7. Acceptance scenarios (proposed; not executed)

| Scenario | Given | When | Expected result |
|---|---|---|---|
| F001-AT-01 | Unknown requirement ID | Client submits execution | Rejected before service dispatch; safe error and correlation reference |
| F001-AT-02 | Tenant context is absent | Execution route is called | Fail closed; no capability invoked |
| F001-AT-03 | Request tenant differs from trusted tenant | Payload is submitted | Denied; no cross-tenant read/write |
| F001-AT-04 | Contract version is unsupported | Request is validated | Rejected with supported-version guidance |
| F001-AT-05 | Entitlement is denied | UAT execution is attempted | No dispatch; safe denial evidence |
| F001-AT-06 | Entitlement service is unavailable | Protected operation is attempted | Fail closed; no bypass |
| F001-AT-07 | Capability service times out before outcome is known | Client waits past deadline | OUTCOME_UNKNOWN; no blind duplicate execution |
| F001-AT-08 | Business validation fails | Invalid business input is submitted | No mutation; actionable validation response |
| F001-AT-09 | Database transaction fails before commit | Write is attempted | Rollback; no success response |
| F001-AT-10 | Commit acknowledgement is lost | Client retries same request | Reconcile existing operation; no duplicate side effect |
| F001-AT-11 | Mandatory audit write fails | Governed operation is attempted | Atomic rollback/fail-closed according to declared policy |
| F001-AT-12 | Outbox enqueue fails | State transition and event are attempted | Atomic rollback or explicit RECOVERY_REQUIRED; never false completion |
| F001-AT-13 | Same idempotency key and same fingerprint are repeated | Client resubmits | Original outcome returned; no second effect |
| F001-AT-14 | Same idempotency key with changed payload is repeated | Client resubmits | Conflict; no second effect |
| F001-AT-15 | Retry limit is reached | Transient failure persists | Automatic retries stop; exception routed to authorized owner |
| F001-AT-16 | Trace query fails | Auditor opens trace | Trace unavailable state; operation outcome not fabricated |
| F001-AT-17 | Read-only auditor opens a mutation action | UI and API are invoked | No mutation; server-side denial |
| F001-AT-18 | Response transport fails after commit | Client reconnects | Status lookup/reconciliation; no replay by default |

These are proposed acceptance tests. They must be implemented/executed on the intended local test bed and linked to exact-head evidence before being marked passed.

## 8. Review gates

- Engineering: confirm state model, idempotency semantics, transaction/outbox atomicity and error taxonomy against actual service contracts.
- Security: review fail-closed behavior, tenant isolation, redaction, token handling and authorization boundaries.
- Design authority: approve user-facing states, messages and recovery affordances.
- QA: turn AT-01–AT-18 into executable tests; report exact command, commit SHA and result.
- Product owner: approve retry budgets, retention periods, support ownership and escalation SLA.

## 9. Non-actions and status

No application code, schema, migration, provider configuration, deployment or cloud resource was changed by creating this design note. No tests were executed. Business UAT remains **HOLD — NOT AUTHORIZED**.
