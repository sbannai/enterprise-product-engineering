# F-001 — Lifecycle Transition Catalogue and Decision Gaps

**Status:** Proposed Level 3 review artefact; Product Owner disposition required  
**Scope:** Process-instance lifecycle only. Definition, task, approval, timer and exception sub-state machines remain separately governed.  
**Evidence boundary:** This catalogue makes the transitions implied by existing F-001 design text reviewable. It is not an approved state machine, deployed contract, implementation claim or test evidence.

## 1. Purpose and governing rules

The parent lifecycle design names ten process-instance states but does not provide a complete transition table. This catalogue enumerates candidate transitions and their guards so Product/Architecture/Security reviewers can approve, reject or amend each edge.

The following controls are retained from the source design:

- Every transition is a command evaluated against the current state and expected aggregate version.
- Tenant/application scope and actor or worker authority are derived from trusted server-side context.
- Authorization is rechecked when the action executes, including delayed work.
- State change, transition history, required audit evidence and outbox record are committed atomically where a common transaction supports it.
- Duplicate commands are idempotent; conflicting idempotency-key reuse is rejected.
- Published workflow, policy and schema versions remain pinned unless a separately approved migration applies.
- Ambiguous external outcomes are reconciled before replay; compensation is a separately authorized business action.
- Missing or indeterminate required policy, scope, persistence or audit dependency blocks protected success.

## 2. State definitions carried forward

| State | Meaning from the parent design | Candidate terminality |
|---|---|---|
| CREATED | Instance accepted durably; initialization pending | Non-terminal |
| RUNNABLE | Ready for automated step or task creation | Non-terminal |
| WAITING | Waiting for human input, timer, event or dependency | Non-terminal |
| SUSPENDED | Paused by authorized action or safety gate | Non-terminal |
| COMPENSATING | Approved compensating actions executing | Non-terminal |
| COMPLETED | All required work confirmed successful | Terminal |
| CANCELLED | Cancelled under policy | Terminal, subject to explicit cleanup semantics |
| TIMED_OUT | Configured deadline expired and timeout route executed | Terminal only if timeout route has completed |
| FAILED | Execution failed with no automatic recovery remaining | Terminal unless owner defines a separate controlled recovery transition |
| COMPENSATED | All required compensation confirmed | Terminal |
| NEEDS_ATTENTION | Automated handling stopped; operator decision required | Non-terminal, controlled recovery only |

**Important ambiguity:** The source defines ten states, but TIMED_OUT is described as “deadline expired and timeout route executed”; it is unclear whether TIMED_OUT represents deadline detection or completion of timeout handling. Product must choose and define whether it is terminal, an intermediate state, or a distinct timer/exception state. The table above deliberately flags this as a decision rather than silently resolving it.

## 3. Candidate transition catalogue

“Candidate” means the transition is consistent with existing design principles but still requires Product Owner confirmation under D-003. “Conditional” means an additional policy or authority decision is required.

