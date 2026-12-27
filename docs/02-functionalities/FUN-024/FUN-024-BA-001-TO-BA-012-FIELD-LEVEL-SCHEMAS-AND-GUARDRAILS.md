# FUN-024 — BA-001–BA-012 field-level payload schemas, privacy and authorization rules

**Status:** Proposed design contract for accountable owner review. Not an approved API schema, deployed validator, role grant, privacy decision or provider contract.
**Scope:** All 12 candidate business actions. This document supplements, and does not replace, `FUN-024-ACTION-PAYLOAD-FIELD-MATRIX.csv`, `FUN-024-ACTION-PAYLOAD-VALIDATION-AND-RECOVERY-CONTRACTS.md`, the data classification register and the role permission matrix.
**Portfolio:** FUN-024 remains supplemental and outside the controlled 46 pending D-001.
**Baseline:** Source and documentation reviewed on the existing PR #535 branch; field semantics below are proposed unless explicitly marked source-observed.
**UAT:** **HOLD — NOT AUTHORIZED**.

## 1. Contract conventions

### 1.1 Schema envelope

Every candidate action payload is an object identified by:
- `actionId`: one of BA-001 through BA-012, resolved from the server-side catalogue; not trusted from an untrusted body.
- `actionSchemaVersion`: proposed immutable version string. The current catalogue's `1.0` labels are draft identifiers, not registered schema versions.
- `payload`: action-specific allow-listed object.
- `targetType` and `targetId`: server-resolved typed target reference, tenant/application scoped.
- `businessPurpose`: controlled purpose code or approved bounded text as specified below.
- `idempotencyKey`: stable opaque intent key. The host creates or validates it; retries reuse the same key.
- `expectedTargetVersion`: required for mutable targets when the authoritative domain supports version checks.
- `payloadHash`: computed by trusted service from the canonical proposal envelope; never accepted as client authority.

The common approval envelope's tenant/application/requester/correlation/timestamps remain host-owned. Do not duplicate or override those values inside the action payload.

### 1.2 Type and encoding rules

| Type | Proposed canonical representation | Validation |
|---|---|---|
| Opaque reference | String | Non-empty, bounded by owner-approved maximum, syntax validated by owning domain; never dereferenced outside tenant/application scope |
| Enum | String | Exact member of versioned server-side catalogue; no case folding or unknown-value fallback |
| Bounded text | Unicode string | UTF-8 byte and character limits must be set by domain owner; reject control characters except explicitly allowed whitespace; output-encode on display |
| RFC3339 timestamp | String with timezone | Parse strictly; preserve instant; reject timezone-less/local timestamps and invalid calendar dates |
| Version token | Positive integer or opaque ETag | Must match authoritative target version; no client-side coercion |
| Decimal amount | Decimal string | Never IEEE-754 binary float; exact scale and rounding determined by ISO 4217 and finance policy |
| SHA-256 digest | Lowercase 64-character hex | Server-computed from immutable content bytes or canonical representation |
| Bounded array | JSON array | Non-empty where required; unique elements; max item count and per-item bounds owner-defined |
| Versioned object | JSON object | Strict allow-list, explicit schema version, bounded depth/size; reject unknown properties |
| Boolean | JSON boolean | No string/number coercion |

Where no approved numeric maximum, length, amount threshold, array size, retention horizon or time window exists, the schema must not invent one. Such limits are **BLOCKED_PENDING_OWNER_VALUE**. A validator must fail closed until a safe approved value is configured.

### 1.3 Classification labels

The labels below refer to the provisional taxonomy in `FUN-024-DATA-CLASSIFICATION.csv`; that taxonomy itself is pending owner approval (D-026):
- **INTERNAL:** DATA-001 and workflow metadata where no confidential fields are embedded.
- **CONFIDENTIAL:** DATA-002, DATA-004, DATA-006, DATA-008, DATA-009, DATA-012.
- **CONFIDENTIAL_OR_RESTRICTED:** DATA-005 and DATA-010.
- **RESTRICTED:** DATA-007; credentials, tokens and private keys are prohibited from action payloads, logs and audit records.
- **DERIVED_CLASSIFICATION:** inherits the highest classification of included fields/data categories; DATA-014 exports inherit their included data.

These are provisional handling labels, not a legal classification decision or lawful-basis determination.

### 1.4 Authorization model

