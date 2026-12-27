# F-001 — Workflow Lifecycle and Recovery Design Review

**Review date:** 20-Dec-2026  
**Review type:** Authoring-level cross-artifact consistency and gap review  
**Scope:** Workflow lifecycle, approval, SLA, exception/recovery, compensation and corresponding UX  
**Disposition:** READY FOR INDEPENDENT PRODUCT / ARCHITECTURE / SECURITY / OPERATIONS REVIEW  
**Authority boundary:** This is not an independent review, policy approval, design sign-off, implementation verification or UAT approval.

## 1. Sources inspected

- `WORKFLOW-ORCHESTRATION-LIFECYCLE-APPROVAL-SLA-EXCEPTION-DESIGN.md`
- `WORKFLOW-ORCHESTRATION-EXCEPTION-RECOVERY-RECONCILIATION-AND-COMPENSATION.md`
- `WORKFLOW-ORCHESTRATION-UX-UI.md`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`

## 2. Consistency findings

| Area | Existing design evidence | Review finding | Remaining closure |
|---|---|---|---|
| Definition publication | Explicit draft/validation/publication/deprecation/retirement states; immutable published versions; publication approval separated from validation | Direction is internally consistent; validation failure disposition and exhaustive transition table need explicit specification | Product/Architecture disposition under D-003; publish authority and approval policy |
| Process instance | Named lifecycle states, pinned workflow versions, atomic transition preconditions, terminal-state protection | State meanings are described, but a complete allowed-transition matrix and guard/error oracle are not yet evidenced in this review | Product Owner confirms allowed transitions, cancellation/suspension authority and terminal-state semantics |
| Human tasks | Task states, claim concurrency, assignment, delegation, expiry, stale-tab recheck and audit/outbox coupling described | Control intent is coherent; exact role/action/scope and transition permissions depend on approved RBAC and workflow policy | D-004 and D-006; exact task/approval role journeys and negative scenarios |
| Approvals and SoD | Immutable decisions, request snapshot binding, quorum, maker/checker and self-approval controls described | No canonical approver roles, thresholds, quorum values or exception authority are invented; these remain policy decisions | D-004: approved role/action/resource/scope policy, quorum and SoD decisions |
| SLA and calendars | Versioned calendar/policy, UTC timestamps, pause/resume, reassignment and escalation semantics described | No universal SLA duration, timezone, holiday calendar, escalation threshold or numeric target is assumed; clock policy needs an owner-approved configuration contract | D-005: calendar owner/version, timezone, pause rules, breach definition and escalation authority |
| Exception classification | Stable proposed taxonomy with validation, authorization, conflict, transient, rate-limit, unknown outcome, integrity, policy and defect classes | Classification is consistent with fail-closed and reconcile-before-replay principles | Owner approval of taxonomy and stable reason-code catalogue |
| Retry and idempotency | Bounded policy fields, stable operation identity, digest, attempt history and provider-aware reconciliation described | No universal numeric retry defaults are invented; policy configuration and provider capability evidence are still needed | D-014: recovery/redispatch authority; approve per-dependency retry budgets and policy values |
| Unknown external outcome | Automatic replay frozen; authoritative reconciliation required before replay; applied/not-applied/rejected/still-unknown outcomes distinguished | Consistent between lifecycle and recovery contracts; external provider evidence sources and exact APIs remain unbound | Integration owner confirms provider-specific reconciliation references and evidence quality |
| Compensation | Separate authorized business action; ordered, idempotent actions; partial compensation remains visible | Correctly distinguished from database rollback and retry; approval and operator authority remain unresolved | D-014: compensation authority, independent approval and permitted action matrix |
| UX states | Screens and states include denied, stale conflict, retry exhausted, outcome unknown, reconciliation, partial compensation and responsive behavior | UX reflects the core safety model; exact requirement-to-screen mapping, complete role journeys, native editable source, exports and visual/accessibility review remain open | L3-12/L3-13/L3-14; D-017 and D-016 |
| Data and event coupling | Durable commands, audit/outbox atomicity where supported, at-least-once delivery and consumer deduplication described | Design itself identifies tenant-only versus tenant-plus-application scope mismatch; exact event contracts and ownership remain pending | D-009, D-008 and D-011; no schema change authorized by this review |

## 3. Cross-document consistency

The following safety principles are consistent across the lifecycle and exception/recovery design:
- Unknown external outcome is not treated as failure or success.
- Reconcile before replay; no blind retry.
- Retry is bounded, idempotent and policy-gated.
- Authorization is rechecked at action time.
- Required audit, policy, persistence and scope controls fail closed.
- Compensation is a separate business action and does not erase history.
- Durable acceptance, queued execution, completed transition and downstream delivery are distinct states.
- No universal approval, SLA, retry, RTO/RPO or KPI values are fabricated.

## 4. Required decisions and review dependencies

| Decision | Register ID | Status | Needed disposition |
|---|---|---|---|
| Lifecycle states, transitions and command scope | D-003 | PENDING | Product Owner decision and approved transition/command matrix |
| Approval authority, quorum and SoD | D-004 | PENDING | Product/Security decision and role-action-scope policy |
| SLA/calendar/timer policy | D-005 | PENDING | Product/Operations decision and versioned policy |
| API contract ownership and conformance | D-007 | PENDING | Approved command/API catalogue and schemas |
| Event transport/schema ownership | D-008 | PENDING | Architecture/Integration decision |
| Capability data scope | D-009 | PENDING | Data/Architecture decision for tenant versus tenant/application |
| Recovery and compensation authority | D-014 | PENDING | Operations/Product/Security authority matrix |
| Service levels and workload model | D-015 | PENDING | Approved measurable service targets |
| UX editable source/export standard and owner | D-017 | PENDING | UX/Design Authority decision |

## 5. Review disposition

**READY FOR REVIEW** is retained for L3-03. The design packages are substantial and internally aligned on the safety principles reviewed, but the exhaustive state/transition tables and owner-approved policy values/authority are not yet evidenced. This authoring-level review does not satisfy independent review or close any owner decision.

No application source, registry, database, migration, deployment, provider configuration or cloud resource was changed. No tests were executed. No Business UAT was authorized.
