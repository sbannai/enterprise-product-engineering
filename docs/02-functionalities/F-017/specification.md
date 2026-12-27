# F-017 — Tenant Notification Center and Firebase Configuration

**Package status:** Draft requirements and design baseline  
**Historical planning estimate:** 20% (retained; not remeasured)  
**Implementation / test / acceptance:** Not verified by this documentation package  
**Canonical source:** `eper/docs/tenant-notification-center-firebase.md`

## 1. Purpose and outcomes
Provide an application-scoped Notification Center where authorized tenant users can configure event subscriptions, templates, audiences and delivery preferences; view in-app and push notifications; inspect delivery history; and administer a Firebase Cloud Messaging (FCM) connection without exposing credentials.

Outcomes: reliable user-visible alerts, tenant/application isolation, traceable delivery outcomes, reduced dependence on ad hoc messaging, controlled provider configuration and accessible notification experiences.

## 2. Scope and boundaries
**In scope:** in-app notification inbox; FCM push adapter; shared Firebase project explicitly mapped to multiple applications; dedicated Firebase project per application; mixed topology within one tenant; application-specific subscriptions/templates/audiences/locale/timezone/quiet hours; device registration and revocation; consent and suppression; sandbox test delivery; idempotency, TTL, bounded retries, safe delivery logs, audit and usage reporting.

**Not implicitly authorized:** email/SMS/WhatsApp dispatch, arbitrary message relay, production sends, bulk campaigns, paid provider activation, cross-tenant device reuse, automatic consent inference, or cloud provisioning. Additional channels require their own approved adapters, consent and policy gates.

## 3. Actors and authorization
- Tenant Owner / Tenant Admin: administer only applications assigned to their trusted tenant context.
- Application Admin: configure notifications for explicitly assigned application(s), subject to delegated permission.
- Application User: view and manage their own permitted inbox/preferences and device registrations.
- Support Engineer: view only explicitly authorized, redacted diagnostics; no secret retrieval or arbitrary sends.
- Platform Operator: manage provider infrastructure/secret references under separate privileged controls; not a customer-facing role.
- System dispatcher: process only validated, eligible, consented, tenant/application-scoped events.

Tenant, application, actor and roles are resolved from trusted authenticated context. Client-supplied tenant IDs, application IDs, role names or recipient lists are not authorization proof. Every read, write, device action and delivery entry point rechecks authorization.

## 4. Firebase topology and configuration
Two supported models, selectable per application:
1. **Shared project:** a Firebase project and credential reference may be reused only across explicitly mapped applications. EPER policies, templates, recipients, tokens, delivery records and audit remain separate per application.
2. **Dedicated project:** each application maps to a distinct Firebase project and secret reference.

Mixed topology is supported within a tenant. Configuration metadata includes tenant ID, application ID, provider, Firebase project ID, opaque credential reference, environment, enabled/disabled state, policy version and timestamps. Raw service-account keys/private keys must never be stored in ordinary app configuration, returned by APIs, included in logs, or placed in committed assets. Credentials are write-only secret references managed outside the normal customer UI.

Configuration states: unconfigured → draft → validation pending → validated → enabled (only after authorization) → disabled / rotation required / error. Default is disabled. Connection validation must not send a customer-facing notification.

## 5. Functional requirements
### 5.1 Notification inbox
- List notifications for the authenticated actor and active application, newest first, with cursor pagination.
- Read/unread state, mark read/unread, mark all read, archive/dismiss where policy permits.
- Detail view with title, body, category/severity, timestamp, source context and safe deep link.
- Respect expiry/TTL and retention; handle deleted/expired target records safely.
- Unread count is scoped to the same actor, tenant and application.

### 5.2 Event subscriptions and templates
- Enable/disable registered event types per application; unknown event types are rejected.
- Associate approved, versioned templates with event type and locale.
- Validate template variables against event schema; escape untrusted content and disallow arbitrary executable markup.
- Provide preview with synthetic/redacted sample data.
- Require review/approval for templates where content policy demands it.
- Keep templates and event policy isolated even when Firebase is shared.

