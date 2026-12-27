# F-001 — Security, Privacy and Data Protection Design

**Status:** Source-mapped security control inventory and target design. This is not a security certification or penetration-test report.  
**Evidence baseline:** Mainline source and migrations inspected on 18-Dec-2026.  
**Scope:** Documentation-only. No credentials, database, runtime, identity provider or deployment were accessed or changed.

## 1. Executive summary

EPER has meaningful security controls in source: timing-safe bearer comparisons, browser OIDC state binding, opaque hashed sessions, secure cookie attributes, session-bound CSRF protection, per-request tenant/application assignment checks, PostgreSQL row-level security (RLS), tenant-scoped transactions, append-only audit ledgers and a fail-closed approval-authorizer contract.

These controls do not establish that every API route uses the same identity boundary, that all services are deployed with least-privilege roles, or that the entire system has passed security validation. The reviewed capability persistence model is tenant-scoped, while workflow and customer browser access also bind application scope. Security coverage and data classification must be mapped per route, service and entity.

## 2. Trust boundaries

| Boundary | Trust source / enforcement | Source status |
|---|---|---|
| External browser to API | OIDC browser flow, browser-bound state cookie, session cookie, exact origin + CSRF token on unsafe methods | Implemented in customer browser security modules |
| OIDC identity to EPER actor | Issuer/subject binding maps to tenant/actor; OIDC claims do not supply EPER roles | Implemented in identity/session flow |
| Actor to application | Active tenant application assignment intersected with actor application assignment on every protected request | Implemented for customer browser identity resolver |
| Service/API bearer route | Server-side credential-to-identity mapping and timing-safe bearer comparison | Implemented in selected routes; route-by-route inventory still required |
| API to persistence | Parameterized SQL, tenant predicates, transaction-local RLS context and database RLS | Implemented in reviewed capability/workflow stores |
| Worker to outbox | Restricted worker database role, assignment discovery, tenant/application context, scoped claims and lease fencing | Implemented in workflow outbox design |
| Host to approval policy | Host-owned authorization callback; missing/denied policy fails closed | Contract implemented; host policy must be supplied |
| Event to consumer | Event identity, version and scope; consumer must validate and deduplicate | Target integration requirement; all consumers not verified |

## 3. Authentication and session controls observed

### Browser OIDC

- OIDC authorization state is bound to the initiating browser using a short-lived `__Host-eper_oidc_state` cookie (300 seconds) and constant-time equality.
- Return destinations are normalized to same-origin absolute paths; ambiguous encodings, protocol-relative paths, backslashes and control characters are rejected.
- Customer session cookie is `__Host-eper_session`, HttpOnly, Secure, SameSite=Lax, Path=/ and max age is bounded to 1–86400 seconds.
- CSRF cookie is Secure, SameSite=Strict, Path=/; unsafe browser methods require exact trusted Origin plus a session-bound HMAC token matching both cookie and request header.
- CSRF secret must be at least 32 UTF-8 bytes.
- Duplicate security cookies are treated as ambiguous and rejected.
- Browser session tokens are 32 random bytes encoded base64url; the database persists only SHA-256 session-token hashes.
- OIDC login transaction persists hashes of state and nonce, and a PKCE verifier ciphertext. The encryption/decryption key lifecycle is not established by this source inspection.

### Session and assignment resolution

- OIDC issuer/subject binding resolves to a trusted tenant and actor.
- Browser identity resolver checks active tenant-application assignment and actor-application assignment on each protected request.
- Revoked subject bindings revoke associated sessions.
- Session/assignment lookup failures deny access; no bearer-map fallback is allowed in this resolver.
- OIDC claims do not grant EPER roles.

### Bearer credentials

Selected API routes compare bearer values with timing-safe comparison and require configured secrets of at least 32 characters. This is not proof that every route is bearer-protected correctly. The local/UAT requirements execution endpoints have their own explicit feature flags and configuration gates, documented in the API contract catalogue.

**Required follow-up:** create a route-by-route authentication matrix, identify public/unauthenticated endpoints, and verify production secret injection/rotation and emergency revocation procedures.

## 4. Authorization model and fail-closed requirements

