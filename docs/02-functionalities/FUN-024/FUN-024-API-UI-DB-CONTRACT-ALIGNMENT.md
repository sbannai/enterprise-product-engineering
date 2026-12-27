# FUN-024 — API / UI / DB contract alignment

**Status:** Documentation proposal; source-informed, not an approved implementation contract.  
**Classification:** Supplemental to the controlled 46-item portfolio pending D-001.  
**Business UAT:** **HOLD — NOT AUTHORIZED**.

## 1. Purpose and reading rules

This matrix aligns the 12 candidate business actions (BA-001–BA-012) and the shared workflow lifecycle across API, UI and database boundaries. It is intended to expose contract gaps before implementation, not to declare the candidates approved.

- **Observed source** means a source component or behavior was identified in the reviewed baseline. It does not prove that a production HTTP route, UI screen, DB migration or deployed behavior exists.
- **Proposed** means a logical operation, screen behavior, data responsibility or contract is recommended for owner review. Logical operation names are not HTTP paths or exported API symbols.
- **Not established** means the reviewed evidence does not establish an implementation, adapter, schema/table mapping, provider, UI or applied migration.
- Database references below are conceptual aggregates and persistence responsibilities. They are not asserted physical table names. Migration-file presence is not proof of application to a target database.
- The 12 BA records are candidate domain actions, not an owner-approved inventory. BA-012 is read-only by default; export crosses into the audience-export control class.
- Status is assessed independently for API, UI and DB. No layer is marked complete.

## 2. Source baseline and observed components

Reviewed source baseline: main commit `4697bf7a4718b1d36c211076b4185c5b590fa273` (17-Dec-2026), as recorded in the specification.

| Layer | Source-observed component | What is supported by the review | What is not established |
|---|---|---|---|
| API / domain contracts | `action-approval-contracts.ts` | Proposal hashing binds scope, action, target, requester, payload, idempotency and expiry; side-effect classes are defined | Public HTTP routes, OpenAPI schemas, endpoint auth middleware and production API deployment |
| API / authorization | `action-approval-authorization.ts` | Host-owned view/create/approve/reject/revoke/execute authorization contract; fail-closed policy boundary | Approved EPER role grants, policy rules, quorum, delegation or maker-checker resolution |
| API / execution | `action-approval-execution-service.ts` | Execution-time authorization and independent-control rechecks; dispatch disabled unless separately enabled at host composition | Active dispatcher, provider adapter, live dispatch or external completion |
| DB / persistence | `postgres-action-approval-store.ts` | Tenant/application-scoped proposal, approval and execution persistence contracts, audit context, hash validation and claim/lease state | Physical table inventory for this matrix, target DB migration application, constraints/indexes or runtime data |
| Workflow API / execution | `postgres-workflow-execution-service.ts` | Scoped workflow start/transition context, idempotency, expected-version concurrency, definition version/digest and transactional audit integration | Public route mapping, complete UI integration or target DB state |
| DB / outbox | `postgres-workflow-outbox-store.ts` | Scoped at-least-once delivery, leases, bounded attempts, claim-generation fencing and dead-letter behavior | Consumer/provider completion, chosen operational limits or exact deployed configuration |
| Capability boundary | `workflow-capability-adapter.ts` | Supported workflow capability catalogue; external integration is side-effecting and idempotency-aware; unsupported routing fails closed | Final business action inventory or any specific BA adapter |
| UI | Existing UX specification and conceptual wireframes | Draft role workspaces and responsive concepts exist in the FUN-024 package | High-fidelity role journeys, editable native design source, exception-state completeness, accessibility review or sign-off |

## 3. Shared lifecycle alignment matrix

Operation names below are logical contract labels for discussion. They must not be interpreted as existing HTTP paths. A versioned API description and route design remain WP-02 work, dependent on owner decisions.

