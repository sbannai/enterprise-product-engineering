# FUN-024 — Field-level API contract proposal and source mapping

**Status:** Documentation proposal; source-derived interface inventory, not an approved public API.
**Portfolio classification:** Supplemental to the controlled 46 pending D-001.
**Business UAT:** **HOLD — NOT AUTHORIZED**.
**Reviewed source baseline:** `main` at `4697bf7a4718b1d36c211076b4185c5b590fa273`.
**Scope:** Logical request/response DTO proposals for workflow start/transition and action proposal/decision/execution, plus mapping to source-observed persistence tables and migration files.

## 1. Contract status and interpretation

This document translates the TypeScript service input/output types and SQL constraints found in the reviewed baseline into field-level contract proposals. It does **not** establish HTTP routes, transport methods, OpenAPI publication, API gateway behavior, deployed handlers, or client compatibility. No route names or HTTP status codes are assigned here.

Labels:
- **SOURCE** — field/type or behavior is present in reviewed source.
- **PROPOSED** — transport-level representation recommended for API/UI alignment; not yet owner-approved.
- **HOST-CONTEXT** — must be supplied or verified by trusted host middleware/service context; it must not be trusted merely because a browser supplied it.
- **NOT_ESTABLISHED** — no corresponding public API or persistence mapping was established.

The source uses camelCase TypeScript contracts and snake_case PostgreSQL columns. Mapping below is explicit. A checked-in migration proves a schema definition exists in source control; it does not prove that migration was applied to any particular database.

## 2. Common envelope and trust rules

### 2.1 Proposed request envelope

| Field | Type | Requirement | Authority / validation | Status |
|---|---|---|---|---|
| tenantId | string | Required in internal service context | Derived from authenticated host context; format 2–128 characters matching `[A-Za-z0-9._-]` in relevant stores | SOURCE + HOST-CONTEXT |
| applicationId | string | Required in internal service context | Derived from authenticated host context; same identifier format | SOURCE + HOST-CONTEXT |
| actorId | string | Required in internal service context | Authenticated principal or service identity; never accept as an untrusted actor assertion | SOURCE + HOST-CONTEXT |
| correlationId | string | Required | Trusted request/correlation context; non-empty, bounded to 128 characters in storage | SOURCE |
| idempotencyKey | string | Required for mutating workflow operations and proposals | Stable across retries; 16–128 characters where enforced by persistence | SOURCE |
| requestId | string | Optional proposed transport metadata | Generated/validated by edge layer; not a source DTO field | PROPOSED |

Do not expose tenant/application selection as a client-controlled override. The host must bind the authenticated actor and authorized tenant/application scope before invoking service methods. If transport headers are used for correlation or idempotency, the mapping and trust rules require an explicit API design decision.

### 2.2 Proposed response envelope

| Field | Type | Requirement | Meaning | Status |
|---|---|---|---|---|
| data | object | Required on successful response | Operation-specific result | PROPOSED |
| correlationId | string | Required | Echo of trusted correlation context | SOURCE + PROPOSED transport |
| replayed | boolean | Required for create-proposal response | True only when an identical idempotent proposal already exists | SOURCE |
| error | object | Required on failure | Stable code, safe message and field issues; exact transport mapping not established | PROPOSED |
| error.code | string | Required on failure | Stable machine-readable disposition | PROPOSED; source has internal error codes |
| error.field | string | Optional | Field path where safe to disclose | PROPOSED |
| error.retryable | boolean | Required on failure | Only set from authoritative error classification; never infer from generic timeout | PROPOSED |

No response may expose another tenant's resource existence. Do not include secrets, authorization policy internals, raw provider credentials, or unrestricted payloads in errors.

## 3. Workflow start contract

### 3.1 Source input

Source type: `StartWorkflowInstanceInput` in `eper/packages/workflows/postgres-workflow-execution-service.ts`.

| Field | Type | Required | Constraints / meaning | Status |
|---|---|---:|---|---|
| tenantId | string | Yes | Trusted scope; validated identifier | SOURCE / HOST-CONTEXT |
| applicationId | string | Yes | Trusted scope; validated identifier | SOURCE / HOST-CONTEXT |
| actorId | string | Yes | Authenticated actor | SOURCE / HOST-CONTEXT |
| correlationId | string | Yes | Validated identifier | SOURCE |
| environment | AuditEnvironment | Yes | Audit environment enum from audit package | SOURCE |
| serviceVersion | string | No | Service provenance | SOURCE |
| workflowId | string | Yes | Workflow identifier; definition must be available in scope | SOURCE |
| idempotencyKey | string | Yes | 16–128 characters; stable on retry | SOURCE |
| businessReference | string | No | External/domain reference; max bound must be confirmed at API boundary | SOURCE |
| data | object | No | JSON object; source validation caps serialized size at 65,536 bytes | SOURCE |

