# Workflow version governance, change management and active-instance migration

**Functionality:** F-001 — Workflow Orchestration, Business Process Lifecycle, Approvals, SLA Management and Exception Handling  
**Status:** Proposed design contract — owner ratification and implementation evidence pending  
**Date:** 18-Dec-2026

## 1. Purpose and governing invariants

This supplement defines how workflow definitions are authored, reviewed, approved, published, adopted, deprecated and retired, and how already-running instances may be migrated safely.

The following invariants are mandatory design requirements:

1. A published definition is immutable. Any semantic change creates a new version and content digest.
2. An instance pins the exact definition version and digest, plus all behavior-affecting dependencies needed for deterministic continuation.
3. Publishing a new version does not upgrade active instances. Default behavior is **pin in place**.
4. Migration is a separately authorized, evidence-producing operation. Publication approval is not migration approval.
5. Migration must not silently reinterpret completed work, approvals, timers, external effects or audit history.
6. An unknown external outcome must be reconciled before retry, migration-dependent replay or compensation.
7. Rollback of a definition pointer cannot reverse an external side effect. Recovery may require a separately approved forward fix or compensation.
8. Tenant/application scope is enforced independently for authoring, review, publication, adoption and migration.

## 2. Definition identity, version and digest

A definition identity is stable across its versions and scoped to its owning tenant/application or an explicitly governed platform template. Each immutable published version records:

- definition ID and monotonically increasing version sequence;
- human-readable semantic version, where used, without relying on it as the sole ordering authority;
- canonical content digest and canonicalization profile/version;
- schema, graph, expression/evaluator and node-contract versions;
- subprocess definition IDs and pinned versions;
- policy, calendar, connector/provider contract and other behavior-affecting dependency references;
- author, reviewer, approver, publisher and timestamps;
- change summary, classification, impact assessment and linked requirements;
- publication evidence and scope.

Digest computation must use an approved canonical representation. Canonicalization profile changes are themselves versioned; a digest is meaningful only with its profile. Same version identifier with changed canonical content is a hard integrity conflict. Mutable aliases such as "latest" may be used for new-instance selection only; they must resolve to an immutable version at instance creation and must never be stored as the only instance reference.

## 3. Definition lifecycle and separation of duties

Proposed lifecycle:

- **DRAFT:** editable, not executable; changes are revisioned.
- **IN_REVIEW:** frozen review candidate with digest; edits require a new review revision.
- **APPROVED:** required approvals bind to the exact candidate digest, scope and policy set.
- **PUBLISHED:** immutable version available for explicitly authorized adoption.
- **DEPRECATED:** no longer recommended for new adoption; existing instances continue under their pins.
- **RETIRED:** unavailable for new instances; retained for active-instance continuation, replay, audit and legal retention as policy requires.
- **WITHDRAWN:** publication/adoption is blocked for a security or integrity reason; existing instances enter a separately governed impact/containment process.

A publication approval must be distinct from authoring and publishing execution. Maker-checker, conflict-of-interest, distinct-human quorum, scoped delegation and action-time authorization rules from the F-001 authorization contract apply. A person who authored a material change cannot be its sole approver. Emergency withdrawal requires explicit authority, reason, affected-version scope and immutable audit evidence; it does not authorize arbitrary active-instance rewrites.

Concurrent edits use expected revision/version checks. Review and approval bind to a content digest; any material edit invalidates prior approvals. Publishing must atomically confirm the expected candidate digest and approval set so a stale reviewer cannot publish a changed candidate.

## 4. Change classification and gates

Every proposed change receives a machine-readable and human-reviewed classification:

| Class | Examples | Required handling |
|---|---|---|
| Metadata-only | Display label, non-executable description | Verify no executable or policy field changed; record digest/version |
| Compatible additive | Optional field, new unreachable branch, additive event | Validate compatibility and consumer behavior; no automatic active migration |
| Behavior-changing | Routing, task assignment, SLA, approval quorum, notification semantics | Impact analysis, policy review and explicit adoption decision |
| Breaking | Removed/renamed node, required field, changed output type, altered subprocess contract | Migration plan or retain old version; reject unsafe adoption |
| Security-critical | Permission, scope, secret classification, data-flow or trust-boundary change | Security review, containment assessment and explicit security-owner approval |

Classification is based on actual semantic diff, not author label. Unclassified or ambiguous changes fail closed. Changes to expression functions, schema semantics, calendars, connectors, policies and subprocess contracts must be included in the impact graph even if the workflow graph itself is unchanged.

## 5. Dependency closure and reproducibility

A published workflow manifest must resolve every behavior-affecting dependency to an immutable identifier/version/digest, including:

- graph and node type contracts;
- expression AST profile, evaluator and function registry;
- input/output schemas and transformation mappings;
- subprocess definitions;
- approval and authorization policies;
- SLA calendars, timezone database/profile and timer policy;
- connector/provider contracts and idempotency guarantees;
- event schemas and command contracts;
- relevant reference data snapshots or explicit live-reference semantics.

