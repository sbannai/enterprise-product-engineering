# F-001 — Decision and Approval Traceability Review

**Review date:** 20-Dec-2026  
**Criterion:** L3-17 — Decision and approval traceability  
**Disposition:** OPEN — DESIGN GAP  
**Review type:** Documentary register and authority-evidence audit; no owner approval is inferred.

## 1. Scope and method

Reviewed:
- `LEVEL-3-OWNER-DECISION-REGISTER.csv` (D-001 through D-020).
- `GOVERNANCE-RISK-COMPLIANCE-AND-APPROVAL-AUTHORITY.md`.
- `GOVERNANCE-COMPLIANCE-OPERATING-PLAYBOOK.md`.
- `GOVERNANCE-DECISION-REGISTER-TEMPLATE.csv`.
- `ARCHITECTURE-DECISIONS-TECHNICAL-GOVERNANCE-REGISTER.md`.
- `LEVEL-3-DESIGN-GAP-AND-EVIDENCE-TRACKER.csv` and `LEVEL-3-DESIGN-READINESS-AND-GAP-ASSESSMENT.md).
- `CROSS-ARTIFACT-CONSISTENCY-AND-CONFLICT-REVIEW.md) and the linked L3-03 through L3-15 review records.

The check distinguishes: decision inventory, proposed accountable role, named/authorized decision-maker, decision evidence, implementation evidence and independent review. These are not interchangeable.

## 2. Consolidated decision status

The owner decision register contains 20 gates. **D-001 is APPROVED WITH QUALIFICATION; D-002 through D-020 are PENDING (19 pending).** This is the authoritative status observed in the F-001 owner decision register at the reviewed branch.

| ID | Decision area | Proposed accountable role(s) in register | Priority | Status | Primary affected scope |
|---|---|---|---|---|---|
| D-001 | Two-axis taxonomy | Design Authority — user approval recorded | P0 | APPROVED WITH QUALIFICATION | L3-01; domain labels provisional and 228 assignments unapproved |
| D-002 | Requirement semantics/source | Requirements Owner | P0 | PENDING | L3-02; 228 requirement-specific source/semantics |
| D-003 | Workflow lifecycle/command scope | Product Owner | P0 | PENDING | L3-03; states, transitions, commands |
| D-004 | Approval and SoD | Product Owner / Security Owner | P0 | PENDING | L3-03; approver eligibility, quorum, maker-checker |
| D-005 | SLA/calendar/timers | Product Owner / Operations Owner | P0 | PENDING | L3-03/L3-11; calendars, pause, timezone, escalation |
| D-006 | RBAC/entitlement boundary | Security Owner / Product Owner | P0 | PENDING | L3-04; role/action/resource/scope and entitlement |
| D-007 | API authority/conformance | API Owner / Architecture Owner | P0 | PENDING | L3-05; route ownership, schemas, versions |
| D-008 | Event transport/schema governance | Architecture Owner / Integration Owner | P0 | PENDING | L3-05/L3-07; transport, schemas, producers/consumers |
| D-009 | Capability data scope | Data Owner / Architecture Owner | P0 | PENDING | L3-06; tenant vs tenant/application scope |
| D-010 | Reporting ownership/lineage | Reporting Owner / Data Owner | P1 | PENDING | L3-06; report definition, lineage, freshness, export |
| D-011 | Event applicability | Integration Owner / Architecture Owner | P0 | PENDING | L3-07; missing event decisions |
| D-012 | Security risk method/thresholds | Security Owner | P0 | PENDING | L3-08; risk scoring, thresholds, acceptance authority |
| D-013 | Audit coverage/evidence custody | Audit Owner / Data Owner / Legal Reviewer | P0 | PENDING | L3-09; coverage, retention, hold, retrieval, custody |
| D-014 | Recovery/compensation authority | Operations Owner / Product Owner / Security Owner | P0 | PENDING | L3-10/L3-11; reconcile, replay, quarantine, restore, compensation |
| D-015 | Business service levels/workload | Business Owner / Operations Owner / Product Owner | P0 | PENDING | L3-11; SLO, support, workload, measurement |
| D-016 | Resilience/accessibility targets | Business Owner / Operations Owner / UX Owner / Accessibility Reviewer | P0 | PENDING | L3-11/L3-14; RTO/RPO and accessibility target |
| D-017 | UX design source/export standard | UX Owner / Design Authority | P1 | PENDING | L3-12/L3-13; native source, exports, ownership |
| D-018 | Accessibility/visual review method | Accessibility Reviewer / UX Owner | P1 | PENDING | L3-14; review checklist and evidence |
| D-019 | Requirement-specific acceptance oracles | QA Owner / Requirements Owner / Product Owner | P0 | PENDING | L3-15; positive/negative/boundary/failure oracles |
| D-020 | Independent review/exact-scope sign-off | Design Authority | P0 | PENDING | L3-16/L3-17/L3-18; independent review and exact SHA |

