# F-001 — Security Threat Model, Vulnerability Management and Secure SDLC

**Assessment date:** 18-Dec-2026  
**Source baseline:** EPER `main` branch, read-only source review  
**Assessment status:** Architecture controls and security-focused tests are present; enterprise threat register, vulnerability-management evidence and release security certification remain incomplete  
**Authority:** Documentation only. No credentials, security settings, code, CI, infrastructure, database or deployment were changed.

## 1. Executive assessment

EPER contains meaningful security foundations:
- Provider-neutral OIDC browser authentication, opaque server-side sessions, secure host cookies and session-bound CSRF protection.
- Exact trusted-origin checks and rejection of ambiguous duplicate security cookies.
- Tenant/application-scoped identity assignments, role authorization and database RLS patterns.
- Dedicated restricted worker identities with startup verification of role attributes and RLS boundaries.
- Immutable audit/outbox records, controlled admin actions and replay audit.
- Focused negative tests for CSRF, tenant isolation, policy injection, route security, authorization and worker boundaries.
- CI lanes that build, typecheck, provision ephemeral PostgreSQL and execute selected security and integration tests.
- AWS Terraform security review covering ingress restrictions, explicit egress, private task IPs, immutable ECR tags and task execution roles.

These source-level controls do not establish a complete security programme. This review did not find a checked-in enterprise threat register, a complete asset/data-flow inventory, CodeQL workflow, Dependabot configuration or an explicit dependency vulnerability scan step in the reviewed repository tree/workflows. That is a bounded repository observation, not proof that GitHub organization-level security features are disabled. CI configuration is not CI execution evidence. No current vulnerability scan, SBOM, penetration test, production configuration audit or independent security assessment was performed.

## 2. Scope, method and limitations

Reviewed source areas include:
- `.github/workflows/ci.yml`, `eper-integrated-validation.yml`, `eper-release-candidate.yml` and `eper-local-developer-setup.yml`.
- `eper/apps/api/server.ts` and customer browser security primitives.
- Tenant-isolation, authorization-policy-injection, hosted-UAT route-security and customer-browser security test sources.
- Workflow outbox worker database-role verifier.
- AWS infrastructure security review and hosted UAT security change proposal.
- EPER package scripts and dependency lockfile presence.

This is a static repository review. It does not inspect GitHub organization settings, secret scanning alerts, Dependabot alerts, branch protection/rulesets, runner administration, environment approvals, actual secrets, live deployment configuration, cloud accounts or production telemetry. No source is represented as an independently audited or certified control.

## 3. System assets and security objectives

| Asset | Security objective | Primary concern |
|---|---|---|
| Customer identities and browser sessions | Confidentiality, integrity, revocability | Session theft, fixation, replay, weak lifecycle |
| Tenant/application records | Strict isolation and integrity | IDOR, confused deputy, RLS bypass |
| Workflow definitions and execution | Authorized state transitions | Privilege escalation, replay, race conditions |
| Audit evidence and event chain | Integrity, attribution, retention | Tampering, omission, sensitive payload leakage |
| Provider credentials/configuration | Confidentiality and controlled use | Secret exposure, SSRF, credential misuse |
| Customer assets and upload sessions | Confidentiality, integrity, malware containment | Cross-tenant access, unsafe files, object substitution |
| Payment/financial records | Integrity, provenance and non-repudiation | Amount/receipt authority manipulation |
| Worker and service identities | Least privilege and bounded authority | Credential reuse, lateral movement, stale authorization |
| Build artifacts and dependencies | Provenance and integrity | Supply-chain compromise, unreviewed dependency |
| Deployment configuration | Integrity and environment separation | Public exposure, unsafe feature enablement |

## 4. Trust boundaries and principal flows

1. Browser/client → public API edge: untrusted headers, body, cookies, origin and request volume.
2. API → identity/session and assignment stores: authenticated actor and tenant/application scope must be derived server-side.
3. API → PostgreSQL: parameterized operations, least-privilege service identity and RLS context.
4. API → external provider/storage/payment service: external network and credential boundary; validate destination, scope, signatures, timeouts and idempotency.
5. Database outbox → independent worker: asynchronous trust boundary; worker identity is not a human identity.
6. Worker → provider side effect: approval can be revoked and external outcome can be ambiguous.
7. GitHub Actions → build artifact: workflow code, actions, dependencies and runner are part of the trusted build chain.
8. Release artifact → deployment platform: exact commit, artifact digest, environment approvals and configuration must remain bound.
9. Operator/admin UI → privileged configuration and replay actions: strong actor binding, scoped permission, reason, audit and conflict detection.

The above is a threat-model boundary map, not proof every flow has been instrumented or tested.

