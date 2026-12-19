# FUN-024 — Workflow integration for business actions

**Classification:** User-directed supplemental package; outside the controlled 46-item register pending formal portfolio-owner amendment.  
**Status:** Draft; source-informed, with owner decisions and end-to-end evidence pending.  
**Source baseline:** main at 4697bf7a4718b1d36c211076b4185c5b590fa273 (17-Dec-2026).  
**Business UAT:** HOLD — NOT AUTHORIZED.

## 1. Purpose
Define the governed lifecycle connecting a business workflow to an actionable business operation: receive a trusted event, evaluate workflow conditions, prepare a versioned action proposal, obtain independently authorized approval where required, dispatch through an explicitly configured adapter, reconcile the outcome and preserve traceable evidence.

The intent is not to turn every workflow node into arbitrary executable code. It is a safe bridge between workflow orchestration and business actions, preserving tenant/application boundaries, maker-checker separation, idempotency and explicit side-effect authorization.

## 2. Scope
**In scope:** workflow definition/publication/version pinning; workflow instance start and transitions; capability compatibility; business-action proposal envelope and canonical payload hash; requester attribution; approval/rejection/revocation/expiry; host-owned authorization; independent controls; durable execution claim/lease; outbox delivery/retry/dead-letter/replay; adapter contract and outcome reconciliation; end-to-end correlation; role-based operator/requester/approver/auditor visibility.

**Out of scope unless separately approved:** enabling provider, CRM, payment, messaging or external adapters; real-world side effects; inventing approver roles, thresholds, delegation or policy validity; treating approval as blanket authorization; replacing existing runtime/database/identity/outbox services.

## 3. Source review and evidence boundary
Reviewed source on main:
- eper/packages/workflows/workflow-capability-adapter.ts: platform-owned capability catalogue for task, form, approval, condition, external integration and read-only reporting. External integration is an external side effect and requires idempotency. The loss-aware adapter rejects unsupported/unrepresentable routing rather than silently changing legacy priority/transition semantics.
- eper/packages/workflows/postgres-workflow-execution-service.ts: tenant/application/actor/correlation context; start and transition contracts; idempotency keys; expected-version concurrency; immutable workflow definition version/digest reference; transactional audit integration.
- eper/packages/workflows/postgres-workflow-outbox-store.ts: tenant/application-scoped at-least-once event delivery, leases, bounded claim attempts, monotonic claim-generation fencing and dead-letter state.
- eper/packages/approvals/action-approval-contracts.ts: canonical action proposal hashing over scope, action, target, requester, payload, idempotency and expiry; deterministic approval gate checks.
- eper/packages/approvals/action-approval-authorization.ts: host-owned authorization for view/create/approve/reject/revoke/execute; missing or denied policy fails closed.
- eper/packages/approvals/action-approval-execution-service.ts: rechecks authorization and independent controls; dispatch disabled unless explicitly enabled at a separately authorized host composition point; ambiguous outcomes are not proof of failure; no provider/CRM adapter is supplied.
- eper/packages/approvals/postgres-action-approval-store.ts: tenant/application-scoped proposal, approval and execution records with audit context, proposal hash validation and execution claim/lease state.
- Workflow migration sources include execution, outbox, action-approval execution ledger and replay-audit migrations. File presence does not prove application to a target database.

**Evidence boundary:** source inspection only at the stated commit. This is not a fresh test run, migration-ledger inspection, CI result, runtime trace, provider sandbox test, deployment verification or business acceptance. No test is claimed as executed for this documentation increment.

