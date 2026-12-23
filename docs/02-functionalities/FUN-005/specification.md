# FUN-005 — Users and invitations

**Series:** FUN-001–FUN-023 (separate from F-001–F-023)  
**Historical baseline:** **20% — Partial / wireframe** (27-Nov-2026 inventory; preserved).  
**Current assessment:** Partial identity foundation exists; complete invitation lifecycle is not evidenced.

## 1. Outcome and boundaries

Enable authorized tenant/application administrators to invite people, deliver a time-limited invitation, let the intended recipient authenticate and accept it, grant explicitly approved application access and roles, and retain an auditable lifecycle.

Keep four concepts separate:
- **Authentication:** OIDC proves control of an external identity.
- **Identity binding:** issuer + subject maps to an EPER actor and tenant.
- **Authorization:** tenant/application assignment and role/permission stores define access.
- **Invitation:** controlled provisioning workflow connecting an intended recipient to approved access.

Successful OIDC login alone must never create a tenant, actor, role or application assignment.

## 2. Historical baseline and source evidence

The inventory records **20% — Partial / wireframe**. This is a historical baseline, not a newly measured percentage.

Mainline source review established:
- Provider-neutral OIDC browser login start/callback with browser-bound state, nonce/PKCE transaction handling and subject resolution.
- Durable subject binding keyed by (issuer, subject), mapped to tenant/actor, with active/revoked state and version.
- Opaque browser sessions with only the session hash persisted, idle/absolute expiry and server-side revocation.
- Browser identity resolution rechecks tenant ownership and actor/application assignment on each protected request and fails closed.
- Tenant/application and actor/application assignment stores exist.
- CSRF-validated logout revokes the server-side session.
- Identity mutation events are persisted in an append-only identity event table.
- OIDC/session unit and browser test source exists; this documentation task did not execute tests.

**Not evidenced in reviewed mainline:** invitation records, secure invitation token issuance, delivery adapter, resend/token rotation, invitation expiry/revocation, recipient acceptance, invitation-to-role mapping/approval flow, user directory and invitation administration UI.

An existing identity architecture ADR is design history and has an older implementation snapshot. Current code inspection supersedes that snapshot for the OIDC/session foundation, but does not establish invitation completion.

## 3. Actors

- Tenant Administrator: manage users/invitations within authorized tenant scope.
- Application Administrator: manage access only for explicitly authorized applications.
- Invitee: authenticate through configured OIDC and accept only an invitation matching the verified identity.
- Role/Access Administrator: approve role and application grants under explicit authority.
- Auditor/Support: read-only inspection of invitation/access lifecycle events.
- Platform Administrator: identity-provider governance; no implicit customer data access.

## 4. Proposed invitation lifecycle

States: draft, pending_delivery, sent, delivery_failed, accepted, expired, revoked.

A provider acknowledgement means sent, not received or accepted. Acceptance does not itself imply active permission unless the approved grant is committed. Resend rotates the token and invalidates its predecessor. Repeated acceptance is idempotent. Expired, revoked, superseded or mismatched invitations fail closed.

## 5. Functional requirements

1. Create one or bulk invitations for recipients, tenant and explicit application scope.
2. Verify inviter authority for each tenant/application and selected role.
3. Capture intended role(s), expiry, inviter, reason/reference and approval requirement.
4. Generate cryptographically random single-use tokens; persist only a secure token hash.
5. Bind invitation to intended recipient identity and scope; email alone is not authentication.
6. Deliver via approved provider adapter; retain safe delivery state and provider reference, never secrets.
7. Resend with token rotation, rate limits and predecessor invalidation.
8. Authenticate invitee using configured OIDC and match the authenticated identity to recipient policy.
9. Revalidate token, expiry, status, scope, inviter authority and approval at acceptance.
10. Create/link EPER actor only through explicit authorized provisioning; no automatic creation from OIDC claims.
11. Apply application assignment and role grants only after approval and acceptance rules pass.
12. Support revoke, expiry, delivery failure and cancellation.
13. Prevent duplicate active invitations unless explicitly replaced.
14. Support bounded bulk invitation with per-recipient results and partial failure.
15. Append audit events for create, approve, send, resend, accept, decline, expire, revoke and access grant.
16. Provide paged user directory and invitation list with safe search/filter.
17. Show active/revoked access separately from invitation status.
18. Revoke access independently of invitation history and make subsequent protected requests deny access.
19. Enforce tenant/application isolation, least privilege and role separation on every read/mutation.
20. Provide safe exception states without disclosing unrelated account existence.

