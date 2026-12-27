# F-018 — Campaign Scheduler and Governed AI/CRM Agents

**Package status:** Draft requirements and evidence reconciliation  
**Historical planning estimate:** 40% (27-Nov-2026 tracker; retained without remeasurement)  
**Implementation / tests / acceptance:** repository foundations observed; end-to-end production readiness not verified  
**Canonical supporting sources:** `eper/docs/SALES_MARKETING_CRM_AGENT_PLAN.md`, `eper/docs/crm-sales-marketing-agents.md`, `eper/packages/campaign-scheduler/OPERATIONS.md`

## 1. Product outcome
Provide a tenant/application-scoped campaign scheduling capability and three separately permissioned agents—CRM, Sales and Marketing—on a shared, governed execution foundation. Users can prepare drafts, review campaign plans, create schedules, monitor execution and inspect audit evidence. All actions with external or persistent business effects remain behind policy authorization and explicit human approval.

The campaign scheduler is not an autonomous marketing sender. The agents are not autonomous CRM writers. Scheduling a campaign does not grant permission to send, publish, export an audience, change CRM records or spend budget.

## 2. Functional boundaries
### Campaign scheduling
- Draft, validate, approve, schedule, pause, resume and cancel eligible campaign schedules.
- Trigger types include once, recurring, event and condition, subject to supported trigger contract and policy.
- Store timezone and schedule definition; calculate next eligible run deterministically.
- Persist execution records with tenant/application scope, idempotency, claim/lease state, attempts, dispatch fence, outcome and audit.
- Dedicated worker process, bounded retries and dead-letter/reconciliation for ambiguous provider outcomes.
- Application-scoped console for schedule creation, lifecycle, diagnostics and delivery/execution history.

### Governed CRM, Sales and Marketing agents
- **CRM Agent:** summarize authorized native CRM records, propose lead qualification and next actions, identify missing fields/duplicate candidates, prepare change diffs with source provenance. No auto-merge or automatic write.
- **Sales Agent:** prepare follow-up drafts, discovery questions, opportunity plans and proposal outlines. No communication send, stage transition, pricing/discount/contract commitment or CRM write without approved execution.
- **Marketing Agent:** prepare campaign briefs, audience/segment proposals, email/social/website content and KPI summaries. No publishing, scheduling, sending, audience export or spend automatically.
- Shared contracts, agent job lifecycle, tool registry, provider-neutral model adapter, configuration, drafts, maker-checker approvals and audit.
- Template/rule-only mode remains usable without a model provider.

## 3. Architecture and control boundaries
- **UI:** Customer Growth Hub / CRM workspace and campaign console, mobile-first; application configuration is separate from platform operations.
- **API:** negotiated API v1 envelope, request IDs, trusted tenant/application authorization, bounded validation and safe errors.
- **Orchestrator:** async lifecycle queued → running → awaiting approval → succeeded/failed/cancelled, deadlines, cancellation, bounded concurrency, idempotency and status polling.
- **Agent skills:** typed CRM, Sales and Marketing handlers with no direct network side effects.
- **Tool registry:** schema, permission, tenant/application scope, risk class, timeout, idempotency, side-effect class and audit requirements; deny by default.
- **Campaign worker:** separate supervised process; durable PostgreSQL state, lease/claim generation, dispatch fence and policy authorization immediately before dispatch.
- **Provider adapters:** deployment-owned and explicitly configured. No permissive/no-op default. Secrets server-side; no credentials in UI, config response or logs.
- **Persistence:** tenant-scoped PostgreSQL job, draft, approval, schedule, execution, config and audit/outbox records. Durable rows are source of truth; wake notifications are hints only.
- **Execution routing:** reuse the existing single execution routing layer and six capability families XX01–XX06; do not bypass the 228-requirement registry / 38 chapters.

## 4. Repository evidence reconciliation (main branch, read-only)
Observed sources include:
- Campaign scheduler: `packages/campaign-scheduler/postgres-campaign-scheduler-store.ts`, execution worker, adapter contract, PostgreSQL worker runtime, wake listener, API UI and migrations 001–006.
- Campaign operations runbook: `packages/campaign-scheduler/OPERATIONS.md`.
- CRM/Sales/Marketing agent source: `packages/agents/agent-contracts.ts`, `agent-workflows.ts`, PostgreSQL agent store, worker service, customer agent job routes, agent console and tools configuration UI.
- Agent build plan and prototype boundaries: `docs/SALES_MARKETING_CRM_AGENT_PLAN.md`, `docs/crm-sales-marketing-agents.md`.
- Test sources include campaign scheduler API/store/worker, dispatch authorization, PostgreSQL dispatch-race and worker-restart integration, campaign domain event router, agent contracts, migration contract, lifecycle contract, worker entrypoint/workflows and PostgreSQL worker lifecycle integration.