## 4. Core invariants
1. An instance binds to an immutable published workflow version and digest.
2. A business action is represented as a proposal with stable identity, target, tenant/application scope, requester, payload digest, idempotency key, correlation ID and expiry.
3. Approval binds to the exact proposal version and hash. A material payload, target or scope change invalidates that approval.
4. Approval is a decision record, not dispatch. Execution requires separate execution-time authorization, independent controls and an atomic claim.
5. Maker-checker policy is host-supplied; canonical roles, thresholds and delegation are not invented here.
6. Authorization, consent, independent controls, expiry and revocation are checked at the execution boundary.
7. Missing policy, mandatory audit unavailability, invalid scope, hash mismatch, expired/revoked approval or failed independent control blocks execution.
8. The same idempotency identity is preserved across retries and recovery. Unknown external outcomes are reconciled before replay.
9. Outbox delivery is at-least-once; consumers deduplicate. Local enqueue does not prove external completion.
10. State changes and decisions are correlated and auditable without exposing secrets or unnecessary personal data.
11. Tenant/application scope is enforced at API, store, worker, event and adapter boundaries.
12. Unsupported routing or action semantics fail closed; adapters do not silently reinterpret priority or transition meaning.

## 5. Canonical lifecycle
1. A trusted business event or authorized user starts a published workflow version.
2. The workflow evaluates supported conditions and progresses through task/form/approval activities.
3. An action-capable step emits an action intent, not an unguarded side effect.
4. The intent handler validates action type, side-effect class, target, scope, payload schema and idempotency contract.
5. A versioned proposal is persisted with canonical payload digest and expiry.
6. Host policy resolves whether approval is required and records a policy version.
7. An authorized reviewer records approve/reject/revoke with actor, timestamp, reason and expiry.
8. At execution time, the worker re-fetches proposal and approval, rechecks host authorization and independent controls, then atomically claims execution.
9. The dispatcher invokes the configured adapter with the same idempotency key.
10. A definitive result is recorded; an ambiguous outcome requires reconciliation.
11. Execution result, workflow transition, outbox event and audit evidence are correlated and reconciled.

## 6. Conceptual state model
| Object | Conceptual states | Guard |
|---|---|---|
| Workflow instance | running, waiting, completed, rejected, cancelled, failed | Published definition, scope, valid transition |
| Action proposal | pending, approved, rejected, revoked, expired | Exact hash/version and host policy |
| Execution | processing, succeeded, failed, outcome-unknown/reconciliation-required | Separate execution authorization and claim |
| Outbox event | pending, processing, delivered, dead-letter | Lease/fencing, bounded attempts, consumer dedupe |
| External operation | not-dispatched, accepted, completed, failed, unknown | Adapter contract and reconciliation evidence |

These are target-domain labels, not a claim that every state is implemented in current source.

## 7. Contract requirements
**Action proposal:** proposal ID/version; tenant/application; action type and side-effect class; target type/ID; requester ID/type; canonical payload and payload hash; idempotency key; created/expiry timestamps; correlation ID. Digest binds exact action, target, scope, requester, version and payload. Reject unsupported/cyclic/non-JSON payload values. Secrets are references held by secure host integration, never proposal payload data.

**Approval decision:** approval ID; proposal ID/version/hash; tenant/application; approver identity/type; approve/reject/revoke; decision timestamp/expiry; policy version; reason and audit correlation. Host supplies authorization and policy snapshot. No role/quorum/threshold is assumed.

**Execution:** proposal/approval references; execution ID and worker identity; same idempotency key; claim/lease and attempt count; policy/control decision references; adapter result hash or stable error; external correlation; reconciliation status/timestamps.

**Event envelope:** event ID/version; tenant/application; workflow instance and transition; action/proposal/execution references; occurred-at; correlation/causation. Consumers validate scope/schema and deduplicate before effects.

## 8. Authorization and separation of duties
- Host is authoritative for who may view, create, approve, reject, revoke and execute.
- Approval and execution are separate operations with separate authorization checks.
- Host policy decides maker-checker, role separation, delegation, quorum, thresholds and expiry.
- Execution worker uses non-human service identity and job audit source; human identity must not masquerade as worker.
- Independent controls may include consent, budget, risk, legal hold, customer status or action allowlist; each is host-owned and versioned.
- Executor verifies approval policy version still matches current expectations.
- Revoked/expired approval, changed hash, missing mandatory audit or unavailable policy blocks dispatch.
- Any emergency override requires separate specification, bounded authority and audit.

