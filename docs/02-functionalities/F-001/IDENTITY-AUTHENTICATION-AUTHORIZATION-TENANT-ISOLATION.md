# F-001 — Identity, Authentication, Authorization and Tenant Isolation Governance

**Assessment date:** 18-Dec-2026  
**Assessment type:** Read-only source and migration review  
**Status:** Provider-neutral OIDC/session and durable assignment foundations are present; deployment-wide identity assurance remains OPEN  
**Authority:** Documentation only. No identity-provider configuration, credential, role, assignment, migration, database or runtime state was changed.

## 1. Executive assessment

EPER has substantial identity foundations in source:
- Provider-neutral OIDC Authorization Code flow with PKCE S256, state, nonce, discovery/JWKS, signature and claims validation.
- Browser-bound state cookie and safe same-origin return path handling.
- Opaque random browser sessions with only a SHA-256 token hash persisted; HttpOnly/Secure/SameSite cookies, idle and absolute expiry, session revocation and CSRF protection.
- Explicit OIDC subject-to-EPER actor/tenant binding; OIDC claims do not grant customer roles.
- Durable, separate tenant-to-application and actor-to-application assignments; both are checked on each browser request.
- Durable workflow actor-role membership scoped to tenant and application, with permission catalogue, RLS/FORCE RLS and audited versioned mutations.
- Platform-admin credentials with a bounded permission set and issuer grant ceiling.
- Fail-closed behavior when session/assignment stores are unavailable and no environment-map fallback from the browser-session resolver.

However, the accepted ADR itself says identity-provider deployment configuration is environment-specific. The reviewed repository does not prove that a production IdP is configured, that production OIDC credentials and encryption keys are provisioned safely, that all protected API routes use the same trusted identity boundary, or that the full end-to-end suite has passed on the current release head. Therefore source maturity must not be represented as production identity certification.

## 2. Authentication and identity binding

### 2.1 Accepted protocol direction

`eper/docs/architecture/ADR-EPER-IDENTITY-001-CUSTOMER-OIDC-AND-SESSIONS.md` accepts provider-neutral OIDC Authorization Code with PKCE (S256), state and nonce. The intended immutable external identity key is `(issuer, subject)`; email is not the identity key.

The client implementation:
- Requires HTTPS issuer/redirect endpoints outside permitted local HTTP testing.
- Uses OIDC discovery and JWKS with bounded five-minute caches and refreshes JWKS once when a key ID is unknown.
- Accepts a constrained signing-algorithm set (RS256, PS256, ES256) and verifies signature/key type.
- Checks issuer, audience, authorized party where applicable, expiry, issued-at, not-before, subject and nonce.
- Encrypts the PKCE verifier before persistence and consumes the one-time login transaction.
- Uses bounded request timeouts for discovery, JWKS and token exchange.

The callback verifies the initiating browser's state cookie before completing login, then requires an existing active subject binding before session creation. Session creation rechecks the binding inside its transaction to close a subject-revocation race.

### 2.2 Provisioning boundary

Successful IdP authentication alone does not provision a customer, actor, tenant, role or application. A privileged, explicit subject-binding operation maps `(issuer, subject)` to a pre-existing EPER actor and tenant. That binding is separately revocable and versioned.

Never accept tenant ID, actor ID, role, application membership or permissions from browser request bodies, query strings, unsigned headers or untrusted OIDC profile claims as authorization authority.

### 2.3 Remaining authentication assurance

The accepted ADR is a technical direction and implementation plan, not proof of a configured IdP. Required operational evidence includes issuer/client registration, exact HTTPS redirect URI, key custody, client authentication mode, PKCE encryption-key lifecycle, discovery/JWKS availability, clock synchronization, key rotation exercise, callback allowlisting and production browser security headers.

## 3. Browser session and CSRF controls

Source reviewed:
- `customer-oidc-browser-flow.ts`
- `customer-oidc-callback.ts`
- `customer-browser-security.ts`
- `customer-browser-session-authorization.ts`
- `postgres-customer-identity-session-store.ts`
- `001_customer_oidc_sessions.sql`

Session behavior:
- Generates a cryptographically random 32-byte opaque token.
- Stores a SHA-256 hash, not the raw session token.
- Uses `__Host-eper_session` with HttpOnly, Secure, SameSite=Lax, Path=/ and no Domain attribute.
- Applies server-side idle and absolute expiry; callback defaults are 30-minute idle and eight-hour absolute lifetime, bounded by validation.
- Rechecks active subject binding on session resolution.
- Rotates idle expiry up to the absolute expiry and records expiry/revocation transitions.
- Logout revokes the server-side session and clears session/CSRF cookies.
- Unsafe cookie-authenticated methods require origin-bound CSRF validation and a session-bound HMAC token; duplicate security cookies are treated as ambiguous and rejected.
- Return paths are constrained to same-origin paths; malformed, ambiguous or external destinations fall back to root.