A missing or unavailable pinned dependency blocks execution/replay or requires a separately approved compatibility bridge. It must never be silently replaced with the newest dependency. The manifest should identify dependencies that are intentionally live, their owner, cache/consistency policy and failure behavior.

## 6. Active-instance pinning and migration policy

Default: **existing instances remain pinned to their start-time definition and dependency closure**. New instances may adopt the newly published version only after tenant/application adoption policy permits it.

Migration is optional and explicit. The migration request identifies source and target definition digests, exact tenant/application scope, selected instance set, requester, purpose, classification, proposed mapping package and approval policy. It must include a signed/immutable plan manifest or equivalent content-addressed record.

The plan must account for:

- current node and execution token mapping, including removed, renamed or split/merged nodes;
- completed, active, pending and cancelled tasks;
- approval decisions and quorum validity against changed proposal data/policy;
- process data and schema transformations, including NULL/MISSING and classification;
- timers, elapsed/business-time accounting, pinned calendars and due instants;
- subprocess instances and dependency pins;
- queued commands, outbox events, retries, leases and worker fences;
- external side effects, idempotency keys and unresolved provider outcomes;
- exception, quarantine, compensation and audit/evidence references.

No mapping may fabricate a completed task, approval, event, provider result or evidence record. Completed historical activities remain attributable to the original version. If a material approval payload or policy changes, reapproval is required where the ratified policy says so; the old approval cannot be copied forward as if it covered the new digest.

## 7. Migration preflight, dry run and authorization

Before execution, the system produces an impact preview with counts and instance-level outcomes: eligible, excluded, blocked, requires manual review, and unresolved external outcome. It reports each exclusion with a stable reason code and safe diagnostic. Preview is bound to the exact source/target digests, mapping package, scope and sampled/full population snapshot.

Preflight checks include:

1. source instance is in an allowed state and still at the expected aggregate version;
2. source and target definition/dependency manifests are retrievable and digest-valid;
3. every active node/task/approval/data/timer/subprocess has an explicit mapping or safe exclusion;
4. no unresolved side effect, lease, command or provider outcome violates migration preconditions;
5. authorization, maker-checker and migration-specific quorum are valid at execution time;
6. capacity, batch size, rate and maintenance constraints are satisfied;
7. audit/evidence and recovery checkpoints are available;
8. tenant/application scope and data ownership remain valid.

Dry-run output is non-mutating. It must be reproducible from its manifest and captured source snapshot. A dry-run pass is not execution authorization. Any source-state, target-digest, policy or mapping change invalidates the preview and requires a new one.

## 8. Execution, atomicity and partial progress

Execution uses bounded batches with per-instance expected-version checks, stable migration idempotency keys and durable progress records. Each instance transition is atomic: either its validated mapping and new version pin commit together, or that instance remains on the source version. A batch is not represented as all-or-nothing unless the underlying transaction boundary truly guarantees it.

Concurrent task completion, cancellation, timer firing, retry or operator action must cause a conflict/re-evaluation rather than overwrite. Migration workers require leases/fencing; stale workers cannot commit. Pause/resume/abort controls are authorized and audited. Abort stops future work but does not erase already committed instance migrations. Progress reports distinguish planned, started, committed, excluded, failed and needs-attention counts, with reconciliation for uncertain outcomes.

## 9. Rollback, forward recovery and irreversible effects

A definition publication may be withdrawn or a new version may supersede it, but published history is not rewritten. A migration rollback is permitted only when a separately reviewed inverse mapping is proven safe for the affected instance state and no incompatible side effect has occurred.

Where a migration has crossed an irreversible boundary, use a forward-fix plan or separately approved compensation. Reconcile provider outcomes first. Never imply that restoring an old version pointer undoes a payment, message, shipment, external approval or other side effect. Preserve original and corrective records with causation links.

## 10. Deprecation, retirement and retention

Deprecation blocks or warns on new adoption according to policy while allowing pinned instances to continue. Retirement requires evidence that no active instance, replay, legal hold, audit, report or dependency still requires the version, or an approved exception with an explicit support plan. Retired definitions remain immutable and retrievable for the governed retention period. Destruction is a separate retention/erasure decision and must not be inferred from retirement.

## 11. UX, operator and reporting requirements

Designer views show draft revision, digest, semantic diff, dependency closure, classification, validation findings and approval state. Reviewer views compare exact before/after behavior and identify affected requirements, policies and applications. Publisher views show the approved digest and target scope, with no editable payload at publish time.

Migration console must display source/target versions, scope, dry-run timestamp, preview validity, affected population, exclusions, unresolved side effects, approval state, batch progress and checkpoint. Per-instance detail must show mapping decisions and evidence without exposing inaccessible tenant/application existence. Pause, resume, abort, retry and forward-fix actions are separately permissioned and reason-coded. Reports must never label a dry run as migrated or a queued batch as complete.

