# F-001 — Workflow Graph Execution, Branching, Parallelism and Version Migration

**Status:** Proposed execution semantics for architecture and product review  
**Evidence boundary:** This is a design contract, not proof that the execution engine implements these semantics. No code, schema or migration is authorized by this document.

## 1. Purpose

This supplement makes the workflow graph execution model explicit so definition validation, runtime scheduling, recovery and version migration share the same semantics. It covers sequential steps, conditional routing, parallel branches, joins, loops, cancellation propagation, timeout behavior, immutable versions and active-instance migration.

## 2. Graph model

A published workflow is a directed, versioned graph. Each node has a stable node key within that version, a node type, input/output schema references, declared permission/service identity, timeout/retry policy references and outgoing transition rules. Each edge has a stable edge key, source, target, condition (if any), priority/order and routing semantics.

Supported node classes proposed for the initial contract:
- START: exactly one per executable definition.
- END: one or more terminal outcomes, each explicitly classified (success, cancelled, rejected, failed or compensated).
- SERVICE: bounded automated operation with declared input/output contract and idempotency strategy.
- USER_TASK: human work with assignment and completion contract.
- APPROVAL: human decision governed by approval policy.
- TIMER: durable wait until a policy-defined due time.
- EVENT_WAIT: durable wait for a named, schema-versioned event.
- EXCLUSIVE_GATEWAY: select exactly one eligible outgoing edge.
- PARALLEL_SPLIT: activate a declared set of outgoing branches.
- PARALLEL_JOIN: synchronize branches according to a declared join policy.
- SUBPROCESS: invoke an immutable child workflow version under an explicit parent-child correlation contract.

Unsupported node types must be rejected during validation, not silently treated as pass-through.

## 3. Conditional routing

Conditions are evaluated against a validated, typed process-data snapshot and trusted runtime context. They must be deterministic, side-effect free, bounded in execution cost and versioned with the workflow definition.

Rules:
1. A condition cannot read secrets or data outside the process's authorized scope.
2. A condition cannot invoke a provider, mutate process data or perform I/O.
3. An exclusive gateway evaluates eligible outgoing edges against one consistent snapshot.
4. Exactly one edge must be selected. If zero or multiple edges match, route to an explicit configured default/error path or fail validation/runtime closed; never choose an arbitrary edge.
5. Edge priority is only a tie-breaker if the product owner explicitly approves priority semantics. Default behavior should reject ambiguous matches.
6. Record the selected edge key, evaluated input snapshot digest, rule version and decision timestamp for replayable audit.
7. Missing/null values use explicit three-valued semantics; null is not implicitly false unless the expression contract says so.
8. Expression language, operators, allowed functions, numeric precision, string normalization and date/time semantics require a versioned contract.

## 4. Parallel execution and joins

A PARALLEL_SPLIT creates one durable branch execution record per declared outgoing branch, sharing a parent split identity and immutable process/version reference. Each branch has its own execution token, state and idempotency namespace. Branch completion is recorded once, with optimistic concurrency or a durable claim/fence.

Join policies:
- ALL: continue only after every required branch completes successfully.
- ANY: continue after the first eligible successful branch; remaining branches are cancelled or drained under explicit policy.
- N_OF_M: continue when the configured number of eligible branches succeeds; define treatment of remaining branches.
- QUORUM: only for explicitly modeled decision/approval nodes, not a generic shortcut around business authorization.

Failure semantics must be configured per split/join:
- FAIL_FAST: a branch failure cancels sibling work where cancellation is safe and supported.
- WAIT_ALL: collect all branch outcomes before routing.
- COMPENSATE_COMPLETED: invoke explicit compensation for completed side effects before terminal failure.
- MANUAL_RECOVERY: transition to NEEDS_ATTENTION and preserve branch-level state.

No implicit join policy is allowed. A branch cannot be considered complete merely because its worker lease expired. A join must be idempotent under duplicate branch-completion events and concurrent branch updates. Late completion after cancellation is rejected or recorded as a stale outcome requiring reconciliation; it must not reopen the join.

## 5. Loops and re-entry

