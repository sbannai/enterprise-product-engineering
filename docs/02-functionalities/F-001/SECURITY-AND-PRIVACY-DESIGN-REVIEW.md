# F-001 — Security and Privacy Design Review

**Review date:** 20-Dec-2026  
**Criterion:** L3-08 — Security and privacy  
**Review type:** Source-mapped cross-artifact design review  
**Disposition:** READY FOR REVIEW — INDEPENDENT SECURITY / PRIVACY / DATA / ARCHITECTURE REVIEW REQUIRED  
**Authority boundary:** No threat severity, privacy classification, residual risk, security exception, compliance status or release acceptance is approved by this review.

## 1. Sources inspected

- `SECURITY-THREAT-MODEL-SECURE-SDLC.md`
- `SECURITY-PRIVACY-DATA-PROTECTION.md`
- `WORKFLOW-ORCHESTRATION-SECURITY-THREAT-MODEL-ABUSE-CASES-AND-ASSURANCE.md`
- `IDENTITY-AUTHENTICATION-AUTHORIZATION-TENANT-ISOLATION.md`
- `DATA-PRIVACY-CLASSIFICATION-RETENTION-AND-ERASURE.md`
- `SECURITY-THREAT-CONTROLS.csv`
- `IDENTITY-AUTHORIZATION-TENANT-ISOLATION-CONTROLS.csv`
- `DATA-PRIVACY-RETENTION-ERASURE-CONTROLS.csv`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`

## 2. Executive assessment

The F-001 package documents credible security building blocks: browser OIDC state/nonce and PKCE flow, opaque hashed sessions, secure host cookies, session-bound CSRF, server-side actor and tenant/application assignment resolution, scoped authorization, PostgreSQL RLS patterns, restricted workflow worker roles, append-only audit evidence, event/outbox controls, and selected negative-test sources.

The package also contains substantial threat and abuse-case coverage, secure-development guidance, privacy lifecycle design, retention/erasure proposals and security acceptance scenarios.

However, the security and privacy design is not implementation-ready across the complete F-001 surface. The primary gaps are route/resource coverage, complete identity and privilege boundaries, live database-role/RLS assurance, key and secret custody, data inventory/classification and lawful-purpose approval, privacy rights/retention execution, platform-wide abuse and supply-chain controls, incident response, independent review and owner risk decisions. Source presence is not deployed enforcement or passed assurance.

## 3. Trust boundaries and security principals

The reviewed threat model identifies these boundaries:
1. Browser/client to API edge.
2. OIDC identity/session to trusted EPER actor.
3. Actor and tenant/application assignment to role/permission/resource authorization.
4. API/service to PostgreSQL and RLS context.
5. API/worker to provider, payment, storage and webhook endpoints.
6. Capability/workflow outbox to independent worker and downstream consumer.
7. GitHub Actions, dependencies and runner to build artifact.
8. Reviewed artifact to release/deployment configuration.
9. Operator/admin/support interface to privileged configuration, export, replay and recovery.
10. Audit writer/database to independent checkpoint, archive, restore and evidence consumer.
11. Privacy requestor to identity verification, data search/export/rectification/restriction/erasure and legal-hold decision.

Identity, authorization, service identity, tenant scope, application scope, resource scope and approval authority are distinct gates. A browser login or valid token is not permission to access a resource. OIDC claims do not themselves grant EPER roles. Worker identity is not a human actor. Correlation/event metadata does not grant authority.

The current design still requires a complete route/job/webhook/resource matrix linking each operation to its authenticator, principal resolver, assignment checks, permission, resource scope, database role, RLS boundary, audit behavior and negative test.

## 4. Source-observed controls and their limits

| Control area | Source-observed design/control | Evidence still required |
|---|---|---|
| OIDC browser flow | Browser-bound state, nonce, PKCE, issuer/subject binding and single-use login transaction | Exact-head E2E, real IdP configuration, key custody/rotation and production proxy/TLS review |
| Session handling | Opaque random token, SHA-256 persisted hash, secure HttpOnly host cookie, expiry/revocation design | Live configuration, expiry policy approval, revocation propagation and redaction proof |
| CSRF/origin | Session-bound HMAC double-submit, exact trusted Origin and duplicate-cookie rejection | Full unsafe-route coverage, reverse-proxy origin review and browser negative tests |
| Authorization | Server-side identity and assignment resolution, scoped roles, default-deny design, host-owned approval callback | Complete operation/resource matrix, actor-to-workflow execution-role binding and revocation race evidence |
| Tenant/application isolation | Tenant predicates, transaction-local RLS context, RLS/FORCE RLS in selected schemas and restricted workflow worker role | All DB families/tables/runtime logins, ownership/BYPASSRLS/grants, unset context, pooled connection and cross-scope tests |
| Worker privilege | Restricted NOLOGIN worker group and narrow delivery-state grants described | Deployed LOGIN membership and actual effective grants under runtime identities |
| Audit integrity | Append-only/hash-chain source, audit/outbox transaction patterns | Independent checkpoints, off-host retention, coverage reconciliation and restore verification |
| Secrets and cryptography | Secret-channel requirements and encrypted PKCE verifier ciphertext described | Actual secret provider, algorithm/key custody, rotation/revocation, TLS/DB/backup encryption and log/artifact scanning |
| API abuse and SSRF | Selected input validation and provider boundary designs | Platform-wide rate/body/time limits, quotas, egress allowlist, DNS/IP/redirect rules and abuse tests |
| Webhooks | Provider webhook processing explicitly deferred in reviewed contract | Signed timestamped intake, replay window, durable inbox, tenant binding and negative tests |
| CI/supply chain | Lockfile, npm ci, selected read-only workflow permissions and artifact checksum source | All workflow permission review, full-SHA action pinning, secret scanning, SAST, dependency/IaC/container scans, SBOM and signed provenance |
| Release integrity | Commit-tag/checksum and deployment security design | Digest-bound signed promotion, environment approvals and deployed artifact/config attestation |
| Incident response | Threat and recovery response principles documented | Named responders, notification/legal workflow, credential compromise exercise and tested runbooks |

Every row is a design/source observation, not certification. The threat-control matrix records SEC-001–SEC-030 as OPEN, including source-present and partial controls awaiting their required evidence.

## 5. Tenant and application scope — unresolved architecture boundary

The reviewed capability persistence model is tenant-scoped. Workflow outbox and customer browser assignment models are tenant-plus-application scoped. This is an explicit architectural difference, not a defect to silently normalize.

The design authority must decide whether capability records are intentionally shared across applications within one tenant or require application-level partitioning. Any schema or RLS change is blocked until scope, ownership, migration impact, reporting and compatibility are approved. No schema change is proposed by this review.

For every data store, verify RLS enabled/FORCE status, table owner and role attributes, membership inheritance, security-definer functions, grants, sequences, views, backup/export paths, worker identities and connection-pool context. A migration file showing RLS is not proof of effective runtime isolation.

## 6. Data classification, privacy and lifecycle

The privacy package explicitly labels its classification baseline as proposed pending approval. It must not be treated as a finalized policy. The reviewed design correctly avoids inventing retention periods, lawful bases, legal-hold authority or deletion exceptions.

Outstanding privacy requirements include:
- Approved data inventory and data-flow map across databases, object stores, IdP, providers, payments, analytics, logs, exports and backups.
- Purpose/lawful-basis, notice, consent applicability and processor/subprocessor mapping for each processing activity.
- Category- and jurisdiction-specific classification and retention schedule, legal hold and disposition authority.
- Verified data-subject request intake, identity verification, scoped search, access/export, rectification, restriction, objection and erasure workflows.
- Deletion propagation to object storage, processors, replicas, caches, analytics, exports and backup restore/replay.
- Audit minimization and documented non-erasure exceptions.
- Evidence of deletion, partial fulfillment, exceptions and independent review without exposing other tenants' data.

The privacy acceptance catalogue lists PRIV-G01–PRIV-G14; inventory, lawful purpose, retention, rights workflow, portability, rectification/restriction, external deletion, backup replay, processor mapping and owner/legal approval remain not evidenced or partial.

## 7. Risk and vulnerability governance

P0/P1 labels in the threat/control catalogues are engineering prioritization only. They are not CVSS scores, approved severity thresholds, risk acceptance or remediation SLAs.

D-012 remains PENDING. Security owner must approve:
- Risk assessment method and scoring dimensions.
- Severity/likelihood/impact thresholds and treatment deadlines.
- Risk owner, escalation and residual-risk acceptance authority.
- Exception expiry, compensating controls, review cadence and re-open criteria.
- Vulnerability intake, exploitability assessment, remediation, verification and disclosure policy.

No residual risk is accepted in this review. Repository inspection did not establish GitHub organization-level security settings, secret scanning, Dependabot alerts, branch rulesets or environment approvals. Absence from the reviewed workflow files must not be generalized into a claim that organization settings are disabled.

## 8. Cross-artifact design consistency

The security and privacy documents align on several essential principles:
- Trusted server-side identity and scope, not caller-supplied tenant/actor fields.
- Separate tenant and application boundaries where each data family requires them.
- Deny by default when identity, assignment, approval or policy is missing.
- Re-check authorization at delayed execution and provider side-effect boundaries.
- Separate human, service, worker and platform-administrator principals.
- Distinguish audit evidence from diagnostic telemetry and event publication.
- Minimize/redact sensitive data in events, logs, dashboards and exports.
- Reconcile uncertain external outcomes before retry or compensation.
- Preserve evidence and block downstream use when integrity is in doubt.

Open cross-artifact seams:
1. F-001 route/API inventory is not yet reconciled to every resource, database role, UI journey and negative test.
2. Workflow execution authorization still needs durable actor-to-workflow-role resolution and explicit separation from capability entitlement.
3. Capability tenant-only scope versus workflow tenant+application scope requires D-009-style architecture disposition and explicit security review.
4. Event payload allowlists, consumer identity, redaction and retention are incomplete.
5. Provider webhook intake, SSRF/egress and production receiver idempotency remain deferred or unproven.
6. Key custody, encryption configuration, secret rotation and break-glass processes lack operational evidence.
7. Privacy rights and erasure designs need approved policy and end-to-end processor/backup handling.
8. Security UX needs reviewed unauthorized, revoked, expired, masked, export, incident and recovery states across responsive layouts.

## 9. Required security and privacy acceptance evidence

The following are design/verification requirements, not executed tests:
- Route-by-route positive and negative authn/authz and object-level authorization matrix.
- Cross-tenant and cross-application read/write/update/delete/export/download tests.
- Effective RLS/grant/owner/BYPASSRLS checks using deployed-equivalent least-privilege identities, including missing/empty context and pool reuse.
- OIDC state/nonce/PKCE, session fixation/replay/expiry/revocation, CSRF and origin browser tests.
- Worker and provider authorization revocation race, event tampering, replay, webhook signature and duplicate delivery tests.
- Secret canary tests across source, logs, CI output, artifacts, events and client bundles.
- Key custody, rotation, revocation and encrypted backup/restore verification.
- Rate/size/time/abuse limits, SSRF DNS/IP/redirect and egress tests.
- SAST, dependency, secret, IaC and container scans; SBOM and signed provenance tied to exact commit/artifact digest.
- Privacy request identity verification, cross-tenant isolation, partial fulfillment, legal hold, concurrent request, provider failure and backup-restore replay tests.
- Independent threat-model, privacy/legal and accessibility/security UX reviews with dispositions tied to exact scope and commit.

All test scenarios above remain proposed/not executed in this review.

## 10. Decisions and owner dependencies

| Decision | Register ID | Status | Closure needed |
|---|---|---|---|
| Canonical RBAC/entitlement boundary | D-006 | PENDING | Approved permission, scope, delegation and role-to-resource matrix |
| Security risk method and thresholds | D-012 | PENDING | Approved risk method, severity thresholds, remediation policy and risk acceptance authority |
| Capability data scope | D-009 | PENDING | Explicit tenant-only vs tenant+application boundary decision |
| Audit coverage/evidence custody | D-013 | PENDING | Event coverage, retention/hold, retrieval, archive and integrity authority |
| Event schema/security ownership | D-008 | PENDING | Canonical event schema, producer/consumer, classification and compatibility governance |
| Privacy classification and retention | Owner decision required | OPEN | Named data/privacy/legal authority and approved processing/retention policy |
| Exact-scope independent review | D-020 | PENDING | Reviewer identities, findings, dispositions and Design Authority decision |

## 11. Review disposition and non-actions

L3-08 remains **READY FOR REVIEW**. The repository contains substantial threat, identity, isolation and privacy design content, but threat-to-requirement/control/UI/API/data/operations traceability and independent security/privacy review are not complete. D-012 and related identity/data/audit decisions remain pending. No risk is accepted and no security or privacy certification is claimed.

Documentation-only review. No personal data, credentials, secrets, identity-provider account, live database or cloud account was accessed. No test, scan, penetration test, CI run, secret rotation, permission change, database operation, migration, deployment or cloud provisioning was performed. No AWS resources were provisioned. Business UAT remains **HOLD — NOT AUTHORIZED**.
