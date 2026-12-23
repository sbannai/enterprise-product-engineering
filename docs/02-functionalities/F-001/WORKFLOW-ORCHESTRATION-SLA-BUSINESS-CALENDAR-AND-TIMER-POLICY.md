# F-001 — SLA, Business Calendar and Durable Timer Policy

**Status:** Proposed functional and technical contract for owner review.  
**Evidence boundary:** This document defines target policy behavior and proposed acceptance scenarios. It does not claim that calendar services, SLA evaluation, timer scheduling or escalation workers are implemented.

## 1. Purpose and principles

This contract defines how workflow deadlines are calculated, persisted, monitored, paused, resumed, escalated and closed. It applies to human tasks, approval stages, process milestones, service commitments and exception-resolution objectives.

Core principles:
- Every SLA instance binds to an explicit, immutable policy version and calendar version.
- Time arithmetic is deterministic, timezone-aware and reproducible.
- Calendar time and elapsed time are distinct clocks; the policy states which applies.
- Deadline calculation, timer scheduling and timer execution are separate facts.
- A timer firing is a request to evaluate a condition, not proof that a business action completed.
- Pauses require a named reason and authorized transition; no implicit pause on queue, outage or reassignment.
- Escalation is policy-driven, bounded and idempotent.
- Recalculation never silently rewrites historical due dates or breach evidence.
- Durable timer state survives process restarts and worker failover.
- Business owners approve service targets, calendars, exceptions and escalation authority.

## 2. SLA policy model

A published SLA policy is immutable and versioned. Proposed fields:
- policy ID, version, digest, status and effective interval;
- tenant/application, workflow definition/version and task/node scope;
- SLA type: elapsed duration, business duration, fixed instant or milestone-relative;
- target duration and unit, or fixed due-time rule;
- calendar ID/version where business time applies;
- timezone identifier (IANA name), locale and holiday jurisdiction;
- start trigger and start timestamp source;
- pause-eligible states/reasons and maximum cumulative pause;
- resume trigger and clock-resumption semantics;
- escalation stages, recipients, channels and retry policy;
- warning thresholds, breach threshold and grace period;
- completion/cancellation/waiver behavior;
- policy-change and active-instance migration rules;
- evidence, retention and privacy classification.

No default target duration, grace period or escalation recipient is inferred from a workflow name or user locale. An SLA must identify its source-of-truth policy. Missing policy or calendar for a business-time SLA is a configuration error and must not silently fall back to 24x7 elapsed time.

## 3. Clock types and deadline arithmetic

### 3.1 Elapsed clock

Elapsed SLA measures absolute duration between instants. Store timestamps in UTC; compare instants, not local wall-clock strings. A 24-hour elapsed SLA includes nights, weekends and holidays unless an explicit suspension rule applies.

### 3.2 Business clock

Business SLA accumulates only intervals covered by the referenced calendar's working periods, after applying holidays, exceptions and calendar-specific rules. Deadline calculation must:
1. Resolve the policy's calendar ID and immutable version.
2. Resolve its IANA timezone and applicable date-specific schedule.
3. Convert the start instant to the calendar's local timeline.
4. Intersect working intervals with the remaining SLA duration.
5. Advance across non-working intervals and holidays deterministically.
6. Resolve ambiguous/nonexistent local times using an explicit calendar rule.
7. Persist the resulting UTC due instant and the calculation inputs/version.

Store the original start instant, calendar/policy versions, calculated due instant, calculation algorithm version and a trace of intervals consumed. This permits independent recomputation and audit.

### 3.3 Fixed instant and milestone-relative clocks

A fixed due instant is an absolute UTC instant with a display timezone. A milestone-relative SLA starts from a named, persisted event/transition timestamp—not the time a consumer happens to process the event. Duplicate event delivery must not restart the clock.

### 3.4 Boundary semantics

Intervals use half-open boundaries [start, end) to avoid double-counting adjacent windows. A deadline exactly at a working-period end follows the policy's explicit inclusive/exclusive rule; proposed default: duration is consumed up to but not including end, and remaining duration resumes at the next working interval. Rounding precision and unit conversions are explicit and consistent; never round a deadline earlier without a declared policy.

## 4. Calendars, time zones and holidays

A business calendar is a versioned data object containing:
- IANA timezone identifier;
- weekly working intervals, including split shifts;
- date-specific closures and exceptional openings;
- holiday set and jurisdiction/source;
- effective dates and version digest;
- local-time ambiguity/nonexistence resolution rule;
- publication owner and review timestamp.