| ID | From | To | Trigger / command | Required guard and evidence | Classification |
|---|---|---|---|---|---|
| PI-001 | CREATED | RUNNABLE | Initialization completed | Pinned definition/version valid; initialization durable; required initial records committed | Candidate |
| PI-002 | CREATED | WAITING | Initialization establishes an external/human/timer wait | Wait reason and durable subscription/task/timer reference exist | Candidate |
| PI-003 | CREATED | NEEDS_ATTENTION | Initialization cannot safely continue | Safe error category and last confirmed stage recorded; operator attention reason retained | Candidate |
| PI-004 | RUNNABLE | WAITING | Scheduler reaches a human/event/timer/dependency wait | Durable wait reference committed; no work falsely acknowledged as complete | Candidate |
| PI-005 | WAITING | RUNNABLE | Required input/event/dependency is satisfied | Event/command identity deduplicated; schema and current policy revalidated | Candidate |
| PI-006 | RUNNABLE | COMPLETED | All required work is confirmed successful | Terminal graph outcome and required evidence are durable; no outstanding required branch/task | Conditional |
| PI-007 | RUNNABLE | NEEDS_ATTENTION | Automated execution encounters unresolved or unsafe condition | Exception class, attempt history and last confirmed stage recorded; retry not assumed | Candidate |
| PI-008 | WAITING | NEEDS_ATTENTION | Wait expires, fails or becomes unrecoverable | Exact timeout/dependency policy and reason recorded; no implicit timeout target | Conditional |
| PI-009 | RUNNABLE | SUSPENDED | Authorized suspend command | Actor authority, reason and expected version validated; new scheduling stopped | Candidate |
| PI-010 | WAITING | SUSPENDED | Authorized suspend command | Same as PI-009; timer behavior during suspension must follow approved D-005 policy | Conditional |
| PI-011 | SUSPENDED | RUNNABLE | Authorized resume command | Scope and authority rechecked; workflow version, dependencies and assignments revalidated | Candidate |
| PI-012 | SUSPENDED | WAITING | Authorized resume determines a wait remains active | Wait reference and timer policy revalidated; overdue handling follows D-005 | Conditional |
| PI-013 | RUNNABLE | CANCELLED | Authorized cancellation completes without outstanding cleanup | Cancellation reason and authority recorded; no unresolved in-flight side effect | Conditional |
| PI-014 | WAITING | CANCELLED | Authorized cancellation completes without outstanding cleanup | Wait/subscription/timer cancellation confirmed or explicitly dispositioned | Conditional |
| PI-015 | SUSPENDED | CANCELLED | Authorized cancellation | Active work and external outcomes reconciled; cleanup/compensation policy resolved | Conditional |
| PI-016 | RUNNABLE | COMPENSATING | Separately approved compensation begins | Original side effects identified; reconciliation complete; compensation plan and authority recorded | Conditional |
| PI-017 | NEEDS_ATTENTION | COMPENSATING | Operator-approved compensation begins | Reconciliation evidence, distinct approval where required, and idempotent plan digest recorded | Conditional |
| PI-018 | COMPENSATING | COMPENSATED | All required compensation confirmed | Every required action confirmed; partial outcomes remain visible; evidence linked | Candidate |
| PI-019 | COMPENSATING | NEEDS_ATTENTION | Compensation cannot safely continue | Completed/failed/pending action inventory and safe recovery reason recorded | Candidate |
| PI-020 | NEEDS_ATTENTION | RUNNABLE | Authorized recovery resumes forward execution | Root condition resolved; authority, scope, version and policy revalidated; replay eligibility proven | Conditional |
| PI-021 | NEEDS_ATTENTION | WAITING | Authorized recovery restores a durable wait | Wait condition and timer/event reference re-established and deduplicated | Conditional |
| PI-022 | NEEDS_ATTENTION | FAILED | Authorized disposition declares no automatic recovery remains | Recovery exhausted or disallowed; reason and authority recorded; no unknown side effect remains | Conditional |
| PI-023 | RUNNABLE | FAILED | Non-recoverable execution failure | No eligible automatic recovery; external outcomes reconciled; failure evidence durable | Conditional |
| PI-024 | WAITING | TIMED_OUT | Approved timeout route reaches terminal timeout outcome | D-005 timeout semantics and route completion criteria satisfied | Conditional |
| PI-025 | RUNNABLE | TIMED_OUT | Execution deadline route reaches terminal timeout outcome | Deadline source and route completion criteria satisfied; no unsafe in-flight side effect | Conditional |
| PI-026 | SUSPENDED | NEEDS_ATTENTION | Resume/revalidation discovers an unresolved safety condition | Explicit reason and evidence; no automatic resume or state bypass | Candidate |

No transition is authorized merely because it appears in this table. The table is a review aid, and the Product Owner may reject or split any proposed edge.

## 4. Transitions explicitly prohibited absent a separately approved rule

| Prohibited transition or behavior | Reason |
|---|---|
| COMPLETED → any state | Terminal success cannot be reopened by direct status mutation. Corrections require a separately modeled, auditable business process. |
| CANCELLED → RUNNABLE/WAITING | Cancellation is not reversed by a status update; any restart is a new or explicitly governed operation. |
| COMPENSATED → RUNNABLE/WAITING | Confirmed compensation does not silently restart the original process. |
| FAILED → RUNNABLE | The source defines FAILED as no automatic recovery remaining; any exception requires an explicit Product decision and controlled recovery command. |
| TIMED_OUT → RUNNABLE | Timeout outcome must not be silently undone; a new attempt/restart policy must be explicit. |
| Any state → COMPLETED by direct status update | Completion requires all required work and evidence to be confirmed. |
| Any state → COMPENSATED without compensation evidence | Compensation is complete only after every required action is confirmed. |
| Any state → another tenant/application scope | Scope is trusted and immutable for the instance absent an approved federation/migration contract. |
| Any state transition from stale worker/actor context | Expected-version, lease/fencing and action-time authorization checks must reject stale commits. |