The existing source authorization operations are `view_queue`, `view_proposal`, `create_proposal`, `approve_proposal`, `reject_proposal`, `revoke_approval` and `execute_proposal`. The persona matrix is proposed only; it grants no access.

For every action:
1. Authenticate the human/service principal at the host boundary.
2. Derive tenant/application scope from trusted identity/session context; reject body/header scope mismatch.
3. Authorize operation + action ID + target type + target ID + side-effect class + requested data categories + environment.
4. Resolve target and related references under the same authorized scope; avoid cross-scope existence leaks.
5. Evaluate policy, consent and independent controls at proposal time and again immediately before dispatch.
6. Require a fresh approval bound to proposal ID, version, exact hash, scope and policy version where the owner-approved action policy requires it.
7. Enforce maker/checker separation, eligible approver, quorum and delegation only as approved by D-007–D-010. Do not infer role names or thresholds.
8. Record allow/deny decision and correlation in the approved audit mechanism. If mandatory authorization, audit or policy evaluation is unavailable, fail closed.

Execution workers do not inherit human privileges. A service identity may execute only the exact approved proposal and must not create, approve, broaden or reinterpret it.

## 2. BA-001 — Create or update customer record

**Side-effect class:** `crm_mutation` (candidate; D-002/D-012). **Target:** customer account/contact. **Classification:** customer reference DATA-004 CONFIDENTIAL; fieldPatch DATA-005 CONFIDENTIAL_OR_RESTRICTED; purpose DATA-006/INTERNAL depending approved vocabulary; source reference DATA-004 CONFIDENTIAL.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| operation | enum, required | Exactly `create` or `update`; no inferred default | Server catalogue; INTERNAL |
| customerReference | opaque reference, conditional | Required for update; must resolve to one authorized customer; absent for create unless owner defines upsert semantics | Domain customer store; DATA-004 CONFIDENTIAL |
| fieldPatch | strict object, required | Non-empty; allow-listed mutable fields only; reject immutable IDs, tenant/application fields, computed/system fields, unknown keys and unsupported null semantics; each property uses its domain type/enum/length constraints | Domain schema; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| expectedTargetVersion | version token, conditional | Required for update when supported; exact match required; stale value returns conflict and requires fresh proposal | Domain store; INTERNAL |
| businessPurpose | registered purpose, required | Must be permitted for customer maintenance; bounded controlled value; no free-form sensitive details | Policy/domain catalogue; DATA-006 CONFIDENTIAL |
| sourceReference | typed reference, required | Must resolve within scope and be readable by requester; immutable reference | Source system; DATA-004 CONFIDENTIAL |
| dedupeKey | opaque key, create conditional | Stable for logical create; generated/validated by host; unique within approved scope | Host/source; DATA-009 CONFIDENTIAL |

**Authorization constraint:** create/update customer permission must be separately approved by domain owner; field-level write allow-list and record segment/tenant scope must both pass. Elevated fields require separate policy. Requester cannot set tenant, application, owner-of-record or audit fields unless explicitly permitted by domain schema.

**Negative cases:** unknown patch field; attempt to patch tenantId/customerId/createdBy; empty patch; null used to clear a non-nullable field; invalid enum/format; cross-tenant customer reference; stale version; same dedupe key with different canonical payload; payload containing token/secret; missing purpose or source reference.

## 3. BA-002 — Change customer lifecycle status

**Side-effect class:** `crm_mutation`. **Target:** customer account. **Classification:** customer reference DATA-004 CONFIDENTIAL; reason DATA-006 CONFIDENTIAL; embedded workflow fields inherit DATA-003.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| customerReference | opaque reference, required | Authorized target; same tenant/application | Domain store; DATA-004 CONFIDENTIAL |
| fromState | enum, required | Must equal authoritative current state at transition boundary; caller assertion alone is insufficient | Domain state machine; INTERNAL |
| toState | enum, required | Must be a registered target state and legal edge from current state | Domain state machine; INTERNAL |
| reasonCode | registered enum, required | Active reason code valid for exact transition; free-form reason not accepted by default | Domain catalogue; DATA-006 CONFIDENTIAL |
| effectiveAt | RFC3339, required | Timezone-aware; must satisfy owner-defined past/future scheduling rules | Server/domain policy; INTERNAL |
| expectedTargetVersion | version token, conditionally required | Must match authoritative state version; stale value conflicts | Domain store; INTERNAL |
| evidenceReference | typed reference, conditional | Required only for transitions whose approved policy demands evidence; evidence scope checked | Domain evidence; DATA-012 CONFIDENTIAL |

