# FUN-018 — Campaign scheduler and governed AI/CRM agents

**Taxonomy:** FUN-series (distinct from F-018, which is a separate core functionality).  
**Historical baseline:** **40% — Partial** (inventory estimate; not remeasured in this documentation task).  
**Source review:** Repository main, including the campaign scheduler, agent workflows, PostgreSQL stores, migrations, API server wiring and test sources. The exact main commit SHA was not captured in this review; capture it with any subsequent test/evidence run.

## 1. Purpose and scope

Provide tenant/application-scoped campaign scheduling and controlled CRM, sales and marketing agent assistance. Campaign schedules and executions are durable PostgreSQL records. A separately supervised worker claims due executions and can dispatch only after current policy authorization and a durable dispatch fence. Agent workflows create reviewable drafts; a different authorized reviewer may approve or reject them.

This is not an unrestricted autonomous marketing/CRM execution system. Approval records a governance decision; it does not itself send, publish, update CRM records, execute a workflow or authorize an external provider. External side effects require separately reviewed and explicitly enabled deployment-owned adapters, current consent/channel policy, idempotency and operational evidence.

## 2. Verified source foundations

The source review identified:
- `eper/packages/campaign-scheduler/postgres-campaign-scheduler-store.ts`: PostgreSQL schedule/execution persistence, tenant/application-scoped records, schedule lifecycle and queue operations, trusted actor inputs and transactional audit append.
- `eper/packages/campaign-scheduler/campaign-execution-worker.ts`: worker loop, stale execution recovery, due schedule materialization, queue claiming, policy callback, lease handling, retry/dead-letter behavior and controlled shutdown.
- `eper/packages/campaign-scheduler/campaign-scheduler-postgres-wake-listener.ts`: dedicated PostgreSQL LISTEN wake connection; notifications are lossy hints and durable queue reconciliation remains authoritative.
- `eper/packages/campaign-scheduler/campaign-domain-event-router.ts`: routes domain events into durable schedule executions and writes a correlated audit event; it does not execute campaign actions inline.
- `eper/packages/campaign-scheduler/migrations/001_campaign_scheduler.sql` and `002_campaign_dispatch_fence.sql`: schedule/execution tables, tenant/application constraints, idempotency uniqueness, due/claim indexes and dispatch-start timestamp.
- `eper/packages/agents/agent-workflows.ts`: CRM, sales and marketing draft creation; explicit pending-approval states; authenticated maker-checker review; no side-effect execution on approval.
- `eper/packages/agents/postgres-agent-draft-store.ts`: durable tenant/application-scoped draft persistence and transactional audit events.
- `eper/apps/api/main.ts` and `eper/apps/api/server.ts`: source-level imports/wiring for scheduler and agent persistence/routes and related UI.
- Test sources include scheduler API, store, worker, domain-event router, PostgreSQL dispatch-race integration, dispatch authorization, agent workflow and wireframe tests.

These are source-presence observations. They do not prove the migrations are applied to a target database, tests passed on the current head, worker/provider adapter is enabled, or production dispatch is operating.

## 3. Campaign scheduling domain

### 3.1 Schedule lifecycle

- Trigger types represented in the schema: `once`, `recurring`, `event`, `condition`.
- Schedule states: `draft`, `scheduled`, `paused`, `cancelled`, `completed`.
- Approval states: `pending`, `approved`, `rejected`.
- A schedule may enter `scheduled` only with approved status and a non-null next-run time.
- Source-level create validation currently accepts `once`, `recurring` and `event`; `condition` exists in the schema enum but is not accepted by the reviewed create method. Treat condition-trigger scheduling as not available until its contract and implementation are evidenced.
- Recurring schedule source validates an interval in the range 60 seconds to 31,536,000 seconds; calendar/cron semantics, daylight-saving behavior and recurrence limits require explicit product acceptance.

### 3.2 Execution lifecycle

Execution states represented in source: `queued`, `running`, `succeeded`, `retry_wait`, `dead_letter`, `cancelled`.

Execution records include tenant/application/schedule scope, scheduled time, attempt count, idempotency key, payload, availability time and claim generation. Durable persistence and unique tenant/application/idempotency-key constraints prevent ambiguous duplicate enqueue identities.

### 3.3 Approval, pause and cancellation

1. Create schedule in draft/pending state.
2. Validate tenant/application and actor authorization.
3. Approve and schedule through the authorized lifecycle operation.
4. Worker materializes due work and claims eligible executions.
5. Re-check current schedule approval and policy before dispatch.
6. Pause prevents future eligible dispatch; it cannot recall an already fenced external call.
7. Cancellation is rejected after the dispatch-start fence has been crossed; callers must not represent a post-fence cancellation as successful.

