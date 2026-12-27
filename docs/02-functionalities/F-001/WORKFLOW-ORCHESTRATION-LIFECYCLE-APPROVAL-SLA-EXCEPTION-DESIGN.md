# F-001 — Workflow Orchestration, Business Process Lifecycle, Approvals, SLA Management and Exception Handling

**Status:** Draft for product, architecture, security and design review.  
**Evidence boundary:** Proposed functional/technical design only; no implementation, test execution, deployment or acceptance is asserted.

## Purpose and scope

F-001 governs definition, publication, execution and controlled evolution of business processes across EPER applications. It coordinates people, services, timers and external systems while preserving tenant/application isolation, authorization, auditability, recoverability and operational visibility.

Included: workflow definition/versioning; process-instance lifecycle; human tasks; approvals and delegation; business calendars, SLA clocks and escalation; exception classification, retries, compensation and recovery; durable asynchronous execution; event/outbox consistency; process history and monitoring.

Applications own domain semantics, required data, approval thresholds, calendars and customer policy. EPER supplies reusable orchestration controls. No universal approval amount, SLA duration, timezone, holiday calendar or escalation threshold is assumed.

## Non-negotiable invariants

1. Explicit state machines govern definitions, instances, tasks and approvals; arbitrary status mutation is prohibited.
2. Published workflow versions are immutable. New publication never silently rewrites active instances.
3. Tenant, application and actor authority comes from trusted server-side context, never request JSON.
4. Authorization is rechecked at each protected action, including claim, approve, reject, delegate, cancel, replay and compensation.
5. Accepted commands are durable before success is acknowledged.
6. Retryable mutations use stable idempotency identity; conflicting key reuse is rejected.
7. External event delivery is at-least-once. Consumers deduplicate; exactly-once external side effects are not promised.
8. Approval decisions are attributable and immutable. Corrections append a superseding decision.
9. Maker/checker and self-approval rules are explicit per workflow policy. Missing policy is not permission.
10. SLA pause, resume, reassignment and calendar changes never silently reset elapsed time.
11. Ambiguous external outcomes are reconciled before replay. A database lease cannot undo a provider side effect.
12. Compensation is a separately authorized business action, not a database rollback.
13. Required policy, persistence or audit dependency failure blocks protected success.
14. Proposed scenarios and repository source presence are not executed test evidence or acceptance.

## Actors and boundaries

| Actor | Responsibility | Boundary |
|---|---|---|
| Platform workflow administrator | Govern shared engine controls | No implicit tenant business-data access |
| Tenant administrator | Configure tenant-approved availability | Own tenant only |
| Application workflow designer | Draft and validate definitions | Publish permission is separate |
| Application administrator | Enable approved versions and operational policy | Assigned application only |
| Requester | Start eligible process and view permitted outcomes | Cannot forge trusted identity |
| Task assignee | Claim and complete assigned work | Current assignment and permission required |
| Approver | Decide within configured authority | No authority inferred from UI visibility |
| Delegate | Act within time-bounded delegated scope | Cannot expand own delegation |
| Operator/support | Inspect and perform permitted recovery | Explicit operational grant |
| Auditor | Read permitted process/decision history | Read-only unless separately granted |
| Worker identity | Execute assigned automated step | Narrow service authority; no human impersonation |

## Definition lifecycle and publication

Definition states: DRAFT → VALIDATING → VALIDATED → PUBLISHED → DEPRECATED → RETIRED.

Drafts are mutable and non-executable. Validation checks graph reachability, terminal paths, schema compatibility, actor/permission references, SLA calendar references, exception handlers and event contracts. Validation is not publication approval. Publication requires publish permission, tenant/application ownership, immutable version and digest, compatibility checks, configured maker/checker approval, and durable audit. Deprecation blocks new starts under policy but preserves historical references.