## 9. Idempotency, delivery and ambiguous outcomes
- Outbox is at-least-once, not exactly-once.
- Dispatcher passes a stable idempotency key; receiver must durably deduplicate side-effecting actions.
- Timeout does not prove the first attempt failed.
- Adapter must expose reconciliation or a documented manual verification path using provider correlation.
- Unknown outcome remains reconciliation-required; do not generate a new key to force another side effect.
- Claim-generation fencing prevents stale workers acknowledging a claim after takeover.
- Dead-letter replay requires scoped authorization, original event identity, payload digest validation, bounded replay and audit reason.
- Replay cannot bypass approval expiry/revocation, current authorization or independent controls.

## 10. Failure handling
| Failure | Required behavior |
|---|---|
| Invalid/unsupported workflow | Reject with stable diagnostic |
| Proposal hash mismatch | Fail closed |
| Host authorization unavailable/denied | Block action |
| Approval expired/revoked | Block execution |
| Independent control denied | No dispatch |
| Mandatory audit unavailable | Fail closed |
| Outbox/worker unavailable | Retain durable pending intent and expose delay |
| Lease expires/worker crashes | Fence old worker; bounded reclaim |
| Adapter timeout after request | Outcome unknown; reconcile before retry |
| Duplicate event/callback | Deduplicate by stable identity and payload digest |
| Conflicting provider outcome | Quarantine for operator review |
| Tenant/application mismatch | Deny and audit without foreign-data disclosure |
| Unsupported priority routing | Reject, do not reinterpret |
| Dead-letter replay | Require scoped authorization and audit |

## 11. UX/UI requirements
Required workspaces:
- Workflow designer: supported capability nodes, contract/version, compatibility diagnostics and published-version context.
- Requester: action summary, target, business reason, data preview, consent and status.
- Approver: scoped queue, exact proposal snapshot, requester/approver separation, impact, expiry and reasoned decision.
- Execution operator: claims, adapter status, queue age, retries, dead letters and reconciliation.
- Auditor: linked workflow/transition/proposal/approval/execution/event/audit timeline and scoped evidence export.
- Tenant/application administrator: configuration and policy references without bypass authority.

Distinct states: draft, validation error, awaiting approval, approved-not-dispatched, rejected, expired, revoked, queued, dispatching, completed, failed, outcome unknown, reconciliation required, dead-lettered and replay pending. Approved must never be shown as completed.

## 12. Proposed acceptance criteria
- Action intent is durably linked to correct instance, transition and definition version/digest.
- Canonical payload digest is stable for equivalent payloads and changes for material mutations.
- Approval binds to exact proposal hash/version and policy version.
- Maker-checker and approval rules are enforced by host policy.
- Execution rechecks authorization, expiry/revocation and independent controls immediately before claim/dispatch.
- Dispatch remains disabled unless separately enabled by authorized host composition.
- Same idempotency key is used through retry/reconciliation.
- Ambiguous outcomes never cause blind duplicate effects.
- Replay is scoped, bounded, fenced, authorized and audited.
- Cross-tenant/application access is denied across APIs, stores, workers, events, UI and exports.
- Every action is traceable from originating event through final or unresolved outcome.
- UI distinguishes accepted, queued, approved, dispatched, completed and unknown.

## 13. Dependencies and open decisions
| Decision | Owner | Status |
|---|---|---|
| Canonical business action catalogue and side-effect classes | Product/domain | OPEN |
| Business event/trigger catalogue and payload schemas | Product/domain | OPEN |
| Approval roles, maker-checker, quorum and delegation | Business/security | OPEN |
| Action-specific independent controls | Domain/security | OPEN |
| Supported routing and priority compatibility | Workflow architecture | OPEN |
| Provider/CRM adapters and idempotency/reconciliation | Integration owners | OPEN |
| Secret custody and connector lifecycle | Security/platform | OPEN |
| Outbox consumer inventory and end-to-end proof | Platform | OPEN |
| Role matrix and screen-level UX | Product/design | OPEN |
| Audit retention/evidence export | Compliance/data | OPEN |
| FUN-024 inclusion in controlled portfolio | Portfolio owner | OPEN |

