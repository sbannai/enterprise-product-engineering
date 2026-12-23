# F-001 — Workflow Orchestration UX/UI Design Package

**Status:** Conceptual interaction specification; design-owner review pending. These are target designs, not deployed-screen evidence.

## Personas and journeys

| Persona | Journey | Scope |
|---|---|---|
| Workflow designer | Draft → configure → validate → submit for publication → inspect immutable version | Assigned application |
| Application admin | Enable approved version → configure permitted calendar/escalation references → monitor | Assigned tenant/application |
| Requester | Start process → provide data/evidence → track progress → respond to requests | Own or explicitly shared records |
| Task assignee | Inbox → claim → review → complete/request changes/reject | Current task assignment |
| Approver | Review immutable request snapshot → inspect prior decisions → decide with rationale | Explicit authority and scope |
| Operator | Monitor queue/SLA → inspect exception → reconcile → request authorized recovery | Operational grant |
| Auditor | Search permitted history → inspect transitions/decisions/evidence → export if granted | Read-only, redacted |

## Screen inventory

| ID | Screen | Primary information and actions |
|---|---|---|
| WF-UI-01 | Workflow catalogue | Owner, scope, status, version; search/filter/open |
| WF-UI-02 | Definition editor | Trigger, steps, branches, tasks, timers, exception routes; save/validate |
| WF-UI-03 | Validation/publication review | Findings, policy refs, diff, digest, approvers; resolve/submit/publish if authorized |
| WF-UI-04 | Process inbox | Assigned tasks, due time, priority, SLA warning; filter/claim/open |
| WF-UI-05 | Task detail | Business context, required evidence and history; complete/request changes/reject |
| WF-UI-06 | Approval decision | Immutable request snapshot, quorum, prior decisions; approve/reject with reason |
| WF-UI-07 | Process timeline | Current state, pinned version, completed/waiting steps; inspect evidence |
| WF-UI-08 | SLA operations | Due/remaining business time, calendar version, warnings; acknowledge permitted escalation |
| WF-UI-09 | Exception workbench | Failure category, last confirmed stage, attempts, lease; reconcile/request recovery |
| WF-UI-10 | Policy administration | Approval rules, calendars, pause rules and escalation routes; versioned change/review |

## Interaction and exception states

Loading, empty, validation failure, validated-but-unpublished, published/deprecated/retired, waiting for human/approval/timer/event, claimed by another actor, expired assignment, stale-version conflict, denied, not found, entitlement missing, policy unavailable, SLA warning/breach/paused, retry scheduled/exhausted, dead-letter, outcome unknown, reconciliation pending, compensation partial/completed/failed, read-only and redacted.

Never show retry/replay/approval as available unless server policy confirms permission and preconditions. Unknown external outcome must not be shown as success or failure. Preserve user input on safe concurrency conflict. Hiding a button is not authorization.

## Responsive behavior

**Desktop 1440 px:** three-zone workspace with navigation/filter rail, central queue/timeline and detail/decision panel; persistent tenant/application context.

**Tablet 900 px:** collapsible navigation, list/detail two-pane where practical, timeline and decision history below selected record.

**Mobile 390 px:** single-column cards, vertical process timeline, stacked approval snapshot and rationale, safe-action footer only when authorized; no horizontal scrolling. Scope, status, due state and next safe action stay visible.

## Accessibility and review

Semantic headings, labelled controls, non-color status text, visible focus, keyboard-operable lists/timelines, screen-reader announcements, accessible validation summary, adequate contrast, zoom/reflow and practical touch targets. Manual keyboard/screen-reader review and automated accessibility checks are required before sign-off.

## Editable assets

- wireframes/workflow-orchestration-desktop.svg
- wireframes/workflow-orchestration-tablet.svg
- wireframes/workflow-orchestration-mobile.svg
- diagrams/workflow-orchestration-infographic.svg
- workflows/business-process-lifecycle.mmd

SVG is editable vector source. Native Figma/equivalent source, PNG/PDF exports, rendered visual review and design-owner approval remain pending.