## 12. Audit and evidence requirements

Record immutable events for revision, review submission, approval/rejection, publication, deprecation, withdrawal, retirement, adoption, dry run, authorization, batch start/pause/resume/abort, per-instance migration result, conflict, reconciliation and recovery. Each record includes actor/service identity, trusted tenant/application scope, occurrence/recorded times, correlation/causation IDs, expected aggregate version, source/target digests, mapping manifest digest, policy decision and outcome.

Evidence package includes definition manifests, semantic diff, dependency closure, approval digests, preflight results, population snapshot, per-instance mapping outcomes, checkpoint references, error/exclusion reasons, reconciliation records and final signed report/manifest. Evidence integrity and retention follow the F-001 audit/evidence contract.

## 13. Owner decisions and implementation blockers

The following are intentionally unresolved pending named owner decisions: semantic-version policy and canonicalization profile; exact classification rules; approval roles/quorum by change class; allowed active-instance migration windows; supported node/task/approval mapping language; policy for in-flight tasks and timers; dependency compatibility windows; batch limits and operational SLOs; rollback eligibility; emergency withdrawal authority; retirement/retention criteria; and tenant/application adoption authority.

No schema, API, migration runner, worker, policy, role, permission or deployment is authorized by this design supplement. The control catalogue below is proposed and unexecuted.

## 14. Proposed acceptance scenarios

All scenarios below are design acceptance criteria. They are not executed tests.

| ID | Scenario | Expected outcome |
|---|---|---|
| VER-001 | Published definition content is edited in place | Mutation rejected; new version required |
| VER-002 | Same version ID is submitted with a different digest | Integrity conflict; publication blocked |
| VER-003 | Equivalent content uses a different unapproved canonicalization profile | Digest comparison rejected as incomparable |
| VER-004 | Two editors update the same draft revision | Stale expected revision conflicts; no overwrite |
| VER-005 | Candidate changes after approval | Approval invalidated by digest mismatch |
| VER-006 | Author attempts sole approval of own material change | Denied by maker-checker |
| VER-007 | Publisher submits a digest other than approved digest | Publication denied |
| VER-008 | Unclassified or ambiguous semantic change is submitted | Fails closed pending review |
| VER-009 | Security-critical change lacks security-owner approval | Publication/adoption blocked |
| VER-010 | New version is published while old instances run | Existing instances remain pinned |
| VER-011 | New instance resolves mutable latest alias | Alias resolved once to immutable version/digest |
| VER-012 | Pinned evaluator or subprocess version is unavailable | Execution/replay blocked or approved bridge required |
| VER-013 | Dependency changes without workflow graph change | Dependency impact is included in review |
| VER-014 | Migration request omits source/target digest or scope | Request rejected |
| VER-015 | Dry run detects an unmapped active node | Instance blocked/excluded with reason |
| VER-016 | Dry-run source state changes before execution | Preview invalidated; rerun required |
| VER-017 | Dry run passes but migration approval is absent | No mutation |
| VER-018 | Migration approval is for another mapping digest | Execution denied |
| VER-019 | Task completes concurrently with migration | Expected-version conflict; safe re-evaluation |
| VER-020 | Timer expires during migration | One authoritative outcome; no lost/duplicated timer |
| VER-021 | Worker lease expires and stale worker resumes | Fence rejects stale commit |
| VER-022 | Same per-instance migration command is replayed | Idempotent original outcome; no duplicate transition |
| VER-023 | One instance fails inside a bounded batch | Other committed results remain explicit; failed instance unchanged |
| VER-024 | Batch is paused or aborted | Future work stops; committed progress is preserved |
| VER-025 | Approval payload materially changes in target version | Reapproval required under policy |
| VER-026 | External provider outcome is unknown | Reconciliation before migration-dependent retry/replay |
| VER-027 | Migration crosses irreversible external side effect | Pointer rollback does not claim reversal; forward fix/compensation path |
| VER-028 | Cross-application migration is requested without destination authority | Denied; no existence disclosure |
| VER-029 | Tenant-wide publisher attempts unauthorized application adoption | Denied by application scope policy |
| VER-030 | Deprecated version is used for a new instance | Policy warning or denial; pinned active instances continue |
| VER-031 | Retirement requested while active instances or legal hold remain | Retirement blocked or explicit exception required |
| VER-032 | Migration report omits excluded or unresolved instances | Report marked incomplete; cannot claim full completion |
| VER-033 | Evidence manifest digest does not match migration records | Evidence verification fails |
| VER-034 | Emergency withdrawal is requested by unauthorized actor | Denied and audited |
| VER-035 | Retired definition is requested for authorized historical audit | Immutable version and provenance remain retrievable |

## 15. Traceability and status

- Control IDs: WF-257–WF-291.
- Scenario IDs: VER-001–VER-035.
- Status: PROPOSED.
- Execution evidence: none.
- Owner approval: pending.
- Runtime implementation: not asserted.