## 14. Proposed validation catalogue
Thirty-five proposed scenarios are recorded in FUN-024-CONTROLS.csv. They cover workflow/action binding, proposal integrity, authorization, approval separation, expiry/revocation, independent controls, idempotency, outbox retry, worker fencing, provider ambiguity, reconciliation, dead-letter replay, scope isolation, audit continuity, UX state semantics and unsupported routing. They are proposed, not executed.

## 15. Non-actions and status
- Documentation and source traceability only.
- No application code, schema, migration, provider, CRM, queue, worker, credential, network, deployment or cloud resource changed.
- No live action, notification, payment, publication or customer-record mutation occurred.
- No tests or CI checks were run for this documentation increment.
- Source/test file presence does not prove applied migrations, current CI, deployed behavior or business acceptance.
- Dispatch remains disabled by default in the reviewed execution service; no host activation is inferred.
- FUN-024 remains supplemental, outside the canonical 46-item register until portfolio-owner resolution.
- Business UAT remains **HOLD — NOT AUTHORIZED**.

## 16. End-to-end contract and traceability increment
The companion `FUN-024-END-TO-END-CONTRACTS-AND-TRACEABILITY.md` defines proposed versioned envelopes for action intent, proposal, approval, execution claim and external outcome; identity propagation; transaction/delivery boundaries; idempotency by lifecycle boundary; error ownership; privacy/security constraints; and the acceptance evidence packet. These are proposed contracts, not a claim that all fields or boundaries are implemented in the current runtime.

The companion `FUN-024-TRACEABILITY.csv` maps 14 lifecycle stages to canonical identities, observed source components/contracts, accountable owner groups and required verification evidence. Source presence is marked PARTIAL_SOURCE where relevant; external dispatch and authoritative outcome are NOT_ESTABLISHED. The editable `workflows/FUN-024-contract-sequence.mmd` depicts normal, denied and ambiguous-outcome paths.

The proposed validation catalogue now contains FA-001–FA-055 (55 rows). FA-036–FA-055 extend coverage for ingress trust, identity propagation, intent/proposal/decision idempotency, transaction boundaries, execution time-of-check/time-of-use, dispatch crash windows, provider dedupe retention, callback authenticity, schema compatibility, privacy minimization, reconciliation idempotency and evidence completeness. None of these scenarios is claimed as executed.

## 17. Role-based authorization and maker-checker increment
See `FUN-024-ROLE-AUTHORIZATION-AND-MAKER-CHECKER-MATRIX.md` and `FUN-024-ROLE-PERMISSION-MATRIX.csv`. The matrix maps functional personas to the seven source-defined authorization operations without granting any actual permission or inventing canonical EPER roles. It defines maker-checker decision points, policy versioning, quorum/delegation/conflict-of-interest questions and execution-time rechecks.

The source review identified an owner decision: the pure approval gate currently rejects requester/approver identity equality unconditionally, while the host authorization contract states that dual-control policy is host-owned. The intended minimum invariant versus policy-configurable behavior must be decided before implementation changes. No code change is included.

The proposed validation catalogue now contains FA-001–FA-075 (75 scenarios). FA-056–FA-075 cover operation-level authorization, queue/detail visibility, maker-checker, quorum, delegation, stale approver authority, policy versions, conflicts, service actors, worker impersonation, role spoofing, tenant/application scope, revocation races, unavailable controls, emergency access and audit reason completeness. None are executed.

## 18. Business action catalogue and side-effect risk increment
See `FUN-024-BUSINESS-ACTION-CATALOGUE-AND-RISK.md`, `FUN-024-BUSINESS-ACTION-CATALOGUE.csv` and editable `workflows/FUN-024-action-risk-decision.mmd`. The catalogue separates source-defined workflow capabilities from proposed domain actions, maps candidate actions to the six source-defined side-effect classes, identifies target/payload requirements, reversibility questions and control gates.

