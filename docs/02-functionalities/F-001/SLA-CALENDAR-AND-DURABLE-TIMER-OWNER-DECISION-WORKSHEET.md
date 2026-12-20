# F-001 — SLA, Business Calendar and Durable Timer Owner Decision Worksheet

**Decision:** D-005  
**Status:** Prepared for Product Owner / Operations Owner disposition — PENDING  
**Scope:** Level 3 design decisions for SLA classes, business calendars, clock semantics, escalation, durable timers and active-instance policy changes.  
**Evidence boundary:** This worksheet decomposes unresolved owner decisions. It does not approve targets, assign owners, establish operational thresholds or claim implementation/test evidence.

## 1. Decision purpose

The existing SLA and timer policy defines a proposed deterministic model. D-005 must convert the open policy dimensions into explicit, approved values and authority assignments. No universal SLA duration, service window, timezone, holiday jurisdiction, pause allowance, escalation recipient, retry count, grace period or breach threshold is assumed.

## 2. Decision register

| ID | Decision area | Owner disposition required | Safe interim position |
|---|---|---|---|
| SLA-DEC-01 | SLA classes and scope | Identify applicable classes (e.g. task, approval, process milestone, exception resolution), scope and exclusions per application/workflow. | No class-specific target inferred. |
| SLA-DEC-02 | Target and measurement | For each class, select elapsed, business-duration, fixed-instant or milestone-relative clock; approve target, unit, warning points, grace and measurement window. | Display target-not-set; do not claim an SLO. |
| SLA-DEC-03 | Calendar ownership | Name calendar business owner, publisher, reviewer, source of truth, jurisdiction and change authority. | Calendar is not publishable without accountable ownership. |
| SLA-DEC-04 | Calendar versioning | Decide immutable version/digest, effective dates, approval workflow, publication and rollback rules. | Existing versions remain immutable. |
| SLA-DEC-05 | Timezone and DST | Select IANA timezone per calendar; define ambiguous repeated-time and nonexistent-time resolution, display format and UTC authority. | Reject missing/invalid timezone or unresolved DST semantics. |
| SLA-DEC-06 | Working schedule and holidays | Approve weekly intervals, split shifts, closures, exceptional openings, holiday source and feed validation/review process. | No implicit local or national holiday assumptions. |
| SLA-DEC-07 | Clock start and stop | Name authoritative event/transition and timestamp source for each SLA class; define completion, cancellation and supersession semantics. | Event occurrence time, not consumer processing time, anchors event-relative clocks. |
| SLA-DEC-08 | Pause and resume | Approve eligible reasons/states, initiating authority, evidence, maximum cumulative pause, expiry behavior and resume trigger. | No pause on queueing, reassignment, retry, outage or worker unavailability by implication. |
| SLA-DEC-09 | Reassignment and suspension | Decide whether reassignment, delegation, workflow suspension or application hold affects each SLA class. | No automatic reset or pause. |
| SLA-DEC-10 | Escalation policy | Approve thresholds/stages, eligible role/group recipients, channels, templates, acknowledgement, retry/backoff, attempt limits and terminal failure route. | No recipient or threshold inferred; escalation cannot grant permissions. |
| SLA-DEC-11 | Breach and waiver | Define breach timestamp, lateness calculation, completion-after-due treatment, waiver authority, reason/evidence and whether waiver affects downstream reporting. | Preserve original breach and due-time history; waiver never erases a breach. |
| SLA-DEC-12 | Durable timer operations | Approve timer ownership, scheduler service boundary, lease/fencing, batch/fairness limits, retry/dead-letter and operational escalation. | Timers must be durable, deduplicated and revalidated before side effects. |
| SLA-DEC-13 | Delivery guarantees | Define idempotency identity, dedupe retention, delivery retry policy, poison-timer disposition and reconciliation ownership. | At-least-once delivery; no exactly-once external side-effect claim. |
| SLA-DEC-14 | Clock health and outages | Approve tolerated clock skew, authoritative time source, alert threshold, outage behavior and overdue recovery limits. | Business clock continues according to policy during infrastructure outage. |
| SLA-DEC-15 | Active-instance migration | Decide whether and when policy/calendar changes can migrate active instances; identify approving authority, dry-run evidence, recalculation and communication rules. | Existing instances remain pinned absent an explicit approved migration. |
| SLA-DEC-16 | Evidence and access | Approve audit fields, retention/legal hold, evidence access roles, export and privacy controls. | Preserve policy/calendar versions, calculation trace, pauses, escalations and breach history. |

## 3. SLA class decision template

Complete one row per approved class. Add rows rather than applying one universal policy.

| Field | Owner-approved value |
|---|---|
| SLA class ID / name | PENDING |
| Tenant / application / workflow / task scope | PENDING |
| Business owner and operational owner | PENDING |
| Clock type and target duration / due rule | PENDING |
| Warning thresholds and grace period | PENDING |
| Start event and authoritative timestamp | PENDING |
| Completion / stop event | PENDING |
| Calendar ID, version and IANA timezone (if applicable) | PENDING / N/A with rationale |
| Pause reasons, authority, cap and expiry | PENDING |
| Reassignment / suspension treatment | PENDING |
| Escalation stages, recipients and channels | PENDING |
| Breach and waiver rules | PENDING |
| Evidence, retention and access | PENDING |
| Effective date and policy version | PENDING |
| Approval record / date / evidence locator | PENDING |

## 4. Calendar and time semantics requiring explicit answers

