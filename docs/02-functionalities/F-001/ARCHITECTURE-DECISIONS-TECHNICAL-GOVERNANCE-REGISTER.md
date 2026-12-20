# F-001 — Architecture Decision Records, Technical Decisions and Engineering Governance Register

**Status:** Consolidated decision inventory; existing decisions remain authoritative at their source locations.  
**Review date:** 18-Dec-2026  
**Scope:** F-001 registry, six capability families, execution routing, API, persistence, identity, workflows, events, security, operations, deployment and evidence governance.  
**Authority rule:** This register indexes decisions; it does not supersede the source ADR, authorize implementation, change requirements, or approve UAT/deployment.

## 1. Purpose and decision-control principles

This register provides one navigable view of architectural and technical decisions that affect F-001. Each decision is classified as:
- **ACCEPTED / APPROVED:** explicit owner decision exists in a controlled source record.
- **ACCEPTED DIRECTION:** architectural direction is accepted, but implementation/configuration remains incomplete.
- **PROPOSED:** recommendation or candidate target only; no approval is implied.
- **PENDING / NOT SELECTED:** decision authority input is required.
- **HOLD / NOT AUTHORIZED:** a controlled gate prevents execution or promotion.
- **SUPERSEDED:** replaced by a later explicit decision; retain history and reference the successor.

Rules:
1. Preserve requirement IDs, requirement count, chapter mapping, and traceability unless the design authority explicitly approves a baseline change.
2. Do not turn a source-code observation, CI pass, draft document, benchmark proposal or historical artifact into an approval.
3. A decision approval is not implementation evidence; implementation is not test evidence; test evidence is not business acceptance.
4. No production, cloud, chargeable resource, data migration, destructive database operation, provider activation, deployment, release promotion or Business UAT without its separate explicit gate and evidence.
5. Keep API, UI, data, worker, security, operational and evidence maturity aligned.
6. Preserve decision history. Amend an ADR through a new version or superseding ADR; do not silently rewrite the historical decision.
7. Every implementation PR that changes a decision must reference the decision ID and describe whether it implements, refines or requests supersession.

## 2. Decision register