Requirements:
- Never use a fixed UTC offset as a substitute for an IANA timezone.
- Daylight-saving gaps and repeated local times must be resolved by a documented deterministic rule and covered by tests.
- Calendar changes create a new version; do not mutate a version already referenced by active SLA instances.
- Holiday source updates are reviewed and published; unverified feeds do not silently alter active deadlines.
- Cross-region workflows use the calendar selected by the SLA policy, not the current viewer's timezone.
- Display local time with timezone/offset context where ambiguity is possible; retain UTC instant as authoritative.
- Calendar absence, invalid timezone, overlapping intervals or malformed schedule prevents publication or SLA activation.

## 5. SLA lifecycle and state model

Proposed SLA state values:
- NOT_STARTED
- RUNNING
- PAUSED
- WARNING
- BREACHED
- MET
- CANCELLED
- WAIVED
- SUPERSEDED (only through controlled policy migration)

State is derived from persisted clock state and authoritative business events. WARNING and BREACHED are milestones/derived states and must not stop the clock. MET requires the defined completion event to be durably recorded at or before the due instant under the policy's timestamp semantics. A late completion remains completed but is recorded as breached/late; it must not be rewritten as on-time.

Each SLA instance stores start trigger/event, start instant, accumulated business/elapsed duration, pause intervals/reasons, due instant, warning/breach milestones, completion event/instant, policy/calendar/algorithm versions and audit references.

## 6. Pause, resume and suspension

Pause is allowed only for explicit policy-defined reasons and authorized transitions. Examples may include awaiting customer evidence, legally mandated hold or external dependency—but only when the business owner has approved that reason for the SLA class.

Each pause record includes reason code, initiator, authorization reference, start instant, evidence reference if required and expected review/expiry. Resume records actor/system identity, timestamp and reason. Requirements:
- No automatic pause merely because a task is unassigned, queued, escalated, retried or a worker is unavailable.
- Pause duration may be capped; cap expiry resumes the clock or raises a configured exception.
- Overlapping pause requests do not double-subtract time.
- Repeated pause/resume commands are idempotent.
- A paused SLA can still breach a separate maximum-hold objective if policy defines one.
- Suspension of a workflow instance does not pause every SLA by implication; each SLA policy declares whether it pauses.
- Unauthorized pause/waiver requests are rejected and audited.

## 7. Warning, escalation and breach

Escalation stages are ordered, bounded and idempotent. A stage may be triggered by elapsed/business-time thresholds, breach, no acknowledgement or unresolved risk. Each stage specifies:
- trigger threshold and clock type;
- eligible recipient role/group or named service route;
- authorization and tenant/application scope;
- channel and approved template;
- acknowledgement expectation and retry/backoff;
- maximum attempts and terminal failure route;
- deduplication key and correlation reference;
- whether the stage is informational, reassignment, supervisory review or controlled intervention.

Escalation must not grant the recipient new permissions. A reassigned task remains subject to action-time authorization and separation of duties. Escalation delivery failure is an operational incident, not a reason to reset the SLA. Acknowledgement of an alert does not stop or satisfy the SLA unless the policy explicitly names it as the completion event.

Breach records preserve due instant, actual completion or observation instant, lateness duration, policy/calendar versions, pause intervals, escalation history and evidence. A breach waiver is a distinct, authorized, reasoned action; it does not erase the breach or change the historical clock.

## 8. Durable timer and scheduler contract

Timers are durable records, not in-memory sleeps. A timer record includes timer ID, tenant/application scope, aggregate/instance/task reference, timer kind, due instant, policy/calendar versions, expected aggregate version, idempotency key, status, attempt count, lease/fencing metadata and correlation ID.

Scheduler requirements:
- Persist timer creation/cancellation/reschedule atomically with the related state transition where transaction boundaries permit; otherwise use an explicit outbox/reconciliation protocol.
- Workers claim due timers with leases and fencing tokens; stale workers cannot commit after lease loss.
- Timer delivery is at least once. Consumers deduplicate by stable timer/occurrence identity.
- A delayed timer is processed using its intended due instant, not the worker's current time as the business event timestamp.
- On restart/failover, overdue timers are recovered in bounded batches with backpressure and fairness.
- Timer execution rechecks current state, policy, authorization and expected version before any side effect.
- A cancelled/completed/superseded timer is a no-op with an auditable disposition.
- Rescheduling creates a new timer version/occurrence and retains the old schedule history.
- Poison timers enter a bounded dead-letter/reconciliation path; they are never silently discarded.
- Scheduler lag and missed deadlines are observable independently from business SLA breach.

## 9. Clock drift, outage and recovery

Use authoritative server/database time for persisted instants; do not trust browser or worker wall clocks for policy decisions. Define and monitor maximum tolerated clock skew between scheduler, database and services. If skew exceeds the approved bound, pause timer side effects and raise an operational alert; do not alter business due instants.