**Authorization constraint:** authorize the exact transition edge, not generic status-write access. Recheck current state and transition eligibility transactionally. High-impact transitions may require independent approval under D-009; no threshold is assumed.

**Negative cases:** illegal state edge; fromState differs from actual state; stale version; unregistered reason; timezone-less effectiveAt; prohibited retroactive/future effective time; missing mandatory evidence; target out of scope; repeated key with changed destination state.

## 4. BA-003 — Assign owner or work queue

**Side-effect class:** `crm_mutation`. **Target:** case/task/customer work item. **Classification:** target and owner references DATA-004 CONFIDENTIAL; reason DATA-006 CONFIDENTIAL.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| targetReference | typed reference, required | Target must exist in authorized scope and support assignment | Domain store; DATA-004 CONFIDENTIAL |
| targetKind | enum, required | Registered assignable target type | Domain catalogue; INTERNAL |
| newOwnerReference | typed reference, conditional | Must identify active eligible member in target scope; cannot be combined with queue unless policy defines it | Identity service; DATA-004 CONFIDENTIAL |
| queueReference | typed reference, conditional | Must identify active queue in scope; queue membership/routing rules checked | Domain store; DATA-004 CONFIDENTIAL |
| reasonCode | registered enum, required | Approved assignment reason | Domain catalogue; DATA-006 CONFIDENTIAL |
| expectedTargetVersion | version token, conditional | Required where target supports concurrency; exact current version | Domain store; INTERNAL |
| effectiveAt | RFC3339, conditional | Scheduling permitted only where domain supports it | Server/domain policy; INTERNAL |

**Authorization constraint:** require assignment permission for target kind and destination owner/queue; verify the actor may move work both out of current scope and into destination scope. A queue admin role does not imply customer-record write or approval authority.

**Negative cases:** neither or both destination fields supplied where mutually exclusive; inactive/non-member owner; queue outside application; caller cannot access source work; stale assignment version; target in terminal state; invalid reason; same key changed destination.

## 5. BA-004 — Create case, ticket or follow-up

**Side-effect class:** `crm_mutation`. **Target:** case/ticket/task. **Classification:** source and owner references DATA-004 CONFIDENTIAL; subject/description DATA-005 CONFIDENTIAL_OR_RESTRICTED depending content; attachments inherit referenced data class.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| recordKind | enum, required | Registered case/ticket/task kind; no free-form type | Domain catalogue; INTERNAL |
| subject | bounded text, required | Owner-approved length/encoding; reject control chars and markup injection; output encode | Requester; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| description | bounded text, required | Owner-approved byte/character limits; sanitize rendering; prohibit secrets and unnecessary personal/special-category data | Requester; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| priority | enum, required | Registered priority; caller cannot self-escalate outside policy | Domain catalogue; INTERNAL |
| sourceReference | typed reference, required | Authorized source event/object; idempotency identity bound to source | Source system; DATA-004 CONFIDENTIAL |
| dedupeKey | opaque key, required | Stable host/source-generated key; tenant/application scoped | Host/source; DATA-009 CONFIDENTIAL |
| ownerReference | typed reference, conditional | Must be active and eligible for record kind | Identity service; DATA-004 CONFIDENTIAL |
| dueAt | RFC3339, conditional | Must satisfy owner-defined calendar/timezone/business-hour rules | Domain policy; INTERNAL |
| attachmentReferences | bounded array of typed refs, conditional | Each object authorized, malware/scan state accepted by domain, no raw bytes in payload | Asset service; classification inherited |

**Authorization constraint:** separate create-case permission from assignment permission. The actor must be permitted to create the selected record kind and link the source object. Attachment access must be independently authorized.

**Negative cases:** unknown record kind/priority; oversized subject/description; markup/script payload; secret or unnecessary PII; duplicate dedupe key with different content; inaccessible source; attachment pending/rejected scan; inactive owner; invalid dueAt; attachment reference from another tenant.

## 6. BA-005 — Send external communication

