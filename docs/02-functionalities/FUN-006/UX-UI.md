# FUN-006 — UX/UI Design Specification
## Tenant/application/environment permissions

**Historical baseline:** 40% — Partial / backend + wireframe. Existing assignment/role UI foundations are present; complete three-dimensional permission administration is not evidenced.

## 1. Role journeys

**Platform Security Administrator:** review permission catalogue and policy versions; govern allowed scopes; inspect environment separation and break-glass policy; review audit.

**Tenant Administrator:** view tenant-owned applications; grant/revoke application ownership within delegated authority; inspect assignment versions/history.

**Application Administrator:** inspect application users, roles and effective access; create/update/disable application roles; grant/revoke roles; review conflicts and audit.

**Role Delegator:** view own delegable authority; grant only eligible non-escalating roles to another actor in the same application.

**Auditor:** inspect effective access and historical allow/deny events without mutation rights.

## 2. Screen inventory

| ID | Screen | Main elements | Required states |
|---|---|---|---|
| UI-01 | Access overview | Tenant/application/environment context, grants, denied decisions | Loading, empty, denied, error |
| UI-02 | Tenant application assignments | Owned applications, active/revoked, version | Empty, conflict, revoked |
| UI-03 | Application members | Actor list, membership, role summary | Empty, revoked, cross-scope denied |
| UI-04 | Role catalogue | Role ID, description, permissions, scope, status, version | Empty, invalid permission, disabled |
| UI-05 | Role editor | Permission catalogue, delegable flag, application scope | Validation, stale version, forbidden scope |
| UI-06 | Actor role grants | Actor, role, grantor, version, state | Duplicate, conflict, revoked |
| UI-07 | Effective access | Permission, source role/grant, application, environment policy | No permission, multiple roles, policy deny |
| UI-08 | Delegation review | Grantor authority, target role, permission subset | Self-grant, escalation, non-delegable |
| UI-09 | Environment policy | Production/UAT/sandbox boundaries, approved bindings | Missing config, cross-env denied |
| UI-10 | Authorization audit | Allow/deny, actor/service, resource, environment, correlation | Redacted, no history, denied |

## 3. Information hierarchy

Keep Tenant ownership, Actor membership, Role definition, Role grant and Environment policy visibly separate. Label role scope accurately: Application is the currently evidenced supported scope. Environment is trusted deployment context, not a client-editable privilege selector. Effective permission shows source role, grant, application, environment policy and decision. Distinguish active, revoked, disabled and expired. Show expected version and last-updated actor/time. Never expose tokens, signing material or privileged DB credentials.

## 4. Interaction and exception states

- No tenant ownership: block actor grants and explain application is not assigned to tenant.
- No actor membership: require actor assignment before role grant.
- No permission: show missing permission and authorized admin path, not a bypass.
- Application-only scope: reject tenant-wide role configuration.
- Environment mismatch: deny production when only UAT/sandbox authorization exists.
- Stale version: show current version; require reload/review.
- Concurrent change: display conflict; do not overwrite stale state.
- Delegation escalation: show permissions exceeding grantor authority; no forced grant.
- Revoked grant: preserve history; require explicit new grant.
- Policy service unavailable: deny protected operation and show correlation ID.
- Break-glass: separate approval, expiry and audit from normal role editor.
- Cross-scope access: safe not-found/denied without revealing other tenant data.

## 5. Responsive behavior

**Desktop (1440px):** left navigation for Overview, Tenant Assignments, Members, Roles, Effective Access, Environment Policy and Audit. Data tables and side-by-side role editor/effective-access preview.

**Tablet (768–1024px):** collapsible navigation, compact tables, filter drawer, stacked role editor and permission preview. Keep environment context visible.

**Mobile (320–430px):** role/member cards; single-column role editor with grouped permissions; explicit grant/revoke confirmation; environment shown as a non-editable context banner; no horizontal page overflow.

## 6. Accessibility

Semantic tables with mobile card alternative; labelled permission checkboxes grouped by category; keyboard-operable role editor and filters; focus on errors/conflicts; text labels for status; announce grant/revoke outcomes; 44×44 CSS px touch targets; support zoom/reduced motion. Test at 320, 375, 390, 768, 1024 and 1440 CSS px.

## 7. Design review checklist

- [ ] Platform, Tenant Admin, Application Admin, Delegator and Auditor journeys reviewed.
- [ ] UI-01–UI-10 detailed screen designs complete.
- [ ] Tenant/application/actor/role/environment boundaries distinct.
- [ ] Application-only scope explicit; tenant-wide scope unavailable.
- [ ] Production vs UAT/sandbox denial states illustrated.
- [ ] Version conflict, revoke, delegation and outage states covered.
- [ ] Desktop/tablet/mobile designs complete.
- [ ] Accessibility and security review complete.
- [ ] Editable native design source plus SVG/PDF/high-resolution PNG exports committed.
- [ ] Exact-head browser evidence and product/security sign-off attached.

**Evidence boundary:** target design; existing assignment/role UI fragments do not establish a fully reviewed responsive permission administration experience.
