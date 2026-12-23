# D-014 — Recovery Authority, Reconciliation and Compensation Owner Decision Worksheet

**Decision ID:** D-014  
**Criteria:** L3-10 Recovery / L3-11 NFR dependencies  
**Accountable roles:** Operations Owner / Product Owner / Security Owner  
**Priority:** P0  
**Status:** PENDING — authority matrix and external-side-effect gates require owner ratification.

## 1. Decision objective

Define who may inspect, classify, hold, retry, reconcile, replay, quarantine, restore, compensate, abandon and close failed or uncertain operations. Establish preconditions, evidence, approval separation, tenant/application boundaries, provider-specific guarantees and manual intervention limits.

## 2. Source-grounded baseline

- The workflow outbox has bounded retries, exponential backoff, renewable leases, claim-generation fencing and dead-letter parking. These are selected workflow-outbox mechanics, not universal retry infrastructure.
- A permission-gated, idempotent dead-letter replay path exists in the reviewed source design. Replay requires scoped workflow administration, reason and idempotency key, and records an audit event. It retains original event identity and attempt history.
- The generic capability outbox is distinct and has a narrower retry model. Do not transfer workflow worker guarantees to it.
- The runtime command catalogue proposes RetryAttempt, ReconcileException and Compensate, but command availability, routes and authority matrix require approval.
- The recovery contract states: unknown is not failure; reconcile before replay; no blind retry; compensation is a separate business action; preserve evidence; contain blast radius; and require controlled human intervention.
- External outcome ambiguity must be frozen pending authoritative lookup. Provider “not found” is conclusive only when the provider contract guarantees that interpretation.
- Compensation requires a reconciled original operation, separate permission and approval where policy requires, distinct operation/idempotency identity, and explicit handling of partial completion.
- Provider-specific idempotency and lookup guarantees, retry budgets, replay authority, compensation thresholds and recovery SLOs remain owner decisions.
- No tests, provider calls, recovery actions, database changes or live operational interventions are evidenced by the reviewed design documents.

Sources: ERROR-RESILIENCE-RECOVERY-DESIGN.md; WORKFLOW-ORCHESTRATION-EXCEPTION-RECOVERY-RECONCILIATION-AND-COMPENSATION.md; WORKFLOW-ORCHESTRATION-RUNTIME-COMMANDS-AND-EVENT-CONTRACTS.md; WORKFLOW-ORCHESTRATION-LIFECYCLE-APPROVAL-SLA-EXCEPTION-DESIGN.md.

## 3. Required owner decisions

| ID | Decision | Owner input required |
|---|---|---|
| D14-A | Authority roles and scope | Named roles/identities, tenant/application scope, resources and allowed actions for each recovery operation |
| D14-B | Automated retry policy | Retryable classes, policy version, budgets, windows, concurrency, provider limits and stop conditions |
| D14-C | Reconciliation authority | Approved authoritative evidence sources, provider lookup rights, consistency guarantees and manual confirmation rules |
| D14-D | Replay authority | Dead-letter eligibility, actor, reason, idempotency, approval, scope, payload immutability and audit requirements |
| D14-E | Quarantine authority | Trigger classes, isolation, access, investigation owner, release criteria and prohibited replay conditions |
| D14-F | Compensation authority | Catalogued compensations, approval/SoD, thresholds, ordering, partial outcome and escalation |
| D14-G | Restore/recovery authority | Backup/restore, worker restart, event replay, reconciliation and service restoration roles; RTO/RPO dependencies |
| D14-H | Manual intervention | Permitted operator commands, evidence requirements, preview/confirmation, bulk-action restrictions and escalation |
| D14-I | External redispatch gate | Provider idempotency/lookup contract, proof of not-applied, duplicate risk and action-time authorization |
| D14-J | Closure and residual exposure | Evidence needed to resolve/close, outstanding actions, residual risk acceptance and independent review |

## 4. Recovery action authority matrix

Complete every cell; do not infer authority from UI visibility, job title, broad administrator access or possession of a service credential.

