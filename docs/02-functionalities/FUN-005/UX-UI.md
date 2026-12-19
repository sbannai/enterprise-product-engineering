# FUN-005 — UX/UI Design Specification
## Users and invitations

**Historical baseline:** 20% — Partial / wireframe. Target design only; OIDC sign-in is not a completed user administration/invitation UI.

## 1. Role journeys

**Tenant Administrator:** open Users & Access; review active, pending, expired and revoked records; invite one or more people with explicit application/role scope; review expiry and approval; send; inspect per-recipient delivery; resend/revoke; distinguish accepted invitation from resulting active access.

**Invitee:** open controlled acceptance route; review tenant, application, inviter and intended role; authenticate through configured OIDC; verify identity match; accept/decline; receive clear result. Expired, revoked or mismatched links must fail safely.

**Access Administrator/Auditor:** inspect user-to-application access, role grants, invitation lifecycle and revocations under read-only or explicitly granted permissions.

## 2. Screen inventory

| ID | Screen | Main elements | Required states |
|---|---|---|---|
| UI-01 | Users & Access overview | Scope, active users, pending invitations | Loading, empty, denied, error |
| UI-02 | User directory | Identity label, actor reference, app access, role, status | No users, no results, revoked |
| UI-03 | Invite user | Recipient, applications, roles, expiry, reason, approval | Validation, duplicate, denied |
| UI-04 | Invitation review | Recipient, scope, role, inviter, expiry, policy | Stale authority, invalid scope |
| UI-05 | Delivery status | Sent/failed/pending, attempts, timestamps | Retryable failure, rate limit |
| UI-06 | Invitation detail | Lifecycle, recipient binding, attempts, audit | Expired, revoked, superseded, accepted |
| UI-07 | Accept invitation | Organization, application, role, identity match | Sign-in, mismatch, expired, revoked |
| UI-08 | User access detail | Actor binding, app assignments, roles, sessions | Revoked, partial access |
| UI-09 | Bulk results | Per-row outcome and safe retry | Partial success, invalid rows |
| UI-10 | Audit timeline | Actor, event, timestamp, correlation, outcome | Empty, redacted, denied |

## 3. Information hierarchy

Separate Users, Invitations, Application Access and Roles. Invitation state is not active access; delivery is not acceptance; OIDC identity is not EPER actor authorization. Show recipient, scope, role, inviter, expiry and approval before sending and accepting. Never display raw invitation/OIDC/session tokens or PKCE data.

## 4. Interaction and exception states

- Draft: not issued; no access.
- Pending delivery: request issued, provider has not acknowledged.
- Sent: provider acknowledged dispatch, not proof of receipt.
- Delivery failed: safe error and controlled retry.
- Accepted: authenticated recipient accepted; show resulting access separately.
- Expired/revoked/superseded: terminal; old token cannot be accepted.
- Identity mismatch: signed-in identity does not match; do not disclose other accounts.
- Approval required: access remains pending until authorized approval.
- Duplicate: show only within authorized scope and provide safe resolution.
- Partial bulk success: per-recipient outcomes; never retry successful rows silently.
- Revoked access: separate from historical invitation acceptance.
- Stale authority: stop mutation and refresh authorization.
- Service failure: preserve safe draft where appropriate; show correlation ID, no stack traces.

## 5. Responsive behavior

**Desktop (1440px):** left navigation for Users, Invitations, Application Access, Audit; directory table with filters and bulk selection; invitation form in dedicated page/panel; detail separates lifecycle, grants and audit.

**Tablet (768–1024px):** collapsible navigation, compact directory, advanced filters in drawer, explicit review/submit step, stacked timeline.

**Mobile (320–430px):** tabs under Users & Access; directory/invitation cards; single-column invite flow with persistent scope summary; acceptance page shows organization/application/role before explicit accept; long IDs wrap or copy; no page-level horizontal overflow.

## 6. Accessibility

Semantic tables with mobile card alternative; labelled inputs and associated errors; keyboard-operable multiselect, role selector, filters and timeline; focus management; status text plus icon, never color alone; restrained live announcements; 44×44 CSS px touch targets; reduced-motion and zoom support. Verify 320, 375, 390, 768, 1024 and 1440 CSS px.

## 7. Design review checklist

- [ ] Tenant Admin, Application Admin, Invitee and Auditor journeys reviewed.
- [ ] UI-01–UI-10 detailed designs completed.
- [ ] All invitation, delivery, identity mismatch, approval and bulk-failure states illustrated.
- [ ] Invitation, delivery and access grant distinctions clear.
- [ ] Desktop/tablet/mobile variants complete.
- [ ] Accessibility and keyboard/screen-reader review complete.
- [ ] Editable native design source and SVG/PDF/high-resolution PNG exports committed.
- [ ] Exact-head browser evidence and product/security review attached.

**Evidence boundary:** target design only; not proof that user directory/invitation screens exist or are browser-verified.
