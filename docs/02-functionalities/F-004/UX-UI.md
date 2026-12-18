# F-004 — UX/UI Design Specification

**Design status:** Initial responsive design source added; security/design review pending.  
**Evidence boundary:** Conceptual access-control UX only; not proof of effective enforcement.

## Roles
Platform Admin governs roles and platform policy. Customer Admin manages eligible users and assignments within a tenant. Application Manager manages permitted application grants. Approver and operational users receive task-scoped permissions. Auditor is read-only. Support access is justified, time-bound and scoped.

## Primary journeys
1. Select tenant and application scope.
2. Find actor and verify trusted identity/membership.
3. Select approved role and permission bundle.
4. Set effective period, resource restrictions and delegation limits where applicable.
5. Review effective permissions and separation-of-duties warnings.
6. Confirm grant; persist and audit.
7. Revoke or expire access; show effective state and audit reference.
8. Test access through a policy decision view without exposing secrets.

## Screen inventory
| Screen | Purpose |
|---|---|
| Access overview | Summarize membership, app grants and pending reviews |
| Actor directory | Search eligible identities within scope |
| Role catalogue | Inspect approved roles and permissions |
| Assignment editor | Grant/revoke role with scope and validity |
| Effective access | Explain allow/deny decision and policy conditions |
| Delegation review | Review temporary, bounded authority |

## Interaction and exception states
Unknown identity, inactive membership, missing application assignment, expired/revoked grant, conflicting role, prohibited self-approval, invalid delegation, stale policy, denied request and audit persistence failure. Fail closed when evidence is missing or unverifiable. UI visibility is never a substitute for server-side authorization.

## Responsive behavior
Desktop uses actor/role split panes and an effective-access inspector. Tablet stacks actor and assignment panels. Mobile uses a step-by-step grant/revoke wizard and readable permission summaries; avoid dense permission matrices.

## Accessibility / review
Keyboard-operable role/permission selection, labelled scope and date controls, explicit deny reason text, accessible status announcements, visible focus, contrast review and non-color indicators. Security review must validate tenant/application/resource enforcement across API, data, asset, worker and cache boundaries.

## Assets
Responsive SVGs are editable vector sources, not native design files. PNG/PDF exports and security/design-owner approval remain outstanding.
