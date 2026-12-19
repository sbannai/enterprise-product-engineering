# FUN-024 — Business action payload, validation and recovery contracts

**Status:** Proposed versioned contracts for owner review. These are design schemas, not deployed API schemas or TypeScript runtime types.  
**Catalogue dependency:** BA-001–BA-012 in `FUN-024-BUSINESS-ACTION-CATALOGUE.csv`.  
**Security boundary:** Trusted tenant/application/actor scope is derived by the host. Client-supplied scope, side-effect classification, approval status and risk tier are never authoritative.

## 1. Contract envelope

Every action proposal uses the common EPER proposal envelope already present in the reviewed approval contract, with a versioned action-specific payload:

| Field | Type | Required | Validation / authority |
|---|---|---:|---|
| `proposalId` | opaque ID | Yes | Server-generated or host-authorized unique identifier |
| `proposalVersion` | positive integer | Yes | Monotonically increases on material change |
| `tenantId` | opaque ID | Yes | Derived from trusted host context; reject mismatch |
| `applicationId` | opaque ID | Yes | Derived from trusted host context; reject mismatch |
| `actionType` | registered string | Yes | Exact catalogue action ID and version mapping |
| `sideEffectClass` | enum | Yes | Platform/domain catalogue mapping; never client-selected |
| `targetType`, `targetId` | typed reference | Yes | Stable target identity, tenant/application scoped |
| `requestedBy`, `requesterType` | actor identity/type | Yes | Authenticated identity and actor type |
| `payload` | action-specific object | Yes | Schema-versioned, allow-listed, canonicalizable |
| `idempotencyKey` | opaque key | Yes | Stable across retries of same logical operation |
| `createdAt`, `expiresAt` | RFC 3339 timestamp | Yes | Server time; expiry later than creation |
| `correlationId` | opaque ID | Yes | End-to-end trace identity |
| `payloadHash` | SHA-256 hex | Derived | Canonical hash of exact proposal envelope content per approval contract |

Additional recommended metadata (subject to common contract owner approval): `actionSchemaVersion`, `businessPurpose`, `sourceEventId`, `causationId`, `expectedTargetVersion`, `policyVersion`, `consentReference`, `dataClassification`. These are proposed extensions; they are not claimed present in the current TypeScript interface.

## 2. Common validation rules

1. Validate envelope shape, exact action type, schema version and side-effect mapping before persistence.
2. Derive tenant, application, actor and authorization context from trusted host identity; reject payload/context disagreement.
3. Validate target existence and scope without leaking cross-tenant object existence.
4. Reject unknown fields unless an explicitly versioned compatibility rule allows them. Reject duplicate JSON keys at ingress where parser support permits.
5. Reject non-finite numbers, unsupported object prototypes, cyclic values, undefined values, invalid timestamps, malformed identifiers and non-canonical data.
6. Enforce owner-defined bounds for string lengths, array counts, payload bytes, record counts, amount precision and export volume. Numeric limits remain open until approved.
7. Normalize only fields whose semantics are explicitly defined. Do not silently trim, coerce currencies, change time zones, infer recipient, or substitute target identifiers.
8. Exclude credentials, access tokens, full payment instrument data and unnecessary personal data from payload, logs and audit metadata.
9. Bind every approval to exact proposal ID, version, payload hash, tenant/application scope and policy version.
10. Revalidate target state, policy, consent and independent controls immediately before dispatch.
11. A material payload, target, recipient, amount, content, purpose or scope change creates a new proposal version and invalidates prior approval unless a formally approved compatibility policy says otherwise.
12. Persist a durable idempotency identity before crossing an external side-effect boundary.

## 3. Action-specific proposed payload contracts

The following fields are illustrative contract shapes. Canonical domain field names, data types and constraints require domain-owner approval.

### BA-001 — Create/update customer record
- Required: `operation` (create/update), `customerReference` for update, `fieldPatch` (allow-listed object), `businessPurpose`, `sourceReference`.
- Conditional: `expectedTargetVersion` for update; explicit dedupe key for create.
- Reject: arbitrary field names, immutable identifiers in patch, cross-tenant target, stale expected version, empty patch, unsupported null semantics.
- Idempotency: same key + same canonical payload returns original operation disposition; same key + different payload is conflict.
- Recovery: query by provider operation/reference before retry; restore fields only if safe and version-compatible.