| Action | Requester | Executor | Independent approver/checker | Required preconditions | Scope/limits |
|---|---|---|---|---|---|
| Inspect exception and evidence | PENDING | PENDING | PENDING | Purpose, trusted identity, scoped access | PENDING |
| Classify / reclassify failure | PENDING | PENDING | PENDING | Evidence, reason code, prior classification retained | PENDING |
| Hold / contain operation | PENDING | PENDING | PENDING | Defined trigger and affected-operation scope | PENDING |
| Release hold / quarantine | PENDING | PENDING | PENDING | Cause resolved, evidence reviewed, scope revalidated | PENDING |
| Retry same logical operation | PENDING | PENDING | PENDING | Retryable class, policy budget, stable identity, no unresolved outcome | PENDING |
| Reconcile provider outcome | PENDING | PENDING | PENDING | Authoritative source and lookup guarantee defined | PENDING |
| Replay dead-letter event | PENDING | PENDING | PENDING | Dead-letter state, root cause resolved, reason, idempotency, approval if required | PENDING |
| Propose compensation | PENDING | PENDING | PENDING | Original operation reconciled and compensation plan/version bound | PENDING |
| Approve / execute compensation | PENDING | PENDING | PENDING | Separate authority, SoD, scope and idempotency | PENDING |
| Restore from backup/archive | PENDING | PENDING | PENDING | Approved restore boundary, isolated target and verification plan | PENDING |
| Replay historical events after restore | PENDING | PENDING | PENDING | Explicit recovery identity, dedupe mapping and approved reconciliation | PENDING |
| Mark confirmed outcome / close | PENDING | PENDING | PENDING | Authoritative evidence, required review and no unresolved residual tasks | PENDING |

## 5. Failure classification and permitted response

| Failure class | Candidate response | Prohibited shortcut | Owner policy / escalation |
|---|---|---|---|
| Validation / permanent schema / policy | Correct input or configuration; terminal/review state | Retry unchanged intent | PENDING |
| Authentication / authorization | Fail closed; restore approved access | Retry to bypass denial | PENDING |
| Optimistic concurrency conflict | Reload and reconcile current version | Blind overwrite | PENDING |
| Idempotency conflict | Reject conflicting reuse; investigate logical operation | New key for same intent without owner-approved rule | PENDING |
| Transient infrastructure | Bounded retry if safe and policy permits | Unbounded retry / retry storm | PENDING |
| Rate limit / quota | Respect provider guidance and bounded backoff | Ignore Retry-After or exceed approved quota | PENDING |
| External outcome unknown | Freeze dependent actions; reconcile authoritative status | Retry or compensate based only on timeout | PENDING |
| Integrity / checksum / signature / scope mismatch | Quarantine and investigate | Automatic replay | PENDING |
| Worker crash / lease loss | Fenced takeover and preserve attempt history | Stale worker acknowledgement/commit | PENDING |
| Retry budget exhausted | Dead-letter / operator review | Reset attempt count to evade budget | PENDING |
| Persistence / audit unavailable | Apply approved fail-safe and preserve pending-evidence obligation if authorized | Silent audit loss or false success | PENDING |
| Unknown / unclassified | Contain, triage and classify | Blind retry or fabricated outcome | PENDING |

## 6. Reconciliation decision protocol

1. Persist the logical operation identity, idempotency key, canonical request digest, provider/dependency, correlation references and last confirmed stage.
2. Mark outcome UNKNOWN where the external action may have reached the provider but no conclusive result exists.
3. Freeze automatic replay, compensation and dependent actions that assume either success or failure.
4. Select an authoritative status source under a provider-specific contract: stable external reference, idempotency lookup, settlement/ledger record or another approved source.
5. Record evidence source, query/observation time, provider status/version, consistency guarantee, actor/service and exact result.
6. Resolve only to an approved confirmed state such as APPLIED, NOT_APPLIED, REJECTED or STILL_UNKNOWN. Exact vocabulary requires owner approval.
7. If applied, reconcile local state without duplicating the external side effect. If not applied, recheck current authorization and retry policy before a new attempt. If rejected, route to correction or terminal handling.
8. If still unknown or evidence conflicts, keep the operation contained and escalate to an authorized operator/incident process.

**Provider-specific evidence worksheet:**

| Provider / operation family | Idempotency contract and scope | Lookup API/source | Consistency / finality guarantee | Not-found meaning | Settlement / late callback behavior | Owner / evidence |
|---|---|---|---|---|---|---|
| PENDING | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |

Do not assume local idempotency guarantees provider-side exactly-once execution. A provider lookup returning “not found” is conclusive only if its documented consistency and lookup guarantees prove non-application.

## 7. Retry and replay policy worksheet

