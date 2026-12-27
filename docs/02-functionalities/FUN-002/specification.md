# FUN-002 — Register/manage applications

**Canonical title:** Register/manage applications  
**Historical inventory baseline:** 20% estimated completion; status “Partial — wireframe” (historical 27-Nov-2026 inventory; not remeasured).  
**Current-main evidence baseline:** `4697bf7a4718b1d36c211076b4185c5b590fa273` (17-Dec-2026 review snapshot).  
**Documentation status:** Draft specification; not business-approved.

## 1. Product outcome

Provide authorized platform and tenant administrators with a governed application registry lifecycle: discover, register, configure, assign, maintain, suspend/deactivate and review applications within explicit platform and tenant boundaries.

An application is a first-class, stable identity and configuration boundary. Tenant ownership and actor membership are separate authorization relationships:
- **Registry identity:** what the application is and its lifecycle/configuration version.
- **Tenant assignment:** which tenant is entitled/allowed to use the application.
- **Actor assignment:** which actor is allowed to access that application inside the tenant.

An actor assignment must never create tenant ownership. A tenant assignment must never imply that every tenant actor has access.

## 2. Current evidence and maturity assessment

The mainline source review confirms partial backend foundations, not a complete application registration feature:

| Evidence | Observed behavior | What it does not prove |
|---|---|---|
| `eper/packages/identity/postgres-tenant-application-assignment-store.ts` | Durable tenant/application assignment list, grant and revoke; version checks; transactional audit; active customer and accepted tariff checks; application-count limit enforcement | A canonical application registry, application create/edit, or registry metadata persistence |
| `eper/packages/identity/postgres-actor-application-assignment-store.ts` | Durable actor/application membership, active/revoked history, versioned mutation and transactional audit | Application creation or complete application management |
| `eper/packages/audit/migrations/007_actor_application_assignments.sql` | Actor membership table with tenant/actor/application key, lifecycle status, version and assignment/revocation attribution | Applied migration ledger state in the target database |
| `eper/packages/audit/migrations/008_tenant_application_assignments.sql` | Tenant ownership/allowlist table with lifecycle status, version and attribution | Proof of current local test-bed application or deployment |
| `eper/apps/api/admin-actor-application-assignment-ui.ts` | Same-origin administrator console for actor grants/revocations and tenant application assignments; token held in page memory | A registry UI for creating/editing application metadata |
| `eper/tests/tenant-application-assignment-api.test.mjs` | Test source covers authenticated tenant-scoped assignment API behavior and customer application list intersection | Current exact-head execution, browser acceptance, or end-to-end registration |

**Assessment:** partial assignment/identity backend foundation; application registry create/edit and duplicate handling are not established by this evidence. Registration UI persistence is not established. Do not count assignment stores as a complete registry.

The migration and test files above are repository-presence evidence only. This documentation task did not apply migrations, inspect the local migration ledger, run tests, or verify deployment.

## 3. Scope

### In scope — target capability
1. List and search applications visible to the current administrator's authorized scope.
2. Register a new application using a stable application ID/slug and required metadata.
3. Detect duplicate IDs/slugs and conflicting tenant registrations; return deterministic conflict details without creating a partial record.
4. View application detail, lifecycle state, configuration version and audit history.
5. Edit permitted metadata/configuration through a draft-and-publish or versioned update flow.
6. Assign/revoke an application to/from a tenant subject to active customer, accepted commercial tariff, application-count limit and platform policy.
7. Assign/revoke actor membership only within the tenant's active application allowlist.
8. Suspend/deactivate/archive according to approved lifecycle and retention policy; prevent unsafe hard deletion of referenced applications.
9. Provide search, filters, pagination, validation, optimistic concurrency, audit and operator-safe error states.
10. Export an authorized registry view only if a separate privacy/security decision approves it.