### BA-002 — Change customer lifecycle/status
- Required: `customerReference`, `fromState`, `toState`, `reasonCode`, `effectiveAt`.
- Conditional: `expectedTargetVersion`, transition evidence reference.
- Reject: transition absent from domain state machine, caller-supplied current state inconsistent with authoritative record, stale version, invalid effective time.
- Idempotency: key binds customer, from/to states, effective time and reason.
- Recovery: reconcile authoritative current state; compensating transition only if domain state machine allows it.

### BA-003 — Assign owner/work queue
- Required: `targetReference`, `targetKind`, `newOwnerReference` or `queueReference`, `reasonCode`.
- Conditional: `expectedTargetVersion`, `effectiveAt`.
- Reject: owner/queue outside tenant/application scope, invalid membership, ambiguous owner/queue combination, stale assignment version.
- Idempotency: key binds target and exact assignment.
- Recovery: inspect current assignment; restore previous owner only if no intervening legitimate assignment occurred.

### BA-004 — Create case/ticket/follow-up
- Required: `recordKind`, `subject`, `description`, `priority`, `sourceReference`, `dedupeKey`.
- Conditional: `ownerReference`, `dueAt`, `category`, `attachments` references.
- Reject: unsupported priority/category, oversized or unsafe content, inaccessible attachments, duplicate source/dedupe identity.
- Idempotency: dedupe key scoped to tenant/application and source event; duplicate returns original record reference.
- Recovery: search by durable dedupe key before retry; duplicate closure is a separate audited action.

### BA-005 — Send external communication
- Required: `recipientReference`, `channel`, `templateId` and `templateVersion` or approved `contentDigest`, `purpose`, `consentReference`.
- Conditional: `locale`, `scheduledAt`, approved variable map.
- Reject: recipient substitution, missing/withdrawn consent where required, unapproved channel/template, untrusted free-form content, policy/approval hash mismatch.
- Idempotency: one stable send intent per recipient/channel/content/template/version; provider dedupe behavior must be verified.
- Recovery: query delivery/provider status; ambiguous send is reconciled, never retried with a new key. Messages are not assumed retractable.

### BA-006 — Send internal notification
- Required: `recipientScope`, `notificationType`, `templateVersion` or `contentDigest`, `sourceEventId`.
- Conditional: `deepLinkReference`, `expiryAt`.
- Classification: internal platform delivery may not be an external side effect; if a channel/recipient crosses an external boundary, reclassify to `external_communication` and apply BA-005 controls.
- Reject: unbounded broadcast, recipient scope escalation, unsafe deep link, duplicate notification event.
- Idempotency: event + recipient + channel + template version.
- Recovery: inspect notification delivery ledger; do not equate queued with delivered.

### BA-007 — Publish content/campaign
- Required: `contentReference`, `contentVersion` or `contentDigest`, `destinationReference`, `audienceReference`, `publishMode`.
- Conditional: `scheduledAt`, `withdrawalPlanReference`, moderation evidence.
- Reject: content mutation after approval, destination/audience substitution, missing moderation/rights evidence, unauthorized schedule.
- Idempotency: publish intent bound to destination, audience and immutable content version.
- Recovery: query authoritative publication status; withdrawal/unpublish is a separate compensating action and does not erase cached or copied content.

### BA-008 — Export audience/customer data
- Required: `purpose`, `dataCategories`, `filterDefinition`, `destinationReference`, `retentionPolicyReference`, `authorizationReference`.
- Conditional: `maximumRecords`, `expiryAt`, `deletionEvidenceRequirement`.
- Reject: broad/unbounded filter, unauthorized data category, unapproved destination, missing purpose/retention, volume beyond owner-defined bound.
- Idempotency: export job ID + immutable query/filter digest + destination; duplicate request returns same job.
- Recovery: stop/revoke job if possible, inventory generated copies, execute approved deletion/containment and retain evidence. Copies cannot be assumed recalled.