| Lifecycle stage | Logical API operation (proposed) | UI surface / state (proposed) | DB responsibility / observed anchor | Authorization / control | Current maturity |
|---|---|---|---|---|---|
| Trusted ingress | `acceptWorkflowTrigger` | Trigger/source context; rejected or accepted | Workflow instance/event identity; workflow execution service is source-observed | Authenticate producer; derive tenant/application from trusted context; D-004 | API PARTIAL_SOURCE; UI PROPOSED; DB PARTIAL_SOURCE |
| Start / bind definition | `startWorkflowInstance` | Workflow run detail with pinned version | Instance, definition version/digest, correlation and audit; execution service observed | Start permission and scope; D-008 | API PARTIAL_SOURCE; UI PROPOSED; DB PARTIAL_SOURCE |
| Transition / evaluate | `transitionWorkflowInstance` | Timeline, task/form/condition state | Expected-version transition and transactional audit; execution service observed | Transition permission; supported capability validation | API PARTIAL_SOURCE; UI PROPOSED; DB PARTIAL_SOURCE |
| Create action intent | `createBusinessActionIntent` | Requester preview / draft intent | Intent-to-instance/transition linkage; exact persistence mapping not established | Action allow-list, target scope, producer identity; D-002–D-004 | API PROPOSED; UI PROPOSED; DB NOT_ESTABLISHED |
| Validate and propose | `validateAndCreateActionProposal` | Payload review, validation errors, pending approval | Proposal aggregate, schema version, canonical digest, idempotency; approval store observed at contract level | Schema/field allow-list, target version, digest rules; D-003/D-005/D-006 | API PARTIAL_SOURCE; UI PROPOSED; DB PARTIAL_SOURCE |
| Resolve approval policy | `evaluateApprovalRequirement` | Approval requirement and policy explanation | Policy version/reference; authoritative policy store not established | Side-effect class, risk, amount/consent rules; D-009/D-012–D-014 | API PROPOSED; UI PROPOSED; DB NOT_ESTABLISHED |
| Approve / reject / revoke | `recordApprovalDecision` | Approver queue, immutable proposal snapshot, reason and decision | Approval decision linked to exact proposal hash/version; approval store observed | Host authorization; maker-checker/quorum/delegation unresolved D-007–D-011 | API PARTIAL_SOURCE; UI PROPOSED; DB PARTIAL_SOURCE |
| Claim execution | `claimActionExecution` | Operator queue / approved-not-dispatched / processing | Execution claim, lease, worker identity and fencing; approval store and outbox source-observed | Separate execute permission, expiry/revocation and independent controls | API PARTIAL_SOURCE; UI PROPOSED; DB PARTIAL_SOURCE |
| Enqueue / deliver intent | `enqueueActionExecution` | Queued, delayed, dead-lettered | Outbox event, lease, attempts and claim generation; outbox store observed | Scoped worker, at-least-once consumer dedupe; D-021–D-024/D-036 | API PARTIAL_SOURCE; UI PROPOSED; DB PARTIAL_SOURCE |
| Dispatch adapter | `dispatchApprovedAction` | Dispatching; provider reference if configured | Execution attempt and adapter correlation; no adapter supplied | Explicit host activation, provider allow-list, credentials and same idempotency key; D-015–D-020 | API PARTIAL_SOURCE; UI PROPOSED; DB PARTIAL_SOURCE; provider NOT_ESTABLISHED |
| Receive outcome | `recordActionOutcome` | Accepted is distinct from completed; failed or outcome-unknown | Outcome record, provider reference, event/callback provenance; external outcome persistence not established | Authenticate callback/result; dedupe/replay protection; D-018/D-019 | API NOT_ESTABLISHED; UI PROPOSED; DB NOT_ESTABLISHED |
| Reconcile / compensate | `reconcileActionOutcome` / `proposeCompensation` | Reconciliation workspace, conflict/quarantine, compensation proposal | Reconciliation evidence and linked new compensation action; exact persistence mapping not established | No blind retry; compensation is a new governed action; D-024/D-025/D-035 | API PROPOSED; UI PROPOSED; DB NOT_ESTABLISHED |
| Audit / evidence export | `readActionEvidence` / `exportActionEvidence` | Auditor timeline and scoped export | Correlated audit/evidence manifest; source audit integration observed, integrity certification not | Independent read/export authorization, minimization, retention and tamper evidence; D-026–D-032 | API PARTIAL_SOURCE; UI PROPOSED; DB PARTIAL_SOURCE |

## 4. Candidate action alignment

Each row inherits the shared lifecycle above. Action-specific payloads remain governed by the candidate catalogue and payload field matrix. A row does not authorize an adapter or side effect.

