# F-002 — Customer / Tenant / Application Administration

**Status:** Specification draft for controlled review  
**Implementation baseline:** Partially implemented — historical estimate 35% (carried forward; not independently remeasured)  
**Priority:** P1  
**Capability family:** Tenant & Application Administration (source HLD terminology)

## 1. Purpose and outcomes

Establish how EPER customers are onboarded, applications are registered and assigned, and platform-level administration is separated from customer-level operations.

The central rule is that a customer may access only applications assigned to its tenant, and an application administrator may manage settings only within the authorized application scope.

Outcomes:
- Onboard and manage customer tenants throughout their lifecycle.
- Register applications once in a controlled catalogue.
- Assign one or more applications to a customer.
- Configure application-specific settings, branding and enabled capabilities.
- Map approved plans and entitlements to customer/application access.
- Maintain tenant, application and actor assignment history.
- Prevent unauthorized cross-tenant and cross-application access.
- Trace administrative and lifecycle changes.

The HLD and BRD are controlled design drafts. This specification is a baseline to reconcile against the canonical 228-requirement registry and repository; it is not proof of implementation.

## 2. Administration boundaries

| Platform Admin — control plane | Customer Admin — customer plane |
|---|---|
| Create and manage customers | Manage own tenant's assigned applications |
| Register application catalogue entries | Configure assigned application settings |
| Assign applications to tenants | Manage permitted users and actors |
| Manage plans and entitlement mappings | Configure permitted integrations |
| Control platform-wide access state | Manage permitted workflows and assets |
| Perform privileged support actions | View own application status |

**Separation invariant:** tenant creation, application registration and user registration are three distinct operations. One must not silently create or imply another.

## 3. End-to-end workflow

### 3.1 Platform control plane
1. Platform Admin authenticates.
2. Create or select a customer tenant.
3. Validate tenant details and uniqueness.
4. Register or select an application catalogue entry.
5. Assign the application to the tenant.
6. Assign an approved plan and entitlements.
7. Resolve access and lifecycle state.
8. Reject invalid or unauthorized assignments and record the audit outcome.

### 3.2 Customer operational plane
1. Customer Admin signs in.
2. Open **My Applications**; show assigned applications only.
3. Select an assigned application.
4. Open application settings (configuration, rules, workflows, etc.).
5. Validate role, scope, entitlement and configuration schema.
6. If valid, persist configuration and audit the change.
7. Return sanitized status.
8. If unauthorized or invalid, reject and audit; do not persist.

The customer setup sequence follows the source HLD's sign-in → My Applications → select application → Settings → validate → persist → sanitized status flow.

## 4. Functional essentials

| ID | Essential | Expected behaviour |
|---|---|---|
| F002-E01 | Tenant creation | Create a unique tenant with controlled lifecycle state |
| F002-E02 | Tenant profile | Maintain approved customer identity/profile attributes |
| F002-E03 | Application catalogue | Register and maintain available applications |
| F002-E04 | Tenant/application assignment | Assign, suspend or revoke application access |
| F002-E05 | Multiple applications | Support multiple independent assignments per tenant |
| F002-E06 | Plan and entitlement mapping | Determine enabled capabilities from approved entitlements |
| F002-E07 | Application configuration | Store settings scoped to tenant and application |
| F002-E08 | Branding and localization | Support permitted tenant/application branding and locale |
| F002-E09 | Actor assignment | Link authorized actors to the appropriate application |
| F002-E10 | Lifecycle controls | Enforce valid activation, suspension and closure transitions |
| F002-E11 | Audit history | Record actor, scope, action, reason and outcome |
| F002-E12 | Isolation | Deny access outside trusted tenant/application membership |

Transition details, profile fields and validation rules require reconciliation with the canonical registry before formal freeze.

## 5. Data and API design obligations

Suggested logical entities, subject to canonical schema reconciliation:
- `tenants` — customer identity and lifecycle.
- `applications` — registered application catalogue.
- `tenant_applications` — tenant/application assignment.
- `tenant_memberships` — user/actor membership in tenant.
- `application_memberships` — actor/application assignment.
- `plans` and `entitlements` — commercial and capability access.
- `tenant_application_configs` — scoped configuration and version.
- `tenant_application_audit` — administrative history or references to canonical audit events.

