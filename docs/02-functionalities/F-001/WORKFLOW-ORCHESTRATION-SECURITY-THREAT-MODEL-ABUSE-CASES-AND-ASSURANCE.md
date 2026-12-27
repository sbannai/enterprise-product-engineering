# Workflow security threat model, abuse cases and security assurance

**Functionality:** F-001 — Workflow Orchestration, Business Process Lifecycle, Approvals, SLA Management and Exception Handling  
**Status:** Proposed threat model and assurance baseline — security-owner ratification pending  
**Date:** 18-Dec-2026

## 1. Purpose, scope and assurance posture

This threat model covers the complete F-001 lifecycle: workflow authoring, review/publication, runtime commands, task assignment, approvals, timers, integrations, tenant/application administration, exception handling, evidence, reporting, support and retirement.

It is a design-level security baseline, not a penetration-test report, certification, risk acceptance or claim that controls exist in code. Assets, threats and mitigations must be validated against the actual repository, deployment topology, identity provider, database policies, infrastructure and operational procedures before implementation or UAT acceptance.

Security objectives:
- Confidentiality: prevent unauthorized disclosure of workflow definitions, business payloads, identities, credentials and evidence.
- Integrity: prevent unauthorized or ambiguous workflow transitions, approvals, configuration changes and audit alteration.
- Availability: preserve bounded, fair execution under abuse, failure and resource exhaustion.
- Accountability: attribute sensitive actions to verified human/service identities and preserve trustworthy evidence.
- Isolation: enforce tenant, application and resource boundaries consistently across all data and execution paths.
- Resilience: recover safely from compromise, provider uncertainty, replay, partial failure and dependency outage.

## 2. System assets and trust boundaries

### Protected assets
1. Workflow definitions, versions, expressions, templates and connector contracts.
2. Workflow instances, process data, tasks, decisions, approvals and attachments.
3. Identity memberships, roles, delegated authority, service identities and policy decisions.
4. Tenant/application configuration, secrets, endpoint registrations and integration bindings.
5. Timers, queues, outbox/inbox records, worker leases and idempotency ledgers.
6. Provider requests/responses, callbacks, reconciliation results and external references.
7. Audit events, evidence manifests, integrity commitments, reports and exports.
8. Operational controls, break-glass grants, support sessions and recovery actions.

### Trust boundaries
- Browser/mobile client to public/API gateway.
- Human identity provider and session/token validation boundary.
- Tenant/application scope resolution and authorization boundary.
- Workflow command API to durable persistence and event/outbox boundary.
- Scheduler/worker to queue, database and secret-management boundary.
- Connector runtime to external provider and inbound webhook boundary.
- Administrative/support plane to tenant/application data plane.
- Audit writer to evidence store, reporting and export boundary.
- Backup, restore, analytics and observability pipelines.

Every boundary requires an explicit authentication, authorization, validation, data-classification, rate-limit, logging and failure policy. A network location or internal service label is not authorization.

## 3. Threat actors and abuse assumptions

Threat actors include unauthenticated internet clients, compromised user accounts, malicious or careless authorized users, compromised tenant/application administrators, malicious insiders, compromised service identities/workers, hostile or compromised providers, replaying intermediaries, supply-chain/dependency attackers and attackers exploiting misconfiguration or operational recovery.

Assume:
- Client input, headers, query parameters, uploaded files, provider callbacks and error messages are untrusted.
- Tokens can be stolen, expire, be revoked or be presented in the wrong audience/scope.
- Requests and messages can be duplicated, delayed, reordered, replayed or lost.
- External providers can be unavailable, compromised, inconsistent or ambiguous about side effects.
- Workers can crash, pause beyond lease expiry, resume after a newer worker takes ownership or process stale messages.
- Logs, metrics and support exports can become secondary data-exfiltration paths.
- A control that exists only in the UI can be bypassed by direct API calls.

## 4. Threat analysis and required mitigations

### Identity, sessions and authorization
Threats: stolen/replayed sessions, token audience confusion, stale membership, role escalation, confused-deputy service calls, insecure direct object references and authorization time-of-check/time-of-use races.

Required controls:
- Validate issuer, signature, audience, expiry, not-before, token type and permitted algorithms; reject ambiguous token forms.
- Resolve actor, tenant, application and resource scope from trusted identity and authoritative membership, not client-supplied identifiers.
- Enforce deny-by-default object/action authorization at every API and worker command boundary.
- Recheck authorization at sensitive action time; bind approvals and delegated authority to scope, object, operation, version and expiry.
- Revoke or invalidate active grants promptly after membership/role revocation; define bounded cache staleness.
- Prevent confused-deputy behavior: service identity permissions are constrained by explicit delegated context and must not exceed caller-authorized scope.
- Use secure session lifecycle, CSRF protection where cookie-based sessions apply, secure cookie flags, origin checks and appropriate re-authentication for high-risk actions.