Do not put access/refresh tokens, authorization codes, PKCE verifiers, cookies or credentials in browser localStorage, logs, metrics, traces, screenshots or support tickets.

The session table has a rotation-lineage column, but this review does not establish a complete reauthentication/privilege-change rotation policy or a live deployment's cookie/TLS behavior. Confirm route-by-route CSRF enforcement and session rotation semantics before acceptance.

## 4. Tenant and application authorization

EPER has two independent application boundaries:

1. **Tenant ownership:** an application must be actively assigned to the tenant.
2. **Actor membership:** the authenticated actor must independently be actively assigned to that application.

The browser session resolver checks both for every invocation and fails closed if a store errors. This prevents an authenticated actor from choosing an arbitrary tenant/application through request data. The assignment stores support active/revoked status, version history, optimistic concurrency and transactional audit events.

The durable assignment tables:
- `eper_tenant_application_assignment`: tenant/application ownership.
- `eper_actor_application_assignment`: actor/application membership.

A customer can only access an application when both checks pass. Revocation must deny the next protected request; do not rely on a long-lived authorization cache.

The workflow role-assignment table is separately scoped by tenant and application, references the tenant/application and actor/application membership boundaries, and enforces RLS plus FORCE RLS. Role/permission checks use current active assignments and active role definitions. The role permission catalogue is bounded by a database constraint.

### Required authorization decision inputs

Every protected operation should derive from trusted server context:
- Authenticated principal and session/credential status.
- Tenant and application resolved from authoritative membership stores.
- Actor's current active role(s) and permission(s).
- Resource ownership and operation-specific constraints.
- Explicit deny/approval rules and current authorization version.
- Correlation ID and audit outcome.

Default is deny. Missing identity, ambiguous membership, inactive assignment, invalid role, store failure or unknown permission must not degrade to allow.

## 5. Role-based and privileged access

Workflow permissions include workflow view/act/approve/admin, role assignment and access management, provider connection actions, customer asset upload, peripheral lifecycle actions and remote-desktop consent/control/session actions. The role store validates permission keys and checks current assignment and active role definition in tenant/application context.

Platform administration is a separate privilege domain. Platform-admin principal resolution returns a platform actor, credential ID and bounded platform permission list; it does not contain tenant, application or customer-role claims. Credential issuance requires the issuer to hold credential-management permission and prohibits granting permissions beyond the issuer's own set. Issued credentials have a maximum 30-day lifetime; durable store resolution has no environment-map fallback.

Privileged actions require:
- A named trusted principal and narrowly scoped permission.
- Explicit operation and target scope.
- Reason/change reference and correlation ID.
- Separation of requester, approver and implementer where feasible.
- Audit evidence for grant, revoke, elevation and denied attempt.
- Time-bounded elevation and independent post-change review.
- No inheritance of platform-admin permissions into customer sessions.

## 6. Revocation and lifecycle

The identity store supports:
- Subject binding revocation, which also revokes all sessions for that issuer/subject in one transaction.
- Individual session revocation and logout.
- Session expiry transition and audit event.
- Tenant/application assignment revoke and versioned re-grant.
- Actor/application assignment revoke and versioned re-grant.
- Workflow role assignment revoke and versioned re-grant.
- Platform-admin credential revoke.

Required lifecycle controls beyond the code paths:
- Joiner/mover/leaver workflow and authoritative HR/customer lifecycle source.
- Immediate termination propagation to subject bindings, sessions, actor memberships, role memberships, service credentials and active worker dispatch.
- Periodic access recertification by tenant/application owner.
- Break-glass access with expiry, reason, alert and retrospective approval.
- Dormant account/session and stale credential review.
- Revocation latency objective and evidence across all API/worker paths.
- Deprovisioning of external IdP account does not replace local session/assignment revocation unless a verified back-channel/front-channel mechanism is implemented.

## 7. Database isolation and audit

The OIDC identity migration defines RLS and FORCE RLS for subject bindings, browser sessions and identity events, with tenant context or a transaction-local identity-service context. Login transactions are protected by identity-service-only RLS. Identity events reject update/delete through an append-only trigger.

Workflow actor-role assignments also use RLS and FORCE RLS with tenant and application context. Assignment mutation stores write audit events transactionally and use expected-version checks.

Important verification boundary:
- Migration source does not prove that it has been applied to the target database.
- RLS policy presence does not prove effective role grants, owner/BYPASSRLS behavior, SECURITY DEFINER safety, connection-pool context reset or runtime session variables are correct.
- Identity events are a distinct ledger; verify their retention, export, chain linkage and independent integrity requirements against the cross-cutting audit architecture.
- Review every table and API that carries tenant/application data; one secure browser resolver does not prove every worker, webhook, provider callback or admin route uses it.

## 8. Compatibility and legacy identity paths

The identity ADR allows environment-based customer access identity mappings only for automated tests and explicitly labelled local preview. It states production must reject preview credential-map authentication and require configured OIDC, durable subject bindings, PostgreSQL sessions, secure cookies, audit persistence and a configured public origin.