**Side-effect class:** `external_communication`. **Target:** recipient/channel/message. **Classification:** recipient DATA-004 CONFIDENTIAL; content DATA-005 CONFIDENTIAL_OR_RESTRICTED; consent reference DATA-006/DATA-012 CONFIDENTIAL; provider request DATA-010 CONFIDENTIAL_OR_RESTRICTED.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| recipientReference | typed reference, required | Verified recipient; resolve channel address server-side; no raw address substitution | Identity/customer directory; DATA-004 CONFIDENTIAL |
| channel | enum, required | Must be enabled and approved for purpose/recipient | Policy catalogue; INTERNAL |
| templateId | typed reference, conditional | Required for templated content; registered template only | Content system; INTERNAL |
| templateVersion | immutable version, conditional | Required with templateId; exact approved version pinned | Content system; INTERNAL |
| contentDigest | SHA-256, conditional | Required for approved immutable content snapshot when no template; server-computed | Server; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| purpose | registered purpose, required | Permitted purpose for channel and recipient relationship | Privacy/business policy; DATA-006 CONFIDENTIAL |
| consentReference | typed reference, required where applicable | Must be current for recipient + channel + purpose at dispatch; withdrawal rechecked | Consent system; DATA-006 CONFIDENTIAL |
| locale | enum, conditional | Approved locale/template variant | Content system; INTERNAL |
| scheduledAt | RFC3339, conditional | Must fall within owner-approved scheduling window; recheck consent at dispatch | Server; INTERNAL |
| approvedVariables | strict object, conditional | Template allow-list only; validate each value and classification | Content system; DATA-005 CONFIDENTIAL_OR_RESTRICTED |

**Authorization constraint:** separate permission for proposal, approval and dispatch. Verify recipient relationship, purpose, consent/opt-out, channel, template and exact content snapshot at execution. No approval can authorize recipient/content substitution. External send should be treated as practically irreversible.

**Negative cases:** recipient mismatch; invalid/withdrawn consent; purpose not allowed; template unapproved or changed after approval; digest mismatch; channel disabled; free-form content bypass; template variable injection; duplicate send with new key; ambiguous provider timeout; provider accepted but delivery not confirmed; dispatch attempted while disabled.

## 7. BA-006 — Send internal notification

**Side-effect class:** provisional `external_communication_if_external_boundary`; reclassify as `external_communication` if any recipient/channel crosses an external boundary. **Target:** bounded user/group/channel. **Classification:** recipient scope DATA-002/DATA-004 CONFIDENTIAL; message DATA-005 CONFIDENTIAL_OR_RESTRICTED; source event DATA-003 INTERNAL_OR_CONFIDENTIAL.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| recipientScope | typed scope reference, required | Explicit bounded set/group; server resolves current membership and caps recipients at owner-approved maximum | Identity service; DATA-002 CONFIDENTIAL |
| notificationType | registered enum/string, required | Registered event/notification purpose; no arbitrary type | Catalogue; INTERNAL |
| templateVersion | immutable version, conditional | Approved template and exact version | Content system; INTERNAL |
| contentDigest | SHA-256, conditional | Server-computed if immutable content snapshot used | Server; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| sourceEventId | opaque event ID, required | Stable authenticated source event; dedupe key derived from source event and recipient | Event source; DATA-003 INTERNAL_OR_CONFIDENTIAL |
| deepLinkReference | typed reference, conditional | Internal allow-listed route; access rechecked on open; no embedded bearer token | Host router; DATA-004 CONFIDENTIAL |
| expiryAt | RFC3339, conditional | Owner-approved notification expiry; timezone-aware | Server; INTERNAL |

**Authorization constraint:** sender must have permission for notification type and bounded recipient group. Recipient membership is checked at send time. If SMS/email/external messaging is used, BA-005 consent, recipient and provider requirements apply.

**Negative cases:** unbounded broadcast; recipient scope expansion; recipient membership changed after approval; unknown notification type; unapproved template; cross-tenant deep link; bearer token in link; duplicate sourceEventId; external channel mislabeled internal; queued status represented as delivered.

## 8. BA-007 — Publish content or campaign