Twelve candidate business actions are documented. They are proposed domain candidates, not implemented adapters or a final owner-approved action inventory. Risk dimensions are defined without inventing numerical scores, financial thresholds or default tiers. Read-only report export is explicitly reclassified for audience-export controls when data leaves the authorized reporting boundary.

The proposed validation catalogue now contains FA-001–FA-095 (95 scenarios). FA-076–FA-095 cover capability/action separation, external integration idempotency, classification tampering, unknown action/schema, payload allow-lists and minimization, CRM concurrency/scope, communication recipient/consent/deduplication, publish version binding, export controls, financial payload/compensation, report export reclassification, ambiguous outcomes and compensation evidence. None are executed.

## 19. Action payload, validation and recovery contracts
See `FUN-024-ACTION-PAYLOAD-VALIDATION-AND-RECOVERY-CONTRACTS.md`, `FUN-024-ACTION-PAYLOAD-FIELD-MATRIX.csv` and `FUN-024-ACTION-ERROR-TAXONOMY.csv`. These define proposed common-envelope rules, 12 action-specific payload shapes, field validation/authority, material-change reapproval, idempotency behavior at ingress through compensation, stable proposed error codes, retry safety and recovery ownership.

The action payload field matrix is a design checklist, not a production JSON Schema or API implementation. Field types and validation limits remain subject to domain-owner approval. No existing runtime error code is claimed to match the proposed taxonomy.

The proposed validation catalogue now contains FA-001–FA-115 (115 scenarios). FA-096–FA-115 cover schema-version binding, unknown fields, trusted scope, field allow-lists, stale versions, domain transitions, assignment scope, case dedupe, recipient and consent rechecks, internal/external classification, publish digest, export policy, financial precision and refund limits, action registration, report-export reclassification, idempotency conflicts, ambiguous timeouts and governed compensation. None are executed.

## 20. Provider adapter and integration boundary
See `FUN-024-PROVIDER-ADAPTER-AND-INTEGRATION-CONTRACT.md` and `FUN-024-PROVIDER-CERTIFICATION-MATRIX.csv`. These define provider registration/capability discovery, least-privilege credential boundaries, immutable request mapping, receiver-side idempotency, timeout/outcome semantics, signed callback verification, reconciliation, rate limiting, audit/redaction and provider certification gates.

The proposed adapter interface extends beyond the current source-level `ActionExecutionDispatcher.dispatch` contract. It is not an assertion that capability discovery, callback verification, provider status query or provider adapters exist in the repository. Provider registration never auto-enables a newly discovered capability. Dispatch remains disabled unless explicitly enabled by a separately authorized host composition point.

The proposed validation catalogue now contains FA-001–FA-135 (135 scenarios). FA-116–FA-135 cover provider registration and capability drift, account/credential isolation, secret leakage, TLS/redirect controls, mapping integrity, dedupe retention and conflicts, crash after acceptance, pending versus completed semantics, callback signature/replay/correlation/order, reconciliation outages, tenant quota isolation, dead-letter replay authorization, certification completeness and adapter-version traceability. None are executed.

## 21. Operational state machine, recovery and runbooks

See FUN-024-OPERATIONAL-STATE-MACHINE-AND-RECOVERY-RUNBOOKS.md, FUN-024-OPERATIONAL-RUNBOOK-MATRIX.csv and editable workflows/FUN-024-operational-state-machines.mmd. This increment defines proposed execution/outbox/reconciliation states; lease ownership and claim-generation fencing; retry classification without invented thresholds; ambiguous-outcome reconciliation; dead-letter inspection/replay controls; operator permissions; escalation and service-objective ownership; telemetry/audit requirements; and 12 operational runbooks.