### BA-009 — Create/amend financial commitment
- Required: `operation`, `businessReference`, `beneficiaryReference`, `amount`, `currency`, `termsReference`, `reasonCode`.
- Conditional: `expectedTargetVersion`, budget/limit authorization reference.
- Reject: floating-point monetary representation, invalid currency precision, beneficiary substitution, stale amount/terms, missing independent finance controls.
- Idempotency: key binds business reference, operation, beneficiary, amount, currency and terms digest.
- Recovery: reconcile authoritative ledger/provider state; reverse through a distinct compensating transaction, never silent deletion.

### BA-010 — Cancel/refund/credit
- Required: `originalTransactionReference`, `operation`, `amount`, `currency`, `reasonCode`, `businessReference`.
- Conditional: `partialOperationReference`, `expectedSettlementState`, `limitAuthorizationReference`.
- Reject: amount greater than eligible refundable/creditable balance, currency mismatch, already reversed amount, invalid settlement state, missing finance approval.
- Idempotency: key binds original transaction, operation, amount, currency and reason.
- Recovery: query original and compensation ledger; represent partial completion distinctly; never report full refund when only partial settlement is authoritative.

### BA-011 — Other external business operation
- Required: registered `actionType`, `actionSchemaVersion`, typed `targetReference`, `businessPurpose`, `expectedOutcome`, idempotency key.
- Conditional: action-specific fields defined by domain-owned schema.
- Reject: generic untyped payload, missing domain owner, absent side-effect class, no idempotency or outcome contract, no recovery owner.
- Idempotency/recovery: cannot be standardized until the domain adapter contract is approved. No activation before complete contract review.

### BA-012 — Read/generate report
- Required: `reportId`, authorized `filters`, `scopeReference`, `asOf`.
- Conditional: `outputFormat`, `exportDestination`, `retentionPolicyReference`.
- Reject: unauthorized dataset/fields, query scope expansion, unsafe formula-bearing exports, export to unapproved destination.
- Classification: on-platform read-only result remains read-only; exporting customer/audience data is reclassified as `audience_export` and must pass BA-008 gates.
- Idempotency: report request identity may be deduplicated for workload control; export job requires durable job identity and destination binding.
- Recovery: read requests may be repeated; exports require job status and artifact cleanup evidence.

## 4. Idempotency contract

| Boundary | Key identity | Duplicate behavior | Conflict behavior |
|---|---|---|---|
| Ingress event | source + event ID | Return existing accepted intent | Same identity with different event digest -> quarantine |
| Proposal create | tenant + application + requester + client intent key | Return existing proposal/version | Key reused with different canonical request -> conflict |
| Approval decision | proposal ID/version/hash + approver + decision intent | Return existing decision | Conflicting decision requires explicit policy flow |
| Execution claim | proposal ID/version + approval ID + execution identity | Return existing execution state | Competing claim rejected/fenced |
| Provider dispatch | execution ID + stable provider idempotency key | Provider returns original operation/result | Same key/different payload -> hard conflict |
| Callback/outcome | provider + provider operation/event ID | Deduplicate and preserve original | Conflicting authoritative result -> reconciliation case |
| Compensation | original execution + compensation intent ID | Return existing compensation | New amount/scope requires a new approved compensation |

Keys must be opaque, unguessable where exposed, scoped, durable for the full provider dedupe/reconciliation horizon, and never regenerated on retry. Retention horizons must be agreed with each provider; no universal duration is assumed.

## 5. Stable error taxonomy