## 5. Threat register

Threat IDs map to the accompanying control matrix. Severity is an initial engineering priority, not a CVSS score or confirmed vulnerability.

| Threat | Scenario / impact | Existing source control | Required treatment |
|---|---|---|---|
| THR-001 Cross-tenant access | Attacker substitutes tenant/application/resource IDs and reads or mutates another customer | Server-side identity/assignment resolution, tenant-scoped stores, RLS patterns and negative tests | Complete route-to-store authorization map; live DB RLS/privilege tests for every sensitive table |
| THR-002 Session theft/replay | Stolen browser token reused to impersonate customer | Opaque session token, hash persistence described by identity design, HttpOnly/Secure host cookie, expiry/revocation model | Verify production TLS, rotation/revocation, session binding, idle/absolute expiry and logging redaction |
| THR-003 CSRF / origin confusion | Cross-site unsafe request triggers authenticated action | Session-bound HMAC token, double-submit cookie/header, exact origin check, SameSite cookies | Exact route coverage, proxy-origin configuration review, browser E2E tests and secret rotation plan |
| THR-004 Authorization policy injection | User supplies permissive policy or impersonates another principal | Policy-injection and principal-binding negative tests | Ensure all policy sources are trusted, versioned, audited and inaccessible to customer request payloads |
| THR-005 IDOR / object-level access | Valid user accesses another actor's asset, ticket, workflow or provider connection | Tenant/application assignment and resource-specific authorization services | Enumerate every object read/write/download/export path and negative cross-tenant tests |
| THR-006 Privilege escalation | Role/permission mutation or platform/customer admin confusion | Scoped role assignments, permission catalogues and distinct platform-admin credential model | Verify role delegation ceilings, break-glass lifecycle, recertification and live grants |
| THR-007 RLS bypass | Runtime role owns table, inherits privileged role or uses BYPASSRLS | Restricted worker startup verifier checks role attributes, membership, ownership and FORCE RLS | Apply equivalent checks to every runtime login and all tables; live catalog evidence |
| THR-008 Secret exposure | Credentials leak through source, logs, artifacts, errors or client bundle | Worker design requires secret channel; UAT proposal requires secret storage outside source control | Secret scanning, centralized approved secret provider, rotation/revocation and log/artifact redaction |
| THR-009 API abuse / resource exhaustion | Excessive requests, oversized bodies, expensive queries or repeated actions | Input validation and bounded worker batches exist in parts of system | Platform-wide rate limits, body/time limits, quotas, abuse telemetry and load/DoS testing |
| THR-010 SSRF / unsafe provider destination | User-controlled provider URL or callback targets internal metadata/services | Provider contracts and synthetic validation boundaries exist | Egress allowlist, DNS/IP revalidation, redirect policy, private/link-local blocking and integration tests |
| THR-011 Webhook forgery/replay | Forged or replayed provider notification changes state | Provider webhook processing explicitly deferred in reviewed API contract | Signed webhook verification, timestamp/replay window, durable inbox dedupe and audited processing |
| THR-012 Async duplicate side effect | Worker crashes after provider accepts event, event is delivered again | At-least-once contract and event ID dedupe requirement, lease fencing | Production receiver idempotency proof and ambiguous-outcome recovery drills |
| THR-013 Audit tampering/omission | Privileged actor alters or bypasses audit evidence | Append-only triggers and hash-chain verifier source | Independent checkpoints, scheduled full verification, immutable off-host retention and coverage proof |
| THR-014 Malicious dependency | Compromised package introduces code execution or data exfiltration | Lockfile and npm ci reproducibility | Automated dependency alerts/scanning, provenance, SBOM, update policy and review |
| THR-015 CI workflow compromise | Untrusted PR/workflow gains write token or exfiltrates secrets | Release and integrated validation workflows specify contents:read | Audit all workflows/actions, pin third-party actions to full SHA, minimize job permissions, protect environments and secrets |
| THR-016 Artifact substitution | Artifact differs from reviewed commit or deployed image | RC workflow tags image with commit and emits checksum; AWS review requires image/build ID match | Signed provenance/attestation, digest-bound promotion and deploy-time verification |
| THR-017 Environment confusion | Sandbox/test flag, identity or database is accidentally used in production | Explicit UAT proposal and separate worker configuration requirements | Environment-scoped config/secrets, startup fail-closed checks, deployment drift evidence and negative tests |
| THR-018 Upload/malware abuse | Malicious or oversized file bypasses scan/authorization boundary | Upload policy, recovery and isolated scanner test suites exist | Verify production storage ACL, content validation, scan fail-closed policy, quarantine and POS-only scanner scope until rollout |
| THR-019 Financial authority tampering | Client-supplied amount/receipt authority changes financial records | Trusted invoice/transaction/receipt source interfaces and tests | Map every payment path; verify trusted source binding, reconciliation and audit evidence |
| THR-020 Public UAT execution exposure | Long-lived bearer token on public endpoint enables unauthorized execution | Hosted security proposal says do not enable public route; B01 remains blocked | Keep route disabled until approved protected path, rate limits, scoped identity, audit and session authorization |

