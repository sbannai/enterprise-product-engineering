# FUN-024 — Security threat model and assurance requirements

**Status:** Proposed threat model; security-owner review and implementation evidence pending.
**Scope:** Workflow-to-business-action proposal, approval, execution, provider integration, operator recovery and evidence lifecycle.
**Business UAT:** HOLD — NOT AUTHORIZED.

## 1. Purpose and assessment boundary

This threat model identifies trust boundaries, assets, threat actors, abuse cases, preventive/detective controls and evidence required before FUN-024 can be considered security-ready. It is a design assessment, not a penetration test, formal risk acceptance, security certification or claim that every proposed control exists in code.

Source-informed observations in the parent specification include host-owned authorization contracts, tenant/application-scoped stores, proposal hash validation, execution claim/lease behavior, outbox fencing and audit context. Provider dispatch remains disabled unless explicitly enabled at an authorized host composition point; no provider adapter is supplied by the reviewed package. These observations do not establish complete end-to-end enforcement.

## 2. Assets and security objectives

| Asset | Security objective |
|---|---|
| Tenant/application identity and membership | Prevent cross-scope access and confused-deputy execution |
| Workflow definition/version/digest | Preserve approved process semantics and provenance |
| Action intent and proposal | Integrity, authenticity, non-repudiation and exact target/payload binding |
| Approval and policy snapshot | Prevent forgery, replay, self-approval where prohibited and stale-policy use |
| Execution claim and idempotency identity | Prevent duplicate effects and stale-worker writes |
| Provider credential and account mapping | Confidentiality, least privilege and tenant isolation |
| Provider request/result and callbacks | Authenticity, integrity, replay resistance and authoritative outcome |
| Personal/business payload data | Purpose limitation, minimization, confidentiality and retention control |
| Audit records and evidence exports | Integrity, availability, access control and verifiable provenance |
| Operator controls and incident records | Least privilege, separation of duties and accountability |

## 3. Trust boundaries

1. External producer or user to authenticated ingress.
2. Authenticated identity/context to workflow runtime.
3. Workflow runtime to action proposal/approval stores.
4. Approval service to host authorization and independent control providers.
5. Execution worker to outbox and execution ledger.
6. Adapter to provider endpoint/account/credential boundary.
7. Provider callback/query channel back to internal outcome handling.
8. Operator console to privileged recovery functions.
9. Internal evidence store to audit/export/retention consumers.

Every boundary requires explicit identity, tenant/application scope, schema/version, authorization, integrity and failure semantics. Trust must not be inferred from a caller-supplied tenant, role, callback field or provider response alone.

## 4. Threat register

| ID | Threat scenario | Primary impact | Required controls | Required evidence |
|---|---|---|---|---|
| TH-001 | Forged or unauthenticated event | Unauthorized workflow/action creation | Authenticate producer, validate signature/transport identity, bind event to trusted scope, deduplicate | Ingress negative tests and identity trace |
| TH-002 | Tenant/application scope spoofing | Cross-tenant disclosure or mutation | Derive scope from authenticated host context; enforce at API/store/worker/provider/export boundaries | Cross-scope negative tests |
| TH-003 | Confused deputy via privileged worker | Unauthorized action using service authority | Narrow worker identity, explicit action grant, no caller role impersonation, fresh execution authorization | Worker identity and authorization tests |
| TH-004 | Proposal or target substitution | Wrong customer/record/action mutated | Canonical hash over scope/action/target/requester/payload/version; immutable snapshot; reapproval on change | Hash mutation and target-binding tests |
| TH-005 | Approval forgery or replay | Unauthorized dispatch | Persisted approval identity, exact proposal binding, actor authorization, expiry/revocation, replay protection | Approval tamper/replay tests |
| TH-006 | Maker-checker bypass or collusion | Fraudulent high-impact action | Owner-defined independence/quorum/delegation/conflict policy; execution-time recheck | Separation-of-duties tests and policy decision record |
| TH-007 | Stale policy or TOCTOU race | Execution after revocation/consent change | Atomic claim boundary and fresh policy/control evaluation | Race/fault-injection evidence |
| TH-008 | Duplicate provider side effect | Duplicate communication/payment/customer mutation | Stable idempotency key, receiver dedupe, immutable request digest, reconciliation | Provider sandbox duplicate tests |
| TH-009 | Ambiguous timeout treated as failure | Duplicate effect on retry | Unknown state, authoritative reconciliation, no new key or blind retry | Crash-window and reconciliation evidence |
| TH-010 | Callback forgery/replay/order attack | False completion or state regression | Signature verification, replay dedupe, operation correlation, sequence/version validation | Forged/replayed/out-of-order callback tests |
| TH-011 | Credential theft or overbroad scope | Provider account compromise or cross-tenant action | Secret broker, least privilege, rotation, audience binding, redaction, tenant account mapping | Credential scope/rotation/secret-scan evidence |
| TH-012 | SSRF or endpoint/redirect manipulation | Internal network access or credential exfiltration | Approved endpoint registry, DNS/IP policy, TLS hostname validation, redirect restrictions, egress controls | Endpoint/redirect/egress tests |
| TH-013 | Payload/log/audit data leakage | Privacy breach or secret exposure | Data classification, minimization, field allow-list, redaction, protected references | DLP/secret scan and log review |
| TH-014 | Operator privilege abuse | Unauthorized replay, export or compensation | Fine-grained RBAC, scoped access, dual control, reason capture, immutable audit | Privileged-action access tests |
| TH-015 | Audit tampering/deletion | Loss of accountability and evidence | Append-only/tamper-evident design, restricted writers, integrity verification, retention locks where approved | Integrity verification and access review |
| TH-016 | Queue poisoning/resource exhaustion | Availability loss and tenant starvation | Schema limits, quotas, rate limits, bounded retries, fair scheduling, circuit breakers | Abuse/load/noisy-neighbor tests |
| TH-017 | Provider capability/mapping drift | Wrong or newly unauthorized operation | Version pinning, allow-list, certification and change approval | Adapter diff and recertification evidence |
| TH-018 | Sensitive evidence export | Data exfiltration through reporting | Purpose-bound export authorization, minimization, watermark/manifest where required, access expiry | Export authorization and leakage tests |
| TH-019 | Insecure compensation | Secondary unauthorized mutation | Compensation is a new proposal with independent approval and link to original | Compensation authorization and reconciliation tests |
| TH-020 | Cross-system partial failure | Orphaned intent or inconsistent state | Durable handoff, idempotent consumers, reconciliation, audit correlation | Failure injection and ledger reconciliation |

