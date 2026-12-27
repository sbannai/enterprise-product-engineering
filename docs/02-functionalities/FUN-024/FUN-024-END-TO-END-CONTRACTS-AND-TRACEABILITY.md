# FUN-024 — End-to-end business-action contracts and traceability

**Status:** Proposed interface-level contract; design only.  
**Companion:** `specification.md`, `FUN-024-TRACEABILITY.csv`, `workflows/FUN-024-contract-sequence.mmd`.  
**Important:** These envelopes are a design proposal, not an assertion that the current runtime persists or emits every field.

## 1. Contract chain and identity propagation

Every step must carry sufficient identity to prove which business request caused which workflow transition and which external operation. Identifiers are not interchangeable.

| Identifier | Created by | Stable across | Purpose |
|---|---|---|---|
| `businessEventId` | Trusted source/ingress | Event redelivery | Identity of originating business event |
| `workflowInstanceId` | Workflow execution service | Entire instance lifetime | Business process instance |
| `workflowDefinitionDigest` | Publication process | Published version | Exact executable definition identity |
| `transitionId` | Workflow transition boundary | Transition retries | One committed state transition |
| `actionIntentId` | Workflow action node | Intent retries | Durable request to prepare an action |
| `proposalId + proposalVersion` | Action proposal service | Proposal lifecycle | Versioned business action under review |
| `proposalHash` | Canonical proposal hashing | Exact proposal contents | Binds target, scope, action, requester and payload |
| `approvalId` | Approval decision store | Approval lifecycle | One decision grant/rejection/revocation |
| `executionId` | Execution claim store | Execution attempt lineage | One claimed execution lifecycle |
| `outboxEventId` | Transactional outbox | Delivery retries | Durable event delivery identity |
| `providerOperationId` | External adapter/provider | Provider operation lifecycle | External-side-effect reference |
| `correlationId` | Trusted ingress/host | Whole business journey | Cross-component search and trace |
| `causationId` | Emitting component | One causal edge | Immediate parent event/command |

A retry preserves the identity of the logical operation. A genuinely new business action requires a new intent/proposal identity and must not be disguised as a retry.

## 2. Proposed envelopes

### 2.1 Workflow action intent
```json
{
  "contract": "eper.business-action-intent",
  "contractVersion": 1,
  "actionIntentId": "intent_opaque_id",
  "tenantId": "tenant_opaque_id",
  "applicationId": "application_opaque_id",
  "businessEventId": "event_opaque_id",
  "workflowInstanceId": "instance_opaque_id",
  "workflowDefinitionVersion": 1,
  "workflowDefinitionDigest": "sha256:...",
  "transitionId": "transition_opaque_id",
  "nodeId": "action_node_id",
  "actionType": "domain.action.name",
  "target": { "type": "domain-object", "id": "opaque-target-id" },
  "payload": {},
  "payloadSchemaVersion": 1,
  "idempotencyKey": "stable-operation-key",
  "correlationId": "correlation_opaque_id",
  "causationId": "parent-event-or-command-id",
  "occurredAt": "2026-12-18T12:00:00.000Z"
}
```

Ingress must authenticate the producer, validate schema/version, derive trusted scope from authenticated context, and verify the workflow instance and transition. Client-supplied tenant/application scope must not override trusted identity. The example IDs are placeholders, not production values.

### 2.2 Proposal record
```json
{
  "contract": "eper.business-action-proposal",
  "contractVersion": 1,
  "proposalId": "proposal_opaque_id",
  "proposalVersion": 1,
  "tenantId": "tenant_opaque_id",
  "applicationId": "application_opaque_id",
  "actionIntentId": "intent_opaque_id",
  "workflowInstanceId": "instance_opaque_id",
  "transitionId": "transition_opaque_id",
  "actionType": "domain.action.name",
  "sideEffectClass": "external",
  "target": { "type": "domain-object", "id": "opaque-target-id" },
  "requestedBy": "actor_opaque_id",
  "requesterType": "human",
  "payload": {},
  "payloadHash": "sha256:...",
  "idempotencyKey": "stable-operation-key",
  "createdAt": "2026-12-18T12:00:00.000Z",
  "expiresAt": "2026-12-18T13:00:00.000Z",
  "correlationId": "correlation_opaque_id",
  "causationId": "intent_opaque_id"
}
```

