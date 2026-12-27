# F-019 — Customer Workspace UI / Upload Journey

**Canonical title:** Customer workspace UI / upload journey  
**Historical implementation baseline:** 30% (27-Nov-2026 tracker; retained, not remeasured)  
**Package state:** Documentation draft. This package authorizes no implementation, database change, migration, deployment, provider activation or UAT.

## Purpose and outcomes
Provide a secure tenant- and application-scoped customer workspace for assigned application discovery, entitled modules, asset browsing, upload, lifecycle visibility, preview and authorized download. The interface must make the asset's true state clear and never imply that upload completion equals security clearance.

## Scope
- Trusted customer sign-in/session return and workspace bootstrap.
- Assigned application selection; module discovery based on entitlement.
- Asset library, search/filter, metadata, status and authorized actions.
- Upload preparation, metadata validation, durable upload reservation, provider grant, progress and completion.
- Upload activity, expiry/recovery and safe support hand-off.
- Preview/download only after current authorization and lifecycle checks.
- Responsive accessible UX, safe errors, correlation and audit visibility.

Out of scope: application code, routes/schema/migrations, provider or scanner activation, production credential creation, deployment, customer-data processing, POS scanner deployment, support-admin delegation, Business UAT. POS-specific scanner behavior remains a future POS deployment use case; general file-security scanning is handled by F-020.

## Personas and access boundaries
| Persona | Job | Boundary |
|---|---|---|
| Customer User | Access assigned workspace; upload and retrieve permitted assets | Trusted tenant/actor/application context; no role elevation from browser claims |
| Customer Application Admin | Manage allowed application workspace settings and assets | Tenant ownership and active actor membership |
| Tenant Admin | Govern tenant modules and customer workspace configuration | Tenant scope does not grant unrestricted app-restricted asset access |
| Support Operator | Assist through separately authenticated support tooling | Separate support identity/delegation; never inherit customer-user access |
| Platform Operator | Govern global policy and service health | No routine customer-content access |

All protected operations require trusted tenant identity, actor identity, tenant ownership of the application, active actor-to-application membership, and the operation-specific permission. Authorization is server-side and fail-closed. Hidden buttons are not security controls.

## Domain and lifecycle
**Workspace context:** trusted session → tenant/actor → intersection of tenant-owned applications and actor assignments → entitled modules → application-scoped assets.

**Asset metadata:** tenant, asset ID, scope, owner application, display/original filename, media category, MIME type, extension, size, checksum, storage adapter key, upload status, scan status, lifecycle status, version, creator and timestamp. Scope distinguishes customer_shared from application_restricted; shared means tenant-bounded and policy-governed, never globally public.

**Upload session:** validate safe positive size, SHA-256, filename/MIME, correlation ID and idempotency key; reserve durable session with request fingerprint; issue grant only when provider capabilities allow. Replays reconcile using the original upload-session identity. Unknown provider state is not proof of absence; no blind duplicate create. Grant expiry and session expiry are distinct.

**Availability:** transfer completion is separate from scan clearance. Clean scan plus active lifecycle plus current authorization is required before preview/download. Pending, infected, error, quarantined, deleted or otherwise unavailable assets are never served.

## Functional requirements
| ID | Requirement | Priority |
|---|---|---|
| F019-FR-001 | Resolve trusted customer session before loading workspace data. | P0 |
| F019-FR-002 | List only applications in tenant ownership and actor assignment intersection. | P0 |
| F019-FR-003 | Show only enabled and entitled modules. | P0 |
| F019-FR-004 | Keep active application context explicit across navigation and API calls. | P0 |
| F019-FR-005 | Return only assets visible under current server-side policy. | P0 |
| F019-FR-006 | Validate upload metadata and policy before issuing a grant. | P0 |
| F019-FR-007 | Use durable upload reservation, request fingerprint and idempotency. | P0 |
| F019-FR-008 | Distinguish transfer progress, upload receipt and scan-pending state. | P0 |
| F019-FR-009 | Reconcile uncertain provider outcomes using the same upload-session identity. | P0 |
| F019-FR-010 | Enforce read/download permission before manifest aggregation and storage access. | P0 |
| F019-FR-011 | Block preview/download for pending, rejected, quarantined, deleted or ineligible assets. | P0 |
| F019-FR-012 | Provide accessible expiry, retry, denied and support guidance. | P1 |
| F019-FR-013 | Correlate upload, denial, link, lifecycle and download audit events. | P0 |
| F019-FR-014 | Provide responsive keyboard-operable workspace screens. | P1 |
| F019-FR-015 | Never expose bearer/provider credentials or raw storage references in browser storage, URLs or logs. | P0 |