**Proposed public request body:** `workflowId`, `idempotencyKey`, optional `businessReference`, optional `data`. Trusted scope, actor, environment and correlation should be injected by the host, not copied from browser input.

### 3.2 Proposed successful result

Source result type: `WorkflowInstanceRecord`.

| Field | Type | Nullable | Meaning |
|---|---|---:|---|
| instanceId | string (UUID) | No | Created workflow instance |
| tenantId / applicationId | string | No | Internal scope; include in public output only if policy allows |
| workflowId | string | No | Workflow identity |
| definitionVersion | integer | No | Pinned definition version |
| definitionDigest | string (SHA-256 hex) | No | Pinned definition digest |
| status | enum | No | Source type includes running, waiting_for_data, completed, rejected, cancelled, failed |
| currentActivityId | string | Yes | Current activity |
| businessReference | string | Yes | Domain reference |
| data | object | No | Workflow data; response projection must be permission-filtered |
| version | integer | No | Optimistic concurrency version |
| createdBy | string | No | Actor identity; disclose only when authorized |
| createdAt / updatedAt | RFC 3339 timestamp | No | Lifecycle timestamps |
| completedAt | RFC 3339 timestamp | Yes | Terminal completion timestamp |
| pendingActivityExecutionId | string | Yes | Pending activity execution reference |

**Important source/schema discrepancy to resolve:** the service record type includes `waiting_for_data`, while migration `001_workflow_execution.sql` constrains `eper_workflow_instances.status` to running/completed/rejected/cancelled/failed. The service also exposes `pendingActivityExecutionId`, which is not a column in that migration. Do not claim these are fully persisted by migration 001; resolve the mapping against the current complete migration set and runtime implementation before API approval.

## 4. Workflow transition contract

### 4.1 Source input

Source type: `TransitionWorkflowInstanceInput`.

| Field | Type | Required | Constraints / meaning | Status |
|---|---|---:|---|---|
| tenantId / applicationId | string | Yes | Trusted scope | SOURCE / HOST-CONTEXT |
| actorId | string | Yes | Authenticated actor | SOURCE / HOST-CONTEXT |
| correlationId | string | Yes | Validated identifier | SOURCE |
| environment | AuditEnvironment | Yes | Audit provenance | SOURCE |
| serviceVersion | string | No | Service provenance | SOURCE |
| instanceId | string | Yes | Workflow instance identifier | SOURCE |
| expectedVersion | integer | Yes | Optimistic concurrency guard | SOURCE |
| idempotencyKey | string | Yes | 16–128 characters; stable on retry | SOURCE |
| action | enum | Yes | submit, approve, reject or cancel | SOURCE |
| payload | object | No | Activity payload; field allow-list/required validation applies | SOURCE |
| targetActivityId | string | No | Explicit target where supported by routing rules | SOURCE |

**Proposed public request body:** `expectedVersion`, `idempotencyKey`, `action`, optional `payload`, optional `targetActivityId`. The instance identifier belongs in the resource path only after a route is designed; this document does not define that route.

### 4.2 Response and concurrency

The service returns a `WorkflowInstanceRecord` and uses expected-version concurrency and idempotency receipts. Proposed response includes the resulting instance record plus `replayed` disposition where the service can establish an identical replay. The exact current service return shape and route-level status mapping must be confirmed before OpenAPI publication.

A stale expected version is a conflict, not a retry instruction. Same idempotency key with a different request fingerprint must fail as a conflict. Never silently apply a payload to a newer version.

## 5. Business-action proposal contract

Source types: `ActionProposalEnvelope` and `ActionProposal` in `action-approval-contracts.ts`.

| Field | Type | Required | Constraints / meaning | Status |
|---|---|---:|---|---|
| proposalId | string | Yes | Non-empty identifier | SOURCE |
| proposalVersion | integer | Yes | Safe integer >= 1 | SOURCE |
| tenantId / applicationId | string | Yes | Must match trusted audit/service scope | SOURCE / HOST-CONTEXT |
| actionType | string | Yes | Registered action name; catalogue remains owner-proposed | SOURCE |
| sideEffectClass | enum | Yes | crm_mutation, external_communication, publish, audience_export, financial_commitment, other_external_action | SOURCE |
| targetType / targetId | string | Yes | Typed target identity | SOURCE |
| requestedBy | string | Yes | Requester identity; must match authenticated requester | SOURCE / HOST-CONTEXT |
| requesterType | enum | Yes | human, service or system | SOURCE |
| payload | object | Yes | JSON-compatible object; no undefined, non-finite number, cycle or non-plain object | SOURCE |
| idempotencyKey | string | Yes | Stable key; storage requires 16–128 characters | SOURCE |
| createdAt / expiresAt | RFC 3339 timestamp | Yes | Expiry must be after creation | SOURCE |
| correlationId | string | Yes | Correlation identifier | SOURCE |
| payloadHash | string (SHA-256 hex) | Yes in ActionProposal | Server-calculated canonical hash over proposal identity, scope, action, target, requester, payload, idempotency and timestamps | SOURCE; server-owned |