The canonical hash algorithm and canonicalization rules must be shared by producer, store and verifier. Hash equality is not authorization; it only establishes content binding.

### 2.3 Approval decision
```json
{
  "contract": "eper.business-action-approval",
  "contractVersion": 1,
  "approvalId": "approval_opaque_id",
  "proposalId": "proposal_opaque_id",
  "proposalVersion": 1,
  "proposalHash": "sha256:...",
  "tenantId": "tenant_opaque_id",
  "applicationId": "application_opaque_id",
  "approverId": "actor_opaque_id",
  "approverType": "human",
  "decision": "approve",
  "policyVersion": "host-policy-version",
  "decidedAt": "2026-12-18T12:10:00.000Z",
  "expiresAt": "2026-12-18T13:00:00.000Z",
  "reasonCode": "approved",
  "correlationId": "correlation_opaque_id"
}
```

Only the host policy can determine eligible approvers, requester/approver separation, quorum, delegation and approval validity. The illustrative values do not establish policy.

### 2.4 Execution claim
```json
{
  "contract": "eper.business-action-execution",
  "contractVersion": 1,
  "executionId": "execution_opaque_id",
  "proposalId": "proposal_opaque_id",
  "proposalVersion": 1,
  "proposalHash": "sha256:...",
  "approvalId": "approval_opaque_id",
  "tenantId": "tenant_opaque_id",
  "applicationId": "application_opaque_id",
  "workerId": "service-worker-identity",
  "idempotencyKey": "stable-operation-key",
  "claimGeneration": 1,
  "policyVersion": "host-policy-version",
  "claimedAt": "2026-12-18T12:11:00.000Z",
  "correlationId": "correlation_opaque_id"
}
```

Execution must re-read authoritative proposal/approval state and perform fresh authorization and independent-control checks immediately before the atomic claim. The claim is not proof that an external action completed.

### 2.5 External outcome and reconciliation
```json
{
  "contract": "eper.business-action-outcome",
  "contractVersion": 1,
  "executionId": "execution_opaque_id",
  "proposalId": "proposal_opaque_id",
  "proposalHash": "sha256:...",
  "providerOperationId": "provider-reference-or-null",
  "outcome": "unknown",
  "idempotencyKey": "stable-operation-key",
  "observedAt": "2026-12-18T12:12:00.000Z",
  "reconciliationStatus": "required",
  "resultDigest": null,
  "errorClass": "timeout_after_dispatch",
  "correlationId": "correlation_opaque_id"
}
```

Allowed outcome semantics must distinguish accepted, completed, definitively failed and unknown. A transport-level acknowledgement must not be mapped to business completion unless the provider contract explicitly defines it that way. Reconciliation records the source of truth, evidence reference, actor/worker, observation time and final disposition.

## 3. Transaction and delivery boundaries

1. **Workflow transition boundary:** state transition, action intent/outbox event and audit record should commit atomically where they share a database transaction. If separate stores are involved, document the durable handoff and reconciliation mechanism.
2. **Proposal boundary:** intent consumption and proposal creation must be idempotent. Persist the intent-to-proposal mapping so redelivery cannot create multiple logical proposals.
3. **Approval boundary:** decision and audit evidence should be transactionally coupled where supported. Repeated decision submission must return the original result or a stable conflict; it must not create duplicate grants.
4. **Execution boundary:** authorization and independent-control evaluation occur before an atomic, scope-bound execution claim. Recheck expiry/revocation at the claim boundary to close time-of-check/time-of-use gaps.
5. **Dispatch boundary:** external network call is outside the database transaction. The durable execution claim and stable idempotency key bridge this boundary. A crash after provider acceptance but before local result persistence creates an unknown outcome.
6. **Outcome boundary:** definitive provider evidence is persisted before the workflow is advanced to a business-completed state. If the provider cannot give definitive evidence, retain reconciliation-required status.
7. **Audit boundary:** every decision and material state transition references the parent object IDs and correlation/causation chain. Audit failure must block operations that require mandatory evidence.

