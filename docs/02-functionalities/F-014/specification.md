# F-014 — Video Conferencing Integrations (Google Meet / Zoom)

**Priority:** P1  
**Historical planning baseline:** 0% — not verified as implemented or tested in the referenced tracker.  
**Release status:** Not release-certified.

## Purpose

Allow EPER customer applications to connect to approved conferencing providers and manage meeting lifecycle operations through a governed, provider-neutral integration boundary.

## Reconciliation requirement

The existing `eper/docs/application-scoped-video-conferencing.md` is a more specific source than the generic earlier role flow. It establishes:
- conferencing settings belong to each customer application;
- provider credentials are held through managed secret references;
- settings use versioned writes and audit history;
- a customer-owned provider connection may serve multiple applications only through an explicit sharing relationship;
- the current portal is a static preview; authenticated APIs and provider runtime integration are not verified.

This package preserves those rules. It does not assume one connection per application, nor does it authorize shared use without an explicit relationship.

## Business outcomes

Enable authorized users to schedule, update, cancel and join meetings; provide consistent provider-neutral behavior; isolate tenants and applications; protect OAuth tokens; handle provider errors and uncertain outcomes safely; preserve participant and meeting audit history.

## Roles

Platform Admin (provider catalogue/global policy); Customer Admin (application connection and meeting policy); Meeting Organizer (create/update/cancel); Host (host controls); Participant (join permitted meeting); Support Engineer (approved time-bound diagnostics); Integration Worker (provider calls and reconciliation); Auditor (authorized evidence).

Exact role grants require reconciliation with F-004 RBAC.

## Scope

Google Meet and Zoom adapters; customer-owned OAuth connection; managed secret references; explicit connection-sharing relationship where applicable; application-level settings/versioning; meeting create/update/cancel; participant/join URL handling; provider webhook/event processing where supported; token refresh/revocation; audit, retries and reconciliation.

Recording, transcription and attendance features are not implicitly enabled. Recording defaults to disabled until consent, policy, retention and provider-specific requirements are approved.

## Meeting lifecycle

1. Resolve actor, tenant, application, role and provider connection.
2. Verify application has an authorized connection or explicit sharing grant.
3. Check provider scopes, connection status and secret reference without exposing token.
4. Validate meeting details, participant policy, timezone and required fields.
5. Persist versioned meeting intent and idempotency key.
6. Dispatch provider operation through adapter.
7. If response is uncertain, reconcile provider state before retry.
8. Persist provider meeting reference and normalized state.
9. Reauthorize meeting updates/cancellation and audit every change.
10. Process signed/verified provider events where supported, deduplicate and update state.
11. Revoke connection through controlled workflow; determine impact on existing meetings and audit.

## Functional requirements

- Provider-neutral meeting contract; adapters isolate provider API differences.
- OAuth least privilege, state/nonce validation and secure callback handling.
- Tokens held only through managed secret references; no token in UI/logs/database plaintext.
- Application settings versioned and audit logged.
- Shared connection requires explicit tenant-scoped relationship and permission.
- Meeting creation/update/cancel is idempotent where provider semantics allow.
- No blind retry after timeout or uncertain provider response.
- Normalize provider status while retaining provider reference and diagnostic correlation.
- Participant links are disclosed only to authorized recipients and protected against enumeration.
- Recheck application access and organizer authority for mutations.
- Token refresh/revocation and provider disconnection are governed.
- Recording/transcription disabled unless explicitly approved with consent and retention controls.
- Provider webhooks verified, replay-protected and deduplicated.
- Rate limits, timeouts, bounded retries and reconciliation are provider-specific.

## Illustrative API surface

`GET /api/applications/{applicationId}/conferencing/settings`; `PUT /api/applications/{applicationId}/conferencing/settings`; `POST /api/applications/{applicationId}/conferencing/connections/{provider}/authorize`; `POST /api/conferencing/oauth/{provider}/callback`; `POST /api/applications/{applicationId}/meetings`; `PATCH /api/meetings/{meetingId}`; `POST /api/meetings/{meetingId}/cancel`; `POST /api/conferencing/webhooks/{provider}`.

Illustrative only; reconcile with existing canonical routes and application-scoped document.

## Data concepts

ApplicationConferencingSettings, ProviderConnection, ManagedSecretReference, ConnectionShareGrant, OAuthState, Meeting, MeetingVersion, ParticipantReference, ProviderMeetingReference, ProviderEventReceipt, MeetingOperation, ReconciliationTask and ConferencingAuditEvent.

## Security and privacy

Tenant/application isolation; explicit connection sharing; OAuth least privilege; secret-reference-only storage; callback CSRF/state protection; participant privacy; meeting-link access control; recording disabled by default; retention and deletion policy; audit privileged changes; fail closed on invalid connection or missing authorization.

## Application scenarios

School ERP: parent-teacher meetings and webinars; Construction ERP: project coordination; CRM/SaaS: customer demos; HR ERP: interviews and internal meetings; Events/Webinars: scheduled sessions and attendee access; Professional Services: client reviews.

## Validation catalogue

40 proposed cases, not executed: OAuth state/nonce/callback; scope minimization; secret leakage; tenant/application isolation; explicit connection sharing; unauthorized reuse; settings version conflict; create/update/cancel idempotency; provider timeout/unknown outcome reconciliation; token expiry/refresh/revocation; participant link access; webhook signature/replay/deduplication; timezone and DST; rate limits; provider outage; recording disabled/consent policy; retention; audit completeness; responsive role screens and accessibility.

## Acceptance criteria

Application-level isolation proven; shared connection requires explicit relationship; credentials remain in managed secret store; settings versioning/audit proven; provider operations normalized and safe under retry/uncertain outcomes; participants receive only authorized access; webhooks validated; recording policy enforced; exact-head tests and independent architecture/security/UI review recorded.

## Open decisions

Google Meet versus Zoom launch order or simultaneous launch; cross-application connection sharing scope; role permissions for create/edit/cancel/host; recording/consent/retention policy; impact of connection revocation on existing meetings; provider account ownership and support model.

## Dependencies

F-002 tenant/application administration; F-004 RBAC; F-008 provider configuration and secret references; F-009 audit/evidence; F-013 durable encrypted payload and worker runtime.

## Governance

0% historical baseline retained. Existing static portal preview is not proof of authenticated APIs or provider runtime. No live provider calls, production credentials, migrations, deployments or production activation authorized. Business UAT: **HOLD — NOT AUTHORIZED**.