## 5. Cross-cutting transition guard checklist

Each approved transition must specify, at minimum:

1. Source and target state, command name and stable command/event type.
2. Actor class (human, service, scheduler, provider callback) and exact authority source.
3. Tenant/application/resource scope and immutable workflow version.
4. Expected aggregate version and concurrency behavior.
5. Required preconditions, data schema and business-rule evaluation.
6. Idempotency identity, request digest and duplicate/conflict behavior.
7. External side-effect status and reconciliation requirement.
8. Audit fields, evidence references, correlation/causation and outbox behavior.
9. Timer/SLA effect, including pause, resume, breach and overdue behavior.
10. Retry, exception, recovery and compensation route.
11. Terminality and whether later transitions are categorically prohibited.
12. Positive, negative, boundary, concurrency, failure and recovery acceptance scenarios.

## 6. Unresolved decisions and dependencies

| Decision | Owner / register | Required disposition |
|---|---|---|
| Canonical state set, transition edges, terminality and command scope | Product Owner — D-003 | Approve/reject each candidate edge; publish controlled transition table and command catalogue. |
| Approval gates, maker/checker, quorum and privileged transition authority | Product/Security — D-004 | Define who may publish, cancel, resume, resolve and authorize compensation; define separation-of-duties rules. |
| SLA, calendar, timeout, pause/resume and escalation semantics | Product/Operations — D-005 | Resolve TIMED_OUT meaning, deadline start/stop, suspension behavior, breach/waiver and overdue timer handling. |
| API command names, request/response schemas and conformance | API/Architecture — D-007 | Bind every approved transition to a versioned command and response contract. |
| Event publication and transport | Architecture/Integration — D-008 | Define emitted events, schemas, ownership, ordering and delivery/reconciliation. |
| Recovery, replay, cancellation cleanup and compensation authority | Operations/Product/Security — D-014 | Define reconciliation authority, redispatch gate, manual intervention and compensation approvals. |
| Requirement-level binding and acceptance oracles | Requirements/Product/QA — D-002, D-019 | Bind each transition and scenario to authoritative REQ IDs and approved measurable acceptance criteria. |

## 7. Review questions requiring explicit answers

- Is TIMED_OUT an intermediate state entered when a deadline expires, or a terminal state entered only after the timeout route has completed?
- Can CANCELLED be entered while a provider action is in flight, and if so, which state records the pending reconciliation/cleanup?
- Is FAILED strictly terminal, as its current definition implies, or may an authorized operator initiate a separately named recovery operation?
- Can WAITING transition directly to COMPLETED when an external event confirms the final outcome, or must it pass through RUNNABLE?
- Which exact transitions are system-generated versus human-commanded, and what service identity/authority applies?
- Which transition guards require approval quorum, and which require only a scoped operational permission?
- Does suspension stop SLA clocks, preserve them, or record overdue status for evaluation on resume? No default is assumed.
- Which transitions are prohibited when audit, policy, scope or persistence dependencies are unavailable?

## 8. Acceptance scenarios to derive after owner disposition

The following are candidate scenario families, not executed tests:
- Every approved edge succeeds with valid current state/version/authority.
- Every unlisted edge is rejected without mutation.
- Duplicate command delivery yields one logical transition and one stable result.
- Stale expected version and stale worker lease are rejected.
- Revoked assignment or permission blocks action at execution time.
- Cross-tenant/application scope mismatch is denied without data disclosure.
- Timeout racing with completion yields one authoritative state and preserves the losing event for reconciliation where required.
- Cancellation racing with provider completion does not erase an ambiguous external outcome.
- Partial compensation never yields COMPENSATED.
- Audit/outbox failure blocks protected success where atomic durability is required.
- Suspension/resume preserves the approved timer and SLA policy version.
- Recovery cannot bypass approval, maker/checker or compensation authority.

Scenario IDs and requirement mappings must be assigned only after D-002/D-003/D-019 owner dispositions; no test execution is claimed.

## 9. Disposition

This catalogue makes the lifecycle transition gap explicit and reviewable. It does not close D-003 or L3-03. It does not invent approval roles, SLA values, recovery permissions, API/event contracts or business outcomes. Product, Architecture, Security, Operations and QA review remain required.

**Non-actions:** Documentation only. No code, database, migration, runtime configuration, provider connection, worker, deployment or cloud resource changed. No tests were run. Business UAT remains HOLD — NOT AUTHORIZED.