## 4. Idempotency and deduplication matrix

| Boundary | Deduplication key | Required behavior |
|---|---|---|
| Business event ingress | producer + businessEventId | Duplicate delivery maps to same logical ingress |
| Workflow start | trusted scope + start idempotency key | Return same instance/result for same request fingerprint |
| Action intent | actionIntentId | One logical proposal mapping |
| Proposal create | scope + actionIntentId + request fingerprint | No duplicate logical proposal; changed payload conflicts |
| Approval decision | approvalId or decision request identity | No duplicate approval grant |
| Execution claim | proposal version + approval + execution uniqueness constraint | One active claim per authorized action |
| Outbox consumer | outboxEventId + consumer identity | Duplicate delivery does not repeat local effect |
| Provider request | receiver-supported idempotency key | Repeated request maps to one external operation |
| Provider callback | provider + provider event/reference | Duplicate callback does not repeat transition |
| Reconciliation | executionId + evidence identity | Repeated reconciliation is safe and traceable |

Idempotency retention must be at least as long as the maximum retry, replay, provider callback and reconciliation horizon. The actual duration is an owner decision and must be compatible with receiver-side retention.

## 5. Error taxonomy and recovery ownership

| Error class | Example | Automated response | Human ownership |
|---|---|---|---|
| Contract invalid | Unsupported version/schema | Reject; no side effect | Producer/domain owner |
| Scope invalid | Tenant/application mismatch | Deny and security audit | Security/platform |
| Policy denied | Approver/executor not authorized | Block | Policy owner |
| Approval stale | Expired/revoked/hash mismatch | Block; new decision if appropriate | Business approver |
| Transient pre-dispatch | Dependency unavailable before request | Bounded retry if safe | Integration operator |
| Ambiguous post-dispatch | Timeout after request may have reached provider | Reconcile; do not blind retry | Integration operator |
| Definitive provider failure | Provider confirms failure | Apply action-specific failure policy | Domain owner |
| Duplicate/conflicting callback | Callback identity reused with changed content | Quarantine | Integration operator |
| Evidence unavailable | Mandatory audit store unavailable | Fail closed | Audit/platform owner |
| Poison event | Repeated schema/contract failure | Dead-letter and quarantine | Producer owner |

## 6. Security and privacy constraints
- Treat all ingress payloads, callbacks and event metadata as untrusted.
- Bind scope from authenticated service/user context; do not trust payload scope claims.
- Minimize payload data in events and logs; use protected references for sensitive business records.
- Never place access tokens, passwords, signing keys or provider credentials in proposal/event/audit payloads.
- Verify callback authenticity, freshness, provider identity and replay protection before processing.
- Restrict operator reconciliation and replay to explicit scope and action-specific permissions.
- Ensure exports and dashboards apply the same tenant/application authorization as APIs.
- Preserve immutable decision/evidence history while supporting governed redaction and retention policies.

## 7. Open contract decisions
- Canonical contract registry and schema governance owner.
- Event producer authentication and trusted scope derivation.
- Action catalogue, side-effect classification and payload schema ownership.
- Exact canonicalization/digest algorithm compatibility and versioning.
- Provider idempotency guarantees and retention horizons.
- Provider status semantics and reconciliation API availability.
- Atomicity boundaries where workflow, proposal, approval, audit and outbox stores differ.
- Callback authenticity and replay defense.
- Error taxonomy ownership, retry policy and operator escalation.
- Evidence retention, export and legal-hold rules.

## 8. Completion evidence required
A complete acceptance packet should contain:
- Contract schema versions and compatibility review.
- Trace showing one synthetic business event through all lifecycle identities.
- Duplicate ingress, proposal, decision, outbox, provider request and callback evidence.
- Authorization denial, approval expiry/revocation and scope-isolation negative evidence.
- Crash injection around dispatch/result persistence with proof of safe reconciliation.
- Provider sandbox evidence for idempotency and authoritative outcome semantics.
- Audit completeness and evidence-manifest verification.
- Role-based UX and accessibility review.
- Exact commit SHA, test commands/results and CI run references.
- Separate owner approval for adapter activation and any business side effect.

No such end-to-end acceptance packet is asserted by this design document.