Observed controls:
- Tenant and actor identity is resolved from trusted server-side session/bearer mappings.
- Active application membership is re-evaluated per request for customer browser identity.
- Workflow role definitions and assignments are tenant/application scoped.
- Capability entitlement enforcement is separately configured for the controlled UAT execution path.
- Action approval authorization is a host-owned callback. Missing or denied policy is not permission to proceed.
- The approval contract deliberately does not invent canonical approver roles, thresholds, dual-control rules, delegation or validity periods.

Target requirements:
1. Authenticate before resolving resource details.
2. Authorize each operation against tenant, application, actor, role/permission, resource and action.
3. Deny by default when identity, assignment, entitlement, approval policy or authorization service is unavailable.
4. Re-check revocation and critical entitlements at execution time, not only at UI render time.
5. Enforce separation of duties and dual control only through approved host policy; do not infer it from role names.
6. Return non-enumerating errors where disclosure of resource existence would leak cross-tenant information.
7. Record security-relevant allow, deny and failure outcomes with request/correlation references.
8. Keep platform administration, tenant administration, application administration and end-user privileges distinct.

## 5. Tenant and application isolation

### Implemented database controls

Capability persistence migration enables RLS on authoritative_records, authorization_policies, audit_evidence, workflow_exceptions, governed_reports and transactional_outbox. The policy compares row tenant_id with transaction-local `eper.tenant_id`. The transaction helper sets this value inside BEGIN and store queries also include explicit tenant predicates.

Customer identity tables enable and FORCE RLS. Identity service access is explicitly gated; login transaction rows are service-only. Workflow outbox event and delivery tables enable and FORCE RLS against both `eper.tenant_id` and `eper.application_id`.

Workflow outbox worker access is a restricted NOLOGIN, NOSUPERUSER, NOCREATEDB, NOCREATEROLE, NOINHERIT, NOREPLICATION, NOBYPASSRLS role. It receives narrow assignment columns, SELECT on event/delivery tables and UPDATE only on delivery-state columns.

### Known scope distinction

Capability tables inspected here are tenant-scoped, not application-scoped. Workflow outbox and browser application assignment models are tenant + application scoped. This is a known architectural boundary, not evidence of a missing filter to silently patch. The design authority must decide whether capability data is intentionally shared across applications within a tenant or needs application-level partitioning before any schema migration is proposed.

### Required verification

- Confirm application DB roles are not table owners or RLS bypass roles.
- Verify RLS behavior under actual application/worker credentials, including unset/empty context.
- Test cross-tenant and cross-application reads, writes, updates, deletes, exports and background jobs.
- Verify connection-pool context is transaction-local and cannot leak between pooled requests.
- Confirm all SQL paths include explicit scope predicates even where RLS applies.
- Verify backup, restore, analytics and support tooling preserve scope.

## 6. Data classification and handling

The following is a **proposed classification baseline**, pending data-owner and privacy approval.

| Class | Examples | Required handling |
|---|---|---|
| Restricted secrets | Passwords, bearer tokens, API keys, OAuth refresh/access tokens, PKCE verifier plaintext, signing/encryption keys | Never log or publish; secret manager; least privilege; rotation; short exposure window |
| Restricted personal/security data | OIDC subject, actor identity, session metadata, security events, approval identities | Purpose-limited access; minimize payloads; retention and access review; redact exports |
| Confidential business data | Authoritative record JSON, policy details, exception messages, report values, workflow payloads | Tenant scope; application scope where applicable; field-level authorization; export controls |
| Internal operational metadata | Event IDs, correlation IDs, versions, delivery status, service version | Access-controlled; avoid embedding credentials or personal data; bounded retention |
| Public/approved reference data | Published catalogues explicitly approved for public exposure | Explicit owner approval and publication review |

### Data minimization and redaction

The cross-cutting audit event store redacts object keys matching password/passwd/token/secret/authorization/cookie/API-key/client-secret/card/CVV/bank-account patterns; it limits recursion depth, array length, object entry count and string size. This is a useful control but not a substitute for payload allowlists or classification: sensitive values under innocuous key names can still pass through.

The reviewed generic outbox enqueue validates an object payload but does not show equivalent recursive sensitive-key redaction. Workflow outbox payloads are also JSON objects; payload minimization and field allowlists must be enforced by producer/contract validation.

**Required target:** define approved payload schemas and allowlists, classify free-text fields, prevent credentials and payment/financial secrets from entering events/audit metadata, and sanitize exception messages and downstream error details before persistence or display.