### Tenant/application isolation
Threats: cross-tenant object reference, application-scope omission, aggregate/count leakage, cache-key collision, queue misrouting, backup/export leakage and support overreach.

Required controls:
- Derive scope from trusted authorization context and enforce it at API, service, query, persistence, cache, queue, search, object store, backup and report layers.
- Include tenant/application/resource ownership in authorization and data-access predicates; validate relationship integrity on every transition.
- Treat missing scope as deny, never as global/default access.
- Apply scope before aggregation, pagination, search facets and existence checks; normalize not-found/forbidden responses where enumeration risk exists.
- Prove isolation with negative tests for each data path and privileged role.
- Treat platform support access as separate, time-bound, case-bound, least-privilege and audited access—not a tenant-wide bypass.

### Workflow definition and expression abuse
Threats: malicious workflow authors, unsafe expression evaluation, unbounded loops/recursion, resource-exhaustion graphs, unsafe deserialization, template injection and published-version substitution.

Required controls:
- Use declarative typed ASTs and allowlisted functions; prohibit eval, dynamic code loading and arbitrary host-language execution.
- Enforce graph complexity, depth, loop, expression cost, payload, recursion and execution-time budgets.
- Validate references, types, node transitions and dependency versions before publication and again at runtime boundaries.
- Bind approvals and publication to immutable content digest, dependency closure, scope and version.
- Prevent mutable aliases from changing the behavior of pinned active instances.
- Separate authoring from approval/publication; require independent review for high-risk definitions and connector changes.

### Runtime, concurrency and worker security
Threats: forged commands, duplicate completion, stale worker writes, lease theft, race conditions, event injection, outbox gaps and replay after cancellation.

Required controls:
- Authenticate service-to-service calls with workload identity/mTLS or approved equivalent; authorize each command and scope.
- Use expected-version concurrency, idempotency keys, durable inbox/outbox and atomic state transition/evidence recording.
- Fence workers with monotonically increasing lease epochs or equivalent ownership tokens; reject stale writes.
- Validate legal state transitions centrally; never trust client-supplied status fields.
- Bind commands to actor, scope, instance, node, definition version, payload digest and correlation/causation.
- Ensure cancel, suspend, revoke and timeout races have deterministic precedence and auditable outcomes.

### Approval and separation-of-duties abuse
Threats: self-approval, collusion, proxy/delegation misuse, approval replay, changed-payload approval and bypass through administrative endpoints.

Required controls:
- Evaluate separation-of-duties policy against verified identities and effective authority at decision time.
- Bind approval to exact business object, immutable payload/version digest, decision purpose, scope and expiry.
- Reject replayed, revoked, superseded or out-of-scope approval tokens.
- Require explicit delegation scope and expiry; delegation cannot create broader rights than delegator holds.
- Record original actor, delegate, authority basis and policy version.
- Apply equivalent controls to API, bulk, automation, support and emergency paths.

### External integration and webhook threats
Threats: forged callbacks, signature bypass, replay, SSRF, DNS rebinding, malicious redirects, provider credential theft, response injection, callback scope confusion and ambiguous side effects.

Required controls:
- Verify exact-body signatures, timestamp/nonce, registered producer and operation correlation; enforce replay protection and durable inbox deduplication.
- Resolve destination from allowlisted provider identity; restrict schemes, DNS/IP ranges, redirects, proxies and egress.
- Validate TLS and provider identity; use environment-scoped least-privilege credentials and rotation.
- Validate bounded request/response schemas; sanitize provider text and map only allowlisted fields.
- Treat timeout/connection loss as unknown outcome when side effects may have occurred; reconcile before replay.
- Separate sandbox and production registrations, credentials, endpoints, data and callback routing.

### Data, files and privacy threats
Threats: over-collection, unauthorized attachments, malware, content-type spoofing, path traversal, archive bombs, sensitive data in logs, unapproved exports and retention failures.

Required controls:
- Classify fields and files; apply data minimization, purpose limitation and explicit destination mapping.
- Validate file type by content, size, archive expansion, malware scanning policy and safe storage naming; isolate untrusted content.
- Prevent path traversal and unsafe document rendering; serve downloads through scoped authorization and short-lived references.
- Redact secrets and sensitive fields from logs, traces, metrics, notifications and exports.
- Apply retention, legal hold, deletion and residency policy through approved data-owner decisions.
- Audit access to sensitive payloads and bulk exports.

