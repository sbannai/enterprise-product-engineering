# FUN-016 — UX/UI Design Specification
## Tenant isolation

**Historical baseline:** 40% — Partial — automated component tests (27-Nov-2026 inventory; retained without remeasurement). Tenant isolation is primarily an architectural/security capability. The UI must expose safe scope context and controlled administrative evidence, never a tenant-switching bypass.

## 1. Roles and journeys

- **Tenant user:** operates only within the currently authenticated tenant and permitted application; cannot select an arbitrary tenant ID.
- **Tenant administrator:** manages users and assignments only within authorized tenant boundaries using existing EPER identity/RBAC services.
- **Platform security administrator:** reviews isolation posture and denial trends; elevated access is separate, approved, time-bounded and audited.
- **Support operator:** requests scoped, reason-coded, time-limited elevation; cannot silently impersonate or browse tenants.
- **Auditor:** reviews tenant-scoped access decisions and evidence with sensitive values redacted.
- **Developer/operations engineer:** reviews technical health and test evidence; no routine access to customer payloads.

## 2. Proposed screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Active tenant context | Show the trusted active tenant/application label | Resolved, missing, expired, revoked |
| UI-02 | Access denied | Explain safe denial and recovery route | No membership, insufficient permission, resource unavailable |
| UI-03 | Tenant membership review | Review authorized memberships/assignments | Active, pending, suspended, revoked |
| UI-04 | Isolation posture dashboard | Summarize evidence and control coverage | Verified, partial, unknown, blocked |
| UI-05 | Cross-tenant denial events | Investigate denied access patterns | Normal, elevated, suspected probing |
| UI-06 | Privileged support request | Request time-bounded support elevation | Draft, pending approval, active, expired, revoked |
| UI-07 | Tenant boundary evidence | Review test cases, commit/run references and gaps | Evidence present, stale, missing |
| UI-08 | Tenant-scoped audit detail | Inspect safe actor/action/resource metadata | Allowed, denied, redacted |

## 3. Interaction rules

- Display the resolved tenant name/label and application context as read-only scope indicators.
- Do not render a free-form tenant ID field as an authorization control.
- If a user has multiple legitimate memberships, any tenant context change must use the existing authenticated membership-selection flow and revalidate the assignment; it must not accept arbitrary IDs.
- On denied access, show a generic “resource unavailable or access not permitted” message; do not confirm that a foreign record exists.
- Provide a safe route to request access or contact the tenant administrator without exposing foreign tenant metadata.
- Privileged support requests require reason, target scope, requested duration and approval; active elevation displays a persistent banner and expiry.
- Denial-event screens redact tokens, secrets, payloads and unnecessary personal data.
- Evidence dashboard distinguishes repository presence, executed tests, database verification, deployment and acceptance as separate evidence classes.

## 4. Responsive behavior

**Desktop:** persistent scope indicator; multi-column evidence summary; filters and event table; support elevation detail panel.

**Tablet:** compact scope header; stacked posture cards; filters collapse into a drawer; event rows become summary cards.

**Mobile:** compact read-only scope chip; single-column status cards; denial detail prioritizes safe recovery guidance; approval and audit details use progressive disclosure.

## 5. Required states

- Resolved active tenant/application.
- No trusted tenant context.
- Membership expired, suspended or revoked.
- Application assignment missing or revoked.
- Insufficient permission.
- Resource belongs to another tenant (presented as generic unavailable).
- Isolation evidence incomplete or stale.
- Elevated support access pending, active, expired or revoked.
- Audit feed loading, empty, partial, unavailable and error.
- Network interruption during a sensitive action; do not assume the action succeeded.

## 6. Accessibility and privacy

- Keyboard-operable controls and visible focus.
- Text labels and status icons; never rely on color alone.
- Screen-reader announcement for scope changes, denials and elevation expiry.
- Minimum readable contrast and responsive zoom/reflow.
- Avoid exposing tenant IDs, resource existence, raw tokens, secrets or customer payloads in UI, URLs and client logs.
- Preserve an accessible audit trail of scope changes and privileged access.

## 7. Design deliverables and review status

This package includes conceptual responsive wireframes as SVG source. They are structural design artifacts, not approved high-fidelity product screens. Editable native design source, complete screen-by-screen visual states, PDF/PNG exports, browser/device validation, accessibility review and design-owner approval remain pending.