## 6. Existing secure-development controls observed

### Identity and browser security
Source implements host-prefixed session/CSRF cookie names, HttpOnly/Secure/SameSite attributes, duplicate security-cookie rejection, session-bound HMAC CSRF token, timing-safe comparisons and exact trusted-origin validation. Focused test source covers cookie attributes, token binding, duplicate cookies, cross-origin rejection and unsafe-method checks.

The security primitives do not prove all browser routes use them correctly. Route coverage and deployed cookie/secret settings remain separate evidence requirements.

### Tenant isolation and authorization
Source tests include tenant-scoped identifiers, delimiter collision regression, cross-tenant lookup denial, policy injection rejection and same-tenant principal impersonation rejection. Identity design describes explicit issuer+subject actor binding and active tenant/application assignment checks.

In-memory regression tests do not substitute for live PostgreSQL RLS, runtime grant and complete route coverage verification.

### Worker identity
Workflow outbox worker startup verifier inspects login identity, superuser/create-role/create-database/replication/BYPASSRLS flags, table RLS/FORCE RLS, owner relationships, membership and narrowly scoped grants. This is a useful fail-closed pattern. It is not evidence a production login has been provisioned or that every EPER worker uses an equivalent verifier.

### CI and release
Reviewed CI workflow performs npm ci, typecheck/build, focused security regressions, ephemeral PostgreSQL migration replay, RLS/privilege checks and selected multi-worker integration tests. Integrated validation includes full test-suite execution with PostgreSQL. Release-candidate workflow builds a container without pushing or deploying, smoke-tests health/build identity and packages a checksum.

No workflow run was executed or inspected in this increment. Workflow definitions are not proof of green runs.

## 7. Secure SDLC controls required

### Design
- Maintain threat model for every capability and external integration.
- Identify assets, trust boundaries, data classification, abuse cases and security assumptions.
- Require security review for new public endpoints, tenant boundaries, secrets, provider integrations, file handling, financial authority and privileged operations.
- Record threat owner, severity, mitigation, residual risk and accepted-by authority.

### Implementation
- Enforce server-side authorization at every resource boundary; never trust tenant, actor, role or permission claims from request payloads.
- Validate schemas, size, type, path, URL, origin and state transitions.
- Use parameterized SQL, safe output encoding and contextual error redaction.
- Keep secrets out of source, client bundles, test fixtures, logs and artifacts.
- Use least-privilege database and cloud identities; fail closed on missing identity/configuration.
- Require idempotency and replay protection for state-changing integrations.

### Verification
- Unit and negative tests for validation, authentication, authorization, tenant isolation and state transitions.
- Live PostgreSQL tests for RLS, grants, owner/BYPASSRLS, sequence/function privileges and cross-tenant behavior.
- Browser E2E for OIDC, cookies, CSRF, logout, revocation and session expiry.
- SAST, dependency vulnerability scanning, secret scanning, IaC scanning and container scanning.
- DAST/API fuzzing and targeted penetration tests for exposed boundaries.
- Supply-chain provenance, lockfile integrity, SBOM and artifact digest verification.
- No control marked PASS without exact commit, run ID, job, report and retained evidence.

### Release and response
- Block release on unresolved critical/high security findings unless an authorized risk owner signs a time-bounded exception.
- Require exact commit and immutable artifact digest linkage.
- Require environment-specific approval, deployment preflight and rollback plan.
- Monitor authentication failures, authorization denials, rate-limit events, suspicious tenant access, secrets access, audit integrity, worker failures and provider anomalies.
- Maintain incident response, breach triage, credential revocation, evidence preservation and customer notification procedures.

## 8. Vulnerability severity and remediation policy proposal

Proposed policy pending security-owner approval:
- Critical: active exploitation, remote code execution, authentication bypass, cross-tenant data exposure or broad secret compromise. Block release; immediate containment and incident process.
- High: privilege escalation, sensitive data exposure, exploitable injection, material authorization bypass. Block release absent explicit time-bounded risk acceptance.
- Medium: constrained exploit requiring additional conditions or limited impact. Prioritized remediation with documented owner and due date.
- Low: defense-in-depth or low-impact weaknesses. Track and remediate in planned maintenance.
- Informational: hardening observations; track when risk reduction is meaningful.