| Error code | Meaning | Retry? | Required handling |
|---|---|---|---|
| `ACTION_TYPE_UNKNOWN` | Action not registered | No | Reject and request catalogue registration |
| `ACTION_SCHEMA_UNSUPPORTED` | Schema version unsupported | No | Compatibility review or client correction |
| `ACTION_PAYLOAD_INVALID` | Shape/type/constraint violation | No | Return field-level safe diagnostics |
| `ACTION_FIELD_NOT_ALLOWED` | Unknown or forbidden field | No | Reject; security audit |
| `ACTION_SCOPE_DENIED` | Tenant/application/target scope denied | No | Deny without object-existence leakage |
| `ACTION_TARGET_NOT_FOUND` | Target absent in authorized scope | Usually no | Verify reference; avoid cross-scope disclosure |
| `ACTION_TARGET_VERSION_STALE` | Expected version no longer current | No blind retry | Refresh and create new proposal/version |
| `ACTION_CLASSIFICATION_MISMATCH` | Payload/action does not match registered class | No | Reject and domain review |
| `ACTION_POLICY_UNAVAILABLE` | Required policy cannot be evaluated | Conditional after recovery | Fail closed; retry policy read only |
| `ACTION_APPROVAL_REQUIRED` | Required approval absent/invalid | No dispatch | Route to approval flow |
| `ACTION_CONSENT_INVALID` | Required consent/purpose invalid | No | Resolve consent and create fresh proposal if needed |
| `ACTION_IDEMPOTENCY_CONFLICT` | Same key, different request digest | No | Quarantine and investigate |
| `ACTION_RATE_OR_LIMIT_EXCEEDED` | Owner-defined bound exceeded | Only after policy permits | Backoff or owner escalation |
| `ACTION_PROVIDER_REJECTED` | Authoritative provider rejection | Usually no | Record rejection; correct request through new proposal |
| `ACTION_PROVIDER_TIMEOUT_AMBIGUOUS` | Provider may have applied action | No new-key retry | Reconcile using same operation identity |
| `ACTION_PROVIDER_UNAVAILABLE_PRE_DISPATCH` | Failure proven before dispatch | Conditional | Bounded retry with same key |
| `ACTION_OUTCOME_UNVERIFIED` | Transport accepted but business outcome not authoritative | No completion claim | Await callback/query/reconciliation |
| `ACTION_COMPENSATION_REQUIRED` | Original action needs separate corrective action | No automatic undo | Open governed compensation proposal |
| `ACTION_COMPENSATION_PARTIAL` | Compensation incomplete | No completion claim | Escalate to domain/finance owner |
| `ACTION_AUDIT_UNAVAILABLE` | Mandatory audit path unavailable | No | Fail closed |
| `ACTION_CONFIGURATION_DISABLED` | Adapter/dispatch not enabled | No | Remain not dispatched; authorized change process |

The taxonomy is proposed. Existing runtime error codes may differ; do not imply these are already emitted by code.

## 6. Retry and recovery rules

- Retry only failures proven to occur before dispatch or operations proven idempotent by the receiver.
- Use bounded attempts, backoff and jitter as an adapter policy; exact values require owner approval.
- An ambiguous timeout is not a failure result. Preserve execution identity and lease/reconciliation state.
- Do not release/reclaim execution in a way that permits a second external operation with a different key.
- Provider transport acceptance is not authoritative business completion.
- A callback must be authenticated, scoped, replay-protected and correlated to the expected provider operation.
- Reconciliation must be idempotent and retain original and corrective evidence.
- Compensation is a new action with its own proposal, policy, approval, idempotency key and audit chain.
- Operator replay requires explicit permission and evidence review; no manual database mutation is a recovery procedure.

## 7. Contract compatibility and schema evolution

- Version each action schema independently from the common proposal envelope and provider adapter.
- Additive optional fields may be backward-compatible only if unknown-field behavior and canonical hashing are explicitly specified.
- Removing/renaming fields, changing units/precision, recipient semantics, target identity, side-effect class or required controls is breaking.
- Never reinterpret an existing proposal under a new schema silently. Persist the exact schema version and digest used at approval.
- Reapproval is required when a material change alters the approved business effect.
- Provider adapter version and mapping digest should be recorded with dispatch evidence where the adapter exists.

## 8. Evidence required before any implementation/activation
- Owner-approved JSON Schema (or equivalent typed contract) for every action and version.
- Positive/negative schema validation fixtures, fuzz/boundary tests and canonical hash tests.
- Tenant/application/target isolation tests and field allow-list evidence.
- Duplicate/replay/conflict tests at ingress, proposal, approval, execution and provider boundaries.
- Provider sandbox proof of idempotency semantics and dedupe retention.
- Timeout/crash/callback race evidence and authoritative outcome reconciliation.
- Privacy/security review of payload, logs, audit and retention.
- Domain-approved compensation playbooks and operational ownership.
- Exact-head CI evidence, release controls and separate activation authorization.

## 9. Explicit status

No runtime schema, API, provider adapter, credentials, database migration, test fixture or dispatch capability was added by this documentation increment. The contracts are proposals pending domain/security/finance/privacy/integration review. No external business action occurred. Business UAT remains **HOLD — NOT AUTHORIZED**.