1. Is the calendar owned by the application, tenant, business unit or another named authority?
2. Which authoritative holiday dataset/jurisdiction applies, who validates it, and how are emergency closures and exceptional openings approved?
3. Which IANA timezone applies when a workflow spans regions? Is it fixed at SLA creation or selected by an explicit business rule?
4. For a nonexistent local time during a DST spring-forward gap, should the deadline move to the next valid instant, use a defined offset, or fail validation?
5. For a repeated local time during a DST fall-back fold, which occurrence/offset is authoritative?
6. Are schedule intervals half-open, and what rounding precision is approved for each duration unit?
7. How are calendar corrections handled after publication without rewriting historical calculations?

## 5. Timer, escalation and operational decision questions

- What is the durable timer service boundary and who owns its availability?
- What lease duration, fencing mechanism and stale-worker rejection behavior are required?
- What are the approved overdue catch-up batch size, fairness rule and scheduler-lag alert threshold?
- How long are deduplication keys retained relative to retry, replay and audit horizons?
- Who owns dead-letter review, poison timer quarantine and manual disposition?
- Which escalation channels are approved for each data sensitivity class?
- What happens when a recipient cannot be resolved or a channel remains unavailable after bounded retries?
- Which action can be automated, which requires a human decision, and who can authorize that intervention?

## 6. Active-instance policy/calendar migration

Any proposed migration must provide, before mutation:
- exact source and target policy/calendar versions and affected-instance selection;
- dry-run comparison of due instants, pause treatment, warning/breach state and escalation consequences;
- impact report including earlier/later deadlines and already overdue instances;
- explicit business/control-owner approval and communication plan;
- expected-version concurrency, idempotency and rollback/compensation boundary;
- immutable migration event and preserved old/new calculation traces;
- timer reconciliation and duplicate/retroactive escalation prevention.

No migration may silently shorten or extend a deadline, erase a breach, or mutate a published calendar version.

## 7. Proposed acceptance scenarios — not executed

| ID | Scenario | Expected result |
|---|---|---|
| SLA-OWN-001 | SLA class has no approved target | Target is shown as unset; no fabricated due date or SLO claim. |
| SLA-OWN-002 | Business SLA references missing calendar | Publication/activation is rejected with a clear configuration error. |
| SLA-OWN-003 | Calendar is edited after publication | A new version is created; existing instances remain pinned. |
| SLA-OWN-004 | DST gap or repeated local time is encountered | Approved deterministic resolution is applied and traceable. |
| SLA-OWN-005 | Duplicate milestone event is delivered | One SLA instance and one start identity are retained. |
| SLA-OWN-006 | Task is reassigned | Clock behavior follows explicit class policy; no implicit reset. |
| SLA-OWN-007 | Pause request lacks authority or eligible reason | Request is denied and audited; clock remains unchanged. |
| SLA-OWN-008 | Pause cap expires | Approved resume/exception behavior occurs and is recorded. |
| SLA-OWN-009 | Escalation delivery fails repeatedly | Bounded retry and configured terminal route occur; SLA clock is not reset. |
| SLA-OWN-010 | Breach is waived | Waiver is separately authorized; original breach evidence remains intact. |
| SLA-OWN-011 | Worker loses timer lease | Fencing prevents stale worker from committing a side effect. |
| SLA-OWN-012 | Scheduler is unavailable across due time | Timer remains durable; overdue recovery is deterministic and deduplicated. |
| SLA-OWN-013 | Clock skew exceeds approved bound | Side effects are gated and an operational alert is raised. |
| SLA-OWN-014 | Active policy migration is proposed | Dry-run and named approval precede mutation; old/new history is preserved. |
| SLA-OWN-015 | Timer is delivered more than once | Consumer deduplication prevents duplicate business side effects. |
| SLA-OWN-016 | User lacks evidence-access permission | Calculation/evidence details are withheld while permitted status remains visible. |

These are design acceptance candidates only. They have not been executed and are not requirement-specific approved oracles.

## 8. Owner disposition

| Decision | Accountable role in register | Disposition | Evidence / reference |
|---|---|---|---|
| D-005 SLA, business calendars and timers | Product Owner / Operations Owner | PENDING | PENDING |

The accountable role labels above are taken from the existing decision register; they do not identify named individuals or prove appointment/delegation. Record each answer, rationale, approver, timestamp, policy version and evidence locator before changing D-005 status.

## 9. Dependencies and non-actions

Dependencies include D-003 lifecycle semantics, D-004 approval/SoD, D-006 authorization, D-007 API contracts, D-008 event governance, D-009 tenant/application scope, D-013 audit custody, D-014 recovery authority, D-015 service levels/workload and D-019 acceptance oracles.

This worksheet does not:
- approve any SLA target, calendar, timezone, holiday source, escalation route or operational threshold;
- establish named owners, approval quorum or waiver authority;
- change application code, database schema, migrations, infrastructure or deployment;
- execute tests, load/soak tests, timer recovery or acceptance scenarios;
- close D-005, L3-03 or L3-11, authorize Business UAT or advance Level 4.

## 10. Related source artifacts

- `WORKFLOW-ORCHESTRATION-SLA-BUSINESS-CALENDAR-AND-TIMER-POLICY.md`
- `WORKFLOW-ORCHESTRATION-LIFECYCLE-APPROVAL-SLA-EXCEPTION-DESIGN.md`
- `WORKFLOW-ORCHESTRATION-OBSERVABILITY-DASHBOARDS-ALERTING-AND-SERVICE-LEVEL-REPORTING.md`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`
- `LEVEL-3-DESIGN-GAP-AND-EVIDENCE-TRACKER.csv`