Active-instance migration is a separately approved operation requiring source/target versions, state/task/data/timer mapping, dry run, compatibility proof, idempotency and an auditable migration ledger. Otherwise, instances remain pinned to their original version.

## Process-instance lifecycle

| State | Meaning |
|---|---|
| CREATED | Instance accepted durably; initialization pending |
| RUNNABLE | Ready for automated step or task creation |
| WAITING | Waiting for human input, timer, event or dependency |
| SUSPENDED | Paused by authorized action or safety gate |
| COMPENSATING | Approved compensating actions executing |
| COMPLETED | All required work confirmed successful |
| CANCELLED | Cancelled under policy |
| TIMED_OUT | Configured deadline expired and timeout route executed |
| FAILED | Execution failed with no automatic recovery remaining |
| COMPENSATED | All required compensation confirmed |
| NEEDS_ATTENTION | Automated handling stopped; operator decision required |

Transitions validate current state/version, scope, authority and preconditions atomically. Terminal states cannot be reopened through direct status update.

## Human tasks, approvals and delegation

Task states: OPEN, CLAIMED, IN_PROGRESS, WAITING, COMPLETED, REJECTED, CANCELLED, EXPIRED and NEEDS_ATTENTION. Assignment may target a user, approved role/group or queue; eligible actor is resolved at action time. Claim uses optimistic versioning or durable lease so concurrent claims cannot both succeed. Completion validates required fields and evidence references. Task transition, process transition, audit and outbox are committed atomically where supported.

Reassignment/delegation records prior and new owner, scope, reason, expiry and actor. Revoked or expired assignments cannot complete from stale browser tabs. Approval policy defines decision set, eligible approvers, quorum/sequence, thresholds if any, self-approval rule, delegation, rationale/evidence, timeout and material-change invalidation. Decisions are immutable and bound to request snapshot, workflow version, approver, scope, timestamp and audit reference. Incomplete quorum blocks downstream protected action.

## SLA, calendars and escalation

SLA policy is tenant/application and workflow/task scoped, versioned and auditable. It defines clock start, target duration, warning thresholds, timezone/calendar version, working windows, holidays, pause/resume conditions, reassignment semantics, escalation levels and breach route.

Persist timestamps in UTC and retain the policy/calendar version used for calculation. Calendar changes apply prospectively unless an approved recalculation policy says otherwise. Pause/resume requires authorization and reason. Reassignment does not reset elapsed time unless explicit policy defines clock ownership. Timers are durable and idempotent under duplicate delivery and worker restart.

Escalation is an auditable event, not an implicit grant of approval authority. Each level defines trigger, recipient resolution, permitted action, repeat limit and unavailable-recipient fallback. Escalation cannot bypass quorum or separation of duties.

## Exception, retry and recovery

Validation/business rejection or authorization denial: no automatic retry. Transient dependency failure: bounded retry with capped backoff and stable idempotency identity. Concurrency conflict: reload and reconcile, never blind overwrite. Ambiguous external outcome: reconcile authoritative status before replay. Permanent schema/integration failure: quarantine or NEEDS_ATTENTION. Worker interruption: lease expiry and fenced recovery; stale worker cannot acknowledge. Required audit/persistence unavailable: fail closed.

Recovery preserves command/event identity; records safe error category and last confirmed stage; determines whether an external side effect may have occurred; reconciles authoritative status; revalidates scope, permissions, workflow version and business policy; requires authorized reason and idempotency key for replay; executes bounded recovery; appends attempt history; verifies final state and publishes durable outcome.

Compensation consists of explicit ordered actions, each independently idempotent and authorized. Partial compensation remains visible and recoverable; it is not marked complete until every required action is confirmed.

## Persistence, events and API obligations

Logical records include definition/version, instance, transition history, task, assignment/delegation, approval policy/decision, SLA policy/clock event, timer, exception/attempt, compensation action, idempotency record, outbox event and audit reference.

