# FUN-018 — UX/UI Design Specification
## Campaign scheduler and governed AI/CRM agents

**Historical baseline:** 40% — Partial (inventory estimate; retained without remeasurement). This package separates campaign lifecycle control from governed agent draft/review. Approval is not execution.

## 1. Role journeys

- **Campaign author:** chooses a campaign, trigger and timezone; previews schedule; submits for approval; monitors status.
- **Campaign approver:** reviews scope, audience, consent, quiet-hours, content and channel policy; approves/rejects with reason.
- **Campaign operator:** monitors queued/running/retry/dead-letter executions; pauses future work; reconciles ambiguous provider outcomes.
- **Agent maker:** selects CRM, sales or marketing agent intent; provides context; reviews generated draft; submits for independent review.
- **Agent reviewer:** inspects draft, evidence, warnings and proposed changes; approves/rejects; understands approval does not execute the action.
- **Tenant administrator:** manages authorized application scope and assignments.
- **Security/audit reviewer:** reviews access, approvals, dispatch fence and event evidence.

## 2. Proposed screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Campaign schedule list | View schedules in tenant/application scope | Draft, scheduled, paused, cancelled, completed |
| UI-02 | Schedule composer | Select trigger, timezone, cadence and campaign | Valid, invalid, unsupported trigger |
| UI-03 | Approval review | Review audience, consent, content and policy | Pending, approved, rejected |
| UI-04 | Execution monitor | View queued/running/succeeded/retry/dead-letter | Loading, empty, degraded |
| UI-05 | Dispatch incident detail | Reconcile unknown provider outcome | Unknown, awaiting provider check, reconciled |
| UI-06 | Worker health | View worker/listener/readiness status | Disabled, ready, degraded, stopped |
| UI-07 | Agent workspace | Create CRM/sales/marketing drafts | Drafting, validation error, pending approval |
| UI-08 | Agent draft detail | Review draft, warnings and source context | Pending, approved, rejected |
| UI-09 | Maker-checker review queue | Independent review of agent drafts | Pending, approved, rejected, already reviewed |
| UI-10 | Audit/evidence timeline | Trace schedule, approval, dispatch and agent events | Complete, partial, unavailable |

## 3. Critical interaction rules

- Display active tenant/application context as a read-only trusted scope indicator.
- Schedule composer must show trigger support clearly. Do not offer condition-based scheduling until implementation and acceptance are complete.
- Show timezone and next-run preview; call out recurrence/DST assumptions for user confirmation.
- Approval screen must show audience, consent, quiet-hours, channel, content version and policy evidence. Missing policy data blocks approval/dispatch.
- Separate “Approve schedule” from “Enable dispatch” and from actual “Provider execution”; do not collapse these into one action.
- Execution monitor must clearly distinguish queued, claimed/running, retry-wait, dead-letter and unknown external outcome.
- After dispatch fence crossing, disable cancel as a false promise; explain that pause/cancel cannot recall an already-started provider call.
- Unknown provider outcome must show reconciliation required and suppress automatic retry/requeue.
- Agent draft UI labels every output as draft; display warnings and facts requiring owner confirmation.
- Agent review action must state “Approval does not send, publish or write to CRM.”
- Maker cannot approve own draft. Reviewer identity is resolved from authenticated session, never from editable fields.
- Do not display provider secrets or raw tokens. Audit detail uses safe metadata and scoped access.

## 4. Responsive behavior

**Desktop:** split-pane schedule list/composer; approval summary with policy checklist; execution monitor table and incident detail panel; agent draft editor alongside review queue.

**Tablet:** collapsible filters and navigation; stacked schedule and execution cards; approval checklist above decision controls; agent draft and review details in separate views.

**Mobile:** single-column schedule cards; compact next-run/timezone summary; sticky status/scope header; execution state and incident warnings prominent; draft editor and reviewer decision use progressive disclosure.

## 5. Required visual and interaction states

- Schedule: draft, validation error, pending approval, approved/scheduled, paused, cancelled, completed.
- Trigger: once, recurring, event; condition unavailable/disabled pending acceptance.
- Execution: queued, running, succeeded, retry_wait, dead_letter, cancelled, dispatch outcome unknown.
- Worker: disabled by configuration, readiness failure, healthy, disconnected wake listener, stopping, stopped.
- Policy: authorized, denied, consent missing, quiet-hours blocked, assignment revoked, policy service unavailable.
- Agent: draft created, pending approval, approved-not-executed, rejected, maker-checker denied, stale/concurrent review.
- Provider: not configured, disabled, dispatch pending, outcome confirmed, timeout/unknown, manual reconciliation.
- Data/API: loading, empty, partial, unavailable, conflict, stale data and retryable/non-retryable errors.

## 6. Accessibility and privacy

- Full keyboard operation and visible focus for schedule builder, timeline, filters and approval queue.
- Accessible status names; never use color alone for execution or approval state.
- Announce schedule state changes, dispatch incidents and review outcomes to assistive technology.
- Maintain usable zoom/reflow and touch targets on mobile.
- Avoid exposing tenant identifiers, credentials, private provider configuration or unnecessary personal/customer payload.
- Confirmation dialogs explain irreversible or post-fence behavior in plain language.

## 7. Design deliverables and review status

This package includes conceptual desktop, tablet and mobile SVG wireframes, plus an architecture infographic and editable Mermaid workflow. They are structural design artifacts, not approved high-fidelity screens. Native editable design source, complete screen/state variants, PDF/high-resolution PNG exports, browser/device validation, accessibility review and design-owner approval remain pending.