### Audit, evidence and reporting threats
Threats: audit deletion/modification, forged attribution, missing events, clock manipulation, digest substitution, export tampering and report omissions.

Required controls:
- Separate business state, operational telemetry and authoritative audit evidence.
- Persist audit records through durable transactional/outbox patterns; monitor gaps and reconcile.
- Protect evidence with append-only controls, cryptographic commitments/signatures where approved, independent checkpoints and key lifecycle controls.
- Preserve actor/service identity, trusted scope, event time and ingestion time, object/version digest, correlation/causation and policy decision.
- Restrict audit administration and signing-key access; separate duties for evidence production and verification.
- Reports must disclose source coverage, freshness, exclusions, failures and query/version lineage.

### Administrative, support and break-glass threats
Threats: privilege creep, malicious bulk changes, unauthorized policy activation, emergency bypass misuse, support impersonation and unreviewed configuration edits.

Required controls:
- Use risk-classified configuration changes with preview, approval, effective time, immutable change record and rollback/forward-recovery plan.
- Separate requester, approver and executor for high-risk changes.
- Bind bulk operations to immutable selection snapshot, per-item authorization, bounded batch and partial-result evidence.
- Break-glass access requires a declared incident/case, narrowly scoped time limit, independent approval where feasible, alerting, immutable audit and mandatory post-use review.
- No silent impersonation; support sessions must preserve both support actor and represented context.
- Emergency access must not disable audit, scope enforcement or evidence integrity.

## 5. Threat register and risk treatment

The companion security register is proposed, not a completed risk assessment. Each threat needs:
- unique threat ID and affected asset/boundary;
- attacker capability and preconditions;
- attack path and abuse case;
- confidentiality/integrity/availability/accountability/isolation impact;
- likelihood and impact rationale;
- preventive, detective and recovery controls;
- owner, evidence, residual risk and treatment decision;
- affected versions, environments and review date.

Use an agreed risk method and explicit thresholds before assigning final severity. P0/P1 labels in the acceptance-control catalogue are proposed prioritization, not approved risk ratings. No residual risk is accepted by this document.

## 6. Security assurance lifecycle

1. **Design:** maintain data-flow diagrams, trust boundaries, assets, threat register and abuse cases.
2. **Build:** secure coding review, dependency/SBOM review, secret scanning, static analysis and policy checks.
3. **Verify:** unit, integration, negative authorization, isolation, concurrency, replay, fuzz/property and abuse-case tests.
4. **Pre-release:** independent security review, vulnerability triage, threat-model delta review, operational readiness and rollback/recovery evidence.
5. **Operate:** alerting, patch/vulnerability SLAs, access reviews, credential rotation, incident response and evidence integrity checks.
6. **Change:** reassess threats for new connectors, roles, scopes, data classes, runtime paths, schema changes and privilege changes.
7. **Retire:** revoke credentials/grants, close endpoints, drain/reconcile pending operations, preserve required evidence and dispose data under approved policy.

Security gates must be evidence-based and bound to the exact commit, artifact, configuration and environment under review. A green build alone is not security acceptance.

## 7. Security incident response and recovery

Define severity, on-call ownership, escalation, evidence preservation, containment authority and communications before production operation. Playbooks must cover account compromise, credential leak, cross-scope exposure, workflow tampering, malicious integration, audit integrity failure, queue/worker compromise and provider incident.

Containment actions may include session/token revocation, credential rotation, connector disablement, webhook quarantine, queue isolation, workflow suspension and scoped access restriction. Each action must preserve a safe audit trail and avoid irreversible business side effects without authorization.

Recovery requires verified clean identity/secret state, scope review, replay/reconciliation of uncertain operations, integrity verification, backlog controls, customer-impact assessment and explicit owner approval. Never replay side-effecting operations solely because a worker or deployment restarted.

## 8. Security UX requirements

Security must be visible and actionable without exposing sensitive internals:
- Display actor, active scope, effective role, delegation basis and expiry for sensitive operations.
- Show exact object/version digest and approval purpose before confirmation.
- Explain denial in safe terms without revealing another tenant's existence or policy internals.
- Show webhook signature/replay failures, connector destination policy blocks and credential rotation status without secret values.
- Show unknown outcome as a distinct high-attention state with reconciliation required; do not present a generic retry action.
- Provide security event timelines, access review, break-glass case details and export provenance to authorized roles.
- Use accessible status text/icons, keyboard navigation, responsive layouts and safe redaction.