Protected state changes must be transactionally coupled with transition/audit/outbox records where a common database transaction supports it. Outbox existence is not proof of consumer delivery. Consumers deduplicate by stable event identity. Scope is enforced at API, service and database boundaries.

The current F-001 data-model assessment records a mismatch between some tenant-only capability tables and tenant/application-scoped workflow/identity records. This design authorizes no schema change; architecture authority must resolve the boundary before claiming complete application isolation.

Candidate commands: ValidateDefinition, PublishDefinition, StartInstance, ClaimTask, CompleteTask, RejectTask, Approve, DelegateTask, SuspendInstance, ResumeInstance, CancelInstance, ReconcileException, RetryAttempt, RequeueDeadLetter, StartCompensation and ReadSlaStatus. Exact route names and schemas require API registry approval. Mutations require stable error codes, schema version, optimistic concurrency and idempotency where retryable.

## UX, operations and acceptance

The target UX package is in WORKFLOW-ORCHESTRATION-UX-UI.md with editable desktop/tablet/mobile wireframes. Screens cover catalogue/editor, validation/publication, inbox/task, approval, process timeline, SLA monitor, exception workbench and policy administration. Required states include loading, empty, denied, stale-version, conflict, waiting, SLA warning/breach, retry, unknown outcome, dead letter and partial compensation.

Candidate operational measures: active/waiting/needs-attention instances, oldest queue/task age, SLA warnings/breaches, approval turnaround, retry/dead-letter/ambiguous-outcome rates, lease loss, compensation state and outbox lag. Numeric SLOs and alert thresholds require accountable owner approval.

Acceptance requires product, architecture, security and design review; approved calendars and approval policy; canonical requirement mapping; exact-head CI and local PostgreSQL evidence; concurrency, idempotency, worker restart, ambiguous outcome and compensation tests; reviewed responsive UX/accessibility; and separate business-owner acceptance. Proposed tests are not claimed as run.

## Open decisions

Canonical requirement IDs; definition ownership; branching/parallelism semantics; quorum and self-approval exceptions; calendar authority/version; timer precision; active-instance migration; compensation catalogue; event retention; route names; numeric SLOs; and resolution of tenant-only versus tenant/application persistence scope.

## Non-actions

Documentation/design only. No application code, schema, migration, runtime configuration, credentials, provider connection, worker, deployment or cloud resource is changed. No tests or migrations are claimed as run. Business UAT remains HOLD — NOT AUTHORIZED.


## Graph execution, branching, parallelism and migration

Detailed execution semantics are specified in `WORKFLOW-ORCHESTRATION-GRAPH-EXECUTION-AND-VERSION-MIGRATION.md`. The supplement defines graph node/edge contracts, deterministic conditional routing, parallel split/join policies, bounded loops, subprocess version pinning, concurrent variable merge behavior, cancellation/suspension/timeout propagation and a ten-step active-instance migration protocol.

Until the required product/architecture decisions are ratified, unsupported graph constructs must be rejected by validation rather than silently degraded. The default remains immutable version pinning for active instances; migration is a separately authorized, dry-run-first, idempotent operation. This is design guidance only and does not authorize runtime implementation or data migration.


## Expression language and process-data contracts

The proposed expression, data-schema and deterministic-transformation contract is specified in `WORKFLOW-ORCHESTRATION-EXPRESSION-LANGUAGE-AND-DATA-CONTRACT.md`. It defines a typed declarative AST rather than arbitrary executable source; explicit VALUE/NULL/MISSING semantics; deterministic, side-effect-free function versions; process-data namespaces and field classification; pure schema-validated transformations; evaluation budgets; redaction; and version-pinned replay.

Published instances must retain their expression, evaluator, function, schema and transformation semantic versions. Unsupported functions, unauthorized fields, unknown AST nodes and budget exhaustion fail closed. The exact syntax, type system, null semantics, classification taxonomy and budgets remain decisions for the accountable owners. This supplement is design-only and authorizes no evaluator or schema implementation.