Do not create duplicate tables where equivalent canonical entities already exist.

API contract areas: tenant create/read/update; application catalogue register/read; tenant/application assign/revoke; configuration read/versioned update; entitlement/access evaluation; lifecycle transitions; audit retrieval.

Every tenant-owned record must be scoped by trusted `tenant_id` and, where applicable, `application_id`. The server derives scope from authenticated identity and durable membership; it must not trust tenant IDs supplied by the client.

## 6. Security and governance

1. Deny by default.
2. Enforce tenant and application isolation at API, service and persistence boundaries.
3. Hidden menus and UI filtering are not authorization controls.
4. Reject unauthorized assignment changes.
5. Do not reveal whether another tenant's resources exist.
6. Separately permission and audit privileged platform support actions.
7. Keep secrets outside ordinary configuration payloads; store server-managed secret references.
8. Apply reason/version preconditions and independent approval for high-risk administrative changes where required.
9. Fail closed when required identity, entitlement, persistence or audit controls are unavailable.
10. Background workers must recheck authorization before side effects after assignment revocation.

## 7. UI/UX specification

Two distinct experiences are required.

### Platform administration
- Customer/tenant list with search, filters and lifecycle status.
- Tenant profile and application portfolio.
- Application catalogue and assignment management.
- Plan and entitlement overview.
- Access-state controls with confirmation and reason.
- Administrative audit history.

### Customer administration
- My Applications landing page showing assigned applications only.
- Application-specific settings.
- User and actor assignment within permitted scope.
- Branding, locale and configuration controls.
- Integration readiness and validation feedback.

### Required interaction states
| State | Expected behaviour |
|---|---|
| Loading | Show progress without exposing stale access |
| Empty | Explain that no applications are assigned |
| Unauthorized | Deny access without leaking resource details |
| Validation error | Identify invalid setting safely |
| Save success | Show saved version and sanitized status |
| Conflict | Explain that configuration changed elsewhere |
| Suspended | Explain access is unavailable and provide permitted next steps |

A role switch or hidden menu must never be treated as a permission grant. Server-side authorization remains authoritative.

### Required design package
Retain editable design sources; role-based journeys; screen designs; desktop, tablet and mobile responsive variants; interaction, loading, empty, validation, unauthorized, conflict and exception states; reviewed SVG/vector source; PDF and high-resolution PNG exports. Track UI/UX independently from specification and engineering status.

## 8. Application scenarios

| ID | Scenario | Expected result |
|---|---|---|
| F002-S01 | New school customer onboarded | School ERP assigned to its tenant |
| F002-S02 | Construction company uses two applications | Both appear independently |
| F002-S03 | Customer Admin configures notifications | Only authorized application settings change |
| F002-S04 | Customer attempts another tenant's application | Access denied and audited |
| F002-S05 | Application assignment suspended | Access blocked according to lifecycle policy |
| F002-S06 | Entitlement expires | Restricted capabilities become unavailable |
| F002-S07 | Platform Admin changes branding | Approved change is scoped and traceable |
| F002-S08 | Two admins update same configuration | Version conflict; no silent overwrite |

These are proposed validation examples, not evidence of live customer workflows.

## 9. Validation and test catalogue

| Test | Expected outcome | Priority |
|---|---|---|
| F002-T01 Create valid tenant | Unique tenant created | P1 |
| F002-T02 Duplicate tenant identity | Rejected/handled by approved uniqueness policy | P1 |
| F002-T03 Register application | Catalogue entry validated | P1 |
| F002-T04 Assign application to tenant | Assignment persisted and audited | P1 |
| F002-T05 Assign multiple applications | Each independently scoped | P1 |
| F002-T06 Customer views My Applications | Assigned applications only | P1 |
| F002-T07 Direct API access to unassigned application | Denied | P1 |
| F002-T08 Cross-tenant identifier manipulation | Denied without existence disclosure | P1 |
| F002-T09 Unauthorized Customer Admin changes settings | Denied | P1 |
| F002-T10 Entitlement unavailable/expired | Restricted capability denied | P1 |
| F002-T11 Invalid configuration schema | Rejected with safe validation error | P1 |
| F002-T12 Concurrent configuration updates | Conflict detected; no silent overwrite | P1 |
| F002-T13 Suspend tenant/application | Access follows approved lifecycle policy | P1 |
| F002-T14 Audit service unavailable during protected change | Fail closed | P1 |
| F002-T15 Revoke actor assignment | Subsequent access denied | P1 |
| F002-T16 Background job after assignment revocation | Worker rechecks authorization before side effects | P1 |