## Graph execution and migration UX additions

The graph editor and publication review must display node/edge identity, condition priority and ambiguity findings, parallel branch/join policy, loop bounds, subprocess version pins, variable merge strategy and unsupported-node errors. Migration review must show source/target version digests, eligible/excluded instance counts, per-instance mapping outcomes, dry-run report digest, approval status, batch progress and explicit forward-recovery/compensation state. Never present a migration as reversible when post-migration side effects have occurred.


## Expression and process-data UX additions

Add a typed expression builder (not arbitrary code editor), scoped variable browser, versioned function catalogue, null/missing/type diagnostics, sensitivity labels, synthetic-only deterministic preview, evaluation-budget feedback and validation findings. Clearly distinguish TRUE, FALSE, UNKNOWN, MISSING, NULL and evaluation error. Restricted/secret values must not appear in autocomplete, preview, errors, logs or screenshots. Publication review shows AST/schema/function/transformation digests, classification-flow findings and compatibility impact. Complex expression authoring is desktop/tablet-first; mobile supports review and monitoring.


## Schema and expression fixture UX additions

The designer and publication-review experience should show schema ID/version/digest, strict unknown-field validation, typed AST structure, decimal type annotations, transformation mapping coverage, duplicate-target errors, required/null/missing policy, canonicalization version and vector-based synthetic preview. Preview output must be labelled illustrative and never imply runtime execution. Provide downloadable/reviewable fixture references without exposing restricted values.


## Runtime command and event UX additions

Process/task screens must distinguish command submission, durable acceptance, queued/pending execution, completed transition, rejected command, conflict, unknown external outcome and consumer delivery/acknowledgement. Show correlation/operation references and safe reason codes. Never label an accepted command as completed or an outbox publish as consumer completion. Retry, reconcile, replay and compensate controls appear only after server-side authority and precondition checks; stale versions preserve safe user input.


## Authorization and approval UX additions

Every protected action must show the acting identity (and delegated-by identity where applicable), applicable scope, proposal version/digest, approval stage/quorum progress and safe policy outcome. Approval screens surface material changes and stale-digest warnings. Conflicted, revoked, expired or out-of-scope actions are disabled with safe reason codes; UI state is advisory and server rechecks on submit. Delegation creation/revocation shows scope, expiry, non-subdelegation rule and audit reference. Compensation is visibly separate from retry/rollback and requires its own approval state.


## SLA, calendar and timer UX additions

Display due instant with timezone, clock type (elapsed/business), remaining duration, pinned policy/calendar versions and calculation trace for authorized users. Distinguish paused, warning, breached, met, waived and cancelled states. Show pause reason/initiator/expiry, escalation stage and delivery outcome, and scheduler lag separately from business lateness. Approved policy migration must show old/new due instants and approval evidence. UI actions never pause, waive or reschedule an SLA without server-side authorization and durable confirmation.


## Exception and recovery UX additions

The operator experience must separate confirmed failure, confirmed applied, confirmed not applied and still-unknown outcomes. Display classification, attempt history/budget, idempotency and external references, last reconciliation time/evidence, dead-letter/quarantine disposition and residual compensation exposure. Retry/replay controls appear only when policy eligibility, current state and action-time authorization pass. Compensation is a distinct proposal/approval/execution flow. Operator assertions require evidence and justification; UI must never present a suggested or queued recovery as completed.


## Audit, evidence and compliance UX additions

Authorized investigators need a correlated timeline across instance, command, event, actor/delegate, policy decision, SLA, exception, provider operation and compensation. Display occurrence versus recorded time, evidence provenance and verification state, redaction/coverage gaps, and immutable correction links. Evidence preview, search and export remain separately permissioned and scoped. Reports expose filters, timezone, source coverage, exclusions and integrity status; INVALID, INCOMPLETE or UNVERIFIABLE evidence must never be presented as verified. Sensitive fields and cross-tenant existence remain concealed.


## Multi-tenancy and application isolation UX additions