## Runtime command, response and event contracts

The proposed command catalogue, common command envelope, durable acceptance/rejection receipts, event envelope/catalogue, idempotency and optimistic-concurrency rules, delivery semantics, authorization boundaries and 24 acceptance scenarios are specified in `WORKFLOW-ORCHESTRATION-RUNTIME-COMMANDS-AND-EVENT-CONTRACTS.md`. Commands distinguish durable acceptance from completed business work; events are immutable facts delivered at least once; retries and compensation require reconciliation and separate policy authority. Exact routes, command scope, event registry, persistence/outbox boundary and consumer obligations remain owner decisions. This supplement authorizes no API or runtime implementation.


## Authorization, approval policy and separation-of-duties contract

The proposed authorization and approval control model is specified in `WORKFLOW-ORCHESTRATION-AUTHORIZATION-APPROVAL-AND-SEPARATION-OF-DUTIES.md`. It covers server-derived subject/scope, deny-by-default policy decisions, action-time enforcement, maker/checker, conflicted-party exclusions, distinct-human quorum, immutable proposal-digest-bound approvals, bounded delegation, revocation, worker authority, break-glass and audit-export permissions. The permission vocabulary and policy examples are proposals; role mapping, quorum denominator, material-field definitions and exception authority require owner ratification. This supplement authorizes no role, policy or implementation changes.


## SLA, business-calendar and durable timer policy

The proposed SLA/calendar/timer contract is specified in `WORKFLOW-ORCHESTRATION-SLA-BUSINESS-CALENDAR-AND-TIMER-POLICY.md`. It distinguishes elapsed, business-time, fixed-instant and milestone-relative clocks; pins immutable policy/calendar versions; defines IANA timezone and daylight-saving handling, holiday and split-shift arithmetic, explicit pause/resume, escalation and breach evidence, durable timer leases/fencing, at-least-once delivery and recovery, clock-skew handling, and controlled migration of active SLAs. Targets, pause eligibility, calendar ownership, escalation authority and operational SLOs require business/platform owner ratification. No scheduler implementation is authorized by this design.


## Exception, recovery, reconciliation and compensation contract

The proposed exception and recovery model is specified in `WORKFLOW-ORCHESTRATION-EXCEPTION-RECOVERY-RECONCILIATION-AND-COMPENSATION.md`. It defines a versioned exception taxonomy and lifecycle; bounded, policy-eligible retries; idempotency and payload-digest binding; mandatory reconciliation before replay when external outcomes are unknown; dead-letter/quarantine and authorized replay; separately approved compensation; controlled operator intervention; fenced recovery workers; and correlated audit/evidence. Provider-specific idempotency and lookup guarantees, retry budgets, replay authority, compensation thresholds and recovery SLOs require owner ratification. Exactly-once execution is not assumed.


## Audit trail, evidence integrity, traceability and compliance reporting

The proposed audit/evidence contract is specified in `WORKFLOW-ORCHESTRATION-AUDIT-EVIDENCE-INTEGRITY-TRACEABILITY-AND-COMPLIANCE-REPORTING.md`. It defines canonical attributable audit records, trusted actor/scope metadata, UTC occurrence and ingestion times, causation/correlation links, append-only corrections, cryptographic integrity commitments and independent checkpoints, evidence manifests, outbox durability/reconciliation, privacy and access controls, retention/legal hold, scoped exports and report completeness/verification states. Tamper resistance, legal admissibility and regulatory certification are not claimed; cryptographic/storage choices and governance controls require security, privacy, legal and architecture ratification.


## Multi-tenancy, application isolation and data ownership