## 4. Worker dispatch safety contract

- API and worker are separate processes with independent lifecycles; API startup does not itself start the worker.
- Worker is disabled unless the explicit worker enable flag is set. Scheduler API and provider dispatch also have independent enable/readiness gates.
- A deployment-owned adapter must implement both `authorizeDispatch(execution)` and `dispatch(execution)`. Authorization must re-read current tenant/application assignment, approval, consent, quiet-hours and channel policy and fail closed if policy data is missing or unavailable.
- Dispatch must pass the execution idempotency key downstream and return a structured outcome.
- The worker acquires a durable single-use dispatch fence before crossing the provider side-effect boundary.
- A timeout or worker lease loss after the fence is an ambiguous external outcome. The execution is dead-lettered for operator reconciliation; it must not be automatically replayed.
- A database lease cannot guarantee exactly-once external delivery. Provider-side idempotency and reconciliation are mandatory.
- PostgreSQL notifications are lossy wake hints, not queue truth. Worker must reconcile the durable queue on wake and timeout.
- Graceful SIGINT/SIGTERM handling and independent pool closure are required.
- Worker database access uses a restricted group role; deployment provisions a separate login and secret outside source control. Ordinary worker role must not create schedules, alter schedule definitions, delete executions or rewrite audit history.

## 5. Governed AI/CRM agent domain

### 5.1 Agent families and draft intents

| Agent | Source-supported draft intents | Guardrail |
|---|---|---|
| CRM | Lead qualification, contact summary, next action | Suggestions only; no CRM record read/write in the draft generator |
| Sales | Follow-up, opportunity plan, proposal outline | Draft copy/plans only; no message, quote, commitment or CRM stage update |
| Marketing | Campaign brief, email copy, social copy | Draft only; consent, claims, brand and platform review required |

Draft status: `PENDING_APPROVAL`, `APPROVED`, `REJECTED`. Agent drafts are tenant/application scoped and audit creation/list/review events.

### 5.2 Maker-checker controls

- Draft creator cannot approve their own draft.
- Reviewer must be a distinct authenticated principal with reviewer authorization.
- Spoofed principal headers do not override the authenticated principal.
- Approval and rejection are governance states only.
- Approval response explicitly represents execution as `NOT_EXECUTED`.
- No external action or CRM write is performed by approval.
- Agent draft persistence and audit append should be transactionally coupled where the PostgreSQL store is used.

### 5.3 Persistence and activation boundaries

The reviewed source contains both an in-memory draft map and a PostgreSQL draft store. Runtime configuration must be checked to ensure the durable store is selected in the intended environment; source existence alone does not prove it. Agent APIs and campaign scheduler/worker activation flags must remain disabled until environment, database readiness, identity, authorization, provider configuration and test evidence are approved.

No production provider adapter, send/publish operation or CRM-write path is claimed as active by this package.

## 6. Roles and responsibilities

- Campaign author: create/edit draft schedules within assigned tenant/application scope.
- Campaign approver: independent approval/rejection; cannot silently trigger dispatch.
- Campaign operator: pause/cancel/reconcile execution and review dead-letter cases within scope.
- Agent maker: create and inspect own/authorized tenant drafts.
- Agent reviewer: independent maker-checker review.
- Tenant administrator: manage assignments and configuration through existing authorization services.
- Security/audit reviewer: inspect scoped audit evidence and control coverage.
- Platform operator: monitor worker health, database readiness, dispatch fence, retries and dead-letter reconciliation.

## 7. Core workflows

### Campaign schedule
Draft → validate trusted scope → approval pending → approved → scheduled → due execution materialized → claimed → re-authorize current policy → dispatch fence → provider outcome → succeeded/retry/dead-letter.

### Ambiguous dispatch
Dispatch fence crossed → timeout/lease loss/unknown provider result → dead-letter with `DISPATCH_OUTCOME_UNKNOWN` → operator checks provider and durable execution state → explicitly reconciled decision → approved manual recovery only where safe. Never auto-reset the fence or replay blindly.

### Governed agent
Authenticated maker → create draft → persist and audit → pending approval → independent reviewer → approved/rejected → approved draft remains NOT EXECUTED → any external action requires a separate, independently authorized and evidenced execution capability.

## 8. Non-functional and security requirements