| Candidate | Logical API contract focus | UI-specific review surface | DB aggregate responsibilities (conceptual) | Extra decisions / controls | API / UI / DB status |
|---|---|---|---|---|---|
| BA-001 Customer create/update | Validate allow-listed patch and expected version; propose exact mutation | Customer target preview, field diff, stale-version warning | Proposal payload/hash; target reference/version; before/after evidence | D-002/D-003/D-006; target ownership and field allow-list | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-002 Customer lifecycle status | Validate from/to state and permitted transition | Current/new state, effective time, downstream impact | State transition reference and audit linkage | D-002/D-003; domain transition authority | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-003 Owner/queue assignment | Validate current/new owner, queue and scope | Assignment queue, reassignment reason, workload context | Assignment intent, expected version and audit | D-003/D-008/D-010; assignment scope | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-004 Case/ticket/follow-up | Validate typed target, required fields and dedupe key | Case preview, owner/queue, duplicate warning | Case intent, dedupe identity and resulting reference | D-002/D-003/D-005; duplicate containment | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-005 External communication | Bind recipient, channel, template version, content digest and consent reference | Recipient/content preview, consent status, irreversible-send warning | Proposal snapshot, consent evidence reference, delivery outcome | D-013/D-015–D-019/D-027; recipient and consent recheck | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-006 Internal notification | Classify internal versus external boundary; dedupe recipient scope | Internal audience and channel preview | Notification intent and delivery evidence | D-013/D-015–D-019; classification must be decided | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-007 Publish content/campaign | Bind content digest/version, destination, audience and schedule | Publish preview, moderation, schedule and withdrawal state | Content reference/version, proposal and publication outcome | D-012/D-015–D-019; publication authority and withdrawal | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-008 Audience/customer export | Validate purpose, categories, filters, volume, destination and retention | Export scope preview, destination confirmation, risk warning | Export request, authorization, manifest and deletion evidence | D-026–D-029; export is a controlled side effect | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-009 Financial commitment | Validate decimal amount, currency, beneficiary, terms and idempotency | Amount/beneficiary/terms, independent finance review | Commitment proposal, approval, settlement/reconciliation references | D-009/D-012/D-014/D-025; no invented limits | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-010 Cancel/refund/credit | Bind original transaction, eligible amount, reason and idempotency | Original transaction, remaining eligible balance and partial outcome | Compensation/credit proposal linked to original transaction | D-014/D-018/D-025/D-035; reconciliation and settlement | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-011 Other external operation | Require registered action schema, typed target and outcome semantics | Explicit classification and elevated warning for unclassified action | Registered action/version, proposal, outcome and evidence | D-002/D-005/D-012/D-015–D-020; unknown action fails closed | PROPOSED / PROPOSED / NOT_ESTABLISHED |
| BA-012 Report/read | Scoped read query; export is a separate controlled operation | Report filters, as-of timestamp, read/export distinction | Read audit; export job/manifest only if export approved | D-008/D-026–D-030; export reclassified as audience export | PROPOSED / PROPOSED / NOT_ESTABLISHED |

## 5. Contract invariants across all three layers

1. **One correlation chain:** workflow instance, transition, action intent, proposal, approval, execution, outbox event, adapter/provider reference, outcome and audit evidence share stable correlation/causation identifiers.
2. **Immutable approval subject:** UI and API show the same proposal version/hash that was approved. Any material target, scope or payload change creates a new proposal and requires policy re-evaluation.
3. **Separate decisions:** approval, execution authorization, dispatch acceptance and business completion are distinct states in API responses, UI labels and persisted evidence.
4. **Scope consistency:** tenant/application context is derived from trusted identity/context and revalidated at API, DB, worker, event, UI query and export boundaries.
5. **Idempotency consistency:** one stable key is carried across enqueue, worker retry and adapter invocation. Same key with changed digest is a conflict. Unknown outcome requires reconciliation, not a new key.
6. **Concurrency consistency:** expected-version checks and claim-generation fencing must be visible as conflict/stale-claim outcomes; stale UI data cannot authorize a write.
7. **Fail-closed parity:** if authorization, consent, audit, classification or independent control cannot be verified, API rejects, UI explains blocked state without leaking protected data, and DB records only permitted audit evidence.
8. **Privacy parity:** API schemas, UI previews/logging, DB persistence and evidence exports use the same approved data classification and minimization rules.
9. **No false completion:** transport/provider acceptance is not business completion. The UI must retain accepted/pending or outcome-unknown until authoritative evidence exists.
10. **Atomicity is explicit:** D-036 must determine which local records commit atomically and where outbox/reconciliation handles cross-boundary effects. Do not assume a distributed transaction.

