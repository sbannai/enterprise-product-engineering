# F-010 — Help Center and Growth Hub in Customer Login

**Priority:** P1  
**Historical planning baseline:** 0% — not evidenced as implemented; not tested.  
**Release status:** Not release-certified.

## Purpose and product distinction

Provide an authenticated, self-service destination inside each customer's EPER workspace.

- **Help Center:** service-oriented assistance for completing tasks, understanding features and resolving problems.
- **Growth Hub:** adoption-oriented discovery of learning paths, courses, webinars, events, product updates, feature guides and relevant resources.

The two areas may share a governed content catalogue, but their navigation, journeys, analytics and success measures remain distinguishable.

## Business outcomes

- Reduce routine support demand and onboarding time.
- Provide application-contextual guidance.
- Improve adoption of enabled capabilities.
- Govern articles, FAQs, tutorials, videos, release notes and learning resources.
- Let customer administrators guide assigned users without granting platform administration.
- Measure usefulness and identify education gaps.

## Roles and boundaries

| Role | Responsibilities |
|---|---|
| Platform Admin | Global content taxonomy, publishing and access policy |
| Content Manager | Draft, review, publish, schedule and retire help content |
| Customer Admin | Access guidance and share permitted resources with assigned users |
| Customer User | Search help and use entitled guides and resources |
| Support Engineer | Maintain approved troubleshooting guidance and handle escalations |
| Trainer / Instructor | Provide approved learning content |
| System | Enforce role, tenant, application, language and membership entitlements |

Customer Admin is not Platform Admin. Customer-facing content access must not expose platform content-management controls or other tenants' data.

## Scope

**Help Center:** searchable knowledge base, FAQs, application-specific how-to guides, troubleshooting, onboarding walkthroughs, support/ticket entry points subject to entitlement, article feedback and correction requests.

**Growth Hub:** feature discovery, adoption guides, courses, webinars, events, learning paths, release highlights, relevant resources, membership/training/service upgrade discovery and evidence-based next steps.

Live AI support, campaign execution, external messaging, paid-course access and unrestricted platform content are not implicitly included.

## Core customer journey

1. Authenticate and resolve actor, tenant, active application and membership.
2. Load role- and entitlement-aware workspace navigation.
3. Route to Help Center or Growth Hub.
4. Search/browse content with tenant, application, language and publication filters.
5. Recheck content visibility and entitlement before opening.
6. For learning resources, verify enrollment/membership with the authoritative LMS.
7. Record privacy-minimized engagement events.
8. For unresolved issues, offer only entitled support escalation.
9. Record feedback and content correction requests for governed review.

## Functional requirements

- Versioned content records with category, locale, owner, review state, publication window and visibility scope.
- Draft, review, approve, publish, schedule, withdraw and supersede lifecycle.
- Search and filters must never reveal restricted titles, snippets or metadata.
- Content scope supports global, application, tenant, role, membership and locale constraints.
- Search results and direct URLs both enforce the same authorization.
- LMS enrollment/progress is read from the designated authoritative integration; do not infer entitlement.
- Recommendations are limited to enabled applications and eligible resources; explainable rules precede any AI recommendation.
- Support escalation captures only permitted context and honors support entitlement.
- Analytics are tenant-isolated, purpose-limited and access-controlled.
- Accessibility, responsive layouts and localization are first-class requirements.

## Illustrative API surface (subject to canonical router reconciliation)

- `GET /api/customer/help/content`
- `GET /api/customer/help/content/{contentId}`
- `GET /api/customer/growth/resources`
- `GET /api/customer/growth/learning-paths`
- `POST /api/customer/help/feedback`
- `POST /api/customer/help/escalations`
- `POST /api/customer/growth/engagement-events`

These are design proposals, not verified existing routes.

## Data concepts

ContentItem, ContentVersion, ContentCategory, PublicationApproval, ContentEntitlement, ApplicationResourceLink, LearningResource, MembershipEntitlement, SearchIndexEntry, Feedback, SupportEscalation and EngagementEvent. Every tenant-bound record carries explicit tenant/application scope where applicable. Content version and approval history are retained.

## Security and privacy

Enforce authentication and authorization on list, search, detail and direct-link paths. Apply tenant/application isolation, least privilege, safe rendering, upload/content security policy, locale fallback without entitlement bypass, audit for publishing and privileged access, rate limits and privacy-minimized analytics. Never leak restricted content through search suggestions, cached pages or analytics.

## Application scenarios

School ERP: admission, attendance, fees and LMS guides; Construction ERP: project/site workflows and safety guidance; CRM/SaaS: onboarding and feature adoption; E-commerce: catalogue/order support; HR ERP: employee and manager guidance; platform operations: controlled support documentation.

## Validation catalogue

32 proposed tests, not executed: authentication and role separation; tenant/application isolation; search and direct-link entitlement; publication lifecycle and withdrawn content; locale fallback; inaccessible content metadata leakage; LMS entitlement and stale enrollment; support entitlement; analytics isolation; recommendation eligibility; responsive/accessibility checks; content cache invalidation; rate limiting; audit and failure handling. Detailed test IDs must be mapped to the master validation register before execution.

## Acceptance criteria

No cross-tenant or unauthorized content exposure; role-separated administration; publication and withdrawal take effect consistently; direct links enforce entitlement; LMS entitlement is authoritative; support escalation is permission-gated; analytics are isolated; desktop/tablet/mobile and accessibility evidence passes; exact-head CI and independent product/security/UI review are recorded.

## Open decisions

Shared versus separate content domain services; global/application/tenant content ownership; approval authority for legal/financial/tax guidance; tenant-authored article policy; authoritative LMS; webinar phase; free versus paid membership; launch languages; analytics granularity; inaccurate-content withdrawal policy.

## Dependencies

F-001 capability routing; F-002 tenant/application administration; F-004 RBAC; F-009 audit/evidence; LMS integration and customer workspace navigation.

## Governance

The 0% historical baseline remains unchanged. Specification and proposed tests are not implementation evidence. No code, migration, merge, deployment or production activation is authorized by this document. Business UAT: **HOLD — NOT AUTHORIZED**.