| ID | Decision / topic | Classification | Authority / source | Scope and constraints | Status / next evidence |
|---|---|---|---|---|---|
| ADR-F001-001 | Preserve 228 requirements across 38 chapters (463–500) | Accepted baseline | G9 traceability decision and controlled requirement registry | No requirement identity or mapping change without design authority | Engineering reconciliation is distinct from freeze; G9 remains HOLD / NOT FROZEN |
| ADR-F001-002 | One registry → six capability families → one execution routing layer | Accepted architecture direction | F-001 architecture and capability-router source | Six execution patterns remain distinct from business-domain groupings | Verify each capability end-to-end and maintain traceability |
| ADR-F001-003 | PostgreSQL target persistence | Approved target and scope | `eper/docs/architecture/ADR-EPER-DATA-001-POSTGRESQL.md`; `eper/docs/ADR-001-transactional-persistence.md` | Local development and integration tests only; no production/cloud provisioning | Implementation/test evidence tracked separately; no cloud authorization |
| ADR-F001-004 | Three database login classes: Admin, Service, Lookup-only | Accepted architectural direction | `eper/docs/architecture/ADR-EPER-DATA-002-DATABASE-LOGIN-CLASSES.md` | Internal NOLOGIN roles permitted; bootstrap/break-glass separate; no routine superuser | Role inventory, ownership migration plan and restricted-role tests remain required |
| ADR-F001-005 | Provider-neutral customer OIDC Authorization Code + PKCE and durable opaque sessions | Accepted technical direction | `eper/docs/architecture/ADR-EPER-IDENTITY-001-CUSTOMER-OIDC-AND-SESSIONS.md` | Provider-neutral; production IdP configuration remains environment-specific | Production identity-provider deployment not selected/authorized by this ADR |
| ADR-F001-006 | Business validation remains stateless; persisted capability work uses tenant-scoped async stores | Accepted design constraint | `eper/docs/ADR-001-transactional-persistence.md` | Preserve registry, six families and router; memory/JSON adapters are not production-safe | Adapter conformance and PostgreSQL transaction evidence required |
| ADR-F001-007 | Audit, domain state and transactional outbox commit atomically for governed mutations | Accepted design constraint | Persistence ADR and capability implementation | Tenant-scoped transactions, idempotency, append-only evidence | Verify using restricted roles and rollback/failure-injection tests |
| ADR-F001-008 | Workflow outbox is at-least-once; consumers use event ID idempotency; leases/fencing protect claims | Implemented direction in source | Workflow outbox worker/store contracts and tests | Bounded batch, retry, attempts, leases; no exactly-once claim | Execute DB-backed multi-worker and replay tests in approved environment |
| ADR-F001-009 | Security approval for workflow dispatch is host-owned and fail-closed | Accepted integration boundary | Workflow approval authorization implementation | EPER does not invent canonical approver roles, thresholds or delegation | Host integration and role policy require owner evidence |
| ADR-F001-010 | API v1 envelope is negotiated; legacy response compatibility retained | Implemented API direction | API response standard and helper | Direct writers, health/readiness, HTML and PDF need separate contracts | Complete route-level conformance inventory and tests |
| ADR-F001-011 | Event IDs/interfaces are not complete event schemas or proof of broker delivery | Source-reconciled constraint | Event contracts/integration design | XX03 validation-outcome and XX04 audit-material-event publishers not established | Approve schemas, owners, consumers, compatibility and delivery guarantees |
| ADR-F001-012 | Deployment platform and exact target | Pending / not selected | `eper/uat/EPER_DEPLOYMENT_PLATFORM_DECISION_RECORD.md` | Do not author executable platform deployment until target is approved | Platform owner, target, artifact promotion, rollback and support details pending |
| ADR-F001-013 | No chargeable cloud resources without explicit authorization | Mandatory governance constraint | Product-owner instruction / controlled project governance | Applies to AWS and other chargeable cloud services | No provisioning authorized by this register |
| ADR-F001-014 | Do not create a second deployment while one deployment exists | Mandatory governance constraint | Product-owner instruction / controlled project governance | Reuse/repair current deployment only under explicit change approval | No second deployment authorized |
| ADR-F001-015 | Business UAT remains unauthorized until all entry gates are evidenced | HOLD / NOT AUTHORIZED | G9 traceability decision and UAT gate records | Engineering readiness, CI, artifacts and documentation do not equal business acceptance | Obtain all entry evidence and explicit business-owner authorization |
| ADR-F001-016 | Scanner integration is a POS deployment use case only | Scope constraint | Product-owner scope instruction | Until POS deployment is approved, scanner remains a documented use case, not an active production dependency | Revisit only with POS deployment decision |
| ADR-F001-017 | NFR p95/p99 candidate latency targets | Proposed, not approved | PostgreSQL capacity/load-testing plan | p95 <300 ms, p99 <1 s at agreed peak, excluding provider calls; candidate only | Approve workload and targets, then execute representative tests |
| ADR-F001-018 | Database RPO 0 / RTO 15 min objectives | Proposed, not verified | Database resilience/failover design | Initial proposed objectives; depend on actual HA/backup architecture | Owner approval and timed failover/restore rehearsal required |
| ADR-F001-019 | WCAG 2.2 AA accessibility target | Proposed | F-001 NFR design | Target pending product/design authority | Approve target; complete automated and manual assessment |
| ADR-F001-020 | Availability SLO, support window and alert thresholds | Pending | F-001 NFR design | No uptime percentage or paging threshold invented | Product/operations owners define SLI/SLO and measurement window |
| ADR-F001-021 | Canonical event envelope and schema governance | Proposed | F-001 event/integration design | Proposed contract, not universally implemented | Approve event registry, schema versioning, compatibility and consumer obligations |
| ADR-F001-022 | Capability tenant-only vs identity/workflow tenant+application scope | Open architecture boundary | Security/privacy source review | Existing persistence policies differ; do not normalize by assumption | Architecture/security owner decision before schema/policy change |
| ADR-F001-023 | F-001 six business-domain groupings vs six XX01–XX06 execution patterns | Distinct classification dimensions | Requirement registry and F-001 specification | Do not equate or rename without authority | Design authority to confirm taxonomy relationship |
| ADR-F001-024 | Functional completion requires full UI/UX package and review evidence | Mandatory completion rule | Product-owner instruction / project governance | Editable sources, role journeys, screen designs, desktop/tablet/mobile, interaction/exception states, exports and review | Track UI/UX separately; no completion claim from text-only specs |
| ADR-F001-025 | Documentation branch and PR-based review; functionality changes on main | Working repository governance | Current project workflow and PR #534 | Docs branch PR to main; no orphaned deliverables | Keep PR review, CI and merge status explicit; do not merge without gates |