## 7. Encryption and key management

Source evidence:
- Browser CSRF tokens use HMAC-SHA256 with a minimum 32-byte secret.
- Session tokens are opaque random values; only their SHA-256 hashes are stored.
- OIDC state/nonce are stored as hashes.
- A PKCE verifier is stored as ciphertext, but the inspected store does not establish the encryption algorithm, KMS/secret manager, key rotation, envelope encryption, access policy or backup protection.
- TLS is assumed by Secure cookie settings for non-local origins; this review did not inspect deployment ingress/TLS configuration.
- PostgreSQL at-rest encryption, backup encryption and key custody are not evidenced by these source files.

Target requirements:
1. TLS 1.2+ (prefer TLS 1.3) for all external and service-to-service connections.
2. Managed key storage with access logging, rotation, separation of duties and recovery procedures.
3. Encrypt sensitive database fields only where threat model and key access justify field-level encryption; otherwise rely on approved managed storage encryption and access controls.
4. Encrypt backups and exported files; restrict restore privileges.
5. Never store raw session tokens, bearer credentials or OAuth secrets in logs, event payloads or audit metadata.
6. Document key identifiers/versions without exposing key material.
7. Define cryptographic algorithm agility and key rotation impact on existing ciphertext.

## 8. Audit, integrity and non-repudiation boundaries

Two audit models must remain distinct:
- Capability `audit_evidence`: tenant-scoped evidence with requirement, action, principal, correlation, timestamp, JSON payload and SHA-256 integrity hash.
- Cross-cutting `eper_audit_events`: tenant + application context, actor/source/outcome fields, request/correlation references, optional approval/idempotency references, payload sanitization and a chained SHA-256 integrity hash.

The cross-cutting audit store includes append-only triggers/readiness checks and a chain verification function. These controls do not prove complete event coverage or that every route writes audit evidence. Hash chaining is integrity evidence, not a substitute for access control, independent backups or trusted time.

Security-relevant operations should record actor, effective roles, tenant/application, action, outcome, reason code, resource reference, request/correlation ID, approval reference where applicable and before/after hashes where safe. Do not store full secrets or unnecessary personal data in audit payloads.

## 9. API, event and operational security

- API responses set `cache-control: no-store`, `x-content-type-options: nosniff`, and `x-request-id` in the shared response helper.
- Request body parsing has a 1 MiB limit and requires a JSON object.
- Bearer comparisons use timing-safe equality after length check.
- Workflow outbox worker DB role is column-restricted and cannot mutate immutable event facts.
- Workflow outbox dead-letter listing is tenant/application scoped; admin route must additionally authorize the operator.
- Event consumers must validate tenant/application scope, schema version and event identity; deduplicate by eventId; never trust tenant/application values supplied by an untrusted event publisher without authenticating the producer.
- Operational logs must avoid authorization headers, cookies, raw tokens, PKCE values, request bodies containing personal data and database connection strings.

Not established by this review: complete route-level rate limiting, abuse detection, WAF policy, security headers beyond those in the shared response helper, dependency/SBOM scanning status, container hardening, deployment TLS configuration, key manager integration, production log redaction and incident alert routing. These require separate evidence.

## 10. Threat scenarios and controls

| Threat | Preventive/detective control | Evidence needed |
|---|---|---|
| Cross-tenant IDOR | Trusted tenant context, SQL predicates, RLS | Negative integration tests using separate DB roles |
| Cross-application data access | Per-request assignment checks and application RLS where modeled | Tests for app A vs app B, including background workers |
| Session theft/replay | Opaque high-entropy token, hash at rest, Secure/HttpOnly cookie, expiry/revocation | Session rotation/revocation/expiry tests |
| CSRF | Exact Origin + session-bound HMAC double-submit token | Unsafe-method origin/cookie/header negative tests |
| OIDC login CSRF/mix-up | Browser-bound state, issuer/nonce/PKCE transaction binding | Full callback negative tests and issuer validation evidence |
| Credential leakage | Audit redaction, no-store, secret manager, log scrubbing | Canary-secret tests across logs/audit/events/errors |
| Privilege escalation | Trusted server-side role mapping, per-request assignment, fail-closed approval callback | Role/entitlement/approval negative matrix |
| Outbox replay/duplicate | At-least-once contract, eventId dedupe, lease/fencing | Two-worker and duplicate-consumer tests |
| Malicious event payload | Schema validation, producer authentication, payload allowlist | Contract fuzzing and untrusted producer tests |
| Audit tampering | Append-only controls and hash verification | DB-role negative tests, chain verification evidence |
| Sensitive export leakage | Field-level authorization, redaction, bounded export | Export/CSV/PDF scope and redaction tests |
| Denial of service | Bounded body, query and worker limits; rate limiting target | Load/abuse tests and operational thresholds |