Loops must be explicit in the graph and statically bounded where possible. A loop definition must include:
- Entry and exit conditions.
- Maximum iteration count or a separately approved bounded termination guard.
- State/data carried between iterations.
- Whether a human reapproval is required after material data changes.
- Retry versus business-loop distinction.
- Timeout and exhaustion route.

Unbounded cycles, zero-progress cycles and loops without an exit/exhaustion path fail definition validation. Runtime also enforces an execution/iteration budget so corrupted or adversarial input cannot cause infinite work. A retry attempt is not a new business iteration unless explicitly modeled.

## 6. Subprocesses

A subprocess references a specific immutable child workflow version. Parent and child share correlation and authorization context but not unrestricted mutable state. Inputs/outputs are schema-validated and scope-filtered. Child completion, failure, cancellation and timeout are surfaced as explicit parent events. Child side effects are not automatically rolled back when the parent cancels; compensation must be declared and separately authorized.

## 7. Execution ordering and data semantics

- A process instance pins a workflow version and schema versions at creation.
- Each node execution has a stable execution ID, attempt number, correlation ID and input digest.
- Node output is committed as an immutable execution result; corrections are append-only revisions with reason and authority.
- Concurrent branches write to isolated branch outputs. Shared process variables require an explicit merge strategy and conflict policy; last-write-wins is prohibited by default.
- Merge strategies may include disjoint-key merge, declared reducer, or manual conflict resolution. Reducers must be deterministic and side-effect free.
- A downstream node runs only when all required predecessor/join conditions are durably satisfied.
- Runtime must prevent duplicate node execution from duplicate queue delivery through execution identity, idempotency and transactional state transition.
- External side effects require their own idempotency key and reconciliation contract; workflow execution identity alone is insufficient.

## 8. Cancellation, timeout and suspension propagation

Cancellation is a command, not an instantaneous flag. The engine records who requested it, why, scope, timestamp and policy version. It stops new work, signals active tasks/workers, cancels timers/subscriptions where possible and reconciles in-flight external actions. A cancellation outcome is confirmed only after required child/branch cleanup and compensation policy is resolved.

Suspension blocks new node scheduling while preserving active execution state. Resume revalidates permissions, workflow version, dependencies and any expired assignments/timers. Timer expiration during suspension follows explicit policy: pause clock, continue clock, or record overdue and evaluate on resume. No implicit choice.

Timeout behavior is defined per node and process:
- Deadline source and clock/calendar version.
- Whether timeout is a business timeout or execution infrastructure timeout.
- Whether the node can be safely retried.
- Whether external status reconciliation is mandatory.
- Escalation, compensation or terminal route.
- Whether late result is accepted, ignored or routed to reconciliation.

## 9. Definition compatibility and migration

### 9.1 Default policy: pin active instances

Newly published versions apply to new instances only. Existing instances remain pinned to their original definition, node contracts, expression version, schema references and policy versions unless an explicit migration is approved.

### 9.2 Compatibility classes

- BACKWARD_COMPATIBLE: additive optional data/output fields or new unreachable nodes that do not alter existing paths; may be eligible for new starts, not automatic active-instance mutation.
- FORWARD_INCOMPATIBLE: removed/renamed node keys, changed edge semantics, narrowed schemas, altered approval/SLA policy, changed expression semantics or modified side-effect contract.
- MIGRATION_REQUIRED: active execution cannot safely continue under its original runtime contract and needs a reviewed state mapping.
- NON_MIGRATABLE: external side effect or state cannot be mapped with sufficient confidence; complete under old version, cancel/compensate under policy, or require manual case resolution.

Compatibility classification is an aid to review, not automatic approval to migrate.

### 9.3 Migration protocol

1. Select exact source and target immutable workflow versions and content digests.
2. Inventory candidate instances and node/branch/task/timer states without changing them.
3. Define a deterministic mapping for instance state, node key, execution token, branch/join state, task assignment, approval decisions, timers, process data and schema versions.
4. Identify removed/added nodes, changed conditions, side effects and approvals that must be repeated.
5. Validate mapping against every active state class; unsupported states are excluded and listed.
6. Run a read-only dry run with per-instance result and reason; preserve report digest.
7. Obtain product, architecture, security and business-owner approval as required by policy.
8. Execute under a unique migration operation ID with optimistic version checks, idempotency and append-only migration ledger.
9. Migrate bounded batches; stop on invariant violation and preserve already migrated/unmigrated distinction.
10. Verify post-migration invariants, task queues, timers, branch joins, audit links and external operation references.
11. Retain source version and mapping report for audit/rollback analysis.