## 3. Key architecture invariants

The following constraints must remain visible in design, code review and test evidence:

### 3.1 Registry and execution
- The approved requirement registry remains the source of requirement identity and pattern assignment.
- Six execution families are XX01–XX06; they are not automatically interchangeable with six business-domain groupings.
- The router dispatches to the matching service. Do not accumulate authorization, persistence or audit responsibilities inside a thin router unless an explicit architecture decision changes the boundary.
- Preserve traceability from requirement → capability → service → API/UI/data/event → tests → evidence.

### 3.2 Data and identity
- PostgreSQL is the target engine for local development and integration tests; this is not production authorization.
- Trusted server-side identity supplies tenant, actor, role and application context.
- Enforce least privilege, tenant/application isolation, idempotency, audit integrity and transaction boundaries.
- No silent fallback to memory, local files, stale replicas or another database for durable financial/audit state.
- Existing role, ownership, RLS and migration state must be inventoried before any destructive or cluster-wide role change.

### 3.3 Integrations and events
- An interface does not prove a production adapter, broker, consumer or external delivery path exists.
- Provider activation, credentials, secret-manager integration and external dispatch require their own explicit approval and evidence.
- At-least-once delivery requires idempotent consumers; do not claim exactly-once processing.
- Approval authority remains host-owned unless a later approved decision explicitly changes it.

### 3.4 Delivery and acceptance
- CI success is engineering evidence for a specific commit and workflow run; it is not deployment, UAT, release approval or certification.
- Release candidate packaging is not platform deployment.
- G9 engineering reconciliation does not imply traceability freeze.
- Business UAT remains HOLD until every entry gate is evidenced and the business owner explicitly authorizes it.

## 4. Decision lifecycle and change-control workflow

1. **Raise:** record decision ID, problem, trigger, affected requirements/components and urgency.
2. **Classify:** architecture, product, security/privacy, data, integration, operations, UX/accessibility, release or governance.
3. **Collect evidence:** repository source, test results, incidents, capacity measurements, security findings, constraints and alternatives.
4. **Assess impact:** requirements, API compatibility, UI journeys, schemas/migrations, events, tenant isolation, data retention, cost, operations and rollback.
5. **Propose:** state decision, alternatives, rationale, consequences, risks, reversibility and acceptance evidence.
6. **Assign authority:** identify named decision owner and required reviewers; do not infer approval from silence.
7. **Approve/reject/defer:** capture explicit decision, date, approver and approval reference.
8. **Implement:** link code/docs PRs to the ADR; maintain API/UI/DB maturity alignment.
9. **Verify:** run the required tests on exact commit/environment and retain raw evidence.
10. **Close or supersede:** update status only after implementation and acceptance criteria are evidenced; retain prior record.