The role labels above are **proposed accountable roles recorded in the register**. They do not establish that a specific person has been appointed, delegated authority, accepted ownership or approved the decision.

## 3. D-001 approval evidence and limits

D-001 is the sole approved decision in this register. Its record identifies:
- Decision ID `F-001-TAXONOMY-DECISION-001`.
- Explicit Design Authority approval recorded 20-Dec-2026.
- Status `APPROVED_WITH_QUALIFICATION`.
- XX01–XX06 remain controlled technical execution patterns.
- Six business-domain labels remain provisional organizational metadata.
- No requirement-to-domain assignments are approved.

The decision closes only the two-axis taxonomy relationship. It does not approve domain definitions, boundaries, ownership, assignment rules, any of the 228 domain mappings, or other L3 criteria. The decision document and crosswalk are the recorded evidence; do not broaden its scope.

## 4. Authority and governance evidence audit

The governance/approval-authority document defines governance domains and a proposed decision-rights matrix. It explicitly labels the matrix as a **proposal for owner ratification**. It also records material governance gates as not evidenced, including ratified decision rights/delegation, risk appetite and thresholds, exception authority, control-owner/operator/independent-tester mapping, operating-effectiveness assurance and named release/UAT/certification authority.

The operating playbook defines status vocabulary, evidence independence, decision lifecycle, formal minutes, challenge/dissent, decision history and closure controls. These are operating-design instructions; their presence does not prove that a forum has been constituted, quorum established, minutes approved, reviewers appointed or a decision made.

The governance decision-register template is a recording mechanism, not evidence that an individual decision has been submitted, considered or approved. The architecture/technical governance register explicitly says source ADRs remain authoritative and that it is a navigational register; its existence does not supersede source ADRs or approve pending decisions.

**Observed evidence limitations:**
1. Except for D-001, the F-001 register does not record a named individual decision-maker or named reviewer for the pending decision.
2. The pending records do not contain decision minutes, explicit owner dispositions, approved alternatives, rationale, dissent/challenge outcomes, or effective dates.
3. Delegation and authority evidence for the proposed role labels is not attached to the decision register.
4. Target dates remain TBD; no due date or accepted owner commitment is evidenced.
5. D-020 explicitly requires named independent reviewers, findings/dispositions and an exact-commit Design Authority decision; none is recorded as complete.
6. Some source ADRs may have their own decisions. They must be assessed individually and linked by exact ID/version; do not infer that a related ADR approves the broader D-00x question.

## 5. Decision-to-artifact and closure traceability