## 9. Open decisions and blockers

Security owner and architecture owner must ratify threat severity method, trust-boundary inventory, token/session profiles, authorization policy enforcement points, tenant/application isolation evidence, secure file policy, secret manager and key custody, egress controls, security telemetry, incident response ownership, vulnerability SLAs, assurance toolchain, evidence retention and production security gates.

The repository and deployment must be inspected to map these design controls to actual components and identify gaps. No implementation, penetration test, security certification, vulnerability clearance or risk acceptance is claimed.

## 10. Proposed security acceptance scenarios

These are proposed assurance scenarios and have not been executed.

| ID | Abuse case | Expected outcome |
|---|---|---|
| SEC-001 | Token has invalid issuer, signature or algorithm | Reject before business operation |
| SEC-002 | Token audience is not the workflow API | Reject |
| SEC-003 | Expired or not-yet-valid token is presented | Reject |
| SEC-004 | Revoked membership uses cached authorization | Deny within approved revocation bound |
| SEC-005 | Client changes tenant/application ID in request | Trusted scope retained; mismatch denied |
| SEC-006 | Cross-tenant object ID is guessed | No data disclosure or mutation |
| SEC-007 | Application scope is omitted from a query | Fail closed |
| SEC-008 | Aggregate endpoint includes inaccessible application rows | No count/facet leakage |
| SEC-009 | Cache key omits tenant/application scope | Test detects isolation failure; release blocked |
| SEC-010 | Queue message is routed to another tenant worker | Reject and audit |
| SEC-011 | Service identity attempts confused-deputy action | Deny beyond delegated scope |
| SEC-012 | User self-approves a restricted request | Separation-of-duties policy denies |
| SEC-013 | Approval is replayed for changed payload digest | Reject |
| SEC-014 | Delegated grant is expired or revoked | Deny |
| SEC-015 | Workflow expression attempts dynamic code execution | Validation rejects |
| SEC-016 | Workflow graph exceeds loop/depth/cost budget | Reject or terminate safely within budget |
| SEC-017 | Published workflow content changes without new version | Integrity check fails |
| SEC-018 | Worker resumes with stale lease epoch | Stale write rejected |
| SEC-019 | Duplicate completion command is submitted | Idempotent result; no duplicate side effect |
| SEC-020 | Cancel races with provider completion callback | Deterministic state resolution and audit |
| SEC-021 | Webhook has invalid signature or replay nonce | Reject; no workflow mutation |
| SEC-022 | Webhook claims another tenant/application | Scope mismatch rejected |
| SEC-023 | Connector destination targets metadata/private address | Egress blocked |
| SEC-024 | Provider redirects to unapproved host | Redirect blocked |
| SEC-025 | Provider response contains script/injection payload | Sanitized; never executed/rendered as trusted content |
| SEC-026 | Provider timeout follows possible side effect | Unknown outcome; reconciliation before retry |
| SEC-027 | Secret is present in logs, traces or export | Redaction/scanning blocks exposure |
| SEC-028 | Malicious archive expands beyond safe limits | Quarantine/reject under file policy |
| SEC-029 | User downloads another application's attachment | Deny |
| SEC-030 | Audit writer is unavailable during privileged mutation | Mutation fails closed or enters approved durable pending state; no silent audit gap |
| SEC-031 | Audit event is modified after commitment | Integrity verification detects alteration |
| SEC-032 | Report omits quarantined or failed operations | Completeness gate fails |
| SEC-033 | Bulk admin request includes unauthorized items | Per-item denial; no privilege expansion |
| SEC-034 | Break-glass request lacks case, scope or expiry | Deny |
| SEC-035 | Support operator impersonates user without trace | Deny; dual attribution required |
| SEC-036 | Credential is revoked while queued operation is pending | Dispatch rechecks policy and fails safely |
| SEC-037 | Dependency includes known critical vulnerability | Release gate blocks or requires documented exception |
| SEC-038 | Security alert contains cross-tenant payload data | Redaction and scoped alerting enforced |
| SEC-039 | Backup restore reintroduces revoked grants or credentials | Restore validation/revocation reconciliation required |
| SEC-040 | Security incident recovery replays ambiguous external operation | Reconciliation required before any replay |

## 11. Traceability and status

- Control IDs: WF-397–WF-436.
- Scenario IDs: SEC-001–SEC-040.
- Status: PROPOSED.
- Security review and owner approval: pending.
- Test execution and assurance evidence: none.
- Production risk acceptance: none.