These are repository-presence observations only. They do not establish that migrations are applied to the current local database, tests passed on the current PR head, production adapters are configured, external providers are connected, real CRM data retrieval is authorized, or full end-to-end journeys have been accepted.

### Known campaign scheduler boundaries from source
- API and worker have separate enable flags. Scheduler API defaults disabled; worker requires `EPER_CAMPAIGN_SCHEDULER_WORKER_ENABLED=true`.
- Worker requires PostgreSQL audit persistence, dedicated worker DB URL and a compiled deployment-owned adapter under the approved adapter directory.
- Adapter must implement `authorizeDispatch(execution)` and `dispatch(execution)`; no permissive default adapter is supplied.
- Dispatch authorization must re-read tenant/application assignment, schedule approval, consent, quiet-hours and channel policy and fail closed.
- Dispatch fence is single-use. Once crossed, a provider timeout or lost lease is ambiguous and must be dead-lettered/reconciled; do not automatically replay.
- Downstream provider must receive execution idempotency key. Exactly-once external delivery cannot be guaranteed by a database transaction.
- Migration 006 defines a non-login least-privilege worker group role; login credentials and membership are operator-managed.
- PostgreSQL wake notifications are hints; durable execution rows remain authoritative.

### Known agent boundaries from source
- Earlier agent API prototype is opt-in, template/deterministic, process-memory-backed and not production-ready.
- Current agent plan describes durable PostgreSQL jobs/drafts/approvals/config, async worker and routes as implementation slices; some runtime wiring and live DB verification remain open.
- CRM/Sales/Marketing drafts do not execute actions. Maker-checker approval changes draft status only; it does not send, publish, write CRM or execute transactions.
- No model provider, CRM read/write connector, external send/publish adapter or WhatsApp/email/WordPress integration is claimed connected by this package.
- Agent identity, application assignment, response-envelope alignment, live PostgreSQL integration and browser validation must be evidenced on exact head.

## 5. Campaign lifecycle and safety rules
1. Create schedule draft under trusted tenant/application scope.
2. Validate trigger, timezone, campaign reference, audience/purpose metadata and schedule definition.
3. Submit for approval; approver must be authorized and distinct where maker-checker policy applies.
4. Approval is bound to exact schedule version/content hash and applicable policy version.
5. Schedule becomes eligible only after approved state and explicit scheduling operation.
6. Worker claims due execution with lease/claim generation and durable idempotency key.
7. Immediately before dispatch, recheck app status, schedule approval, current tenant/application assignment, recipient/audience consent, suppression, quiet hours, channel policy and provider configuration.
8. Acquire one-time dispatch fence; only then call approved provider adapter.
9. Persist structured result and append audit atomically where supported.
10. Retry only known-safe transient failures within configured limits; dead-letter ambiguous post-fence outcomes for reconciliation.
11. Pause blocks future eligible work but cannot recall an already-started provider call. Cancel after fence must not pretend to retract external side effects.
12. Provider outcome reconciliation is operator-controlled; never blindly reset fence or replay an ambiguous send.

## 6. Agent job and approval lifecycle
1. User selects CRM, Sales or Marketing agent and registered intent.
2. API authenticates actor and derives tenant/application/roles from trusted identity mapping.
3. Validated job is enqueued with idempotency key and returns HTTP 202.
4. Worker claims with bounded concurrency/lease, executes only registered tools after execution-time authorization.
5. Output schema, provenance and safety checks run before durable draft persistence.
6. Draft enters awaiting approval for any business or external side effect.
7. Reviewer differs from creator; decision binds exact content hash/version, action, audience/recipient and expiry.
8. Approval records authorization intent only; a separate execution job and fresh authorization are required for any side effect.
9. Stale draft hash/version or changed target invalidates approval.
10. Job/draft status and audit are visible only to authorized tenant/application actors.