| Decision IDs | Minimum closure evidence | Downstream artifacts to reconcile after approval |
|---|---|---|
| D-002 | Authoritative BRD/SRS version, exact source locators and controlled exceptions for applicable REQs | Requirement registry, specification, traceability matrices, API/data/event/UX/security mappings and acceptance catalogue |
| D-003–D-005 | Approved lifecycle/command matrix, approval/SoD policy and calendar/timer policy | Workflow lifecycle, command/event contracts, RBAC, exception/recovery, SLA, UX, tests |
| D-006 | Approved permission catalogue, role/action/resource/scope and entitlement matrix | Identity/RBAC, route enforcement, workflow/recovery commands, UI journeys, security tests |
| D-007–D-008, D-011 | Approved API route/schema/version/conformance catalogue; event applicability, schemas, transport and producer/consumer ownership | API, errors, event contracts, outboxes, provider/webhooks, observability, tests |
| D-009–D-010 | Entity-level scope decision; report ownership, lineage, freshness and export rules | Logical/physical data model, keys/RLS, services, reports, APIs, UX and tests |
| D-012–D-013 | Risk method/thresholds/acceptance authority; event coverage, retention/hold, custody and retrieval policy | Threat/control register, privacy/data lifecycle, audit stores, access, archive and operations |
| D-014–D-016 | Recovery authority matrix; approved service/workload SLO; class-specific RTO/RPO and accessibility target/method | Worker/provider contracts, recovery UX, runbooks, NFR/DR, accessibility and test evidence |
| D-017–D-018 | Approved native source/export standard and named review owner; screen-level accessibility/visual method and results | UX screen inventory, design assets, export manifest, responsive variants, accessibility review |
| D-019 | Requirement-specific approved oracle catalogue and test-case/REQ/source mapping | Acceptance matrix, test waves, evidence tracker, business acceptance plan |
| D-020 | Named independent reviewers, exact-scope findings/dispositions, critical/high closure and Design Authority decision tied to SHA | Level 3 readiness, decision register, tracker and final sign-off record |

For each decision, retain the exact source revision and change history. A decision that changes requirements, behavior, security, data scope, compliance, operations or acceptance must be propagated to every affected artifact and re-reviewed. Do not mark a decision closed merely because a related document has been edited.

## 6. Register quality findings

- **Status accuracy:** 1 approved-with-qualification and 19 pending. Keep the readiness narrative synchronized; earlier text stating that all 20 decisions are pending is stale and must be corrected.
- **Authority specificity:** role names are present, but named appointees/delegations are not evidenced for D-002–D-020.
- **Evidence linkage:** source artifacts and required evidence are listed, but a source link is not a decision record. Pending entries need explicit decision-record/evidence locators when made.
- **Date/accountability:** target dates are TBD and owners are role labels; assign only through authorized governance, not editorial inference.
- **Independence:** D-020 and the governance framework require independent challenge; authoring reviews performed to date do not satisfy that requirement.
- **Scope:** D-001's narrow approval must remain qualified; it must not be treated as overall L3-01 closure or approval of other decisions.

## 7. Closure actions

1. Keep D-002 through D-020 PENDING until their accountable authorities provide explicit decision evidence.
2. Have the Design Authority ratify the governance decision-rights/delegation matrix and name the actual decision forums/reviewers; do not assume the proposed matrix is active policy.
3. Assign named owners and due dates through authorized project governance; retain UNASSIGNED/TBD until then.
4. For every decision, capture decision ID, authority and delegation evidence, exact scope, source revision, alternatives, rationale, impact, dissent/challenge, effective date, linked artifacts and supersession history.
5. Link any pre-existing source ADR decision only after checking its exact scope, status, authority and version.
6. Update each affected design artifact and its traceability references after approval; rerun cross-artifact review for changed seams.
7. Keep D-020 and L3-18 open until independent review and exact-SHA sign-off are actually evidenced.

## 8. Disposition and non-actions

L3-17 remains **OPEN — DESIGN GAP**. The 20-decision inventory is present and D-001 is recorded with its narrow qualification; the other 19 decisions remain pending. The governance framework describes the required controls but does not demonstrate that the decision forums, delegated authority, named owners or independent review have been activated.

No pending decision was made, no owner or reviewer was appointed, no authority was inferred, and no source ADR, policy, requirement baseline, risk rating, release decision or UAT approval was changed. No code, database, deployment or cloud resource changed; no tests or operational controls were executed. Business UAT remains **HOLD — NOT AUTHORIZED**.

## D-019 governance and approval evidence addendum — 20-Dec-2026

This addendum reconciles the four PostgreSQL-specific D-019 decisions with the governance and approval-authority evidence. It does not change the decision count, assign a decision-maker, ratify a proposed governance matrix or approve any technical option.

### 1. Decision register treatment