### 5.3 Audience, preferences and consent
- Resolve recipients from trusted application membership and server-side audience rules.
- Support role/group targeting only where current membership and notification permission are verified at dispatch time.
- Store channel consent, purpose, source, timestamp and withdrawal/suppression state where required.
- Respect user preferences, quiet hours, locale, timezone and severity override policy.
- Do not infer consent from device registration. Revocation/opt-out must prevent future eligible sends.
- Do not disclose recipient lists or tokens to other users or applications.

### 5.4 Device lifecycle and FCM
- Register/update a device token through an authenticated, application-bound flow.
- Treat FCM tokens as sensitive identifiers; encrypt at rest where supported, redact in logs, restrict reads and support revocation.
- Bind device registration to tenant, application, actor, platform and consent state.
- Prevent token reuse across tenants; handle token rotation and provider invalid-token responses.
- Reauthorize membership and consent immediately before dispatch.
- FCM payloads contain only the minimum safe data; sensitive content should be fetched through an authenticated app route.

### 5.5 Delivery and operations
- Separate in-app persistence from FCM transport outcome; one channel's failure must not erase the other channel's record.
- Require stable idempotency keys and deduplicate repeated event submissions.
- Use durable delivery state as source of truth; transient wake notifications are hints only.
- Bounded retry with backoff, expiry, rate limits, terminal failure and operator-visible safe error codes.
- Record provider message ID where available, attempt count, timestamps, outcome, correlation ID and redacted error category.
- Test sends are sandbox-only by default, limited to authorized test recipients and clearly marked.
- No production dispatch until a separately approved release gate exists.

## 6. User journeys and workflow
1. Tenant Admin opens My Applications and selects one assigned application.
2. Admin opens Settings → Alerts & Notifications.
3. System resolves trusted tenant/application context and checks notification-admin permission.
4. Admin chooses shared-project mapping or dedicated-project configuration.
5. Admin enters/chooses an opaque credential reference through the approved secret-management process; the UI never displays the secret.
6. Admin validates connection in a non-dispatching validation path.
7. Admin configures event subscriptions, templates, audience rules, quiet hours and consent policy.
8. Admin previews a synthetic notification and requests a sandbox test send.
9. Authorized recipient receives a test notification; the delivery record is visible with a safe status.
10. At runtime, a registered event is validated, deduplicated, scoped, checked for consent/preferences and persisted.
11. In-app inbox record is available; eligible FCM delivery is queued and attempted.
12. Outcomes, retries and failures are audited; user can manage read state, preferences and device registrations.
13. Admin disables the application or event; new dispatch is blocked and existing records remain auditable.

## 7. Illustrative API surface — NOT CONFIRMED AS IMPLEMENTED
| Method / path | Purpose |
|---|---|
| GET/PUT `/customer/apps/:applicationId/notifications/config` | Read/write safe config metadata |
| GET/PUT `/customer/apps/:applicationId/notifications/subscriptions` | Event subscription policy |
| GET/POST `/customer/apps/:applicationId/notifications/templates` | List/create versioned templates |
| POST `/customer/apps/:applicationId/notifications/preview` | Render synthetic preview |
| POST `/customer/apps/:applicationId/notifications/test` | Sandbox-only test |
| GET `/customer/apps/:applicationId/notifications/deliveries` | Scoped delivery history |
| GET `/customer/apps/:applicationId/notifications/inbox` | Actor's inbox |
| PATCH `/customer/apps/:applicationId/notifications/inbox/:id` | Read/archive state |
| POST `/customer/apps/:applicationId/notifications/devices/register` | Register/refresh token |
| POST `/customer/apps/:applicationId/notifications/devices/revoke` | Revoke token |
| PUT `/customer/apps/:applicationId/notifications/preferences` | Actor preferences/consent |

All API shapes are illustrative. Reconcile with canonical API conventions and existing authentication, validation, error, pagination and audit middleware before implementation. Secret material is never returned; GET exposes only masked metadata and credential-reference status.

