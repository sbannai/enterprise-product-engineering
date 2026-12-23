# F-001 — Screen-Level Interaction and Exception-State Design Specification

**Scope:** RT-UI-01–04 and WF-UI-01–10  
**Linked editable sources:** `wireframes/screens/*.svg` (each source contains desktop, tablet and mobile artboards)  
**Status:** Design specification/source package created; UX, accessibility and Design Authority review pending.  
**Boundary:** Conceptual design only; no implementation or conformance claim.

## 1. Coverage rule

Each indexed screen must be reviewed against its role journey, exact requirement binding, interaction/exception states and all three responsive artboards. A state named here is not a passed test. Where a state is not applicable, record an explicit rationale and owner disposition rather than silently omitting it.

## 2. Shared interaction and accessibility rules

- Keep tenant/application scope and acting role visible where relevant; never treat visible scope as authorization.
- Use semantic headings, labelled controls, visible focus, logical keyboard order and non-color status text.
- Bind validation messages to the relevant field or node and move focus to an actionable error summary when appropriate.
- Preserve safe user input on stale-version or concurrency conflicts.
- Distinguish accepted, queued, pending, completed, denied, rejected, unknown and unavailable outcomes.
- Never expose credentials, raw policy internals, stack traces or unredacted restricted payloads.
- Do not expose retry, replay, compensation, approval, publish or mutation controls unless server-side authority and preconditions are confirmed.
- Provide keyboard alternatives for drag/drop and other pointer-driven interactions.
- Use responsive layouts that preserve reading order, scope, state, due information and safe next action.

## 3. Screen-by-screen state and interaction specification

### RT-UI-01 — Routing overview

**Primary roles:** Platform Admin; Application Admin; Support/Auditor (scoped read)  
**Journey entry:** Open routing workspace  
**Key information/actions:** View scope, registry freshness, six execution patterns, route catalogue and available status evidence  
**Required states:** Loading; empty; stale; unavailable; unauthorized; partial data  
**State behavior:** Keep scope and registry freshness visible; loading uses labelled skeletons; empty explains filters; stale/unavailable shows last-confirmed time and blocks health claims; unauthorized hides route metadata; partial data is explicitly marked.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Keyboard navigation; semantic headings; accessible status text; visible focus; contrast; 200% zoom/reflow; screen-reader announcements  
**Editable source:** `wireframes/screens/rt-ui-01-routing-overview.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending source/Design Authority mapping  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### RT-UI-02 — Capability pattern detail

**Primary roles:** Platform Admin; Application Admin (assigned scope); Support/Auditor (redacted)  
**Journey entry:** Select execution pattern  
**Key information/actions:** View XX pattern, service binding, contract identifiers, owner and source evidence status  
**Required states:** Loading; empty; stale; denied; not found; partial source mapping  
**State behavior:** Show scoped pattern identity and ownership evidence; distinguish missing owner/contract from a healthy binding; deny without leaking pattern details; partial mappings show each unresolved contract separately.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Keyboard-operable tabs/links; labelled metadata; no color-only status; accessible table alternatives  
**Editable source:** `wireframes/screens/rt-ui-02-capability-pattern-detail.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### RT-UI-03 — Operation/contract detail

**Primary roles:** Platform Admin; Application Admin (scope-limited); Support (redacted)  
**Journey entry:** Select registry operation  
**Key information/actions:** Inspect request/response schema version, permission/entitlement preconditions, contract source and safe error catalogue  
**Required states:** Loading; invalid schema; unsupported version; denied; unavailable; deprecated  
**State behavior:** Keep schema and policy preconditions readable; validation errors bind to fields; unsupported versions show compatibility guidance; denied state gives safe reason category; unavailable state disables execution affordance.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Code/schema text keyboard readable; heading structure; copy controls labelled; zoom/reflow  
**Editable source:** `wireframes/screens/rt-ui-03-operation-contract-detail.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### RT-UI-04 — Execution trace

**Primary roles:** Execution Operator; Support; Auditor (read-only scoped)  
**Journey entry:** Open correlated execution record where read API exists  
**Key information/actions:** Show validation, authorization, dispatch, persistence/outbox, response and audit references; redact payloads  
**Required states:** Unknown; queued; accepted; completed; denied; retryable; outcome unknown; recovery required; unavailable  
**State behavior:** Use chronological stage timeline with confirmed/pending/unknown labels; preserve correlation reference; redact payloads; never convert unknown into success/failure; unavailable trace source is explicit.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Timeline announced in order; focus retained; status text; redacted content labels; keyboard operation  
**Editable source:** `wireframes/screens/rt-ui-04-execution-trace.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### WF-UI-01 — Workflow catalogue