## 5. Security design requirements

- **Identity:** distinguish human requester, human approver, service worker, provider identity and operator. Do not accept role/tenant claims from untrusted payloads as authority.
- **Authorization:** authorize each operation separately (view/create/approve/reject/revoke/execute/inspect/reconcile/replay/export/configure). Missing or unavailable policy fails closed.
- **Scope:** bind tenant and application from trusted context; validate target ownership and provider account mapping at every boundary.
- **Integrity:** canonicalize and hash action, schema version, scope, target, requester and payload; retain immutable request digest and adapter/mapping version.
- **Secrets:** keep credentials outside proposal/event/audit payloads; use a host-owned secret custody boundary, narrow scopes, rotation and redaction.
- **Network:** allow only owner-approved provider destinations; validate TLS hostname/certificate and redirect behavior; restrict egress and defend against DNS rebinding/SSRF.
- **Callbacks:** authenticate sender, verify signature over raw canonical bytes, enforce timestamp/replay window and event dedupe, correlate provider operation and reject state regression.
- **Availability:** bound payload size, concurrency, attempts, per-tenant usage and queue age; use fair scheduling and owner-approved circuit breaking.
- **Audit:** record security-relevant decisions and state changes with actor, scope, operation, policy/version, reason, object references and evidence provenance.
- **Privacy:** minimize payloads and audit fields; use references for sensitive data; apply purpose, retention, deletion and export policy.

## 6. Security review gates

1. Threat model reviewed by security and platform owners.
2. Trust boundaries and data flows have named owners and approved diagrams.
3. Action and provider allow-lists are owner-approved and versioned.
4. Authorization matrix and maker-checker policy are resolved, including the known requester/approver equality behavior decision.
5. Tenant/application isolation is demonstrated across API, persistence, workers, callbacks, operator UI and export.
6. Secrets and provider destinations pass security review; no credentials are present in repository artifacts or logs.
7. Callback authenticity, replay, ordering and correlation are tested.
8. Retry/reconciliation behavior is proven under crash, timeout, dedupe expiry and conflicting evidence.
9. Audit integrity, access, retention and evidence export are verified.
10. Security findings have severity, owner, disposition and explicit risk acceptance where required.
11. Exact-head CI, dependency/security scanning and required test suites pass on the candidate commit.
12. Provider certification and business/domain approval are recorded before any dispatch enablement.

## 7. Residual risks and explicit non-claims

- This threat model has not been reviewed or accepted by a security owner.
- No penetration test, threat-model workshop, DAST/SAST/SCA result or provider security assessment is claimed.
- No current deployment, secret store, network policy, callback endpoint or provider adapter has been inspected or certified in this increment.
- No control is considered effective solely because it appears in this document.
- Dispatch remains disabled unless separately enabled by an authorized host composition point.
- Business UAT remains **HOLD — NOT AUTHORIZED**.