The client must not supply or override `payloadHash`, trusted scope, requester identity, policy version or expiry. The host calculates hash and expiry under approved policy. The current source contract accepts a general object payload; action-specific schemas, field allow-lists and canonicalization/version rules remain subject to D-002–D-006 and owner approval.

**Proposed create response:**
- `proposal`: persisted proposal envelope plus server-computed `payloadHash`.
- `replayed`: boolean indicating an identical idempotent replay.
- A changed action, target, requester or payload under the same idempotency key is a conflict, not a new proposal.

## 6. Approval decision contract

Source input: `RecordActionDecisionInput` in `postgres-action-approval-store.ts`.

| Field | Type | Required | Constraints / meaning | Status |
|---|---|---:|---|---|
| tenantId / applicationId | string | Yes | Trusted scope | SOURCE / HOST-CONTEXT |
| actorId | string | Yes | Authenticated decision actor | SOURCE / HOST-CONTEXT |
| actorType | enum | Yes | human, service or system in audit context; approval grant requires human | SOURCE |
| environment / source | enum | Yes | Audit provenance | SOURCE |
| operationName | string | Yes | Audit operation name | SOURCE |
| correlationId | string | Yes | Audit correlation | SOURCE |
| serviceVersion | string | No | Service provenance | SOURCE |
| proposalId | string | Yes | Existing proposal | SOURCE |
| proposalVersion | integer | Yes | Exact proposal version | SOURCE |
| decision | enum | Yes | approve, reject or revoke | SOURCE |
| approvalId | string | Conditional | Required for approve/revoke; server-generated/controlled | SOURCE |
| decidedAt | RFC 3339 timestamp | Yes | Decision time | SOURCE |
| expiresAt | RFC 3339 timestamp | Conditional | Required for approval grant; policy-derived | SOURCE |
| policyVersion | string | Yes | Host policy snapshot identifier | SOURCE |
| reasonCode | string | No | Structured reason; policy must define safe values | SOURCE |

An approval grant binds the exact proposal hash and version. The source gate requires a human approver distinct from the requester, matching tenant/application/proposal/hash, a valid non-expired grant, no effective revocation, execution authorization, audit availability and independent controls. Do not infer quorum, delegation, approver roles or thresholds: those remain host-policy decisions.

**Proposed decision response:** `decisionId`, nullable `approvalId`, and `decision`. Do not represent a rejection or revocation as an approval grant.

## 7. Execution request and response contract

Source input: `ExecuteApprovedActionInput`.

| Field | Type | Required | Constraints / meaning | Status |
|---|---|---:|---|---|
| tenantId / applicationId | string | Yes | Trusted scope | SOURCE / HOST-CONTEXT |
| proposalId | string | Yes | Existing proposal | SOURCE |
| proposalVersion | integer | Yes | Exact approved version | SOURCE |
| approvalId | string | Yes | Exact approval grant | SOURCE |

The worker identity, audit context, dispatcher, authorization callback and independent-control evaluator are composition-time dependencies, not caller-supplied public request fields.

Source result: `ActionExecutionClaim` with `executionId`, `approvalId`, `proposalId`, `proposalVersion`, `proposalHash`, `idempotencyKey`, status (processing/succeeded/failed), attemptCount, workerId, leaseExpiresAt and resultHash.

**Safety invariants:**
- Execution service rejects unless `dispatchEnabled === true`; the default is disabled.
- It re-fetches proposal and approval, rechecks host authorization and policy version, evaluates independent controls, then claims execution.
- The dispatcher is a host adapter; this repository does not supply a provider/CRM adapter.
- An ambiguous dispatch outcome is not proof of failure. Retain claim/lease and reconcile; do not create a new idempotency key or blindly replay.
- A successful transport/provider response is not necessarily business completion.

The proposed external API must not expose worker lease controls or allow a browser to request raw dispatch. Dispatch activation requires a separately authorized host composition decision and provider certification.