## 11. Security acceptance scenarios — proposed, not executed

1. Missing or malformed identity denies access without fallback.
2. Revoked OIDC subject cannot resolve an active browser session.
3. Expired idle or absolute session cannot access protected routes.
4. Duplicate session/CSRF cookies deny the request.
5. Unsafe browser method with wrong Origin, missing CSRF header or wrong token is rejected.
6. OIDC callback with mismatched state, nonce, issuer or PKCE verifier is rejected.
7. Actor removed from application assignment loses access on the next request.
8. Tenant A cannot read or mutate Tenant B records through direct API or worker paths.
9. Application A cannot read Application B workflow outbox events or delivery rows.
10. Missing RLS context yields no access; pooled connection does not retain prior tenant context.
11. DB role with BYPASSRLS or table-owner privileges is detected as deployment misconfiguration.
12. Missing/denied approval policy prevents protected action.
13. Sensitive canary values never appear in audit, outbox, application logs or API errors.
14. Unsupported event version is rejected/quarantined without side effects.
15. Duplicate event delivery does not duplicate consumer side effects.
16. Audit append-only triggers reject update/delete/truncate for restricted runtime roles.
17. Security events include sufficient actor/scope/correlation context without secrets.
18. Rate limits and body/query bounds resist abuse under configured deployment thresholds.

## 12. Open decisions and evidence gates

| Gate | Status | Closure evidence |
|---|---|---|
| Route-by-route authn/authz matrix for all F-001 routes | OPEN | Route inventory and reviewed control mapping |
| Capability tenant-only vs application-level data boundary | DESIGN DECISION REQUIRED | Design authority decision before schema changes |
| Production secret manager and rotation | NOT EVIDENCED | Secret inventory, owners, rotation and revocation runbook |
| PKCE verifier encryption implementation/key lifecycle | PARTIAL | Crypto module, algorithm, key custody and rotation evidence |
| TLS/DB/backup encryption deployment settings | NOT EVIDENCED | Deployment and infrastructure configuration review |
| RLS behavior under real runtime DB roles | NOT TESTED HERE | Role-based negative integration evidence |
| Outbox payload allowlists/redaction | OPEN | Schema validation and canary-secret tests |
| Rate limiting/WAF/abuse monitoring | NOT EVIDENCED | Deployment config and load/abuse tests |
| Data retention/deletion/legal holds | OPEN | Approved data schedule and implemented enforcement |
| Security incident response and breach notification | OPEN | Named owners, escalation and tested runbook |
| Threat model and privacy review | OPEN | Signed review and risk disposition |

## 13. Source files inspected

- `eper/apps/api/server.ts`
- `eper/apps/api/api-response.ts`
- `eper/packages/identity/customer-browser-security.ts`
- `eper/packages/identity/customer-browser-session-authorization.ts`
- `eper/packages/identity/customer-oidc-browser-flow.ts`
- `eper/packages/identity/postgres-customer-identity-session-store.ts`
- `eper/packages/identity/migrations/001_customer_oidc_sessions.sql`
- `eper/packages/capabilities/postgres-transaction.ts`
- `eper/packages/capabilities/postgres-stores.ts`
- `eper/packages/capabilities/migrations/001_capability_persistence.sql`
- `eper/packages/workflows/postgres-workflow-outbox-store.ts`
- `eper/packages/workflows/migrations/006_workflow_outbox.sql`
- `eper/packages/workflows/migrations/015_workflow_outbox_worker_access.sql`
- `eper/packages/audit/audit-event-store.ts`
- `eper/packages/approvals/action-approval-authorization.ts`

## 14. Explicit non-actions

No penetration test, security scan, live identity-provider login, credential inspection, database query, migration, deployment, secret rotation or cloud provisioning was performed. This source review is not a security approval, compliance certification or UAT evidence. Business UAT remains **HOLD — NOT AUTHORIZED**.