- Tenant/application scope derived from trusted authenticated identity and assignment, not client-supplied IDs.
- Every schedule, execution, draft, list, review, audit and administrative operation must enforce tenant/application authorization.
- Fail closed on missing/revoked assignment, consent, quiet-hours or channel policy.
- Use explicit idempotency keys for schedule/event/worker/provider operations.
- Persist causal correlation IDs and actor/service identity in audit records.
- Do not expose provider secrets, tokens or customer payloads in logs/UI.
- Protect dispatch fence and queue mutation with transaction/locking semantics.
- Restrict worker DB role and separate worker, API, audit and adapter connection pools.
- Monitor stale claims, worker heartbeat, wake-listener reconnect, retry backlog, dead letters, unknown provider outcomes and audit persistence failures.
- Preserve manual reconciliation evidence and approval trail.

## 9. Proposed acceptance/test catalogue — NOT RUN

**Scheduler API and lifecycle**
1. Tenant/application scope is derived from authenticated assignment; spoofed tenant/application identifiers cannot widen scope.
2. Unassigned or cross-tenant caller cannot create, list, approve, pause, cancel or inspect schedules.
3. Invalid trigger, timezone, recurrence interval and schedule definition are rejected.
4. A pending/rejected schedule cannot be dispatched.
5. Approval and scheduling state transitions are audited and actor-attributed.
6. Idempotent enqueue prevents duplicate execution identity.
7. Future executions are not claimed before their due time.
8. Paused/cancelled schedules do not materialize new eligible work.
9. Recurring schedule materialization is deterministic across timezone/DST boundaries.
10. Event routing is idempotent and does not invoke action inline.
11. Condition trigger remains rejected until formally implemented and accepted.

**Worker and dispatch fence**
12. Worker remains disabled without explicit enablement and readiness.
13. API and worker lifecycle are independent.
14. Worker claims due work with safe concurrency and claim-generation fencing.
15. Stale worker leases recover without duplicate active claims.
16. Pause racing dispatch prevents fence crossing when pause wins the lock.
17. Dispatch fence is single-use and cancellation is rejected after it is crossed.
18. Current approval, tenant assignment, consent, quiet-hours and channel policy are re-read before dispatch.
19. Missing/unavailable policy denies dispatch.
20. Provider adapter receives the stable idempotency key.
21. Timeout or lease loss after fence enters dead-letter/unknown outcome, not automatic replay.
22. PostgreSQL wake notification loss/reconnect still reconciles durable queue.
23. Worker handles SIGINT/SIGTERM and closes pools.
24. Restricted worker role cannot mutate schedule definitions, create schedules, delete execution history or rewrite audit history.

**Agent governance**
25. CRM, sales and marketing supported intents produce draft-only outputs.
26. Unsupported agent intent is rejected.
27. Agent draft is tenant/application scoped and durably persisted in configured PostgreSQL mode.
28. Maker cannot approve/reject own draft.
29. Non-reviewer cannot approve/reject.
30. Spoofed principal header cannot elevate reviewer identity.
31. Concurrent review cannot produce conflicting final states.
32. Approval is recorded as NOT_EXECUTED and creates no send/publish/CRM side effect.
33. Agent create/list/review actions produce scoped audit events.
34. Draft content clearly flags unverified claims, owner confirmations, consent and commercial terms.

**Operations and evidence**
35. Migration runner verifies intended database identity and migration ledger.
36. Scheduler/agent readiness checks verify required tables/columns before enabling APIs/workers.
37. PostgreSQL dispatch-race test observes a real lock wait and passes, not skipped.
38. API, store, worker, dispatch-authorization, agent and wireframe tests pass on exact current head.
39. Deployment-owned adapter contract/integration tests pass before any external dispatch activation.
40. Business owner/security owner review and UAT gates are separately evidenced.

These are proposed tests; this documentation task did not execute them.

## 10. Definition of done and release gates

- Product owner confirms supported trigger types and recurrence semantics.
- Full schedule lifecycle and agent API/UI contracts are traceable to requirements.
- Tenant/application authorization and maker-checker behavior are verified.
- Reviewed migrations are applied only to the explicitly authorized database and ledger evidence is retained.
- Exact-head unit/API/worker tests pass; PostgreSQL race test is executed against an isolated disposable test database and is not skipped.
- Worker role least privilege, adapter authorization and idempotency are proven.
- Dispatch-fence ambiguous outcome and manual reconciliation are exercised.
- Agent persistence is confirmed as durable in the target configuration.
- High-fidelity responsive UI, accessibility, exception states and exports are reviewed.
- External providers/actions remain disabled until separate authorization and readiness gates are satisfied.
- Deployment and Business UAT are independent gates; neither is inferred from source or automated test success.

**Disposition:** Historical baseline remains **40% — Partial**, not remeasured. Source foundations exist, but exact-head execution, target DB migration state, deployment adapter readiness, UI acceptance and end-to-end external-action evidence remain outstanding. No implementation, database, migration, deployment or provider configuration was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.