### Explicit non-goals
- Does not replace authentication, RBAC, entitlements, billing/tariff management, or the six-family capability router.
- Does not let browser-supplied tenant, actor, role, entitlement or application IDs establish authority.
- Does not create tenant-specific forks of shared application definitions.
- Does not provision cloud infrastructure, databases, DNS, secrets, provider projects or deployments.
- Does not authorize Business UAT or release.
- Does not silently modify the approved 228 requirements / 38 chapters.

## 4. Personas and authorization

| Persona | Permitted target actions | Boundary |
|---|---|---|
| Platform Administrator | Register and maintain global application catalogue; approve lifecycle transitions; assign applications to tenants | Trusted platform-admin permission; platform audit |
| Tenant Administrator | View tenant-owned/assigned applications; request or perform allowed tenant-level configuration and actor membership changes | Server-resolved tenant; cannot create global catalogue entries unless separately authorized |
| Application Administrator | Maintain permitted settings for assigned application | Tenant ownership and actor membership both active |
| Support Operator | Read diagnostic metadata and lifecycle history when explicitly granted | No implicit cross-tenant visibility or mutation |
| Auditor | Read-only metadata, version and audit evidence | Redacted, scoped, export-controlled |

Every request must resolve principal, tenant, role, application membership and entitlements from trusted server-side identity. Platform-only operations require a platform-scoped identity, not a customer token with a client-supplied platform flag.

## 5. Proposed application registry contract

The following is a proposed product contract, not an observed current schema:

| Field | Rule |
|---|---|
| applicationId | Stable immutable identifier; unique in the platform catalogue |
| slug | Normalized unique human-readable key; reserved-word and collision checks |
| displayName | Required, bounded, user-facing name |
| description | Optional, bounded, plain text |
| lifecycleStatus | Draft, active, suspended, retired; allowed transitions are policy-controlled |
| definitionVersion | Monotonic version; updates use expected version |
| ownerReference | Trusted owning platform team or governed customer owner reference |
| createdAt / createdBy | Server-generated timestamp and trusted actor |
| updatedAt / updatedBy | Server-generated timestamp and trusted actor |
| configuration | Versioned, schema-validated, secret-reference-only configuration |
| auditCorrelationId | Required correlation for every mutation |

No secrets or raw provider credentials belong in the registry record. Store secret references and resolve them only through an approved secret broker.

## 6. Lifecycle and invariants

- Draft registration is not available to tenants until approved/published and assigned.
- Application ID is immutable after creation; a rename changes display metadata or slug only through a collision-safe, audited operation.
- Duplicate ID/slug attempts fail atomically and return a stable conflict response.
- Published versions are immutable snapshots; edits create a new version.
- Tenant assignment and actor membership are separately versioned and audited.
- An actor may access an application only when both tenant ownership and actor membership are active and all other permissions/entitlements pass.
- Revoking tenant ownership blocks every actor under that tenant even if historical actor grants remain active; actor grants must not bypass the tenant boundary.
- Revoking actor membership blocks that actor without affecting other actors.
- Suspended/retired applications cannot accept new work; behavior for existing records and workflows follows an approved retention/migration policy.
- Hard delete is prohibited where references, audit, financial records or customer data exist; use governed retirement/tombstone.
- Concurrent updates require expected-version matching; stale writes fail without overwriting newer state.
- Every successful and denied sensitive action is correlated and auditable; registry mutation and its audit event commit atomically.

## 7. Proposed API surface