### 9.4 Rollback and recovery

Rollback is not a blind reverse update. If no post-migration side effect occurred, a separately authorized compensating migration may restore the prior mapping. If work or external side effects occurred after migration, reconcile and use an explicit forward-fix or compensation plan. Every recovery has its own operation ID and evidence. The system must never claim rollback complete while an external outcome remains ambiguous.

## 10. Validation and runtime safety checks

Definition validator rejects:
- Missing/duplicate START or no terminal path.
- Unreachable nodes and dead-end non-terminal nodes.
- Exclusive gateway with ambiguous routes and no defined fallback.
- Parallel split without matching join policy where required.
- Join referencing branches not produced by its split.
- Loops without bounded termination/exhaustion.
- Subprocess reference without immutable version.
- Missing node schema, permission, service identity, retry or timeout contract.
- Incompatible variable writes without merge strategy.
- Cycles that bypass required approval or authorization gates.
- Compensation declarations that do not cover required side effects under policy.
- Migration map with unmapped live node/branch/task/timer states.

Runtime rechecks current authorization, process version, expected node/branch state, idempotency, execution budget and lease fencing before committing each transition.

## 11. Acceptance scenarios (proposed; not executed)

| ID | Scenario | Expected result |
|---|---|---|
| GRAPH-001 | Exclusive gateway has no matching edge | Explicit default/error path or safe failure; never arbitrary edge |
| GRAPH-002 | Two exclusive conditions match | Ambiguity rejected unless approved deterministic priority contract |
| GRAPH-003 | Parallel split event is delivered twice | One branch token per edge |
| GRAPH-004 | Same branch completion arrives concurrently | One durable completion; join advances once |
| GRAPH-005 | ALL join receives one failed branch | Configured failure policy; never premature success |
| GRAPH-006 | ANY join succeeds while another branch runs | Remaining branch follows explicit cancel/drain policy |
| GRAPH-007 | N_OF_M threshold reached | Join advances once; remaining branch policy applied |
| GRAPH-008 | Branch result arrives after cancellation | Stale result reconciled; no silent process reopen |
| GRAPH-009 | Loop exceeds maximum iteration | Exhaustion route and auditable reason |
| GRAPH-010 | Loop has no exit condition | Definition validation fails |
| GRAPH-011 | Concurrent branches write same variable | Conflict/reducer policy applied; no last-write-wins |
| GRAPH-012 | Child workflow version changes after parent start | Parent keeps pinned child version |
| GRAPH-013 | Parent cancels while child side effect is ambiguous | Reconcile child outcome before compensation/retry |
| GRAPH-014 | Timer expires during suspension | Explicit configured clock policy applied |
| GRAPH-015 | Cancellation races with worker completion | Fencing/version check resolves one authoritative outcome |
| GRAPH-016 | Migration maps a removed active node | Dry run excludes or blocks instance with reason |
| GRAPH-017 | Migration command is replayed | Idempotent result; no duplicate state mutation |
| GRAPH-018 | Migration batch hits invariant violation | Batch stops safely; migrated and pending sets remain explicit |
| GRAPH-019 | Post-migration external action already occurred | Forward recovery/compensation; no blind rollback |
| GRAPH-020 | Migration changes approval payload materially | Reapproval required under configured policy |

## 12. Decisions still required

Product/architecture owners must decide supported expression language and null semantics; whether parallel split/join is in initial release scope; permitted join types; loop budget; variable merge strategies; subprocess depth/recursion limits; cancellation semantics for in-flight provider actions; timer behavior during suspension; active-instance migration eligibility; and required approval roles for migration.

Until these decisions are ratified, implementation must not assume a broader graph feature set. A minimal sequential workflow engine must reject unsupported graph constructs rather than silently degrade.

## 13. Non-actions

This supplement is documentation only. No source code, database schema, migration, runtime setting, worker, provider, deployment or cloud resource is changed. Scenarios are proposed, not executed. Business UAT remains HOLD — NOT AUTHORIZED.