## Primary journey
1. Customer starts configured identity-provider sign-in.
2. Browser receives secure same-origin session and workspace validates it.
3. System returns only assigned applications; user selects one.
4. System checks tenant ownership, actor membership and module entitlements.
5. User opens Asset Library and chooses Upload.
6. Client performs basic validation; server independently checks permission, metadata, policy and quota.
7. Server reserves durable upload session and issues a scoped provider grant only when allowed by declared provider capabilities.
8. Browser transfers file and displays progress; server confirms authoritative outcome.
9. Asset is labelled received / scan pending; no preview or download is offered.
10. F-020 scan lifecycle supplies authoritative clean/rejected/error result.
11. Clean active asset becomes eligible; every preview/download rechecks current authorization.
12. Session expiry/revocation clears protected data and prevents further access.

## Exception and recovery rules
- Invalid/expired session: stop protected data loading; request sign-in.
- No app assignment: show empty state; do not infer membership.
- Module not entitled: omit from navigation; direct request denied.
- Authorization unavailable: fail closed; never issue upload grant.
- Same idempotency key and same fingerprint: replay/reconcile same operation.
- Same key with different fingerprint: conflict; preserve original reservation.
- Provider timeout/unknown: reconcile; no blind create.
- Grant/session expiry: show accurate state and permitted recovery.
- Scan pending: unavailable for preview/download.
- Infected/error: quarantine/reject and show non-sensitive next step.
- Revoked membership: next protected operation denied; clear stale content.
- Manifest/download source disagreement: hold inconsistent exposure pending architecture resolution.

## API and repository traceability (read-only source review)
The main-branch customer workspace API contract documents GET /customer/session, /customer/workspace/modules, /customer/help-center/content, /customer/growth-hub/content, /customer/applications, /customer/settings?applicationId=<id>, application-scoped entitlement diagnostics, and OIDC sign-in start / same-origin session behavior for /customer-portal-preview. The contract explicitly says it is not proof of a deployed or production-ready login.

Source observations:
- customer-asset-upload-service.ts: durable upload reservation, request fingerprint, checksum/size/metadata/idempotency validation, capability-aware create/lookup/renew behavior.
- postgres-customer-asset-repository.ts: tenant-scoped metadata, repository readiness checks and separation of binary transfer/provider grants from metadata storage.
- customer-asset-upload-authorization.ts: current durable tenant/application role assignments; browser/OIDC role labels are not authority.
- Existing customer/admin workspace HTML: responsive shell, navigation, panels, forms, status pills and keyboard focus treatment; design baseline only.

These are source-presence observations, not test execution, applied migrations, live database state, browser validation or deployment proof.

## Critical open architecture issue
The 16-Dec EOD tracker records an unresolved F-012/F-019/F-020 issue: asset manifest reads legacy JSON configuration while download can use PostgreSQL in durable mode. Visibility and metadata-source parity is not established. An approved architecture decision and regression evidence for manifest/download parity and tenant isolation are required. Do not claim the paths are equivalent.

The same tracker records 16-Dec Issue #459 local source review and 125/125 targeted tests plus build PASS on an uncommitted branch. This is not merged/mainline/deployed evidence and does not change the 30% baseline.