The authoritative F-001 decision register continues to contain 20 decisions: D-001 is **APPROVED WITH QUALIFICATION** and D-002 through D-020 remain **PENDING** (19 pending). The four D-019 PostgreSQL decisions are tracked as DEC-11 through DEC-14 in the Architecture Decisions Technical Governance Register and detailed in `D-019-POSTGRES-OWNER-DECISION-REGISTER.md`:

| Technical decision | Decision subject | Required authority/evidence | Current state |
|---|---|---|---|
| DEC-11 | Audit integrity verification boundary: store-level primitive versus service/API read verification, including failure behavior | Authorized audit/data/API/design owner(s) must be identified under ratified decision rights; record exact boundary, rationale, affected contract and test evidence | OPEN; owner unassigned; no option approved |
| DEC-12 | Duplicate source requirement ID handling: reject, normalize or preserve | Authorized reporting/data/requirements owner(s) must decide uniqueness and normalization semantics and downstream compatibility | OPEN; owner unassigned; no option approved |
| DEC-13 | `generatedAt` validation, timestamp ownership and stable API error contract | Authorized reporting/API/data owner(s) must decide timestamp source/validation and externally observable error semantics | OPEN; owner unassigned; no policy/error value approved |
| DEC-14 | Reporting lineage/freshness: source authority, lineage, staleness and publication behavior | Authorized reporting/data/product owner(s) must define lineage authority, freshness policy and publication behavior | OPEN; owner unassigned; no threshold or source policy approved |

These role descriptions identify the affected decision domains only. They do not appoint individuals or establish delegated authority. The D-019 worksheet's accountable owner fields remain unassigned; the proposed role labels in the master register remain role-level proposals until ratified governance identifies actual authorized decision-makers.

### 2. Approval evidence required for DEC-11–DEC-14

Each decision record must include, at minimum:
- The decision ID, requester, named accountable decision-maker and evidence of authority/delegation under an approved governance instrument.
- Exact scope and affected requirement IDs, source files/revisions, data/API/UI/event contracts and environments.
- Options considered, selected disposition (or explicit defer/return), rationale, impact and any dissent/challenge.
- Required independent review/concurrence and reviewer identity where the ratified authority matrix requires it.
- Effective date, conditions, review/expiry date where applicable, implementation owner assigned through governance, and exact commit/evidence references.
- Affected artifacts updated after approval and a reviewed traceability link from decision to implementation and acceptance evidence.

A technical proposal, authoring note, test mapping, PR comment, role label or entry in the architecture queue is not approval evidence. DEC-11–DEC-14 must not be recorded as approved merely because their references have been added to the F-001 trackers.

### 3. Governance boundary and independence

The governance decision-rights matrix remains a proposal for owner ratification. Until ratified, the project must not infer that a proposed forum, role or reviewer is active or delegated to decide these matters. Where one decision spans audit, reporting, API and data domains, the record must identify the accountable decision authority and required cross-domain concurrence; editorial documentation work cannot substitute for that authority.

Independent review must be performed by authorized reviewers with demonstrated independence from the design/implementation under review. The present documentation reconciliation is not that review. No owner, reviewer, forum, quorum or delegation has been appointed through this addendum.

### 4. Synchronization and closure gate

The D-019 owner decision register, architecture technical governance register, master owner decision register, L3-15 gap tracker, asset status, cross-artifact review and L3-18 readiness record now cross-reference the same four open decisions. Their statuses must remain synchronized. D-019 cannot close until the four decisions have authorized dispositions (or explicit bounded deferrals accepted by the proper authority), 228 requirement-specific oracle/applicability dispositions are reviewed, and the ten proposed PostgreSQL cases PG-D019-01 through PG-D019-10 have reviewed coverage and exact-SHA execution evidence where required.

**Disposition unchanged:** L3-17 remains **OPEN — DESIGN GAP**. D-001 remains APPROVED WITH QUALIFICATION; D-002–D-020 remain PENDING. DEC-11–DEC-14 remain OPEN / OWNER UNASSIGNED. L3-18 remains NOT STARTED / BLOCKED. No approval, owner appointment, authority delegation, risk acceptance, test execution, code/database change or deployment is claimed. Business UAT remains **HOLD — NOT AUTHORIZED**.