### Required ADR fields
- ID, title, status, date, decision owner and reviewers.
- Context/problem and constraints.
- Decision statement and scope.
- Alternatives considered and reasons rejected.
- Positive/negative consequences and risks.
- Security/privacy, data, API, UI, event, operational and cost impact.
- Dependencies, migration/rollback and reversibility.
- Acceptance criteria and evidence links.
- Supersedes/superseded-by references and review date.

## 5. Decision review cadence and escalation

- Review open critical decisions at each functionality readiness checkpoint.
- Reopen an accepted decision only when new reproducible evidence, changed constraints, an explicit owner request or material risk justifies reconsideration.
- Escalate unresolved cross-domain decisions to the designated design authority; security/privacy decisions also require security review.
- Record dissent and unresolved assumptions. Do not hide disagreement in a final status label.
- Review cost and operational implications before any cloud/provider/platform commitment.
- Any proposed change affecting the 228-requirement baseline or chapters 463–500 requires explicit design-authority approval and traceability impact analysis.

## 6. Open decision queue

| Queue ID | Decision needed | Owner(s) required | Priority | Exit evidence |
|---|---|---|---|---|
| DEC-01 | Deployment platform and UAT target | Platform authority + service owner | Critical | Signed platform/target decision, deployment and rollback plan |
| DEC-02 | Availability SLO and support model | Business + Operations | Critical | Approved SLI/SLO, hours, exclusions, escalation |
| DEC-03 | RPO/RTO and HA failure model | Business + DBA/Platform | Critical | Approved objectives and timed recovery evidence |
| DEC-04 | Peak load, tenant growth and performance thresholds | Product + Architecture + Data | Critical | Approved workload model and measured benchmark |
| DEC-05 | WCAG 2.2 AA target | Product + UX + Accessibility | High | Written approval and test plan |
| DEC-06 | Capability tenant-only vs application-scoped authorization boundary | Architecture + Security + Data | Critical | Explicit boundary decision and threat/test impact |
| DEC-07 | Relationship between business-domain groups and XX execution patterns | Design authority | High | Approved taxonomy mapping or explicit independent dimensions |
| DEC-08 | Canonical event schema registry and missing publisher responsibilities | Architecture + Integration owners | High | Versioned schemas, owner/consumer matrix and compatibility rules |
| DEC-09 | Route-wide API contract conformance scope | API owner + QA | High | Endpoint inventory and passing contract tests |
| DEC-10 | Database login-role transition and legacy superuser remediation | DBA + Security + Product owner | Critical | Approved reversible plan and restricted-role test evidence |
| DEC-11 | Audit evidence verification boundary for PostgreSQL service/API reads (D019-DEC-01) | Audit owner + Architecture + Security | High | Explicit choice of verification boundary, failure behavior and approval evidence in D-019 owner decision register |
| DEC-12 | Uniqueness/normalization semantics for report source requirement IDs (D019-DEC-02) | Reporting owner + Product | High | Approved duplicate handling, ordering/canonicalization and compatibility rules |
| DEC-13 | generatedAt ownership, validation and stable API error contract (D019-DEC-03) | Reporting owner + API owner | High | Approved timestamp semantics, validation boundary, error mapping and transactional guarantees |
| DEC-14 | Reporting source lineage and freshness policy (D019-DEC-04) | Reporting owner + Data/Architecture | Critical | Approved source identity/resolution, freshness thresholds, stale-data behavior and audit/UI disclosure |

## 7. F-001 decision traceability and acceptance checklist