## 12. Audit-evidence custody threat model and abuse cases

This section specializes the general workflow security model for the audit-evidence custody lifecycle defined in `AUDIT-LOGGING-CHAIN-INTEGRITY-RETENTION-VERIFICATION.md` and `AUDIT-EVIDENCE-CUSTODY-LIFECYCLE.csv`. It extends, rather than duplicates, SEC-030–SEC-040: those scenarios already cover audit-writer outage, event modification, incomplete reporting, backup restore and ambiguous replay at a general level. The additional register below focuses on privileged rewrite, independent witness compromise, archive custody, retention authority and distributed disposition.

### 12.1 Protected assets and trust boundaries

- **Primary ledger:** canonical event rows, predecessor links, chain head, schema, triggers, verifier and database role/ACL state.
- **Independent witness:** checkpoint payload, signing authority, key version, signer authorization, timestamp and off-host custody.
- **Archive package:** event selection/range, manifest, object versions, digests, encryption metadata, retention lock, retrieval identity and access history.
- **Recovery evidence:** selected source snapshot, restore boundary, restored count/digests, chain continuity, replay mapping, revocation/hold reconciliation and reviewer disposition.
- **Governance authority:** data-class/jurisdiction policy, retention schedule, legal hold/investigation state, disposition request, independent approval and deletion certificate.
- **Distributed copies:** replicas, backups, exports, caches, endpoints and processors with acknowledgement and residual-retention exceptions.
- **Presentation and consumption:** verifier status, evidence search/export, downstream approvals and workflows that consume integrity or disposition state.

Trust boundaries exist between the application writer and database; database administrators and independent checkpoint custody; primary storage and archive; archive and isolated restore target; retention requester and approver; EPER and processors; and verifier output and dashboard/decision consumers. A control in one boundary must not be assumed to protect another.

### 12.2 Threat actors and abuse assumptions

Consider an external tenant user, compromised service identity, malicious integration/processor, privileged database operator, storage administrator, signer/key custodian, retention administrator, disposition requester, recovery operator and insider with legitimate read access. Assume credentials may be stolen, a privileged operator may misuse legitimate access, a backup may be stale, a control plane may be compromised independently of data plane, and operational telemetry may be delayed or incomplete. These are design assumptions, not claims of a detected incident.

### 12.3 Required security properties

- **Authenticity:** attribution, approval and processor acknowledgements are bound to authenticated identities and exact scope.
- **Integrity:** event, manifest, checkpoint and restored-object digests are independently verifiable.
- **Completeness:** business-operation inventories reconcile to captured events; a consistent chain alone is insufficient.
- **Separation of authority:** database write/admin, checkpoint signing, archive custody, retention policy, disposition request and disposition approval are not silently combined.
- **Confidentiality:** tenant/application scope and field-level redaction apply to search, diagnostics, exports, archives and restore evidence.
- **Availability and recoverability:** integrity incidents quarantine suspect evidence while preserving the last verified boundary and safe recovery path.
- **Non-repudiation limits:** signatures establish that a key signed a payload, not that the source event was true or complete; key compromise and signer authorization remain separate threats.

### 12.4 Abuse-case register and acceptance boundary

The companion `AUDIT-EVIDENCE-ABUSE-CASE-MATRIX.csv` records 18 targeted abuse cases (AE-ABUSE-001–018), including attack preconditions, required controls, expected outcomes, evidence and accountable owner roles. All are proposed and unexecuted. Critical cases include full-chain privileged rewrite, trigger/DDL bypass, forged checkpoints, archive substitution, event omission, spoofed attribution, legal-hold bypass, self-approved disposition and quarantine bypass.

Acceptance requires controlled adversarial fixtures in an isolated non-production environment, exact source/build identity, independently reviewed results and evidence retention. Do not conduct destructive tests against a shared or production database. No penetration test, key exercise, archive alteration, restore, purge, provider call or risk acceptance is authorized by this document.

### 12.5 Response and decision rules

On suspected evidence compromise, freeze the affected evidence range from downstream use, preserve the last independently verified checkpoint, record scope and custody, and open an incident with an accountable owner. Do not overwrite or "repair" the original evidence in place. Rebuild/restore only into an isolated target and preserve both suspect and recovered identities. Downstream approvals, exports and disposition remain blocked until independent assurance and explicit design-authority release. A processor acknowledgement, successful object upload or green UI label alone is not closure.

No threat severity is accepted as residual risk here; the matrix uses design-priority labels only. Security owner, key custodian, legal/data-governance authority and independent assurance reviewer must approve the controls before implementation or testing.
