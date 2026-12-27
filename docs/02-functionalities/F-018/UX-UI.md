# F-018 — UX/UI Design Package

**Status:** Conceptual interaction design and wireframe source; not production UI acceptance.

## Product navigation
Customer Login → My Applications → [Application] → Growth Hub / CRM → Campaigns & Agents.
Campaign operations and agent configuration are application-scoped. Platform support/worker diagnostics remain separate and redacted.

## Personas
| Role | Permitted journeys | Restrictions |
|---|---|---|
| Tenant Admin | Configure app-level agent policy and campaign permissions for assigned apps | Cannot cross tenant/app scope |
| Application Admin | Manage campaign drafts/schedules, agent config, review queues | No raw secrets or unapproved dispatch |
| Campaign Manager | Prepare campaign, schedule draft, view execution status | Cannot bypass maker-checker/policy |
| CRM/Sales User | Generate CRM/Sales drafts from authorized records | No unapproved CRM writes or sends |
| Marketing User | Draft content and audience proposal | No send/publish/export/spend |
| Reviewer | Review other user's version-bound draft/schedule | Cannot self-approve; approval does not execute |
| Operations Support | View safe worker/execution diagnostics when authorized | No payload secrets or arbitrary replay |

## Screen inventory
1. Growth Hub Overview: campaign status, agent drafts awaiting review, recent jobs and policy blockers.
2. Campaign Planner: campaign metadata, objective, audience proposal, channel plan and source references.
3. Schedule Builder: trigger type, date/time, timezone, recurrence/event definition and validation preview.
4. Campaign Approval: exact version/hash, schedule details, audience/consent summary, approver identity and decision.
5. Schedule Calendar/List: draft/scheduled/paused/cancelled/completed state, next run and filters.
6. Execution Detail: timeline, attempt count, lease/fence state, safe error, correlation and dead-letter reconciliation status.
7. Agent Workspace: CRM/Sales/Marketing selection, registered intent, verified source context and draft generation.
8. Agent Draft Detail: source citations, fact vs inference, warnings, version/hash and approval/reject.
9. Agent Configuration: enabled intents, provider mode, tools/roles, retention and approval policy; secret references only.
10. Tool Registry / Permission View: allowed tool, scope, risk, timeout and side-effect classification.
11. Audit & Evidence: job/schedule/draft/approval/dispatch timeline with redacted metadata.

## Interaction design
### Campaign planner and schedule builder
- Show active application and timezone context prominently.
- Campaign definition and audience are references to approved objects; no arbitrary recipient import.
- Trigger choices are constrained to supported once/recurring/event/condition types.
- Preview next-run times and daylight-saving/timezone interpretation before save.
- Schedule starts as Draft. Explicit Submit for Review; approval and Schedule are separate states/actions.
- Show an approval summary bound to exact version and policy version.
- Pause/resume/cancel controls explain dispatch-fence effect. If dispatch already started, clearly state it cannot be recalled.
- No "Send now" or "Publish" action in this design baseline.

### Execution detail
- Timeline: created → approved → due → claimed → authorized → dispatch fence → provider result.
- Display status, attempt, safe error code, correlation, next retry eligibility and whether outcome is ambiguous.
- Dead-letter state provides reconciliation checklist, not blind retry button.
- Worker health and migration readiness shown as operational state, not customer success metric.

### Governed Agent Workspace
- Agent tabs: CRM, Sales, Marketing. Intent list is registry-backed.
- Source context picker shows permitted CRM records only and source timestamps; user-supplied content marked untrusted.
- Result separates verified facts, inferred recommendations, unknowns and validation warnings.
- Draft is versioned and content-hashed; maker-checker queue identifies creator and reviewer.
- Approval panel summarizes exact action and intended target; approval alone does not execute.
- No direct provider credential, arbitrary tool invocation or unapproved action control.

### Configuration
- Application-scoped enabled intents and agent policy.
- Provider mode: deterministic/template-only or approved provider adapter; provider remains disabled unless configured/authorized.
- Tool allowlist with permission, risk, timeout and side-effect label.
- Secret references displayed as status/masked identifier only.
- Retention, approval roles, maker-checker and audit policy.

## State matrix
| Component | States | UX behavior |
|---|---|---|
| Application context | Loading/active/denied/unavailable | Never fallback to another app |
| Schedule | Draft/pending approval/approved/scheduled/paused/cancelled/completed | Distinct labels and allowed actions |
| Execution | Queued/running/retry_wait/succeeded/dead_letter/cancelled | Safe timeline; ambiguity clearly surfaced |
| Dispatch fence | Not crossed/crossed/unknown | Explain cancellation/retry constraints |
| Agent job | Queued/running/awaiting approval/succeeded/failed/cancelled | Polling with accessible status updates |
| Draft | Draft/pending/approved/rejected/stale | Version/hash shown; stale approval blocked |
| Tool | Allowed/denied/unavailable/timeout | No hidden fallback; safe reason |
| Provider | Disabled/configured/validation error/rotation required | No secrets displayed |
| Audit | Loading/empty/populated/unavailable | State change blocked if required audit fails |

## Responsive behavior
- Desktop ≥1200px: sidebar navigation, split planner/preview, calendar or table with detail drawer.
- Tablet 768–1199px: collapsible nav, stacked planner, contained data-table scrolling.
- Mobile <768px: compact app header, single-column forms/cards, full-screen approval/detail, no hover-only actions.
- Validate 320, 375, 390, 768, 1024 and 1440 px as called out in the build plan; reflow at 200% zoom without page-level horizontal overflow.

## Accessibility
Target WCAG 2.2 AA subject to product policy. Semantic headings/landmarks/tables; labels and descriptions; keyboard-operable calendar alternatives, forms and dialogs; visible focus; modal focus management; live announcements for job status; status not color-only; field-linked errors; reduced motion; contrast/zoom; screen-reader tests for schedule approval, execution detail and agent review.

## UX acceptance scenarios
1. User cannot open another app's campaign or agent workspace by changing URL.
2. Campaign manager sees schedule timezone and next-run preview before saving.
3. Reviewer sees exact version/hash and cannot approve own schedule/draft where maker-checker applies.
4. Paused schedule prevents future execution but warns that in-flight dispatch cannot be recalled.
5. Dead-letter ambiguous outcome shows reconciliation instructions, not blind replay.
6. Agent output separates verified facts from suggestions and unknown values.
7. Draft approval does not trigger CRM write, send or publish.
8. Marketing audience shows consent/suppression validation before any separate release workflow.
9. Tool registry displays permission and risk classification.
10. Worker failure diagnostics reveal safe error codes only.
11. Keyboard-only user completes schedule and review flows.
12. Mobile/200% zoom layout remains usable at specified widths.

## UI/API/DB parity
Map each UI control to authenticated API, permission, persistence owner, audit event and positive/negative tests. No action is considered functional until all layers are implemented and verified on the same exact head. UI source assertions are not browser or accessibility evidence.

## Deliverable status
This document and editable wireframe SVG are conceptual assets. Production component source, complete design-system tokens, rendered exports, browser screenshots, accessibility test reports and integrated UX acceptance remain pending.