- [ ] All applicable source ADRs linked and reviewed.
- [ ] Decision status and authority verified; no inferred approvals.
- [ ] Open/pending decisions have named owners and due dates in the project tracker.
- [ ] Requirement-to-decision-to-implementation traceability maintained.
- [ ] API/UI/database/event/worker/operations impacts assessed together.
- [ ] Security/privacy and accessibility reviews completed where applicable.
- [ ] Migration, rollback, reversibility and cost assessed.
- [ ] Implementation PR references the governing decision.
- [ ] Required tests and operational drills executed on exact commit/environment.
- [ ] Evidence independently reviewed and accepted by the designated authority.
- [ ] Business UAT and release gates remain separately controlled.

## 8. Source records reviewed

- `adr/README.md` and `docs/templates/ADR_Template.md`.
- `eper/docs/ADR-001-transactional-persistence.md`.
- `eper/docs/architecture/ADR-EPER-DATA-001-POSTGRESQL.md`.
- `eper/docs/architecture/ADR-EPER-DATA-002-DATABASE-LOGIN-CLASSES.md`.
- `eper/docs/architecture/ADR-EPER-IDENTITY-001-CUSTOMER-OIDC-AND-SESSIONS.md`.
- `eper/uat/EPER_DEPLOYMENT_PLATFORM_DECISION_RECORD.md`.
- `eper/G9_TRACEABILITY_FREEZE_DECISION.md`.
- F-001 API, event, security, resilience, deployment, NFR and data-governance design packages.

## 9. Explicit non-actions and disposition

This register does not create or amend repository-wide authoritative ADRs, alter schemas, change permissions, select a deployment platform, provision resources, activate providers, run migrations, execute tests, authorize deployment, freeze G9, or authorize Business UAT.

**Disposition:** Decision inventory documented. Existing approvals remain scoped to their source records. Open decisions remain open until explicit owner evidence is recorded. **Business UAT: HOLD — NOT AUTHORIZED.**


## 10. Enterprise governance decision lifecycle linkage — 20-Dec-2026

This architecture/technical decision inventory remains a navigational register; source ADRs remain authoritative. Material cross-functional governance decisions must also be indexed in the new [Governance Decision Register](GOVERNANCE-DECISION-REGISTER-TEMPLATE.csv), with linked decision minutes/evidence, challenge/dissent and audit-export manifest as applicable. Do not duplicate or silently rewrite ADR content: link the source ADR ID and version, record the governance decision ID, and create an explicit supersession relationship when a decision changes.

The proposed [decision record and audit workflow](diagrams/governance-decision-record-and-audit-flow.mmd) adds quorum/authority verification, challenge and dissent, immutable version history, implementation evidence and controlled audit export. It does not approve any source ADR, forum terms, quorum, voting threshold or decision. Existing source decisions and their scope remain unchanged.

## 11. D-019 PostgreSQL contract decisions — 20-Dec-2026

Four unresolved PostgreSQL contract questions have been isolated in [D-019 PostgreSQL Owner Decision Register](D-019-POSTGRES-OWNER-DECISION-REGISTER.md):

| Governance queue | D-019 decision | Status | Control |
|---|---|---|---|
| DEC-11 | D019-DEC-01 — audit verification boundary | OPEN — owner unassigned | Store-level tamper test may proceed as technical test design; service/API read behavior remains undecided. |
| DEC-12 | D019-DEC-02 — duplicate report source IDs | OPEN — owner unassigned | Characterize current behavior only; do not impose uniqueness or normalization. |
| DEC-13 | D019-DEC-03 — generatedAt validation/error contract | OPEN — owner unassigned | Characterize database/transaction behavior only; do not invent external API error semantics. |
| DEC-14 | D019-DEC-04 — reporting lineage/freshness | OPEN — owner unassigned | Lineage/freshness acceptance tests and implementation remain blocked pending policy approval. |

These queue entries are cross-references, not approvals. The detailed decision worksheet is the controlled location for recording the selected option, rationale, accountable owner, effective date and approval reference. No owner, option or due date is inferred here.

D-019 remains **PENDING**; L3-15 remains **OPEN_DESIGN_GAP**; Business UAT remains **HOLD — NOT AUTHORIZED**.