**Side-effect class:** `publish`. **Target:** content/campaign/destination. **Classification:** content DATA-005 CONFIDENTIAL_OR_RESTRICTED; audience DATA-004/005 CONFIDENTIAL_OR_RESTRICTED; destination DATA-008 CONFIDENTIAL.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| contentReference | typed reference, required | Authorized immutable content object | Content system; DATA-005 |
| contentVersion | immutable version, conditional | Required when digest omitted; exact version pinned | Content system; DATA-005 |
| contentDigest | SHA-256, conditional | Server-computed digest; exactly matches immutable approved content | Server; DATA-005 |
| destinationReference | typed reference, required | Approved tenant/application destination and channel | Platform catalogue; DATA-008 CONFIDENTIAL |
| audienceReference | typed reference, required | Bounded authorized audience; resolve membership under approved policy | Audience service; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| publishMode | enum, required | Registered immediate/scheduled mode | Policy catalogue; INTERNAL |
| scheduledAt | RFC3339, conditional | Required for scheduled mode; permitted schedule window | Server; INTERNAL |
| withdrawalPlanReference | typed reference, conditional | Required where owner policy mandates withdrawal procedure; does not promise recall of copies | Domain owner; DATA-012 CONFIDENTIAL |
| moderationEvidenceReference | typed reference, conditional | Required for content categories subject to moderation; approved evidence state | Moderation system; DATA-012 CONFIDENTIAL |

**Authorization constraint:** require content publish permission, destination permission and audience-use permission independently. Recheck immutable content digest, destination, audience, moderation/rights and schedule before dispatch. Publishing to a new destination or audience is a material change requiring new proposal/approval.

**Negative cases:** content changed after approval; digest mismatch; destination outside scope; audience broader than authorized; missing moderation evidence; scheduledAt invalid/outside policy; withdrawn content; missing rights evidence; duplicate publish with changed audience; unverified withdrawal represented as complete.

## 9. BA-008 — Export audience or customer data

**Side-effect class:** `audience_export`. **Target:** export job/dataset/destination. **Classification:** DATA-005 CONFIDENTIAL_OR_RESTRICTED; DATA-014 inherits included data; destination and authorization DATA-008/DATA-012 CONFIDENTIAL.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| purpose | registered purpose, required | Specific permitted purpose; reject generic/blank justification | Privacy/business policy; DATA-006 CONFIDENTIAL |
| dataCategories | bounded enum array, required | Non-empty; unique; each category approved for this purpose and requester | Privacy catalogue; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| filterDefinition | versioned strict object, required | Scoped allow-listed query; bounded complexity/time/volume; reject raw SQL or arbitrary expressions | Query service; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| destinationReference | typed reference, required | Approved secure destination, recipient and residency/region; no free-form URL | Policy owner; DATA-008 CONFIDENTIAL |
| retentionPolicyReference | typed reference, required | Approved policy with expiry/deletion obligations | Records owner; DATA-012 CONFIDENTIAL |
| authorizationReference | typed reference, required | Current explicit export authorization bound to purpose/categories/destination/volume | Host policy; DATA-012 CONFIDENTIAL |
| maximumRecords | positive integer, conditional | Mandatory where policy requires volume bound; exact ceiling owner-approved | Data owner; INTERNAL |
| expiryAt | RFC3339, conditional | Required for expiring artifact; must not exceed approved retention policy | Server; INTERNAL |
| deletionEvidenceRequirement | enum/boolean, conditional | Server-derived from policy; cannot be disabled by requester | Privacy/records policy; DATA-014 |

**Authorization constraint:** distinct export permission, dataset/field-level access, approved purpose, destination approval, volume threshold and retention policy are all required. Sensitive categories require explicit additional approval as decided by privacy/legal owner. Export is not equivalent to read permission. Log metadata and digest, not raw exported data.

**Negative cases:** missing purpose; unapproved category; broad/unbounded filter; raw SQL; unauthorized columns; destination outside approved region; missing retention; expired/revoked authorization; volume above approved ceiling; recipient substitution; artifact accessible by public link; deletion not evidenced; attempt to downgrade classification.

## 10. BA-009 — Create or amend financial commitment