Illustrative contract only; no routes are claimed as implemented for registry CRUD.

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/applications` | Search/list catalogue within caller scope |
| POST | `/admin/applications` | Register draft application (platform permission) |
| GET | `/admin/applications/{applicationId}` | Read metadata/version/history |
| PATCH | `/admin/applications/{applicationId}` | Versioned metadata update |
| POST | `/admin/applications/{applicationId}/publish` | Governed activation/publication |
| POST | `/admin/tenant-application-assignments` | Existing tenant assignment contract |
| DELETE | `/admin/tenant-application-assignments` | Existing tenant assignment revocation contract |
| GET/POST/DELETE | `/admin/actor-application-assignments` | Existing actor membership console/API contract |

Use stable error envelopes, request/correlation IDs, bounded pagination and deterministic conflict codes. Never treat a caller-supplied tenant ID as authority.

## 8. UI/UX requirements

- Registry list with search, status filters, owner, version, assigned-tenant count (only if authorized) and last-updated timestamp.
- Registration wizard with identity, metadata, owner, configuration validation and review-before-create.
- Detail view with overview, configuration versions, tenant assignments, actor access, lifecycle history and audit trail.
- Separate tenant assignment and actor membership panels; clearly show the two-level access rule.
- Confirmation step for suspend, retire, tenant revocation and actor revocation.
- Clear states for no applications, duplicate ID/slug, validation error, permission denied, stale version, inactive customer, missing/expired tariff, tariff application limit, network failure, partial load and session expiry.
- Do not show fake counts or sample values in live mode.
- Responsive desktop/tablet/mobile layouts, keyboard navigation, visible focus, accessible labels and status text not conveyed by color alone.

## 9. Proposed validation catalogue — NOT RUN

1. Unauthenticated registry read/write is denied.
2. Customer administrator cannot create a global application.
3. Platform administrator can create a valid draft within platform policy.
4. Duplicate application ID is rejected atomically.
5. Duplicate normalized slug is rejected atomically.
6. Invalid/reserved slug and malformed metadata are rejected.
7. Application ID cannot be changed after registration.
8. Metadata update requires current expected version.
9. Concurrent stale update returns a version conflict and preserves the winner.
10. Publish requires all mandatory metadata/configuration validation.
11. Suspended/retired application cannot accept new tenant assignment.
12. Tenant assignment requires active customer.
13. Tenant assignment requires effective accepted tariff.
14. Tenant application count limit is enforced under concurrent requests.
15. Tenant assignment and audit commit atomically; audit failure rolls back mutation.
16. Actor grant is rejected when application is not actively assigned to the tenant.
17. Actor grant and revoke are versioned and audited.
18. Revoked actor cannot access customer application list or detail.
19. Revoked tenant assignment blocks all tenant actors.
20. Cross-tenant ID substitution cannot widen access.
21. Stale or contradictory environment allowlists cannot override durable ownership.
22. Registry list/search is bounded and scope-filtered.
23. Secrets are represented only by references and never returned to browser.
24. Lifecycle transitions preserve referenced records and immutable audit history.
25. All mutation and denial responses include correlation IDs.
26. Browser tests cover 320, 375, 390, 768, 1024 and 1440 px.
27. Keyboard-only operation, focus order, screen-reader names and contrast pass.
28. Exact-head API, persistence, authorization and browser evidence is linked to the tested commit.

These are proposed acceptance scenarios. No FUN-002 tests were executed by this documentation check-in.

## 10. Dependencies and open decisions

**Dependencies:** trusted identity and platform-admin authorization; tenant/application assignment store; actor/application membership store; shared audit transaction helper; customer commercial account/tariff and application limit; PostgreSQL migration/ledger governance; common API response contract; design system; six capability families and execution router.

**Open decisions:** global vs tenant-created catalogue model; application ID/slug generation and reservation; owner approval; mandatory metadata; publish approval policy; configuration schema and secret-broker contract; lifecycle behavior for running workflows and stored records; retirement/restore rules; tenant assignment approval and billing integration; audit retention; list visibility for support; export authorization; exact migration and registry schema ownership.

## 11. Definition of done

FUN-002 may be considered implemented only when a complete authorized create → validate → publish → tenant assign → actor grant → manage/update → revoke/retire journey works against durable PostgreSQL persistence, with version conflicts, duplicate handling, tenant isolation, atomic audit, role-scoped responsive UI, negative-path tests and exact-head CI evidence. Repository presence of assignment stores alone is insufficient.

**Current disposition:** PARTIAL backend assignment foundation; complete application registry create/edit and registration UI persistence are NOT ESTABLISHED. UI/UX package is design-only. Tests NOT RUN for this documentation package. Business UAT remains **HOLD — NOT AUTHORIZED**.