## 8. Logical data model — PROPOSED
- `tenant_notification_profiles`: tenant-level provider connection references and topology defaults.
- `application_notification_configs`: tenant/application/provider/project/credential-reference/environment/status/policy-version.
- `application_notification_project_mappings`: explicit shared-project to application mapping.
- `notification_event_subscriptions`: application/event/template/severity/enabled.
- `notification_templates` and `notification_template_versions`: locale, approved content, variable schema and version.
- `notification_audiences`: application-scoped recipient rules.
- `notification_device_registrations`: actor/application/token reference/platform/consent/last-seen/revocation.
- `notification_preferences`: actor/application/channel/quiet-hours/locale/timezone/consent.
- `notifications`: durable inbox item and read/archive/expiry state.
- `notification_deliveries`: channel, idempotency key, status, attempts, provider ID, safe error and timestamps.
- `notification_audit_events`: actor, tenant, application, action, correlation and redacted metadata.

These are conceptual names, not a migration proposal. Confirm existing schema, persistence ownership, retention, indexes, constraints, encryption and transaction boundaries first. Never add or apply a migration as part of this documentation task.

## 9. Security, privacy and reliability controls
- Tenant/application isolation enforced server-side at every query and command.
- Least privilege and separation between customer application administration and platform secret operations.
- Secrets remain in an approved secret manager; references are opaque, scoped and rotatable.
- FCM tokens treated as sensitive personal/device identifiers with access minimization, encryption where supported and deletion/revocation.
- Consent, purpose, suppression and opt-out checked at send time; no send on missing/ambiguous consent where consent is required.
- Revalidate authorization, membership, application status and consent before asynchronous dispatch (not only at enqueue).
- Idempotency unique within a defined tenant/application/channel scope.
- Retry is bounded; expiry prevents stale alerts; duplicate events cannot create duplicate side effects.
- Fail closed on missing tenant context, unknown event, disabled app, revoked credential, consent withdrawal or policy-service failure.
- Audit configuration changes, mapping changes, credential-reference rotation, test sends, suppression, dispatch attempts and administrative actions; redact secrets and payload PII.
- Deep links reauthorize the target resource; notification visibility is not authorization to the linked record.

## 10. UI/UX requirements
The detailed screen and interaction package is in [UX-UI.md](UX-UI.md); editable conceptual wireframe is [wireframes/F-017-notification-center-wireframe.svg](wireframes/F-017-notification-center-wireframe.svg). Required screens:
1. Application Notification Overview / delivery health.
2. Firebase Connection & Topology setup.
3. Event Subscriptions and Template editor.
4. Audience, Preferences & Consent.
5. Preview / Sandbox Test Send.
6. Delivery History / Failure Detail.
7. Customer Notification Inbox and Notification Detail.
8. Device & Session Management.
9. Audit History.

Every screen must include desktop/tablet/mobile behavior, role-specific visibility, loading/empty/error/denied states, keyboard navigation, visible focus, semantic labels, screen-reader announcements, contrast and 200% zoom checks. Do not represent conceptual wireframes as implemented UI.

## 11. Application scenarios
- School ERP: application-scoped fee due, timetable change and admission status alerts to authorized parent/student/teacher roles; guardian visibility must follow approved relationship rules.
- Construction ERP: work-order approval and site milestone alerts to project roles; site membership and document permissions rechecked.
- CRM/SaaS: assignment, task due and account activity notifications; opt-out and quiet hours respected.
- Multi-application tenant: App A uses shared Firebase project, App B uses dedicated project; no shared templates, audiences, tokens, history or policy leakage.
- User lifecycle: device token rotates, user leaves application, consent is withdrawn, and queued dispatch is re-evaluated before send.
- Operations: provider outage triggers bounded retries and visible safe failure without duplicate inbox records.