Do not treat these proposed classifications as an approved SLA. Security owner must define CVSS/environmental adjustment, exploitability assessment, due dates, exception authority and re-open criteria. Vulnerability age and overdue exceptions must be reported.

## 9. Secure CI/CD and supply-chain baseline

Required checks to implement or verify in the repository/org:
1. Least-privilege GitHub Actions token permissions at workflow and job level.
2. Pin third-party actions to full immutable commit SHAs; review action updates.
3. Avoid privileged `pull_request_target` execution with untrusted checkout/code.
4. No production secrets in PR/fork jobs; use protected environments for deployment secrets.
5. Secret scanning and push protection at repository/organization level.
6. Dependency alerts and automated update workflow; scheduled vulnerability scans.
7. SAST/code scanning and IaC/container scanning with explicit failure thresholds.
8. Generate SBOM and artifact provenance; retain reports alongside release evidence.
9. Build once, promote same digest; verify signature/provenance before deployment.
10. Protect main branch with required reviews/checks, CODEOWNERS for sensitive paths and stale approval dismissal.
11. Separate CI validation, release candidate creation, artifact publishing and deployment permissions.
12. Keep UAT/production actions manually authorized and auditable.

Repository tree review did not identify checked-in CodeQL or Dependabot configuration files or explicit `npm audit`/dependency scanning steps in the inspected workflows. Confirm repository settings and add missing automation only after policy/ownership approval.

## 10. Security acceptance gates

| Gate | Acceptance evidence | Current status |
|---|---|---|
| SEC-01 | Approved asset inventory and data classification | Partial source understanding; formal inventory not evidenced |
| SEC-02 | Threat model and abuse cases per capability | This F-001 draft added; domain coverage still open |
| SEC-03 | Complete route/resource authorization map | Not evidenced |
| SEC-04 | Browser session/CSRF OIDC E2E on exact build | Test source exists; not run here |
| SEC-05 | Live RLS/grant/owner/BYPASSRLS verification across DB families | Partial CI source; complete live proof not reviewed |
| SEC-06 | Secret scanning and verified secret-provider/rotation | Not evidenced in repository review |
| SEC-07 | SAST and dependency vulnerability scanning | Not evidenced in reviewed workflow files |
| SEC-08 | SBOM and signed build provenance | Not evidenced |
| SEC-09 | IaC/container scan and account-backed deployment review | Source review exists; target-account validation pending |
| SEC-10 | API rate limit, body/time limits and abuse tests | Not established platform-wide |
| SEC-11 | SSRF and webhook signature/replay controls | Open/deferred |
| SEC-12 | Penetration test and remediation closure | Not evidenced |
| SEC-13 | Incident response and credential compromise exercise | Not evidenced |
| SEC-14 | Main protection, CODEOWNERS and protected environment review | GitHub settings not inspected |
| SEC-15 | Exact-head CI security evidence and signed artifact | Not run/verified in this increment |
| SEC-16 | Formal security owner risk acceptance and release gate | Not evidenced |

## 11. Priority remediation backlog

1. **P0 — Security ownership and asset/data-flow register:** name accountable security owner, classify data and establish risk acceptance authority.
2. **P0 — Route-to-resource authorization inventory:** cover API, download, export, admin, worker and webhook boundaries.
3. **P0 — Tenant/RLS runtime certification:** inspect all runtime roles, memberships, owners, policies, FORCE RLS and function/sequence grants.
4. **P0 — Secret and CI trust boundary:** verify org/repo secret scanning, protected environments, workflow permissions, action pinning and no PR secret exposure.
5. **P0 — Public UAT boundary:** keep execution disabled; do not expose long-lived bearer route.
6. **P1 — Automated SAST/dependency/IaC/container scanning:** add explicit CI gates and retained reports.
7. **P1 — SBOM and provenance:** generate immutable release evidence and promote by digest.
8. **P1 — API abuse and SSRF hardening:** rate limits, payload limits, egress controls, URL validation and fuzz tests.
9. **P1 — Security E2E and penetration testing:** execute identity, tenant isolation, worker, upload, provider and payment attack scenarios.
10. **P1 — Incident response and recovery exercise:** credential compromise, audit breach, provider key rotation and evidence preservation.

## 12. Explicit non-actions and release position

This increment is documentation-only. No tests, CI runs, dependency scans, secret scans, SAST/DAST, penetration tests, GitHub settings changes, credential rotations, code changes, DB operations, infrastructure plans/applies, deployments or UAT were executed. No AWS resources were provisioned. Security controls remain source-level or proposed as indicated; F-001 security acceptance and Business UAT are not authorized by this document.