## Proposed validation catalogue — NOT EXECUTED
| ID | Scenario | Expected result |
|---|---|---|
| T01 | Missing/expired session | Deny; sign-in required |
| T02 | Valid session, no app assignment | Empty state; no data disclosure |
| T03 | Tenant-owned app, actor not assigned | Exclude and deny direct access |
| T04 | Cross-tenant application ID | Deny without revealing existence |
| T05 | Module not entitled | Omit and deny direct request |
| T06 | Elevated OIDC role claim | Claim grants no authority |
| T07 | Upload permission absent | Deny before provider grant |
| T08 | Authorization store unavailable | Fail closed |
| T09 | Invalid/unsafe file size | Reject |
| T10 | Malformed SHA-256 | Reject before reservation |
| T11 | Invalid filename/MIME | Safe field error |
| T12 | Valid upload | Durable reservation precedes grant |
| T13 | Same key and fingerprint | Same operation replayed/reconciled |
| T14 | Same key, changed fingerprint | Conflict; original unchanged |
| T15 | Provider lookup unknown | No duplicate create |
| T16 | Provider object found | Exact reference used only with renewal capability |
| T17 | Provider authoritative not-found | Retry only with idempotent-create capability |
| T18 | Grant expires | Accurate expiry/recovery state |
| T19 | Transfer complete, scan pending | No preview/download |
| T20 | Clean scan and active lifecycle | Eligible subject to current authorization |
| T21 | Infected/error scan | Quarantine/reject; no access |
| T22 | Asset deleted/quarantined after page load | Subsequent access denied |
| T23 | Read permission absent | Manifest excludes/denies before pagination |
| T24 | Download permission absent | Deny before repository/storage access |
| T25 | Actor permission revoked mid-session | Next protected action denied |
| T26 | Legacy manifest vs durable download mismatch | Hold exposure; surface discrepancy |
| T27 | Duplicate/late scan result | Idempotent/fenced transition |
| T28 | Switch assigned applications | Context and asset list stay scoped |
| T29 | Mobile and keyboard-only use | Reflow and operability maintained |
| T30 | Upload/download audit correlation | Attributable event; no secrets/file contents logged |

None of these cases is represented as executed by this documentation package.

## Acceptance criteria
- Trusted session, tenant and application scope are explicit.
- Tenant ownership and actor membership are independently enforced.
- Entitlements and permissions govern modules and asset visibility.
- Upload uses durable reservation, fingerprinted idempotency and capability-aware reconciliation.
- Upload receipt is visibly distinct from scan clearance.
- Preview/download requires eligible lifecycle and current authorization.
- Revocation, expiry, provider uncertainty and source inconsistency fail safely.
- Audit correlation excludes secrets and file contents.
- UX covers loading, empty, error, denied, pending, available and recovery states across desktop/tablet/mobile.
- Manifest/download source parity has approved resolution and evidence.
- Implementation, test, deployment and business acceptance evidence remain separately recorded.

## Dependencies / decisions
| Area | Dependency or decision | Status |
|---|---|---|
| Identity | Approved OIDC/session provider and revocation semantics | Contract exists; production config not evidenced |
| Assignment | Durable tenant/app and actor/app assignment | Source/migrations exist; live state not verified here |
| Authorization | Canonical read/upload/download permission paths | Source contract exists; route parity requires review |
| Storage | Approved provider adapter/capabilities/secret broker | Not activated or evidenced |
| Scanning | F-020 runtime and deployment-owned composition | Separate functionality; no deployment claim |
| Manifest parity | One authoritative source per mode | OPEN — architecture review required |
| Acceptance | Entry gates and explicit business authority | HOLD — NOT AUTHORIZED |

## Status
Historical implementation baseline 30%, unchanged. Documentation draft; UX/UI design package included; high-fidelity implementation/browser validation pending. 30 proposed scenarios, not executed. Database state not checked. No deployment/provider activation. Business UAT **HOLD — NOT AUTHORIZED**.

## Sources
- eper/docs/help-center/customer-workspace-api-contract.md
- eper/packages/assets/customer-asset-upload-service.ts
- eper/packages/assets/customer-asset-upload-authorization.ts
- eper/packages/assets/postgres-customer-asset-repository.ts
- eper/product-baselines/EPER_Customer_Admin_Workspace_Wireframe_v34_Campaign_Scheduler_Agents_Ticketing_2026-10-27.html
- EPER_Status_2026-12-16_EOD_Issue459.xlsx
- EPER_Role_Based_Functionality_Flowcharts_2026-11-10.md

No application code, database schema, migration, deployment, provider activation, external transfer or UAT was changed or performed.