Application context must be explicit and visible wherever users switch among authorized applications; tenant/application labels are not proof of authority. Lists, search, dashboards, counts, task queues, audit views and evidence exports are scoped before filtering or aggregation. Cross-application handoff screens identify source and destination applications, the minimal shared data, purpose, grant status and independent destination outcome. Shared templates are clearly distinguished from application-owned copies. Unauthorized or suspended contexts show safe denial without disclosing inaccessible resource existence.



## Version governance and active-instance migration UX additions

- **Definition registry:** show immutable version sequence, digest, canonicalization profile, lifecycle state, owner scope, dependency closure and active-instance counts. Clearly distinguish mutable draft revisions from published versions.
- **Semantic change review:** provide a structured diff across graph nodes/edges, expressions, schemas, subprocesses, approval/authorization policies, calendars, connector contracts and event schemas. Show classification rationale, affected requirements and downstream consumers.
- **Approval/publish:** bind reviewer decisions and publication action to the exact candidate digest, tenant/application scope and policy version. A changed candidate visibly invalidates approvals. Publisher cannot edit the approved payload at publish time.
- **Adoption:** display the immutable version selected for new instances. Existing instances show their pinned version and dependency set; no silent upgrade affordance is provided.
- **Migration planner:** show source/target digests, mapping package, scope, preview freshness, eligible/blocked/excluded/manual-review counts, unresolved external outcomes and owner approvals. Dry-run and execution are distinct states and controls.
- **Migration operations:** show per-instance progress, expected-version conflicts, batch checkpoints, worker lease/fence state, committed versus pending counts and stable failure reasons. Pause/abort stop future work but preserve committed records.
- **Recovery and reporting:** make reconciliation, forward-fix and separately approved compensation explicit. Reports disclose exclusions and incomplete evidence; never equate queued, previewed or partially committed work with completion.
- **Responsive/accessibility:** all registry, diff and migration status information must remain usable on desktop/tablet/mobile, with keyboard navigation, non-color status cues, accessible tables and safe redaction. Final rendered review and native editable design source remain required.



## Observability, dashboards and alerting UX additions

- **Shared dashboard context:** persistently show environment, tenant/application scope, time range, timezone, filters, last successful refresh, source coverage and completeness state.
- **Business operations:** show starts/completions, active/aging work, cycle-time distributions, SLA risk/breach, exceptions and unresolved external outcomes with explicit denominators and drill-down scope.
- **Process owner:** show version adoption, node bottlenecks, task/approval wait, timer state, progress classification and authorized instance-level evidence.
- **Platform operations:** show ingress versus completion, queue depth/age, worker leases/fencing, timer lag, outbox/consumer lag, dependency health and saturation.
- **Support/recovery:** show exception taxonomy, retry budgets, quarantine, reconciliation age and compensation state. Mutating controls are separate, reason-coded and action-time authorized.
- **Alert experience:** group duplicates, show severity/owner/runbook/condition window, acknowledge and escalation history, suppression rationale and verified recovery state. Never hide distinct security/integrity alerts.
- **Data trust:** CURRENT, STALE, PARTIAL, INCOMPLETE and UNVERIFIABLE states are visible; missing data is not zero or green. Reports expose lineage, restatements and exclusions.
- **Privacy/accessibility:** scope before aggregation, redact sensitive fields, avoid raw high-cardinality labels, support keyboard navigation, screen readers, non-color status cues and responsive desktop/tablet/mobile layouts.



## Administration, configuration governance and delegated control UX additions