All state names and operator controls are proposed. The actual persisted-enum mapping, lease/backoff/retention values, replay dual-control policy, cancellation cutoff, escalation targets and service objectives require accountable owner decisions. Lease expiry does not prove that an external request was not sent. Ambiguous outcomes require reconciliation before retry. Compensation remains a separate linked action.

The proposed validation catalogue now contains FA-001–FA-155 (155 scenarios). FA-136–FA-155 cover lease/send ambiguity, stale-worker fencing, worker pause, retry classification/budgets/backoff, provider retry-after and dedupe horizons, idempotency consistency/conflict, accepted-versus-completed semantics, reconciliation provenance/replay/conflict, dead-letter detail authorization and dual control, replay identity, pause/in-flight behavior, cancellation cutoff and compensation linkage. None are claimed as executed.

No operational UI, worker, queue, reconciliation service, adapter, credential or provider was implemented or activated. No live dispatch, replay, cancellation, compensation or business mutation occurred. No tests or CI checks were run for this documentation-only increment. Business UAT remains **HOLD — NOT AUTHORIZED**.
## 22. Security threat model, privacy and audit assurance

See FUN-024-SECURITY-THREAT-MODEL.md and editable workflows/FUN-024-security-trust-boundaries.mmd for the threat register, assets, trust boundaries, security requirements and review gates. Twenty threat scenarios cover ingress forgery, tenant spoofing, confused deputy, proposal/approval tampering, maker-checker bypass, TOCTOU, duplicate effects, ambiguous outcomes, callback attacks, credential/endpoint abuse, leakage, operator abuse, audit tampering, resource exhaustion, provider drift, export leakage, compensation abuse and partial failure.

See FUN-024-DATA-CLASSIFICATION-PRIVACY-RETENTION.md and FUN-024-DATA-CLASSIFICATION.csv for proposed data classes, purpose and handling rules, minimization, retention/deletion, legal hold, provider processing and privacy evidence. Classification labels are provisional and require mapping to the enterprise-approved taxonomy. No retention periods or legal basis are invented.

See FUN-024-AUDIT-INTEGRITY-AND-EVIDENCE-ASSURANCE.md for event evidence requirements, integrity/provenance, separation of duties, evidence packet structure and audit outage recovery. No immutable/WORM store, cryptographic audit chain, formal DPIA/PIA or compliance certification is claimed.

The proposed validation catalogue now contains FA-001–FA-180 (180 scenarios). FA-156–FA-180 cover ingress authentication, trusted scope, worker authority, approval replay, maker-checker, provider account/credential boundaries, SSRF/redirects, callback authenticity/replay, audit tampering/writer separation, secret leakage, privacy overcollection, retention/legal hold, evidence export, clock integrity, audit outage, queue exhaustion, provider drift, compensation authority and security evidence completeness. None are claimed as executed.

Security, privacy and audit owner reviews remain pending. No penetration test, formal threat workshop, privacy impact assessment, security scan, audit integrity test or provider security certification was performed for this documentation-only increment. No runtime, DB, provider, credential, network, deployment or cloud changes occurred. Business UAT remains **HOLD — NOT AUTHORIZED**.

## 23. End-to-end acceptance and certification framework

See `FUN-024-END-TO-END-ACCEPTANCE-AND-CERTIFICATION.md`, `FUN-024-ACCEPTANCE-TRACEABILITY.csv` and editable `workflows/FUN-024-acceptance-certification-gates.mmd`. The framework maps every proposed control FA-001–FA-180 to a proposed test suite, test mode, minimum evidence and certification gate. It defines synthetic test-data requirements, an exact-head evidence manifest, gate exit criteria, stop conditions and candidate owner sign-offs.

The suite labels are planning groupings, not claims that matching automated test suites or fixtures already exist. All 180 control assignments are initially `NOT_EXECUTED`; the original control catalogue remains `PROPOSED`. No PASS result, test execution, security review, provider certification, accessibility review or owner approval is inferred. The proposed gates distinguish governance, contract/implementation, security, runtime/recovery, provider, UX/accessibility and final release/business acceptance. Provider certification is conditional on a separately approved provider; final business acceptance requires explicit owner authorization.