**Primary roles:** Workflow Designer; Application Admin; Auditor (read-only)  
**Journey entry:** Open assigned application workflows  
**Key information/actions:** Search/filter workflow owner, scope, status, immutable version and digest  
**Required states:** Loading; empty; denied; stale; draft; published; deprecated; retired  
**State behavior:** Show lifecycle text and immutable version; empty and stale states preserve scope; denied/not-found do not reveal cross-scope workflow existence; deprecated/retired are distinct from unpublished.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Accessible table/list semantics; keyboard sort/filter; visible focus  
**Editable source:** `wireframes/screens/wf-ui-01-workflow-catalogue.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### WF-UI-02 — Definition editor

**Primary roles:** Workflow Designer  
**Journey entry:** Open or create permitted draft  
**Key information/actions:** Edit triggers, activities, rules, branches, timers, assignments, exception routes and version metadata  
**Required states:** Draft; saving; validation error; stale version; conflict; read-only; unsupported node  
**State behavior:** Provide keyboard-operable node list and properties alternative to drag/drop; saving/validation/conflict states preserve draft; unsupported nodes identify location and safe remediation; read-only state disables edits.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Keyboard alternatives to drag/drop; labelled node properties; non-color path cues; focus order  
**Editable source:** `wireframes/screens/wf-ui-02-definition-editor.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### WF-UI-03 — Validation and publication review

**Primary roles:** Workflow Designer; authorized Publisher/Approver  
**Journey entry:** Submit draft for validation/publication review  
**Key information/actions:** Show findings, policy refs, version diff/digest, approval chain and publication preconditions  
**Required states:** Valid; invalid; changes requested; pending approval; denied; stale digest; published  
**State behavior:** Present findings summary, field/node anchors, immutable version diff and digest; changes-requested and denied states are distinct; stale digest invalidates approval; publish only after authorized preconditions.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Accessible diff summaries; errors linked to fields; keyboard decision controls; screen-reader status  
**Editable source:** `wireframes/screens/wf-ui-03-validation-and-publication-review.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### WF-UI-04 — Process inbox

**Primary roles:** Requester; Task Assignee; Approver  
**Journey entry:** Open assigned work queue  
**Key information/actions:** Show assigned tasks, due state, priority, scope, claim and safe open actions  
**Required states:** Loading; empty; claimed elsewhere; expired; overdue; denied; stale  
**State behavior:** Prioritize assignment, due state and safe next action; empty queue has clear explanation; claimed-elsewhere and expired assignments disable stale actions; overdue is textual and not color-only.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** List semantics; keyboard selection; accessible due/priority text; no color-only urgency  
**Editable source:** `wireframes/screens/wf-ui-04-process-inbox.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### WF-UI-05 — Task detail

**Primary roles:** Task Assignee; Requester (own/shared scope)  
**Journey entry:** Open selected task  
**Key information/actions:** Show business context, required evidence, form validation, history and permitted completion/request-change/reject actions  
**Required states:** Loading; validation; denied; stale version; upload pending; unavailable; read-only  
**State behavior:** Use persistent labels/instructions and field-linked errors; preserve safe user input on conflict; upload pending is distinct from completed; denied/read-only states remove mutation paths but retain permitted history.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Labels/instructions/errors; keyboard form flow; accessible upload; focus on errors  
**Editable source:** `wireframes/screens/wf-ui-05-task-detail.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### WF-UI-06 — Approval decision

**Primary roles:** Approver with explicit policy grant  
**Journey entry:** Open immutable approval request  
**Key information/actions:** Show request snapshot, version/digest, prior decisions, quorum/policy status and rationale capture  
**Required states:** Pending; approved; rejected; changes requested; quorum incomplete; self-approval blocked; denied; stale  
**State behavior:** Show immutable request snapshot and version digest; quorum and prior decisions are explicit; self-approval blocked is explained safely; rationale errors are field-linked; decision submission is disabled on stale digest or denied authority.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Decision buttons labelled; rationale validation; keyboard; announcement of outcome; no color-only status  
**Editable source:** `wireframes/screens/wf-ui-06-approval-decision.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### WF-UI-07 — Process timeline