## 6. Security invariants

- OIDC subject key is (issuer, subject), never email address.
- Tokens are high entropy, single use, short lived, hashed at rest and safely compared.
- Do not log or expose invitation tokens, OIDC tokens, session tokens, authorization codes or PKCE material.
- Acceptance verifies authenticated subject, invitation, expiry, scope and current grant authority.
- Cookie-authenticated mutations require CSRF/origin protection.
- Tenant, actor, application and role context comes from trusted server-side identity/assignment stores.
- Recheck application membership and permission; revocation takes effect on subsequent requests.
- OIDC claims, email domains, delivery acknowledgement and client-supplied actor IDs are not authority.
- Audit is append-only and excludes secrets.
- Keep invitation, identity binding, application assignment and role grant as distinct correlated records.

## 7. Proposed API contract — not evidenced as implemented

| Method | Proposed route | Purpose |
|---|---|---|
| GET | /admin/tenants/:tenantId/users | Paged tenant directory |
| GET | /admin/applications/:applicationId/users | Paged application access list |
| GET/POST | /admin/applications/:applicationId/invitations | List/create invitations |
| GET | /admin/applications/:applicationId/invitations/:invitationId | Invitation detail |
| POST | /admin/applications/:applicationId/invitations/:invitationId/resend | Rotate and resend |
| POST | /admin/applications/:applicationId/invitations/:invitationId/revoke | Revoke invitation |
| GET/POST | /customer/invitations/accept | Controlled authenticated acceptance |
| POST | /admin/applications/:applicationId/users/:actorId/access/revoke | Revoke active access |

These are proposals, not claims of existing routes. Use trusted auth context, CSRF, bounded pagination, idempotency, stable errors and audit correlation. Conceal cross-scope resource existence where appropriate.

## 8. Proposed acceptance scenarios — NOT RUN

1. Unauthorized administrators cannot list/create/revoke invitations.
2. Administrators cannot invite outside their tenant/application scope.
3. OIDC login without a pre-authorized subject binding grants no access.
4. Token is random, single-use, hashed at rest and absent from logs.
5. A different authenticated subject cannot accept the invitation.
6. Expired, revoked, superseded and malformed tokens fail closed.
7. Repeated acceptance does not duplicate actor, assignment or audit records.
8. Resend rotates token and invalidates the previous token.
9. Delivery failure is distinct from acceptance; retry is bounded and audited.
10. Acceptance rechecks inviter authority and target scope.
11. Role grants require active role definitions and explicit authority.
12. Approval-required invitations cannot grant access before approval.
13. Acceptance and grant are atomic or have a recoverable audited state machine.
14. Cross-tenant/application enumeration is denied without leakage.
15. Bulk results are per recipient; successful rows are not retried blindly.
16. Access revocation blocks subsequent protected requests.
17. Audit covers the full invitation and access lifecycle.
18. Directory distinguishes active access from pending/expired/revoked invitations.
19. Search, filters and pagination remain bounded and scoped.
20. Desktop/tablet/mobile journeys are accessible.
21. Keyboard and screen-reader users can complete invitation/acceptance.
22. Exact candidate SHA, commands, environment, test output and browser evidence are recorded.

## 9. Definition of done

Complete when user directory and invitation management are implemented; token issuance, delivery, resend, revoke, expiry and authenticated acceptance are secure, transactional and idempotent; approved role/application grants are correctly linked; lifecycle events are audited; isolation and revocation are tested; responsive accessible screens and exception states are reviewed; exact-head integration/browser evidence is captured; and the business owner accepts.

**Disposition:** Partial identity foundation exists. Complete invitation lifecycle, delivery integration, invitation-to-role acceptance and administration UI are not evidenced. Historical baseline remains **20% — Partial / wireframe**. Business UAT remains **HOLD — NOT AUTHORIZED**.