- **Scope context:** show platform/tenant/application/resource scope and ownership at every administrative entry point; no scope inferred from labels or caller-supplied fields.
- **Role/delegation console:** show grants, purpose, source authority, allowed actions, excluded actions, scope, expiry, conflicts and revocation status. Clearly distinguish standing role from time-bounded delegation/JIT support.
- **Configuration registry:** show domain, owner, revision, digest, risk classification, effective version/time, dependency closure, validation and approval state. Secrets appear only as masked references.
- **Change workflow:** separate propose, validate, review, approve, schedule, activate and withdraw. Display semantic diff and impact preview; material edits visibly invalidate approvals.
- **Operational controls:** distinguish stop-new-starts, pause-dispatch, suspend-instance, cancel-instance and deprovision. Explain in-flight task, timer, queue and provider effects before confirmation.
- **Bulk operations:** show immutable selection snapshot, eligible/excluded/blocked counts, item reasons, expected versions, batch progress and partial results. Require a fresh preview after selection or policy changes.
- **Emergency access:** show case, authority, dual-control state, scope, expiry, notifications and post-use review. Do not expose an emergency bypass when no policy is ratified.
- **Responsive/accessibility:** scope breadcrumbs, audit trails, approval chains and bulk tables remain usable on desktop/tablet/mobile and by keyboard/screen reader, with non-color status cues and safe redaction.




## External integration and event orchestration UX additions

- **Connector catalogue:** show provider owner, immutable operation version, environment, approved scope, authentication profile, data classification, rate/timeout limits, idempotency support and reconciliation capability.
- **Workflow designer:** allow selection of approved connector operations only; display input/output schemas and field-level data-flow classification. No arbitrary URL or embedded secret fields.
- **Webhook registry:** show producer identity, endpoint, signature-key version, replay policy, event allowlist, schema version and safe delivery diagnostics. Never display signing secrets.
- **Operation detail:** distinguish created, dispatched, accepted, provider-completed, callback-confirmed, unknown and reconciled. Show request/response digests, provider reference, attempt history and safe evidence links.
- **Failure/recovery:** unknown outcomes visibly require reconciliation. Retry is disabled unless outcome classification and idempotency policy permit it. Quarantine, manual resolution and compensation require separate authority.
- **Isolation and fairness:** show scoped throttling, provider circuit-breaker state, queue age and per-tenant/application impact without exposing other scopes.
- **Reporting:** distinguish ingress accepted from workflow processed and outbound dispatched from provider completed. Include failed, duplicate, delayed and quarantined counts with freshness and coverage.
- **Responsive/accessibility:** connector catalogue, schema mapping, operation timeline and webhook status remain usable on desktop/tablet/mobile, keyboard and screen readers with safe redaction.




## Security assurance UX additions

- **Identity and scope:** show verified actor, active tenant/application/resource scope, effective role, delegation basis and expiry before sensitive operations.
- **Approval integrity:** display exact object/version and payload digest, approval purpose, separation-of-duties status and authority chain.
- **Safe denial:** explain denied actions without confirming the existence or contents of another tenant's objects or exposing internal policy secrets.
- **Security event timeline:** present authorized views of token/session, scope, connector, webhook, privileged change, audit-integrity and incident events with safe redaction.
- **High-risk states:** make unknown external outcomes, quarantined callbacks, stale worker ownership, audit integrity alarms and break-glass sessions visibly distinct; never offer unsafe generic retry/override controls.
- **Administrative safety:** show immutable change previews, requester/approver/executor separation, bulk per-item outcomes, emergency case/expiry and post-use review.
- **Accessibility and responsive design:** use non-color status indicators, keyboard operability, clear confirmation language and desktop/tablet/mobile layouts; do not reveal secrets in tooltips, exports or screen-reader labels.


## Performance-aware UX states and feedback

The F-001 UI must distinguish queued, accepted, executing, waiting on provider, throttled, delayed, retry scheduled, reconciling, quarantined and completed states. Show meaningful freshness/last-updated timestamps, queue or SLA delay only where the value is trustworthy, and explain safe retry guidance without inviting duplicate submissions. Under overload, communicate explicit defer/reject outcomes and retry-after guidance; never imply that a durable command was accepted unless persistence confirms it. Task inboxes and dashboards require bounded pagination, filters, accessible loading/empty/error states and scoped aggregate views. Performance indicators must not leak cross-tenant/application data or expose raw provider errors/secrets.


## Recovery and degraded-mode UX additions