**Side-effect class:** `financial_commitment`. **Target:** order/invoice/payment commitment. **Classification:** beneficiary DATA-004 CONFIDENTIAL; amount/terms DATA-005 CONFIDENTIAL_OR_RESTRICTED; audit DATA-012 CONFIDENTIAL.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| operation | enum, required | Exactly create/amend; permitted operation per finance policy | Finance catalogue; INTERNAL |
| businessReference | typed reference, required | Existing authorized business object or approved creation reference | Finance/domain; DATA-004 CONFIDENTIAL |
| beneficiaryReference | typed reference, required | Verified beneficiary from authoritative finance master; immutable after approval | Finance master; DATA-004 CONFIDENTIAL |
| amount | decimal string, required | Positive; exact currency scale; no float; no exponent notation unless schema explicitly permits; upper/lower limits owner-defined | Finance domain; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| currency | ISO 4217 string, required | Active supported currency; precision matches currency rules | Finance domain; INTERNAL |
| termsReference | typed immutable reference, required | Exact approved terms version/digest | Finance domain; DATA-005 CONFIDENTIAL |
| reasonCode | registered enum, required | Approved financial purpose/reason | Finance catalogue; DATA-006 CONFIDENTIAL |
| expectedTargetVersion | version token, conditional | Required for amendment where target supports versioning | Finance ledger; INTERNAL |
| limitAuthorizationReference | typed reference, conditional | Required when policy requires budget/limit authority; valid for amount/currency/beneficiary | Finance controls; DATA-012 CONFIDENTIAL |

**Authorization constraint:** finance-domain create/amend permission, verified beneficiary, budget/limit control, independent finance control and owner-defined maker/checker/quorum policy are required. Amount, currency, beneficiary or terms change invalidates prior approval. No numeric threshold is inferred.

**Negative cases:** float amount; zero/negative amount; too many decimals; unsupported currency; unverified beneficiary; beneficiary changed after approval; amount above policy limit; terms digest mismatch; stale target version; duplicate commitment key with different amount; missing independent control; audit unavailable.

## 11. BA-010 — Cancel, refund or credit financial transaction

**Side-effect class:** `financial_commitment`. **Target:** original payment/order/credit. **Classification:** transaction reference DATA-004 CONFIDENTIAL; amount/reason DATA-005/DATA-006 CONFIDENTIAL; ledger evidence DATA-012 CONFIDENTIAL.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| originalTransactionReference | typed reference, required | Must resolve to authoritative eligible transaction in same scope | Finance ledger; DATA-004 CONFIDENTIAL |
| operation | enum, required | Exactly cancel/refund/credit; valid for current settlement state | Finance policy; INTERNAL |
| amount | decimal string, required for refund/credit; conditional for cancel | Positive exact decimal; not greater than eligible remaining balance; currency precision enforced | Finance ledger; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| currency | ISO 4217 string, required | Must match original transaction unless explicitly approved conversion flow | Finance ledger; INTERNAL |
| reasonCode | registered enum, required | Valid for operation and transaction state | Finance catalogue; DATA-006 CONFIDENTIAL |
| businessReference | typed reference, required | Link to original business obligation/order | Domain/finance; DATA-004 CONFIDENTIAL |
| partialOperationReference | typed reference, conditional | Required when previous partial refund/credit affects remaining amount | Finance ledger; DATA-012 CONFIDENTIAL |
| expectedSettlementState | enum, conditional | Must match authoritative state; never trust client assertion alone | Finance ledger; INTERNAL |
| limitAuthorizationReference | typed reference, conditional | Required for policy-controlled exceptions/limits | Finance controls; DATA-012 CONFIDENTIAL |

**Authorization constraint:** distinct refund/cancel/credit permission; verify original transaction ownership, settlement eligibility, remaining refundable balance, currency, independent finance controls and required approval. Compensation is a new governed action, not rollback.

**Negative cases:** transaction outside scope; ineligible/unsettled transaction; amount exceeds remaining balance; currency mismatch; repeated full refund; duplicate partial refund; invalid settlement state; unsupported cancel after settlement; missing reason; changed amount after approval; partial result reported as full success.

## 12. BA-011 — Other external business operation

**Side-effect class:** must be assigned from the registered action definition; default is **unclassified and blocked**, not a generic pass-through. **Target:** explicit typed target. **Classification:** inherited from action-specific fields; default minimum CONFIDENTIAL.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| actionType | registered identifier, required | Must exist in approved catalogue; generic arbitrary string rejected | Product/domain catalogue; INTERNAL |
| actionSchemaVersion | immutable version, required | Exact owner-approved schema; schema digest recorded | Domain owner; INTERNAL |
| targetReference | typed reference, required | Explicit target type and scope; no arbitrary URL or untyped identifier | Domain system; DATA-004 CONFIDENTIAL |
| businessPurpose | registered purpose, required | Purpose approved for action and data flow | Domain owner; DATA-006 CONFIDENTIAL |
| expectedOutcome | registered outcome contract, required | Machine-verifiable authoritative completion definition | Domain owner; DATA-012 CONFIDENTIAL |
| idempotencyKey | opaque key, required | Durable receiver-supported identity; dedupe horizon documented | Host/provider contract; DATA-009 CONFIDENTIAL |
| payload | strict action-specific object, required | No generic pass-through; schema allow-list and limits fully defined | Domain owner; classification per field |
| recoveryOwner | registered accountable role/team, required in action registry | Must be named before action can be enabled | Domain/operations; DATA-012 CONFIDENTIAL |