## 8. Error and conflict contract proposal

Internal source error names are not automatically public API codes. Before publishing, map them through a reviewed error registry. Candidate categories:

| Category | Example source evidence | Proposed client disposition |
|---|---|---|
| Invalid input | WORKFLOW_EXECUTION_INVALID_*; ACTION_PROPOSAL_INVALID | Field validation; no retry without correction |
| Missing resource | ACTION_PROPOSAL_NOT_FOUND; ACTION_APPROVAL_NOT_FOUND | Not found without cross-tenant disclosure |
| Scope/authorization | ACTION_EXECUTION_AUTHORIZATION_DENIED; tenant/application mismatch | Denied; do not retry until authority/context changes |
| Stale version | Workflow expected-version conflict | Conflict; reload current authorized state |
| Idempotency conflict | ACTION_PROPOSAL_IDEMPOTENCY_CONFLICT; request fingerprint mismatch | Conflict; never mutate original request |
| Approval gate | approval missing/expired/revoked/hash mismatch | Blocked; new proposal/approval only under policy |
| Execution disabled | ACTION_EXECUTION_DISABLED | Not available; no client-side workaround |
| Ambiguous external outcome | Timeout/connection uncertainty | Outcome unknown; reconciliation required, not blind retry |
| Persistence/assurance unavailable | Audit unavailable/schema not ready | Fail closed; operator investigation |

Exact HTTP status codes, retry-after behavior, public error strings, and safe field disclosure remain **NOT_ESTABLISHED**.

## 9. Source-to-persistence mapping

The companion file `FUN-024-PERSISTENCE-SOURCE-MAPPING.csv` records the source tables, migration paths and mapping limits. Principal observed relationships:

- Workflow definition, instance, transition and idempotency ledger: `eper/packages/workflows/migrations/001_workflow_execution.sql`.
- Workflow outbox event and mutable delivery projection: `eper/packages/workflows/migrations/006_workflow_outbox.sql`.
- Action proposal, approval grant/decision, execution claim/event tables: `eper/packages/workflows/migrations/007_action_approval_execution_ledger.sql`.
- Outbox dead-letter replay audit: `eper/packages/workflows/migrations/008_workflow_outbox_replay_audit.sql`.
- Outbox claim-generation fencing: `eper/packages/workflows/migrations/016_workflow_outbox_claim_generation.sql`.
- Audit event append integration is source-observed through `appendAuditEventInTransaction`; exact physical audit table and migration mapping require separate audit-package verification.

These are source-control mappings only. No database connection, schema introspection, migration-ledger query or migration application was performed for this increment.

## 10. Open decisions and exit evidence

| Decision / work | Required before | Current disposition |
|---|---|---|
| D-001 portfolio disposition for FUN-024 | Portfolio inclusion/count | OPEN; supplemental classification retained |
| D-002 action inventory and side-effect classification | Action API/schema approval | OPEN; BA-001–BA-012 are candidates |
| D-003 target identity and version ownership | Target-specific request schema | OPEN |
| D-004 trusted ingress and scope derivation | Any API exposure | OPEN |
| D-005 schema versioning and compatibility | Schema publication | OPEN |
| D-006 canonical payload/hash rules | Proposal interoperability | OPEN; source hash exists, external compatibility policy not approved |
| D-007–D-011 identity, approval roles, maker-checker, delegation/quorum | Approval API policy | OPEN; source enforces human approver != requester but host policy is unresolved |
| D-021/D-036 persistence and transaction boundary | DB/API implementation contract | OPEN; source mapping is not transaction approval |
| D-022–D-025 retry/replay/reconciliation/compensation | Execution API and runbooks | OPEN |
| Migration ledger and schema introspection | Claim that target DB has schema | NOT RUN |
| OpenAPI/route/contract tests | Public API readiness | NOT CREATED / NOT RUN |
| UI role journeys and responsive states | API/UI parity | INCOMPLETE |
| Native editable design source, PDF/PNG exports, visual/accessibility review | UI/UX completion | PENDING |

## 11. Non-claims and guardrails

- No public HTTP endpoint, OpenAPI document, API gateway route or production UI was created or verified.
- No physical DB migration was applied or inspected at runtime.
- No tests, contract tests, schema introspection, security scans, provider sandbox tests or visual/accessibility reviews were run in this increment.
- No application code, schema, migration, database, worker, queue, provider, credential, network, deployment or cloud resource was changed.
- All 12 business actions remain proposed; no adapter or side effect is authorized.
- API, UI and DB maturity remain separate; no layer is declared complete.
- Business UAT remains **HOLD — NOT AUTHORIZED**.