- Distinguish service unavailable, degraded/read-only, command not durably accepted, accepted/queued, recovery pending, reconciliation required, quarantined and restored states.
- Display incident/recovery reference, affected scope, last verified update, operator-approved service mode and user action required without exposing infrastructure secrets.
- Never show “submitted” or “accepted” until durable acceptance is confirmed. If acceptance is unknown, show a distinct outcome-checking state and prevent duplicate resubmission until idempotency resolution.
- Show task/timer delay and backlog freshness only when measured from trustworthy sources; label stale or partial dashboards clearly.
- Recovery operators need scoped restore preview, selected recovery point, integrity results, approval chain, fencing status, reconciliation counts, unresolved provider outcomes and sign-off checklist.
- Clearly separate restored internal processing from separately authorized external provider dispatch. Keep external side effects disabled until explicit readiness and approval.
- Provide accessible, responsive incident timelines, restore progress, exception/quarantine queues and post-recovery evidence views. Never expose another tenant/application's recovery status.


## Screen inventory traceability update — 20-Dec-2026

The ten workflow screens WF-UI-01–WF-UI-10 are now indexed in `UX-UI-SCREEN-ROLE-STATE-TRACEABILITY.csv` alongside the four routing workspace screens. The matrix makes role, journey, action, exception-state, responsive and accessibility expectations explicit and records where dedicated screen assets or requirement-level bindings are not evidenced.

This is a screen-level design inventory only. It does not establish high-fidelity completion, complete responsive screen assets, native Figma/equivalent sources, exported PDF/PNG files, visual/accessibility review or sign-off. The existing three orchestration SVGs remain conceptual wireframes pending review.


## Screen-specific design source expansion — 20-Dec-2026

The screen package now includes dedicated editable SVG sources for WF-UI-01–WF-UI-10, in addition to the four routing screens. Each source contains desktop/tablet/mobile artboards. See `F-001-SCREEN-STATE-AND-RESPONSIVE-DESIGN-SPECIFICATION.md` for screen-level states, safe-action rules and responsive behavior. These sources remain conceptual and NOT REVIEWED; they do not imply implementation, accessibility conformance or owner approval.


## Owner-confirmed Technical Team workflow boundary — 22-Dec-2026

The EPER Technical Team cannot create new workflows. The team may work on existing workflows and correct them when a technical defect or issue requires correction. The UX must distinguish:
- **Create new workflow:** unavailable to Technical Team.
- **Inspect and diagnose existing workflow:** permitted within authorized technical scope.
- **Correct existing workflow:** permitted through a controlled, versioned correction path with reason and audit history.
- **Submit correction for approval:** after correcting an existing workflow, Technical Team selects the owning application and submits the corrected version to that application's Application Admin for approval. The correction remains pending and is not active as the approved workflow until that approval is recorded. Technical Team cannot approve its own correction.

The Workflow Designer remains the workflow-creation persona. This boundary does not change the owner-confirmed rule that a workflow creator may approve and publish their own workflow. The correction path must preserve prior versions and identify the Technical Team actor, reason, changed items and resulting version.

This is conceptual UX direction, not evidence of implementation or runtime enforcement.


### Owner-confirmed Technical Team correction journey — 22-Dec-2026

**Journey:** Select authorized application → select existing workflow → inspect current version → correct workflow → enter reason and change summary → submit for Application Admin approval → await decision.

The screen must:
- Restrict the application selector to applications the Technical Team member is authorized to support.
- List only existing workflows within the selected application and authorized technical scope.
- Provide correction access, not a create-new-workflow action.
- Show the current version and proposed corrected version, with a clear before/after comparison.
- Require a correction reason and identify changed workflow elements.
- Preserve the previous version and link the correction submission to it.
- Route the submission to the Application Admin of the selected application.
- Show pending, approved, rejected and returned-for-correction states with decision actor, timestamp and comments/reason.
- Prevent the Technical Team member from approving their own correction.
- Keep the existing approved workflow active while the correction is pending or rejected. Do not silently replace it.
- Record submission and Application Admin decision in audit history.

This approval journey is distinct from workflow creation. A workflow creator may approve and publish their own new workflow under the separate owner-confirmed publication rule. This correction journey does not grant Technical Team publication rights.