**Authorization constraint:** no action can be proposed/executed until its owner, side-effect class, schema, risk, permissions, approval rule, provider/target, outcome and recovery contract are approved. This catch-all must not become a bypass.

**Negative cases:** unregistered action; missing owner; missing schema version; unknown side-effect class; arbitrary JSON passthrough; missing target; no idempotency guarantee; no authoritative outcome; no recovery owner; attempt to dispatch while unclassified.

## 13. BA-012 — Generate or read report

**Side-effect class:** read-only only while result remains within authorized platform boundary; any external export is reclassified to BA-008 `audience_export`. **Target:** authorized report/dataset. **Classification:** DATA-005/014 inherited from result fields.

| Field | Type / presence | Field validation | Authority / classification |
|---|---|---|---|
| reportId | typed reference, required | Registered report; approved dataset/field catalogue | Report catalogue; INTERNAL |
| filters | versioned strict object, required | Per-report allow-list; type/range bounds; query complexity/timeout ceiling owner-defined | Report service; DATA-005 CONFIDENTIAL_OR_RESTRICTED |
| scopeReference | typed reference, required in internal contract | Must be derived/validated from authenticated context; client cannot widen scope | Host context; DATA-001 INTERNAL |
| asOf | RFC3339 timestamp, required | Valid point-in-time value; timezone-aware; server applies snapshot semantics | Server; INTERNAL |
| outputFormat | enum, conditional | Allow-listed safe format; spreadsheet formula injection mitigated | Report service; INTERNAL |
| exportDestination | typed reference, conditional | If supplied, invoke BA-008 export gates; no arbitrary URL | Policy owner; DATA-008 CONFIDENTIAL |
| retentionPolicyReference | typed reference, conditional | Required for persisted/exported artifacts | Records owner; DATA-012 CONFIDENTIAL |

**Authorization constraint:** report-level access plus row/column-level scope and purpose must pass. Read access does not imply export. Export destination, categories, volume and retention require BA-008 policy and approval. The report service must not accept client-supplied tenant scope as authoritative.

**Negative cases:** unregistered report; unauthorized dataset/column; scope widening; filter injection; excessive query complexity; stale/as-of timestamp unsupported; formula-bearing export; export without BA-008 authorization; arbitrary destination; report result contains fields above caller clearance; attempt to expose cross-tenant existence.

## 14. Cross-action validation and negative test baseline

Every action schema must include tests for:
- Missing required field; null where prohibited; wrong JSON type; malformed reference; unknown property; duplicate JSON key where parser can detect it.
- Minimum/maximum and just-outside-boundary values after owner bounds are approved; Unicode/encoding and control characters; oversized nested object/array; excessive nesting.
- Tenant/application mismatch; target/reference from another scope; actor lacks operation permission; action/side-effect mismatch; host policy unavailable; audit unavailable.
- Material change after approval; proposal version/hash mismatch; expired/revoked approval; maker/checker violation; policy version drift.
- Idempotent same-key/same-body replay; same-key/different-body conflict; concurrent requests; stale target version.
- Timeout before dispatch versus ambiguous timeout after dispatch; duplicate callback; out-of-order callback; provider accepted but business outcome unknown.
- Secret/credential leakage into payload, error, log, audit or export; classification downgrade; unauthorized export/recipient/destination.
- Fail-closed behavior when a required control, target resolver, consent service, audit store or authoritative outcome source is unavailable.

No numeric bounds are fabricated in this baseline. Domain owners must approve limits and positive/negative fixtures for each schema before implementation.

## 15. Per-action approval and policy dependency matrix