## 6. Proposed response and error semantics

The API contract should standardize, without yet choosing transport codes or wire formats:
- stable operation/result identifier and schema version;
- correlation ID and causation ID;
- resource identity and version/ETag equivalent;
- decision state and reason code;
- retryability classification and retry-after only where authoritative;
- idempotency disposition (new, replayed-identical, conflict);
- approval/authorization references without exposing policy secrets;
- outcome certainty (definitive, pending, unknown) and reconciliation reference;
- field-level validation errors that do not disclose foreign-tenant existence.

The UI should render those states consistently. The DB layer should preserve the minimum durable facts needed to enforce idempotency, concurrency, authorization decisions, audit and recovery. Exact schema fields, constraints and indexes require D-005/D-006/D-021/D-036 decisions and DB design review.

## 7. Decision and work-package dependencies

| Concern | Decision dependencies | Readiness package | Exit evidence required before implementation |
|---|---|---|---|
| Portfolio and candidate action scope | D-001/D-002 | WP-00/WP-01 | Portfolio owner disposition and approved action inventory |
| Target identifiers and versioning | D-003 | WP-01 | Target ownership, stable key and expected-version rules |
| Trusted ingress and scope | D-004/D-008 | WP-01/WP-03 | Producer trust and scope derivation contract |
| Schema/digest compatibility | D-005/D-006 | WP-02 | Versioned schema, canonicalization vectors and compatibility policy |
| Identity and approval policy | D-007–D-011 | WP-03 | Named roles, maker-checker, quorum/delegation and deny/allow evidence |
| Risk, consent and finance | D-012–D-014 | WP-04 | Action risk/approval matrix, consent and finance control decisions |
| Persistence/transaction model | D-021/D-036 | WP-05 | Physical entity mapping, constraints, atomicity and migration review |
| Retry, leases and reconciliation | D-022–D-025 | WP-06 | Approved lease/retry/replay/compensation policy and fault evidence |
| Privacy and audit | D-026–D-032 | WP-07 | Classification, legal basis, retention, integrity and independent audit model |
| Responsive UX and accessibility | D-033 | WP-08 | Editable sources, role journeys, exception states and review sign-off |
| Provider adapter/outcome | D-015–D-020/D-035 | WP-09 | Provider selection and full certification evidence; conditional only |
| Coordinated delivery | Relevant decisions above | WP-10/WP-11 | Same versioned contract implemented and verified across API/UI/DB |
| Release/UAT | D-034 | WP-12 | Exact-candidate evidence and explicit authorized business decision |

## 8. Open questions that block a final contract

- Are the 12 candidate business actions accepted, amended or rejected by the domain owner?
- What are the approved stable target identifiers and expected-version semantics for each action?
- What is the canonical API surface and compatibility policy? No route names or HTTP paths are asserted here.
- Which roles and policies authorize each operation, and what is the minimum maker-checker invariant?
- What are the physical persistence entities, unique constraints, foreign keys, row-level scope controls and migration sequence?
- Which transaction boundaries are atomic, and which rely on outbox/reconciliation?
- Which states are persisted enums versus derived UI labels?
- What is the authoritative external completion signal for each future adapter?
- Which UI personas, screen variants and accessibility criteria receive owner sign-off?

## 9. Evidence and non-actions

This increment is a design alignment artifact based on source review and existing FUN-024 documentation. It does not include fresh runtime inspection, OpenAPI extraction, schema introspection, migration-ledger verification, UI implementation, tests or CI.

- API maturity: contracts/source components are partially observed; public endpoint surface and final schemas are not established.
- UI maturity: conceptual workspace requirements exist; production screens, native editable designs and accessibility evidence are not complete.
- DB maturity: persistence contracts are partially observed; physical mapping and target migration/runtime state are not verified.
- Provider/CRM adapters and authoritative external outcomes remain not established.
- No code, schema, migration, DB, worker, queue, provider, credential, network, deployment or cloud resource changed.
- No live business action, communication, payment, publication, export or customer-record mutation occurred.
- FUN-024 remains supplemental pending D-001. Business UAT remains **HOLD — NOT AUTHORIZED**.
