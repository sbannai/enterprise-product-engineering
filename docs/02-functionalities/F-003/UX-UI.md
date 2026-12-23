# F-003 — UX/UI Design Specification

**Design status:** Initial responsive design source added; review pending.  
**Evidence boundary:** Conceptual workflow-design and execution UX; not implementation or acceptance evidence.

## Roles
Customer Admin / Process Owner designs workflows within assigned tenant/application scope. Approvers review and publish under configured authority. Workflow Users initiate and complete assigned tasks. Platform Admin governs shared standards and templates; execution services enforce all permissions server-side.

## Primary journeys
**Configure:** select application → open workflow studio → create draft → add activities/transitions/conditions → define roles and exception paths → validate graph → simulate without side effects → submit for approval → publish immutable version/digest.
**Execute:** initiate from published version → validate actor/scope → complete assigned task → evaluate server-side rules → persist transition/history/audit/outbox atomically → show next task or terminal outcome.
An in-flight instance remains pinned to its original published version; editing creates a new draft and never silently rewrites active instances.

## Screen inventory
| Screen | Purpose |
|---|---|
| Workflow catalogue | Search drafts, published versions and retired definitions |
| Workflow studio | Configure stages, transitions, conditions and roles |
| Validation/simulation | Show graph errors and side-effect-free test paths |
| Approval & publish | Review changes, approver decision, version/digest |
| Execution workspace | Show assigned tasks, instance state and history |

## States
Draft, validation-in-progress, invalid graph, simulation complete/failed, awaiting approval, rejected with comments, published, retired, running, waiting for human task, retryable failure, terminal failure, cancelled and completed. Clearly distinguish configuration status from execution status. Never show “published” before durable confirmation.

## Responsive behavior
Desktop: canvas/editor with properties inspector and validation panel. Tablet: canvas and inspector become stacked/toggleable. Mobile: stage list and transition editor replace drag-only canvas; all operations available through labelled controls.

## Accessibility / review
Provide non-drag alternatives for graph editing, keyboard navigation between stages, textual transition summaries, accessible validation announcements, focus management in dialogs, status labels independent of color, contrast and touch-target checks. Review version-pinning and permission denial states before sign-off.

## Assets
Responsive SVGs are editable vector source, not a native design project. Exported PNG/PDF and owner approval remain outstanding.