| Action | Mandatory preconditions to resolve | Owner decisions |
|---|---|---|
| BA-001 | Field allow-list, target version, create/upsert semantics, sensitive-field rules | D-002, D-003, D-008, D-009, D-026 |
| BA-002 | Canonical states/edges, reason codes, effective-time rules, independent controls | D-002, D-003, D-009, D-012 |
| BA-003 | Assignment scopes, membership, queue rules, segregation of duties | D-002, D-008, D-009 |
| BA-004 | Record kinds, content bounds, dedupe scope, attachment requirements | D-002, D-003, D-008, D-026 |
| BA-005 | Purpose/consent/opt-out, channel, template, recipient verification, provider outcome | D-009, D-013, D-015–D-019, D-026–D-029 |
| BA-006 | Internal/external classification, audience bounds, notification channel, dedupe | D-002, D-012, D-026 |
| BA-007 | Content rights/moderation, destination/audience approval, schedule/withdrawal semantics | D-002, D-009, D-012, D-015–D-019, D-026–D-029 |
| BA-008 | Data categories, purpose/legal basis, destination/residency, volume, retention/deletion | D-009, D-026–D-029, D-032 |
| BA-009 | Beneficiary verification, amount precision/limits, budget and finance controls | D-009, D-012, D-014, D-025 |
| BA-010 | Settlement/refund eligibility, partial operations, remaining balance, compensation authority | D-009, D-014, D-025 |
| BA-011 | Explicit owner, action schema, class, permission, outcome and recovery contract | D-002, D-005, D-009, D-012, D-017, D-018, D-025 |
| BA-012 | Report catalogue, row/column scope, filter bounds, export reclassification | D-008, D-026–D-029 |

All listed decisions remain open in the decision register. This matrix records dependencies, not decisions.

## 16. Approval and evidence exit criteria

Before an action schema can move from proposed to approved:
1. Named domain owner approves action purpose, target, field allow-list, types, limits and state semantics.
2. Privacy/security owner approves each field classification, permitted purpose, minimization, logging, retention and export handling.
3. Identity/security owner approves exact operations, target scopes, approver eligibility, maker/checker and negative authorization cases.
4. Finance owner approves monetary scale, currency, limits, beneficiary controls and reconciliation for BA-009/010.
5. Integration owner proves provider idempotency, outcome semantics, callback authenticity and reconciliation where external provider behavior exists.
6. API/platform owner approves schema registry, canonicalization/hash vectors, compatibility, transaction boundary and error mapping.
7. Test owner supplies positive, negative, boundary, fuzz, concurrency, replay, privacy and audit fixtures; tests execute on an exact commit and evidence is retained.
8. Product/design owner aligns role journeys, field errors, approval state, denied/conflict/timeout/recovery UX and responsive variants.
9. All approvals are recorded with policy/schema versions and evidence references. No verbal or inferred approval is sufficient.

## 17. Explicit non-claims

- No JSON Schema/OpenAPI validator or runtime code was implemented.
- No production or public API contract was created.
- No numeric thresholds, legal basis, consent rules, retention periods, role names, approval quorum or provider guarantees were selected.
- No role permission was granted; all personas and action rules remain proposals.
- No tests, fuzzing, security/privacy review, legal review, DB inspection, migration application, provider sandbox or UI/accessibility validation was performed.
- No application code, schema, migration, DB, worker, queue, provider, credential, network, deployment or cloud resource was changed.
- All BA-001–BA-012 remain candidate actions. Dispatch remains subject to separately authorized host composition.
- Business UAT remains **HOLD — NOT AUTHORIZED**.


## Machine-readable schema and hash conformance references

The source-shaped envelope and BA-001–BA-012 payload definitions are in `schemas/FUN-024-action-proposal.schema.json`. The provisional BA ID-to-schema references are in `schemas/FUN-024-action-schema-registry.proposed.json`. The current source-observed hash projection and canonicalization behavior, plus eight expected canonical byte/digest vectors, are documented in `FUN-024-CANONICALIZATION-AND-SCHEMA-VERSIONING.md` and `canonicalization/FUN-024-canonicalization-test-vectors.v1.proposed.json`.

The schemas and registry are proposed only. The hash profile describes the current JavaScript implementation; it is not an approved cross-language standard. D-002, D-003, D-005, D-006 and D-026 remain open. Four unapproved field/filter definitions deliberately fail closed. No runtime validator or cross-language conformance test is claimed.
