# FUN-024 — Workflow integration for business actions: UX/UI specification

## Design principles
- Show workflow progress, approval decisions and external execution as separate states.
- Approval never visually implies dispatch or completion.
- Proposal snapshot is immutable during review; changed payload/target/scope requires a new version and decision.
- Display tenant/application context persistently and scope every list/detail/export.
- Use plain-language outcomes and stable references; do not expose secrets or raw provider payloads.
- Make unknown outcomes prominent and suppress unsafe duplicate resubmission.

## Roles and journeys
1. **Workflow designer:** select supported capability nodes; inspect contract/version; configure business-action intent; see unsupported routing diagnostics; publish a versioned definition.
2. **Requester:** select eligible business object/action; review target and payload summary; provide reason/consent; submit and follow status.
3. **Approver:** open scoped queue; inspect requester, target, impact, digest, policy and expiry; approve/reject/revoke with reason; no direct dispatch action.
4. **Execution operator:** inspect durable queue, worker lease, attempts, adapter status, dead-letter and reconciliation cases; only authorized replay/reconciliation.
5. **Auditor:** view linked event-to-outcome timeline, approval chain, policy versions and evidence manifest; scoped export only.
6. **Tenant/application administrator:** view settings and policy references; cannot bypass host authorization or independently activate external dispatch.

## Screen inventory
| ID | Screen | Primary content | Key states |
|---|---|---|---|
| UI-01 | Workflow action designer | Node palette, action contract, compatibility diagnostics | Draft, invalid, unsupported |
| UI-02 | Action proposal review | Target, payload summary, digest, expiry, requester | Draft, submitted, expired |
| UI-03 | Approval inbox | Scoped queue, filters, risk/age/expiry | Empty, loading, error, pending |
| UI-04 | Approval detail | Immutable snapshot, policy, history, reason | Approve, reject, revoke, disabled |
| UI-05 | Execution monitor | Outbox, claims, attempts, adapter result | Queued, dispatching, succeeded, failed |
| UI-06 | Reconciliation workspace | Unknown outcome, provider reference, evidence | Unknown, verified, conflict, quarantined |
| UI-07 | Action timeline | Workflow, transition, proposal, decision, execution, audit | Complete, partial, evidence gap |
| UI-08 | Integration configuration | Adapter identity, scope, idempotency and enablement | Disabled, configured, approval required |

## Interaction and exception states
- Approval queue excludes all out-of-scope tenant/application records.
- Approve/reject/revoke requires current authorization and fresh proposal state.
- Stale proposal version/hash blocks decision controls.
- Approved-not-dispatched is distinct and never uses success language.
- Queue delay, retry and dead-letter show last verified timestamp and permitted next action.
- Outcome-unknown blocks ordinary retry and opens reconciliation.
- Conflicting outcome requires operator disposition and reason; no automatic replay.
- Disabled adapter or unavailable host policy prevents dispatch.
- Mandatory audit write failure blocks sensitive operations.
- Empty, loading, partial, stale, permission-denied, service-unavailable and validation-error states are explicit.

## Responsive behavior
- Desktop: split-pane queue/detail and linked timeline; dense evidence table with persistent scope.
- Tablet: collapsible filters, stacked proposal summary and approval actions; sticky decision footer.
- Mobile: single-column cards, concise target/payload summary, full-screen detail, accessible decision confirmation; never hide scope or expiry.
- All layouts require keyboard navigation, visible focus, semantic headings, screen-reader status announcements, sufficient contrast and non-color-only status indicators.

Companion SVGs are conceptual wireframes, not native Figma projects, complete high-fidelity screens, rendered exports or design sign-off.