The proposed scope and isolation model is specified in `WORKFLOW-ORCHESTRATION-MULTITENANCY-APPLICATION-ISOLATION-AND-CROSS-APPLICATION-BOUNDARIES.md`. It distinguishes PLATFORM, TENANT, APPLICATION, RESOURCE_SHARED and FEDERATED_REFERENCE ownership; requires trusted scope resolution, explicit membership, scope-aware persistence/foreign keys/RLS, isolated queues/caches/storage/search, immutable workflow ownership and explicit cross-application/tenant federation contracts. The known tenant-only capability versus tenant/application-scoped workflow/identity mismatch remains an explicit architecture blocker; no blanket application-isolation claim is justified until entity inventory, schema/RLS review and runtime-role evidence close it. No schema migration is authorized by this design.


## Version governance and active-instance migration

See `WORKFLOW-ORCHESTRATION-VERSION-GOVERNANCE-CHANGE-MANAGEMENT-AND-ACTIVE-INSTANCE-MIGRATION.md` for immutable definition versions, digest-bound approval/publication, dependency closure, active-instance pinning, migration preflight and authorization, bounded execution, recovery and 35 proposed acceptance scenarios. These controls are design-only; publication and migration authorities require owner ratification.


## Observability and operational reporting

See `WORKFLOW-ORCHESTRATION-OBSERVABILITY-DASHBOARDS-ALERTING-AND-SERVICE-LEVEL-REPORTING.md` for the proposed telemetry model, metric semantics, SLI/SLO governance, role-based dashboards, alerting, state-aware progress detection, freshness/coverage, privacy, incident response and 35 acceptance scenarios. No numeric SLO or operational target is approved by this design.


## Workflow administration and delegated controls

See `WORKFLOW-ORCHESTRATION-ADMINISTRATION-CONFIGURATION-TENANT-CONTROLS-AND-DELEGATED-ADMINISTRATION.md` for the proposed scope hierarchy, administrative role boundaries, versioned configuration lifecycle, tenant/application operational controls, delegation/JIT support, bulk administration, break-glass safeguards and 35 acceptance scenarios. Role and permission assignments and emergency authority remain unratified; no operational controls are enabled by this design.


## External integration and event-driven orchestration

See `WORKFLOW-ORCHESTRATION-EXTERNAL-INTEGRATION-EVENT-DRIVEN-ORCHESTRATION-AND-PROVIDER-ACTION-CONTRACTS.md` for inbound event/webhook verification, outbound typed provider actions, scoped credentials, durable inbox/outbox, idempotency, unknown-outcome reconciliation, callback ordering, resilience and 35 proposed acceptance scenarios. No external provider or integration is configured by this design.


## Security threat model and assurance

See `WORKFLOW-ORCHESTRATION-SECURITY-THREAT-MODEL-ABUSE-CASES-AND-ASSURANCE.md` for protected assets, trust boundaries, threat actors, abuse cases, required mitigations, security assurance lifecycle, incident recovery and 40 proposed acceptance scenarios. This is a design baseline only; no security control implementation, test or risk acceptance is claimed.

## Performance, scalability, capacity and load-test strategy

See [F-001 performance and capacity strategy](WORKFLOW-ORCHESTRATION-PERFORMANCE-SCALABILITY-CAPACITY-AND-LOAD-TEST-STRATEGY.md) and [editable performance validation workflow](workflows/workflow-performance-capacity-and-load-test-strategy.mmd). This is a proposed test strategy only; workload targets and SLOs require owner approval, and no load test or capacity measurement is claimed. Proposed controls WF-437–WF-476 are recorded in the controls catalogue.


## Disaster recovery, high availability and restoration

See [F-001 disaster recovery and restoration strategy](WORKFLOW-ORCHESTRATION-DISASTER-RECOVERY-HA-FAULT-TOLERANCE-BACKUP-AND-RESTORE.md) and [editable recovery workflow](workflows/workflow-disaster-recovery-and-restore.mmd). RTO/RPO remain owner decisions; no HA capability, backup, restore or failover is claimed. Proposed controls WF-477–WF-516 are in the controls catalogue.