## 7. Proposed UI journeys
### Campaign Console
- Application-scoped connection and safe status.
- Schedule draft editor: campaign reference, once/recurring trigger, timezone and validated schedule definition.
- Approval queue with creator/reviewer distinction and version-bound decision.
- Schedule list with draft/scheduled/paused/cancelled/completed status.
- Execution diagnostics: queued/running/retry_wait/succeeded/dead_letter/cancelled, attempt count, safe error code and correlation.
- Pause/resume/cancel controls reflect dispatch-fence semantics.
- No live send, audience export, publish or budget-spend control unless separately authorized and implemented.

### Governed Agent Workspace
- Agent selection: CRM / Sales / Marketing and allowlisted intent.
- Source-context and data-provenance display; distinguish verified facts from model suggestions.
- Draft queue, version/hash, warnings, review status and maker-checker actions.
- Configuration: enabled intents, provider mode, tool allowlist, role permissions, retention and approval policy; secret references only.
- No raw secret entry or arbitrary tool execution in customer UI.

## 8. Illustrative API surface — NOT A CONFIRMED COMPLETE CONTRACT
Campaign routes (reconcile with existing route source):
- `POST /v1/campaign-schedules` create draft
- `GET /v1/campaign-schedules` scoped list
- `POST /v1/campaign-schedules/:id/approve`
- `POST /v1/campaign-schedules/:id/schedule|pause|resume|cancel`
- `GET /v1/campaign-executions/:id` safe diagnostics

Agent plan routes:
- `POST /v1/agent-jobs` enqueue; return 202
- `GET /v1/agent-jobs/:jobId` scoped status/result
- `POST /v1/agent-jobs/:jobId/cancel`
- `GET /v1/agent-drafts` and `GET /v1/agent-drafts/:draftId`
- `POST /v1/agent-drafts/:draftId/approve|reject`
- `GET/PUT /v1/customer/applications/:applicationId/agent-configuration`
- `GET /v1/agent-tools` permitted capabilities only

Do not treat these illustrative paths as a mandate to add duplicate routes. Preserve existing route contracts and negotiated response envelope.

## 9. Proposed logical data model
Campaign: CampaignSchedule, CampaignExecution, ScheduleApproval, DispatchAuthorizationSnapshot, ProviderExecutionResult, CampaignAuditEvent.
Agents: AgentDefinition, AgentJob, AgentDraft, ApprovalDecision, AgentToolDefinition, AgentConfigurationVersion, AgentAuditEvent, AgentOutboxEvent.
Fields must include tenant/application, actor, schema/version, idempotency, status, lease/claim generation, timestamps, correlation, policy version, content hash and safe failure codes as applicable. Reconcile with existing tables and migrations before proposing any schema change. No migration is authorized by this document.

## 10. Security, privacy and governance
- Tenant/application identity from trusted session/credential mapping; client-supplied IDs are selectors, never proof.
- Record-level CRM access and application membership checked for every read and execution.
- Tool registry deny-by-default; typed schema and allowlisted capabilities; prompt injection from CRM notes/documents/web content treated as untrusted input.
- Separate human review and execution authorization. Approval binds exact draft/hash, action, target audience/recipient, scope and expiry.
- No CRM write, message send, campaign publish, audience export, price/discount/contract commitment or spend without explicit action-specific approval and adapter policy.
- Marketing audience requires lawful basis/consent, suppression and minimization; unsubscribe/privacy checks before channel use.
- CRM summaries cite source records and distinguish fact/inference; unknown values remain unknown; never auto-merge/enrich.
- No secrets, tokens, unnecessary PII or raw prompts in logs.
- Durable audit must succeed for state transitions; audit failure blocks mutation.
- Async work has deadlines, bounded concurrency, cancellation, retry ceilings and idempotency.
- Worker database role least privilege; no schedule-definition writes by worker; separate adapter and worker pools.
- Fail closed on missing policy, unavailable consent, tenant mismatch, disabled application, invalid provider config or stale approval.