During database, queue or policy-service outage:
- Do not lose or acknowledge unpersisted timer state.
- Do not assume the clock paused.
- Keep the authoritative SLA clock running according to policy.
- Recover overdue timers deterministically after service restoration.
- Reconcile timer schedule against active SLA records and the outbox/ledger.
- Avoid duplicate escalation or side effects through idempotency and fencing.
- Report scheduler lag separately from business lateness.

## 10. Policy changes and active SLA migration

A new policy/calendar version applies to new SLA instances from its effective date. Active instances remain pinned unless an approved migration plan explicitly changes them. Migration must:
1. Identify affected instances and current state.
2. Compare old and proposed due instants, pause treatment and escalation state.
3. Simulate impacts without mutation.
4. Obtain named business/control-owner approval.
5. Apply a versioned migration event with expected-version concurrency.
6. Preserve old due instant and calculation trace alongside new values.
7. Record who authorized, why and when.
8. Reconcile timers and prevent duplicate/retroactive escalation.

No silent retroactive shortening, extension or breach erasure is permitted.

## 11. UX and operational visibility

The UI must distinguish:
- due instant and timezone from remaining business duration;
- elapsed duration from business duration;
- running, paused, warning, breached, met, waived and cancelled;
- pause reason, initiator, start time and expiry/review time;
- escalation stage, delivery status and acknowledgement;
- timer due time, scheduler lag and last processing outcome;
- original and recalculated due instant after approved migration.

Show a human-readable calculation trace for authorized users (working intervals, skipped closures, pause intervals, timezone and policy/calendar versions). Avoid exposing private recipient data or sensitive operational internals. Controls for pause, resume, waive, override and migration appear only when permitted; server-side checks remain authoritative.

## 12. Proposed acceptance scenarios (not executed)

| ID | Scenario | Expected result |
|---|---|---|
| SLA-001 | 24-hour elapsed SLA crosses weekend | Elapsed clock continues |
| SLA-002 | Business SLA crosses non-working hours | Only calendar working intervals consumed |
| SLA-003 | Business SLA crosses a holiday closure | Closure excluded using pinned calendar |
| SLA-004 | Calendar uses split shifts | Remaining duration resumes at next interval |
| SLA-005 | Deadline crosses daylight-saving gap | Deterministic documented resolution |
| SLA-006 | Deadline crosses repeated daylight-saving hour | Deterministic instant and audit trace |
| SLA-007 | Calendar timezone is invalid or missing | Activation/publication rejected |
| SLA-008 | Calendar version changes after SLA starts | Existing instance remains pinned absent approved migration |
| SLA-009 | Duplicate start event is delivered | One SLA instance/clock only |
| SLA-010 | Completion is recorded after due instant | Completion retained as late/breached |
| SLA-011 | Unauthorized actor requests pause | Denied and audited |
| SLA-012 | Task is queued or unassigned | Clock continues unless policy explicitly says otherwise |
| SLA-013 | Repeated pause command is submitted | Idempotent; no duplicate pause interval |
| SLA-014 | Pause cap expires | Configured resume/exception occurs |
| SLA-015 | Escalation notification is delivered twice | One logical escalation occurrence |
| SLA-016 | Escalation recipient acknowledges alert | Clock continues unless acknowledgement is defined as completion |
| SLA-017 | Escalation delivery fails | SLA unchanged; delivery failure surfaced |
| SLA-018 | Task reassignment occurs at escalation | New assignee still requires action-time authorization |
| SLA-019 | Breach waiver is approved | Breach history retained; waiver separately audited |
| SLA-020 | Worker crashes after claiming timer | Lease/fencing enables safe recovery |
| SLA-021 | Stale worker completes after lease expiry | Fencing prevents stale commit |
| SLA-022 | Scheduler is unavailable past due instant | SLA clock remains authoritative; overdue timer recovered once logically |
| SLA-023 | Queue redelivers timer event | Consumer deduplicates by occurrence identity |
| SLA-024 | Clock skew exceeds configured bound | Side effects held; operational alert raised |
| SLA-025 | Policy migration changes due date | Simulation, approval and versioned migration required |
| SLA-026 | Poison timer repeatedly fails | Bounded dead-letter/reconciliation path; not silently dropped |

## 13. Decisions required

Business owners must ratify SLA classes and target values; calendar ownership and holiday sources; jurisdiction/timezone selection; DST resolution rules; pause reasons and caps; warning thresholds and grace periods; escalation channels, recipients and retry limits; breach and waiver authority; active-instance migration policy; timer lag/skew objectives; retention and evidence rules. Platform owners must approve timer storage, lease/fencing, outbox/reconciliation and operational SLOs before implementation.

## 14. Non-actions

Documentation/design only. No calendar records, SLA policies, timers, scheduler services, workers, notifications, role assignments, APIs, database schema, migrations, tests, CI, deployments or cloud resources were changed or executed. Proposed scenarios are not executed evidence. Business UAT remains HOLD — NOT AUTHORIZED.