| Policy field | Owner decision |
|---|---|
| Policy ID/version and owner | PENDING |
| Retryable error/reason allowlist | PENDING |
| Maximum attempts and total elapsed window | PENDING |
| Initial/max delay, multiplier and jitter | PENDING |
| Provider Retry-After handling | PENDING |
| Per-tenant / application / dependency concurrency and budget | PENDING |
| Idempotency-key scope, digest and retention | PENDING |
| Stop conditions (unknown outcome, cancellation, integrity, policy change, authorization revocation) | PENDING |
| Dead-letter eligibility and expiry/review | PENDING |
| Replay permission and independent approval triggers | PENDING |
| Replay audit record and immutable payload/event identity | PENDING |
| Replay result verification and closure authority | PENDING |

Replay must not rewrite the original event or reset original attempt history. A replay is a new delivery/recovery attempt linked to the original logical operation. Repeated same-key/same-event requests should be idempotent; key reuse for another event must conflict.

## 8. Quarantine and release controls

Owner must define mandatory quarantine for integrity failure, schema incompatibility, signature/checksum failure, tenant/application scope mismatch, suspected tampering, unknown poison message and conflicting provider evidence. Quarantined objects must be isolated from normal dispatch and replay.

Release requires: assigned investigation owner; root cause and affected scope; preserved original payload/digest and attempts; verified remediation; schema/contract interpretation; revalidated tenant/application and authorization; dedupe/replay plan; explicit release authority; and immutable audit record. Unknown or unresolved integrity state blocks replay.

## 9. Compensation governance

Each compensation proposal must bind:
- Original logical operation ID, external reference and reconciled confirmed state.
- Compensation plan ID/version, ordered actions, canonical payload digest and affected resources.
- Business rationale, expected outcome, reversibility/irreversibility and residual exposure.
- Separate compensation permission, policy version and maker/checker decision.
- New compensation operation ID and idempotency key.
- Dependency ordering, retry/reconciliation strategy and partial completion model.
- Approval evidence, executor identity, attempt history and final verification.

Owner decisions:

| Topic | Decision required |
|---|---|
| Compensation catalogue and domain ownership | PENDING |
| Operations that are never compensatable | PENDING |
| Financial/customer-impact thresholds and approval levels | PENDING |
| Maker/checker and conflicted-party exclusions | PENDING |
| Sequencing and dependent compensation rules | PENDING |
| Partial compensation and residual exposure states | PENDING |
| Unknown compensation outcome handling | PENDING |
| Compensation failure / incident escalation | PENDING |
| Final confirmation and closure evidence | PENDING |

Compensation is not a database rollback and is not guaranteed to be a mathematical inverse. Do not compensate an operation confirmed not applied. Do not mark fully compensated until all required actions are independently confirmed.

## 10. Restore, worker recovery and manual intervention

Separate these authorities: worker restart/lease takeover; dead-letter replay; application/database backup restore; audit archive restore; historical event replay; provider reconciliation; and business compensation. A permission to operate one does not imply permission for another.

Restore/recovery plan must specify source snapshot/archive, target environment, data/time boundary, expected count/digests, schema and key versions, chain/checkpoint continuity, idempotency/replay mapping, deleted-record/tombstone reconciliation, tenant/application isolation, validation, rollback/forward recovery and independent sign-off.

Operator UX must present known facts, unknowns, evidence provenance, last checked time, affected scope, expected side effects and preconditions. A recommendation must not appear as completed action. High-risk actions require preview and explicit confirmation. Bulk actions are disabled by default unless separately approved with bounded selection, dry run, per-item authorization and partial-result reporting.

## 11. Proposed acceptance scenarios — not executed