T07, T08, T14, T15 and T16 are high-priority negative tests. Validate direct API and worker access, not only visible UI behaviour.

## 10. Acceptance criteria — evidence required

The source baseline lists the following criteria as checked. For repository governance, those checkmarks are treated as **source assertions to verify**, not independently established completion evidence:
- Tenant lifecycle defined and validated.
- Application catalogue supports controlled registration.
- Tenant/application assignments durable and traceable.
- Multiple applications independently assignable.
- Platform and customer control planes separated.
- Actor membership and application assignment enforced server-side.
- Entitlement decisions applied to application access.
- Configuration versioned and validated.
- Branding and locale cannot override commercial price or entitlement rules.
- Cross-tenant and cross-application negative tests pass.
- Lifecycle changes revoke access as specified.
- Privileged actions have durable audit evidence.
- UI, API and PostgreSQL behaviour are consistent.
- Integrated tests pass on intended mainline commit.
- Technical and business acceptance recorded separately.

Each criterion must link to a mainline commit, test run, data evidence and/or signed review as appropriate before being marked verified.

## 11. Existing implementation and evidence position

Historical baseline: **35% — planning estimate retained, not remeasured**.

| Area | Evidence position in supplied source |
|---|---|
| Tenant/admin foundation | Existing foundation recorded |
| Tenant/application data scope | Partial foundation recorded |
| Application registration and assignment | End-to-end proof outstanding |
| Customer lifecycle | Not fully validated |
| Role and application boundaries | Full authorization matrix outstanding |
| Persistence and restart recovery | End-to-end evidence outstanding |
| Browser customer journey | Not evidenced complete |
| Business acceptance | Not started |

**PR reconciliation:** historical F-002 tracker referred to PR #386 as a candidate integration. The 17-Dec PR register records #386 as closed unmerged. Therefore, functionality attributed to #386 must be verified against current main; candidate-branch contents do not count as integrated functionality.

## 12. Dependencies and unresolved decisions

Dependencies: trusted principal/tenant membership/application assignment; approved plan and entitlement contracts; canonical tenant/application entities and migrations; durable audit; Platform Admin and Customer Admin journeys; configuration versioning/schema validation/concurrency; shared router and capability-family contracts.

Keep these decisions open until formally approved:
- Exact tenant lifecycle states and transitions.
- Separate access effects for tenant suspension versus application suspension.
- Application reassignment and user-transfer rules.
- Entitlement expiry and grace-period behaviour.
- Tenant-level versus application-level branding.
- Configuration rollback and version-retention policy.

These are specification questions, not authorization to change architecture or databases.

## 13. Evidence and closure tracker

| Deliverable | Current status |
|---|---|
| Business purpose and scope | Drafted |
| Administration boundaries | Drafted |
| Workflow | Drafted |
| Functional essentials | Drafted |
| API/database design | Proposed |
| Security requirements | Drafted |
| UI/UX specification | Drafted |
| Application scenarios | Drafted |
| Validation catalogue | Drafted |
| Acceptance criteria | Drafted; source checkmarks unverified |
| Technical source review | Pending |
| Controlled document integration | Pending |
| Mainline implementation verification | Pending |
| Browser and database E2E | Pending |
| Business acceptance | Not started |

**F-002 outcome:** functional specification draft captured for this documentation pass. Implementation remains at the historical 35% estimate pending evidence review. No application code, migration, merge or deployment is authorized by this package.