**Primary roles:** Requester; Assignee; Approver; Operator; Auditor (scoped)  
**Journey entry:** Open permitted workflow instance  
**Key information/actions:** Show pinned workflow version, state transitions, waiting activity, event/decision/evidence references  
**Required states:** Queued; running; waiting; completed; cancelled; rejected; unknown; partial; unavailable  
**State behavior:** Present ordered timeline with timestamps, state and source; distinguish queued/accepted/completed/unknown; partial/unavailable evidence is disclosed; mobile order remains chronological.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Chronological reading order; screen-reader event summaries; accessible state and timestamp  
**Editable source:** `wireframes/screens/wf-ui-07-process-timeline.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### WF-UI-08 — SLA operations

**Primary roles:** Operator; Application Admin (scope-limited)  
**Journey entry:** Open SLA dashboard/queue  
**Key information/actions:** Show calendar version, due/remaining time, warning/breach, pause/escalation state and source freshness  
**Required states:** Target not set; normal; warning; breached; paused; stale; unavailable  
**State behavior:** Show due instant with timezone and calendar version; target-not-set is not normal; warning/breach/paused/stale states use text and icon plus color; unavailable data displays freshness and last-known timestamp.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Numeric/time values labelled; accessible urgency text; keyboard filters; no color-only status  
**Editable source:** `wireframes/screens/wf-ui-08-sla-operations.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### WF-UI-09 — Exception workbench

**Primary roles:** Execution Operator; authorized Support  
**Journey entry:** Open exception/recovery queue  
**Key information/actions:** Show failure category, last confirmed stage, attempts/lease, unknown outcome, reconciliation and permitted recovery options  
**Required states:** Retryable; exhausted; dead-letter; unknown; reconciliation pending; quarantined; compensation partial/complete/failed; denied  
**State behavior:** Classify confirmed failure, applied, not-applied and unknown; show attempts, idempotency and reconciliation evidence; retry/replay/compensate appear only after server-side authorization; quarantine and compensation outcomes remain distinct.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Safe actions clearly named; confirmation and rationale; keyboard; accessible state transitions  
**Editable source:** `wireframes/screens/wf-ui-09-exception-workbench.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

### WF-UI-10 — Policy administration

**Primary roles:** Application Admin; Policy Owner/Approver  
**Journey entry:** Open permitted policy/configuration scope  
**Key information/actions:** Show versioned rules, calendars, pause/escalation routes, change review, impact and publication/acknowledgement status  
**Required states:** Draft; in review; changes requested; approved; scheduled; published; superseded; withdrawn; retired; denied  
**State behavior:** Show policy revision, digest and change impact; distinguish draft/in-review/approved/published/superseded/withdrawn/retired; stale version conflicts preserve draft; receipt, acknowledgement and training are distinct.

**Responsive behavior**
- Desktop: Persistent navigation rail, multi-column content, detail/decision side panel and visible scope.
- Tablet: Collapsible navigation, stacked detail panels, list/detail where practical and preserved primary action hierarchy.
- Mobile: Single-column cards, vertical timeline, stacked forms and safe-action footer; no horizontal scrolling for ordinary content.

**Accessibility checks:** Accessible version diff; labels; keyboard approvals; receipt distinct from acknowledgement/training  
**Editable source:** `wireframes/screens/wf-ui-10-policy-administration.svg (desktop/tablet/mobile artboards)`  
**Requirement binding:** Exact REQ-to-screen binding pending  
**Review status:** NOT REVIEWED — source creation does not constitute approval or execution evidence.

## 4. Review and completion record

For every screen/state/breakpoint record: exact source commit; exported artifact digest; requirement and role journey; viewport and browser; assistive technology where relevant; test method; expected and observed result; defect and severity under the approved method; fix commit; retest evidence; reviewer and explicit disposition.

The current 14 screen designs are conceptual editable sources. The D-018 review protocol, D-016 target decision, D-017 export governance, D-019 requirement-specific UX oracles and D-020 independent sign-off remain separate gates. No screen is marked reviewed or approved by this document.
