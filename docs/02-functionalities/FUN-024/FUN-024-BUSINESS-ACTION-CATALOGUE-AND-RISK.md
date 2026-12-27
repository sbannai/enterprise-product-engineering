# FUN-024 — Business action catalogue and side-effect risk classification

**Status:** Proposed domain catalogue; no executable integration is implied.  
**Source boundary:** The reviewed workflow capability catalogue defines task, form, approval, condition, external integration and read-only reporting capabilities. The action-approval contract defines six side-effect classes. The reviewed repository does not supply provider/CRM adapters for these actions.

## 1. Distinguish workflow capabilities from business actions

A workflow capability is a platform-owned node contract. A business action is a domain operation that may be proposed, approved, executed and reconciled. Do not treat the capability node itself as proof that a particular business action or provider adapter exists.

| Source-defined workflow capability | Source side-effect property | Business-action interpretation |
|---|---|---|
| `workflow.activity.task` | none | Assign/complete a human task; task completion is workflow state, not external business mutation by itself |
| `workflow.activity.form` | none | Capture user input; validate and classify submitted data before any downstream action |
| `workflow.activity.approval` | none | Record a human decision; approval is not dispatch |
| `workflow.rule.condition` | none | Evaluate deterministic routing; must not itself perform a business side effect |
| `workflow.integration.external` | external; idempotency required | Integration boundary for explicitly configured external side effects |
| `workflow.reporting.read-only` | none | Read-only reporting; must not mutate source records |

## 2. Proposed business-action catalogue

These are domain-level action candidates mapped to the existing side-effect enum. They are not claims that corresponding adapters, APIs or UI controls exist.

| Action ID | Candidate action | Side-effect class | Target object | Typical payload elements (minimum proposal) | Reversibility / compensation question |
|---|---|---|---|---|---|
| BA-001 | Create or update customer record | `crm_mutation` | Customer/account/contact | Operation, stable target key, allow-listed field patch, source, reason, expected version | Can fields be restored? Is prior value retained? |
| BA-002 | Change customer lifecycle/status | `crm_mutation` | Customer/account | Current and requested state, reason code, effective time, expected version | Is reverse transition valid? Are downstream effects triggered? |
| BA-003 | Assign owner or work queue | `crm_mutation` | Customer/case/task | Target ID, current/new owner, queue, effective time, reason | Can assignment be restored without losing work? |
| BA-004 | Create case, ticket or follow-up record | `crm_mutation` | Case/ticket/task | Type, subject, description, priority, owner, source reference, dedupe key | Can duplicate creation be safely prevented/closed? |
| BA-005 | Send external communication | `external_communication` | Recipient/channel/message | Recipient reference, channel, template/version, content digest, consent/purpose reference | Usually not retractable; correction/recall is not equivalent to undo |
| BA-006 | Send internal notification | `external_communication` only if it crosses the external-action boundary | User/group/channel | Recipient scope, message/template, event reference, dedupe key | Delivery cannot reliably be undone; distinguish internal platform notification from external side effect |
| BA-007 | Publish content or campaign | `publish` | Content/campaign/destination | Content/version digest, destination, audience, schedule, approver, withdrawal plan | Unpublish may not erase copies, caches or downstream shares |
| BA-008 | Export audience/customer data | `audience_export` | Export job/dataset/destination | Purpose, data categories, filters, row/volume bounds, destination, retention, authorization reference | Exported copies cannot be reliably recalled; require containment and deletion evidence |
| BA-009 | Create or amend financial commitment | `financial_commitment` | Order/invoice/payment/commitment | Currency, amount, beneficiary, business reference, terms, idempotency key | Reversal may require compensating transaction, not deletion |
| BA-010 | Cancel/refund/credit financial transaction | `financial_commitment` | Payment/order/credit note | Original transaction reference, amount, reason, limits, idempotency key | Irreversible settlement windows and partial refunds must be handled explicitly |
| BA-011 | Invoke other external business operation | `other_external_action` | Explicit typed target | Action schema/version, target, purpose, expected outcome, idempotency key | Must be classified and assigned compensation/reconciliation owner before activation |
| BA-012 | Generate/read a report | No side-effect class; read-only | Authorized dataset/report | Query/report ID, filters, scope, as-of time, export flag | Read-only by default; if exporting data, reclassify as audience export |

**Classification rule:** A read-only report remains read-only only while its output stays within the authorized reporting surface. Creating a downloadable/external copy of person/customer data must be evaluated as `audience_export`. An internal notification is not automatically an external communication; the channel and recipient boundary determine classification.

## 3. Payload and identity requirements

Every proposed action envelope should bind:
- tenant and application from trusted execution context;
- action type and schema version;
- side-effect class assigned by platform/domain catalogue, not client payload;
- target type and stable target ID;
- requester identity and actor type;
- exact payload and canonical digest;
- proposal ID/version, idempotency key and expiry;
- correlation and causation identities;
- business purpose/reason and source event reference;
- policy version, approval references and independent-control evidence where applicable.