| ID | Scenario | Expected outcome |
|---|---|---|
| D14-AC-01 | Retry requested for permanent validation/policy failure | Retry denied; original evidence retained |
| D14-AC-02 | Authorization is revoked before retry | Action denied at execution time |
| D14-AC-03 | Provider call times out after transmission | Outcome marked UNKNOWN; automatic replay frozen |
| D14-AC-04 | Provider lookup proves operation applied | Local state reconciled without duplicate external side effect |
| D14-AC-05 | Provider lookup proves not applied under documented guarantee | Retry considered only after current authorization and policy checks |
| D14-AC-06 | Provider returns not found without strong consistency guarantee | Outcome remains UNKNOWN |
| D14-AC-07 | Provider callback arrives after reconciliation | Duplicate/late callback reconciles against same operation identity |
| D14-AC-08 | Idempotency key reused with different request digest | Conflict; no side effect |
| D14-AC-09 | Retry budget exhausted | Operation dead-lettered or escalated; budget not reset |
| D14-AC-10 | Worker lease expires and stale worker returns | Fencing rejects stale acknowledgement/commit |
| D14-AC-11 | Unauthorized actor requests dead-letter replay | Denied and audited |
| D14-AC-12 | Authorized replay request is repeated with same key/event | Idempotent replay receipt; no duplicate logical action |
| D14-AC-13 | Replay key is reused for a different event | Conflict and no requeue |
| D14-AC-14 | Quarantined item has unresolved checksum mismatch | Replay blocked pending investigation |
| D14-AC-15 | Quarantine release is requested after remediation | Exact scope, digest, reviewer and release authority required |
| D14-AC-16 | Compensation proposed before original operation is reconciled | Proposal blocked |
| D14-AC-17 | Compensation maker attempts sole approval | Separation-of-duties rule denies self-check |
| D14-AC-18 | Compensation partially succeeds | Partial state and residual exposure remain visible |
| D14-AC-19 | Compensation outcome is unknown | Reconcile compensation before retry |
| D14-AC-20 | Compensation action order has dependency | Dependent actions are not executed out of order |
| D14-AC-21 | Restore is performed from an archive with mismatched digest | Restore remains unverified; no silent overwrite |
| D14-AC-22 | Historical event replay after restore would duplicate evidence | Recovery identity/dedupe prevents duplicate canonical record |
| D14-AC-23 | Operator tries to close exception with unresolved evidence | Closure denied or remains NEEDS_ATTENTION |
| D14-AC-24 | Bulk replay spans multiple tenant/application scopes | Per-item scope/authorization enforced; no cross-scope action |
| D14-AC-25 | Audit persistence is unavailable during recovery action | Approved fail-safe applies; no false audit-complete state |
| D14-AC-26 | Worker restarts during external side effect | State is reconciled before any reissue |

Scenarios are design proposals, not executed tests or approved requirement-specific oracles.

## 12. Dependencies and boundaries

| Dependency | Boundary |
|---|---|
| D-003 — Lifecycle transitions | Defines allowed lifecycle states and terminality |
| D-004 — Approval/SoD | Defines separate approvals and conflicted-party controls |
| D-005 — SLA/timers | Defines retry/recovery deadlines and timer policy interactions |
| D-006 — RBAC/entitlement | Defines actor and service permission checks |
| D-007 — API contracts | Defines command/operation identities and public/internal boundaries |
| D-008 — Event governance | Defines event schema, replay and consumer contracts |
| D-009 — Data scope | Defines tenant/application isolation and persistence scope |
| D-012 — Security risk method | Defines risk treatment and exceptions |
| D-013 — Audit custody | Defines authoritative evidence and recovery audit trail |
| D-016 — Resilience targets | Defines approved recovery objectives and service targets |

## 13. Owner approval record

| Field | Required entry |
|---|---|
| Operations Owner / appointment | PENDING |
| Product Owner / appointment | PENDING |
| Security Owner / appointment | PENDING |
| Approved recovery authority matrix/version | PENDING |
| Provider-specific reconciliation evidence | PENDING |
| Retry/replay/quarantine policy version | PENDING |
| Compensation catalogue and approval matrix | PENDING |
| Restore/recovery authority and evidence | PENDING |
| Independent review and decision date | PENDING |
| Exact commit SHA / exceptions | PENDING |

No approval is implied by creating this worksheet. D-014 remains PENDING until accountable owners ratify the authority matrix and policy with evidence.

## 14. Explicit non-actions

Documentation-only work. No provider was contacted; no retry, reconciliation, replay, quarantine release, compensation, restore or manual recovery action was executed. No database, code, worker, configuration, deployment or cloud resource was changed. No tests were run. Business UAT remains **HOLD — NOT AUTHORIZED**.

## User design input captured — 21-Dec-2026

See [`USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md`](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md) Sections 8 and 9 for the proposed archive restoration on reactivation, one-year temporary-unsubscription archive, permanent-exit backup handover, purge sequence, closure holds and overdue-review handling. This is user design input only; restore authority, archive consistency, purge scope, legal holds and operational recovery controls remain subject to D-014 owner disposition. D-014 remains **PENDING**.