## 12. Proposed validation catalogue — NOT RUN
| ID | Scenario | Expected result |
|---|---|---|
| F017-T01 | Unauthenticated config read | Denied |
| F017-T02 | Tenant A reads Tenant B config | Denied; no metadata leak |
| F017-T03 | App A admin reads App B config without assignment | Denied |
| F017-T04 | Shared Firebase mapping to two authorized apps | Mapping accepted; app policy remains isolated |
| F017-T05 | Dedicated project config | Correct app-scoped project reference |
| F017-T06 | Mixed topology in one tenant | Each app resolves its own approved topology |
| F017-T07 | API attempts to read raw credential | No secret returned |
| F017-T08 | Secret appears in logs/errors | Test fails; secret redacted |
| F017-T09 | Unknown event type | Rejected before enqueue |
| F017-T10 | Duplicate event/idempotency key | One durable notification/delivery per defined scope |
| F017-T11 | Cross-tenant token reuse | Rejected |
| F017-T12 | Revoked/invalid FCM token | Token invalidated; safe failure recorded |
| F017-T13 | Consent withdrawn before dispatch | Send suppressed |
| F017-T14 | Membership revoked after enqueue | Dispatch denied at execution time |
| F017-T15 | Quiet hours active | Deferred/suppressed according to approved policy |
| F017-T16 | Expired notification | Not delivered after TTL |
| F017-T17 | Provider timeout | Bounded retry; no duplicate side effect |
| F017-T18 | FCM failure with in-app success | In-app item remains; push failure separately recorded |
| F017-T19 | Sandbox test send | Only approved test recipients; marked test |
| F017-T20 | Production send without release gate | Blocked |
| F017-T21 | Customer user opens another user's inbox item | Denied |
| F017-T22 | Deep link to inaccessible resource | Target access denied |
| F017-T23 | Template contains untrusted markup | Safely escaped/rejected |
| F017-T24 | Disabled application/event | New delivery blocked |
| F017-T25 | Credential reference rotated | New attempts use approved reference; old reference no longer used |
| F017-T26 | Audit review | Actor, tenant, app, action and correlation present; secrets absent |
| F017-T27 | Cursor pagination under concurrent inserts | No cross-scope leakage or duplicate page records |
| F017-T28 | Keyboard/screen-reader inbox journey | All primary actions operable and announced |
| F017-T29 | Mobile layout at narrow width and 200% zoom | No page-level horizontal overflow |
| F017-T30 | Dispatcher restart during processing | Durable work recovered without duplicate send |
| F017-T31 | Missing tenant/application context | Fail closed |
| F017-T32 | Shared Firebase project revoked | All mapped apps transition safely; per-app policies remain distinct |

Execution evidence must record exact commit, environment, test command, result, logs/artifact reference and defects. None of these tests are claimed as executed by this package.

## 13. Acceptance criteria
- Shared, dedicated and mixed Firebase topologies are demonstrable without cross-application policy/data leakage.
- Inbox, configuration, subscription, template, device and delivery journeys are complete for authorized roles.
- Tenant/application isolation and asynchronous reauthorization pass positive and negative tests.
- Secret references and FCM tokens are protected and redacted.
- Consent, suppression, preference and expiry rules are enforced at dispatch time.
- Idempotency, retries, provider failures and restart recovery are evidenced.
- In-app and FCM outcomes are independently observable and auditable.
- Responsive, accessible UI passes agreed browser and assistive-technology checks.
- API, persistence, UI and tests are traceable to the same accepted contracts.
- Documentation, UX source files, diagrams and test evidence are reviewed and linked.
- Production readiness and Business UAT remain separate approval gates.

## 14. Dependencies and open decisions
- Canonical event registry and event ownership.
- Secret-manager product/interface, credential rotation and access ownership.
- Firebase project ownership, billing responsibility and project mapping approval.
- Consent/legal basis, retention, deletion and jurisdiction-specific privacy rules.
- Quiet-hours precedence, critical-severity override and timezone semantics.
- FCM quota/rate policy, retry/backoff and TTL defaults.
- Template review/approval authority and localization ownership.
- Durable store/queue and outbox contract reconciliation.
- Final API/DB contracts and migration strategy.
- Supported browsers/devices and accessibility acceptance standard.

No assumption is made that these decisions are approved.

## 15. Repository evidence reconciliation
Read-only main-branch review found the original requirements document and one campaign-scheduler SQL migration that emits PostgreSQL `NOTIFY` as a post-commit wake hint for campaign workers. This is not evidence of an F-017 Notification Center, Firebase Admin SDK/FCM adapter, device registration, inbox API/UI, credential integration or notification delivery runtime. GitHub code searches for Firebase/FCM messaging, Notification Center delivery and device registration returned no matches in the indexed default-branch source during this review. Search absence is not proof of absence; a complete repository/runtime audit remains required.

## 16. Governance and change boundary
This package is documentation/design only. It does not authorize code changes, schema changes, migrations, secret creation, Firebase project creation, provider activation, test sends, production notifications, deployment, cloud spend or Business UAT. No percentage uplift is claimed. Business UAT remains **HOLD — NOT AUTHORIZED**.