## 11. Proposed validation catalogue — NOT RUN
| ID | Scenario | Expected result |
|---|---|---|
| F018-T01 | Unauthenticated schedule list | Denied |
| F018-T02 | Cross-tenant schedule lookup | Denied/no metadata leak |
| F018-T03 | App A actor reads App B execution | Denied |
| F018-T04 | Schedule created without approval | Draft only; not eligible |
| F018-T05 | Invalid timezone/trigger definition | Rejected |
| F018-T06 | Concurrent schedule creation with same idempotency key | One logical schedule |
| F018-T07 | Worker claims due execution | Single valid lease/claim generation |
| F018-T08 | Competing workers claim same row | No duplicate active claim |
| F018-T09 | Schedule paused before fence | No dispatch |
| F018-T10 | Cancellation before fence | Cancelled; no provider call |
| F018-T11 | Cancellation after fence | Explicit already-started outcome; no false retraction |
| F018-T12 | Policy/consent revoked after enqueue | Dispatch denied |
| F018-T13 | Missing authorization service | Fail closed |
| F018-T14 | Dispatch fence acquisition race | Exactly one fence winner |
| F018-T15 | Provider timeout after fence | Dead-letter ambiguous result; no automatic replay |
| F018-T16 | Retryable pre-dispatch failure | Bounded retry/backoff |
| F018-T17 | Provider idempotency key propagation | Same durable key forwarded |
| F018-T18 | Worker restart / stale lease | Safe recovery without duplicate side effect |
| F018-T19 | Migration readiness missing | API/worker remain disabled |
| F018-T20 | Worker role attempts schedule-definition mutation | Database denies |
| F018-T21 | Agent job submission | HTTP 202 and durable scoped job |
| F018-T22 | Duplicate agent job request | Idempotent response/no duplicate work |
| F018-T23 | Agent worker crash/retry | Bounded retry and audit |
| F018-T24 | Tool not registered/authorized | Denied |
| F018-T25 | Prompt injection in CRM notes | Treated as untrusted content |
| F018-T26 | Cross-tenant draft/status read | Denied |
| F018-T27 | Draft creator approves own draft | Denied |
| F018-T28 | Reviewer approves stale hash/version | Conflict; approval not applied |
| F018-T29 | Approval alone | No CRM write/send/publish/schedule |
| F018-T30 | CRM summary | Authorized source provenance; unknown stays unknown |
| F018-T31 | Sales draft invents price/contract term | Validation flags; no invented commitment |
| F018-T32 | Marketing audience lacks consent/suppression proof | Blocked |
| F018-T33 | Agent configuration read | Secret values never returned |
| F018-T34 | Audit store unavailable | State transition blocked |
| F018-T35 | UI/API/DB contract mismatch | Release gate fails |
| F018-T36 | Responsive/accessibility journey | Keyboard, screen-reader and mobile checks pass |

No tests are represented as executed by this documentation package. Test evidence must record exact SHA, environment, database/migration identity (without credentials), command, pass/fail/skip, artifacts and defects.

## 12. Acceptance criteria
- Campaign schedules are tenant/application isolated and approval-bound.
- Worker uses durable claims, leases/fencing, scoped idempotency and safe restart behavior.
- Current policy, membership, consent and quiet-hours are rechecked immediately before dispatch.
- Ambiguous post-fence provider outcomes are dead-lettered and reconciled, never blindly replayed.
- Agent jobs are durable, async, bounded and status-queryable.
- CRM/Sales/Marketing drafts include source provenance, typed output and safety warnings.
- Maker-checker review is version/hash-bound; approval alone never executes.
- Tool registry denies unknown tools and reauthorizes at execution.
- Provider/model/CRM/external adapters remain disabled until separately approved and evidenced.
- UI is responsive, accessible and role-scoped; UI/API/DB/tests share the same contract.
- Current-head CI, migration application, live PostgreSQL concurrency/failure tests, provider sandbox tests and runbook are evidenced.
- Business UAT is separately authorized only after all entry gates pass.

## 13. Dependencies and open decisions
Trusted identity/session and app assignment; canonical campaign/event model; schedule recurrence and DST semantics; execution routing contract; PostgreSQL RLS/role provisioning; worker/adapter supervision; provider ownership and idempotency semantics; consent/lawful basis and suppression; CRM record-level permission model; source provenance/evaluation baseline; model provider policy/cost/retention; tool risk classification; approval expiry and delegated roles; audit retention; accessibility/browser support; 228-requirement mapping. No decisions are silently assumed.

## 14. Governance boundary
This package documents and reconciles existing repository foundations. It does not authorize migrations, DB mutations, provider credentials, campaign activation, worker activation, external sends, CRM writes, publishing, audience exports, budget spend, deployment, chargeable cloud resources or Business UAT. Historical 40% estimate remains unchanged. Business UAT **HOLD — NOT AUTHORIZED**.