The admin configuration guide uses a separate server-controlled bearer mapping for administrator identity. That is not a customer OIDC browser session and must not be conflated with it. Platform-admin credentials are a third distinct principal domain.

Before release, enumerate every identity path and prove production startup/route wiring rejects preview/static mappings. Do not infer that a path is safe because the OIDC package exists in the repository.

## 9. End-to-end acceptance scenarios

Minimum security test catalogue:
1. OIDC state mismatch, replay, expired transaction and browser-cookie mismatch.
2. PKCE verifier mismatch; wrong issuer, audience, azp, signature, algorithm, key type, expiry, nbf, iat and nonce.
3. Unknown signing key and JWKS refresh; discovery/JWKS/token endpoint timeout and failure.
4. Unbound or revoked subject cannot obtain a session.
5. Session token is never persisted in plaintext; cookie flags and expiry are correct.
6. Duplicate/malformed cookies, CSRF mismatch, wrong Origin and unsafe method are denied.
7. Idle/absolute expiry, logout, subject revocation and credential revocation deny subsequent requests.
8. Tenant A cannot read or mutate tenant B data.
9. Actor A cannot use an application not assigned to that actor even if the tenant owns it.
10. Actor cannot assign a role without current tenant/application membership and role-administration permission.
11. Revoked role/permission denies the next request and worker action.
12. Platform admin cannot cross tenant boundaries through customer routes; customer claims cannot elevate platform privileges.
13. RLS/FORCE RLS, connection-pool context reset, actual grants and privileged database roles are tested using deployed-equivalent roles.
14. Identity-store outage, assignment-store outage and audit-write failure fail closed.
15. Every grant/revoke/login/logout/denial event has safe, correlated audit evidence without credential material.

## 10. UI/UX package requirements

The identity administration workspace should include:
- Identity-provider configuration/status (issuer/client identifier and redirect URIs; never show client secret or key material).
- Subject binding search and detail, with issuer/subject masked or hashed in general lists.
- Actor/tenant binding history, status, version and provisioning authority.
- Session inventory with device/browser metadata only where privacy-approved, created/last-seen/expiry, active/revoked state and revoke action.
- Tenant/application ownership and actor membership as separate panels.
- Role and permission assignments with scope, effective date, grantor, expiry and revoke history.
- Privileged platform credentials with permission ceiling, expiry and revocation.
- Access decision/audit timeline with correlation ID and redacted evidence.
- Recertification queue, dormant access, pending revocations and break-glass review.

Desktop: identity/assignment tables with detail and audit side panel. Tablet: stacked records and scoped action controls. Mobile: concise identity/session cards, explicit tenant/application labels and confirm-before-revoke interactions.

Include loading, empty, invalid issuer, callback failure, unbound identity, expired session, CSRF denied, assignment conflict, cross-tenant denied, store unavailable, role revoked, privileged grant rejected, revoke pending, revoke complete and audit failure states. Do not expose tokens, secrets or unnecessary personal claims. All access filters and actions must be server-enforced.

The UI/UX package remains conceptual until editable source designs, role journeys, desktop/tablet/mobile screens, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review are committed.

## 11. Evidence gaps and acceptance gates

| Gate | Required evidence | Current assessment |
|---|---|---|
| ID-01 | Production IdP issuer/client/redirect configuration and owner approval | Not evidenced |
| ID-02 | Production secret/key custody, rotation and recovery | Not evidenced |
| ID-03 | Exact-head OIDC protocol/security tests | Test source exists; not run in this increment |
| ID-04 | All protected routes mapped to trusted identity middleware | Full route inventory not completed |
| ID-05 | Customer subject binding provisioning/revocation authority | Source service exists; operational process not verified |
| ID-06 | Tenant + actor application isolation on every request | Core resolver source checks both; full system coverage unverified |
| ID-07 | Role catalogue and privileged action authorization matrix | Partial implementation; complete capability crosswalk open |
| ID-08 | Effective DB grants, RLS, FORCE RLS and pool context verification | Migration/source evidence only |
| ID-09 | Revocation propagation to API, jobs, workers and providers | Core browser/session path present; system-wide latency unverified |
| ID-10 | Audit integrity, retention, export and incident evidence | Identity events present; end-to-end certification open |
| ID-11 | Joiner/mover/leaver and periodic recertification | Operational workflow not evidenced |
| ID-12 | Responsive UI design source and design review | Conceptual requirements only |
| ID-13 | Current-head CI and integrated browser E2E | Not run in this increment |
| ID-14 | Authorized UAT and business sign-off | Not authorized |

## 12. Explicit non-actions

This is a documentation-only increment. No IdP was configured; no credentials, tokens, cookies, claims or secrets were accessed; no identity, tenant, actor, application or role assignments were changed; no migration or database query was executed; no tests, browser E2E, deployment, revocation exercise or UAT was run. No cloud resources were provisioned.