## Owner-confirmed routing authorization detail page — role/permission matrix — 22-Dec-2026

The RT-UI-02 Authorization details page must include a **read-only role-to-permission matrix** for the selected application. The matrix is for inspection and understanding; it is not an access-management editor.

### Screen behavior
- Show the active application context and clearly state that the matrix is read-only.
- Show role rows and permission/action columns, with scope and any conditions explained in plain language.
- Distinguish **Allowed**, **Not allowed**, and **Conditional**. Do not use a blank cell or color alone to communicate a denial or condition.
- Explain that transaction approval depends on the specific transaction workflow and current eligible approver/delegation rules; do not imply every Application Admin or Manager can approve every transaction.
- Show that Application Admin permission changes belong in the separate Access Management area.
- Show the EPER Technical Team's authorized technical support scope separately. Technical Team members may inspect and correct existing workflows through the correction-and-Application-Admin-approval path, but cannot create new workflows, grant application business permissions or approve their own corrections.
- Do not expose permissions, resources or application existence outside the viewer's authorized scope.
- Where the authoritative role/permission source is unavailable or unverified, show an explicit unavailable/unverified state rather than fabricated effective grants.
- Every permission detail must be traceable to its authoritative source, scope and last-verified time when those values are available.

### Initial role summary for the conceptual screen

| Role / actor | View application authorization | Manage application user types and permissions | Create new workflows | Correct existing workflows | Approve Technical Team correction |
|---|---|---|---|---|---|
| Application Admin | Own application | Yes, within own application | Only if separately assigned the authorized workflow-designer capability; not implied by admin status | As authorized by workflow policy | Yes, for own application |
| Manager | Only assigned scope | No, unless explicitly granted a separate permitted function; no general role administration | No, unless separately authorized as Workflow Designer | No default technical correction right | No |
| General User | Only assigned scope | No | No | No | No |
| EPER Technical Team | Authorized technical support scope; read-only for application business permissions | No | No | Yes, existing workflow only; submit correction for Application Admin approval | No; cannot approve own correction |
| EPER Super Admin | Product-level scope, subject to product governance | Product-level authority; not an application business-permission editor by implication | Not implied by product-level status; workflow capability must be explicit | Not implied by product-level status | Not the application-level approval gate unless separately authorized by policy |

This is an owner-directed UX summary, not a claim that all listed effective permissions are already implemented. Exact permission keys, source bindings, application-specific role definitions and route enforcement remain subject to the canonical RBAC catalogue and implementation evidence. The screen must not infer that a role label alone grants an action.

### Responsive and accessibility behavior
- Desktop: searchable/filterable role matrix with a fixed role column and grouped permission columns.
- Tablet: grouped permission sections with the role name kept visible.
- Mobile: one role at a time, with permission groups expanded vertically; no horizontal scrolling.
- Provide accessible text for allowed/conditional/denied states, keyboard navigation, visible focus, semantic table headers and screen-reader announcements.
- Provide a clear route to Access Management, but do not expose edit controls on RT-UI-02.

This is a conceptual design decision only. It does not establish runtime authorization, test execution, UI implementation, accessibility conformance or design sign-off.


## RT-UI-04 owner decision — assigned-person identity display — 22-Dec-2026

The Workflow Execution / Execution Trace detail must show the **actual assigned person's name and responsible role** when the viewer's effective permissions allow access to assignment identity.

- If the viewer is not authorized to see the person's identity, show the responsible role only.
- Enforce application and business-scope boundaries; do not reveal identities from another application or unauthorized scope.
- Assignment and reassignment history must remain auditable, including actor, target assignment, time and outcome where available.
- Displaying an assignee's name is informational only; it does not grant the viewer permission to claim, approve, modify or otherwise act on the workflow.
- The screen must use the authoritative assignment and RBAC sources. If identity or permission data is unavailable or unverified, do not guess; show the role-only or explicit unavailable state.

This is an owner-directed UX decision. It does not claim that assignment identity APIs, UI implementation, route enforcement, tests or design sign-off are complete.