Action-specific schemas must use allow-listed fields, bounded sizes, strict types, explicit null/omission semantics, safe handling of untrusted text, and reject unknown or unsupported fields unless a versioned compatibility rule permits them. Secrets, credentials, full payment instruments and unnecessary personal data must not be copied into workflow payloads or audit metadata.

## 4. Risk classification dimensions (no invented score or thresholds)

The business/security owner must assess each action across:

1. **Impact:** customer, employee, financial, operational, legal or reputational consequence.
2. **Reach:** single object, many records, whole tenant, public audience or external recipient.
3. **Sensitivity:** personal, confidential, regulated or commercially sensitive data.
4. **Reversibility:** true undo, compensating transaction, partial recovery or practically irreversible.
5. **Financial exposure:** direct value, contingent commitment, recurring obligation or none.
6. **Externality:** internal-only, partner/provider, customer-facing or public.
7. **Automation confidence:** deterministic validation, human review requirement, uncertain target resolution.
8. **Abuse potential:** privilege escalation, bulk export, recipient substitution, target spoofing or replay.
9. **Dependency reliability:** provider idempotency, acknowledgement semantics, dedupe retention and reconciliation support.
10. **Evidence quality:** authoritative result available, independently verifiable and retained.

Do not assign numerical weights, monetary thresholds or low/medium/high categories until owners approve a documented risk methodology. Risk tier is a policy output, not a client-supplied field.

## 5. Mandatory control gates by action family

| Action family | Minimum gate questions before policy can allow |
|---|---|
| CRM mutation | Is target in scope? Is field patch allow-listed? Is expected version current? Are before/after values and actor auditable? |
| External communication | Is recipient verified? Is consent/purpose valid? Is content/template approved? Is duplicate-send prevention defined? |
| Publish | Is content version fixed? Is destination/audience explicit? Are moderation and withdrawal procedures known? |
| Audience export | Is purpose authorized? Is data minimized? Are filters, volume and destination bounded? Is retention/deletion verifiable? |
| Financial commitment | Is beneficiary/amount/currency validated? Are limits and independent controls defined? Is settlement/reversal handling specified? |
| Other external action | Has domain owner supplied schema, side-effect classification, idempotency, outcome semantics and recovery owner? |
| Read-only report | Is query scope authorized? Is sensitive data minimized? Does export trigger reclassification? |

Every required control must be evaluated at execution time against the exact proposal. If a mandatory control is missing, unavailable or indeterminate, fail closed.

## 6. Reversibility and outcome vocabulary

Use distinct outcomes:
- **Not dispatched:** execution never crossed the dispatch boundary.
- **Accepted by transport:** provider/transport acknowledged receipt; business completion is not proven.
- **Authoritatively completed:** provider/domain evidence confirms the intended result.
- **Rejected:** provider/domain evidence confirms non-acceptance or rejection.
- **Ambiguous:** request may have taken effect; outcome cannot yet be established.
- **Compensated:** a separate compensating action completed and references the original.
- **Partially compensated:** recovery is incomplete and requires owner/operator action.

Never represent compensation as erasing the original event. Never retry an ambiguous operation with a new idempotency key. Provider deduplication windows and reconciliation semantics must be known before activation.

## 7. Catalogue governance and lifecycle

1. Domain owner proposes action type, schema version, target and purpose.
2. Platform owner maps it to a source-defined side-effect class.
3. Security/privacy/finance owners assess risk dimensions and mandatory controls.
4. Integration owner documents adapter contract, authentication boundary, idempotency, timeout and outcome semantics.
5. Business owner defines approval applicability, thresholds/quorum if any, and exception route.
6. Product/design documents proposal/review/confirmation/reconciliation screens and all responsive/exception states.
7. Test owner supplies contract, negative, replay, race, tenant-isolation and provider-sandbox evidence.
8. Release owner verifies exact-head CI, feature flags and rollback/disable controls.
9. Authorized owners explicitly approve activation; documentation alone never enables an action.

## 8. Open decisions

| Decision | Accountable owner group | Status |
|---|---|---|
| Canonical business action inventory and action IDs | Product/domain owners | OPEN |
| Canonical target identifiers and field allow-lists | Domain/data owners | OPEN |
| Risk methodology and tier definitions | Security/risk/compliance | OPEN |
| Approval policy by action and risk tier | Business/risk owners | OPEN |
| Consent, purpose and recipient verification | Privacy/domain owners | OPEN |
| Financial limits, maker-checker and settlement rules | Finance/control owners | OPEN |
| Provider adapters and authoritative outcome contract | Integration/domain owners | NOT ESTABLISHED |
| Compensation and reconciliation ownership | Operations/domain owners | OPEN |
| Payload retention and sensitive-data minimization | Security/privacy/data owners | OPEN |
| UI states, accessibility and responsive review | Product/design owners | OPEN |

## 9. Explicit status

This catalogue is proposed and documentation-only. No business action was activated; no provider adapter, credentials, endpoint, threshold, risk score or action schema is asserted as implemented. No customer, CRM, communication, publication, export or financial record was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.