No runtime or test implementation was added. No tests, scans, penetration tests, privacy impact assessments, provider sandbox checks or visual/accessibility reviews were run. No application, DB, schema, migration, worker, queue, credential, network, provider, deployment or cloud resource changed. FUN-024 remains supplemental pending portfolio-owner decision and Business UAT remains **HOLD — NOT AUTHORIZED**.


## 24. Consolidated architecture and owner decision register

See `FUN-024-ARCHITECTURE-AND-OWNER-DECISION-REGISTER.md` and `FUN-024-DECISION-REGISTER.csv`. The register consolidates 36 decisions (D-001–D-036) across portfolio governance, action catalogue, ingress trust, schema/digest governance, maker-checker, identity, risk, provider selection/security/outcomes, persistence and transaction boundaries, operations/recovery, privacy/retention, audit integrity, UX and final business acceptance.

The register is a decision index, not an approval. All records remain OPEN, NOT_ESTABLISHED or NOT_AUTHORIZED as appropriate. It deliberately leaves business policy, thresholds, provider selection, credentials, retention periods, risk tiers, operational limits and release authority to named accountable owners. No implementation, activation or UAT authority is created by this increment.


## 25. Dependency-based implementation-readiness roadmap

See `FUN-024-IMPLEMENTATION-READINESS-ROADMAP.md`, `FUN-024-IMPLEMENTATION-READINESS-TRACKER.csv` and editable `workflows/FUN-024-implementation-readiness-roadmap.mmd`. The roadmap sequences 13 work packages (WP-00–WP-12) across portfolio governance, domain action/event truth, API/schema/digest contracts, identity/maker-checker, risk/consent/finance, DB/persistence, worker/recovery, privacy/audit, UX/accessibility, conditional provider integration, coordinated API/UI/DB implementation, verification/certification and release/business acceptance.

Dependencies are explicit; no calendar ETA or owner assignment is invented. Implementation packages remain blocked pending their required owner decisions and separate authorization. API, UI and DB maturity must remain aligned. Provider work is conditional on an approved provider selection. The final UAT/release package requires exact-candidate evidence and explicit business authorization.

No implementation, tests, scans, DB changes, migrations, provider integration, credentials, network calls, deployment or cloud resources were created or changed. FUN-024 remains supplemental pending D-001. Business UAT remains **HOLD — NOT AUTHORIZED**.


## 26. API / UI / DB contract alignment

See `FUN-024-API-UI-DB-CONTRACT-ALIGNMENT.md`, `FUN-024-API-UI-DB-ALIGNMENT-MATRIX.csv` and editable `workflows/FUN-024-api-ui-db-alignment.mmd`. The alignment increment maps 13 shared lifecycle stages and all 12 candidate business actions (BA-001–BA-012) across logical API operations, role/screen states, conceptual persistence responsibilities, authorization controls, owner decisions and proposed acceptance controls.

Logical operation labels are design placeholders, not existing HTTP routes. Database entities are conceptual responsibilities, not asserted physical table names; no target migration application is claimed. API, UI and DB maturity are recorded separately. Existing workflow execution, approval, outbox and authorization source contracts are marked PARTIAL_SOURCE only where observed; public routes, production screens, physical schema mapping and provider outcomes remain NOT_ESTABLISHED or PROPOSED.

The matrix explicitly preserves the approval-versus-dispatch distinction, immutable proposal binding, scope consistency, idempotency, expected-version concurrency, outbox at-least-once semantics, unknown-outcome reconciliation, privacy parity and D-036 transaction-boundary decisions. The 12 action candidates remain proposed and are not owner-approved. No endpoint, role, policy, table, migration, provider or external action was activated.

No runtime code, schema, migration, DB, UI implementation, test, scan, provider, credential, network, deployment or cloud resource changed. FUN-024 remains supplemental pending D-001. Business UAT remains **HOLD — NOT AUTHORIZED**.
