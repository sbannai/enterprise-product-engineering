# F-003 — Workflow Configuration & Execution

**Priority:** P1  
**Implementation status:** Partial implementation  
**Specification status:** Draft — controlled review pending  
**Historical baseline:** 35% (existing planning estimate; unchanged and not independently remeasured)

## 1. Purpose and business outcomes

F-003 defines how an authorized customer configures workflows, validates and publishes versioned definitions, executes them reliably, tracks progress and outcomes, and recovers safely from failures.

It has two connected but separately governed capabilities:
- **Workflow configuration:** activities, transitions, decision branches, roles, deadlines, rules, notifications and exception paths.
- **Workflow execution:** start instances, authorize actions, persist state changes, record history, trigger downstream work and recover from failures.

Customer Admin owns business workflow design within the tenant's assigned application scope. Platform Admin governs shared platform standards, approved templates and policies; it is not the routine editor of each customer's process.

## 2. Roles and responsibility boundaries

| Role / service | Responsibility |
|---|---|
| Platform Admin | Shared standards, platform policies, approved templates and governance |
| Customer Admin | Configure workflows and rules for assigned tenant/application |
| Process Owner | Own stages, operational rules, SLAs and exception paths |
| Workflow User | Initiate applications, submit information and complete assigned tasks |
| Approver | Approve, reject, return or request information within assigned authority |
| EPER execution services | Validate, authorize, persist, route, audit and recover execution |
| External adapters | Perform separately authorized downstream actions; never bypass EPER policy gates |

Application access does not automatically grant permission to design workflows, publish changes, approve definitions or execute every activity.

## 3. Two distinct lifecycles

### 3.1 Configure — workflow design lifecycle
1. Draft a new workflow or open a published workflow as a new draft.
2. Configure activities, transitions, decision branches, roles, deadlines and exception paths.
3. Attach versioned business rules.
4. Validate graph structure, references, permissions, rules and exception paths.
5. Simulate representative paths with sample data and no live side effects.
6. Review and approve according to the configured change-approval policy.
7. Publish an immutable version with digest and audit record.
8. Retire a definition to prevent new instances while preserving historical instances.

### 3.2 Execute — workflow execution lifecycle
1. Start only an approved, published workflow with authorized actor and scope.
2. Check tenant, application, membership, entitlement and role.
3. Evaluate pinned rules server-side and deterministically.
4. Persist state, transition history, idempotency record, audit event and outbox event atomically.
5. Dispatch downstream events separately through authorized workers/adapters.
6. Retry bounded transient failures; dead-letter and support audited recovery/requeue.
7. Complete, reject, cancel or escalate with durable reason and history.

An active instance remains pinned to the exact immutable workflow version and digest with which it started. Editing a workflow creates a new draft/version; it must not silently rewrite an in-flight process.

## 4. Workflow graph and transition semantics

A typical business graph is Start → Submit → Review → Approved? → Complete, with an explicit reject path and a request-changes loop. The graph must be validated for unreachable activities, dangling transitions, invalid role references, ambiguous routes, missing exception paths and invalid terminal states.

Rules choose the route on the server. The client cannot select or override a protected target activity. A unique highest-priority matching route is required; ambiguous matches must be rejected rather than guessed.

## 5. Functional essentials

| ID | Essential | Required behaviour |
|---|---|---|
| F003-E01 | Visual Workflow Designer | Add, edit, remove and reorder activities and transitions |
| F003-E02 | Workflow versioning | Preserve immutable published versions and digests |
| F003-E03 | Rule Engine | Typed, deterministic conditions and supported operators |
| F003-E04 | Conditional routing | Unique highest-priority route; reject ambiguity |
| F003-E05 | Role and actor assignment | Enforce application-scoped role and actor assignments |
| F003-E06 | Approval controls | Approve, reject, request changes and configured delegation |
| F003-E07 | SLA and deadlines | Due dates, timers, escalation and exception paths |
| F003-E08 | Workflow execution | Start instances and apply authorized state transitions |
| F003-E09 | Idempotency and concurrency | Prevent duplicate effects; reject stale expected versions |
| F003-E10 | Audit and history | Preserve actor, action, time, correlation and transition evidence |
| F003-E11 | Outbox and delivery | Reliable event processing, bounded retries and dead-letter handling |
| F003-E12 | Operational visibility | Show queued, active, waiting, completed, failed and cancelled instances |
| F003-E13 | Simulation and preview | Test sample paths without live external side effects |
| F003-E14 | Safe modification | Published definitions edited only as new drafts; instances remain pinned |
| F003-E15 | Recovery operations | Inspect failed deliveries and support audited recovery/replay |
| F003-E16 | Cross-application consistency | Consistent authorization and rule semantics across UI, APIs and workers |
| F003-E17 | User-initiated assisted workflow creation | On explicit user request, use eligible existing account workflows as references to prepare a new editable draft; never auto-create or publish |

The Customer Admin Rule Engine and Designer are two views of the same versioned workflow draft. A rule changed in either workspace must be reflected in the other. Arbitrary scripts, dynamic code and user-supplied SQL are prohibited.

## 6. Rule Engine requirements

Supported building blocks:
- Typed fields: text, number, date/time, Boolean, enumerations and approved references.
- Operators: equals, not-equals, greater/less than, contains, in-list, exists, date comparison and approved range checks.
- Composition: AND/OR groups with explicit precedence.
- Context: activity, application data, actor role, status, configured threshold and approved system attributes.
- Actions: route to a defined activity, require approval, assign eligible role, set due date, notify, escalate or take a configured exception path.

Safeguards:
1. Evaluate rules server-side; UI evaluation is preview only.
2. Bind rule sets to a workflow version.
3. Validate field types, operators, activity references and route targets before publication.
4. Produce explainable evaluation traces without exposing secrets or unnecessary personal data.
5. Ensure deterministic results for the same pinned version and input snapshot.
6. Fail closed when required inputs, permissions or policy dependencies are missing.
7. Never execute arbitrary code or SQL from workflow configuration.

## 6A. User-initiated AI-assisted creation and intelligent suggestions

Workflow Studio must support creating a workflow with assistance from workflows already available in the user's account, subject to tenant, application, membership and permission boundaries.

**Two distinct interaction modes are mandatory:**

1. **User-initiated assisted creation:** The user explicitly chooses an action such as “Create with assistance” and provides a request or selects a starting workflow. EPER may retrieve eligible reference workflows from the same authorized account/application scope, identify reusable activities, transitions, rules and approval patterns, and propose a new workflow draft. The user reviews, edits and explicitly saves the draft.
2. **Proactive suggestions:** EPER may identify potential workflow reuse, standardization or improvement opportunities and display them as suggestions. A suggestion is advisory only. It must not create a draft, alter an existing workflow, trigger execution or publish anything until the user explicitly accepts and initiates the action.

**Hard product rules:**
- No autonomous workflow creation, modification, saving, activation or publication by AI or background processes.
- A suggestion is not a workflow, draft, approval or authorization.
- User action must be explicit, informed and attributable; passive viewing, opening a screen or dismissing a suggestion is not consent.
- Assisted output is an editable draft, never a published definition.
- Reuse starts from a copy/new draft; existing definitions, versions, running instances and audit history remain unchanged.
- Only workflows the requesting user is authorized to view/use as references may be retrieved. Never use another tenant's workflows or cross application boundaries without an explicitly approved sharing contract.
- Revalidate permissions and entitlement before retrieval, draft creation and save.
- Treat referenced workflow content as untrusted input: validate schemas and rule references; reject arbitrary code, SQL, secrets and unsafe expressions.
- Show source workflow names/versions and explain which elements were reused or proposed, without exposing restricted data.
- Require normal graph/rule validation, simulation, review and approval. Publication always requires a separate explicit action by an authorized user.
- If assistance is unavailable, allow ordinary manual workflow creation; do not silently broaden reference scope.

**Suggested UI journeys:**
- Workflow Studio offers “Start from blank”, “Use an existing workflow” and “Create with assistance”.
- A separate “Suggestions” area shows a short rationale, source references and a clear “Use this suggestion” action.
- The assistant journey asks for the user's goal, lists eligible reference workflows, previews proposed structure, displays provenance and differences, and lets the user edit or discard the draft.
- Confirmation clearly states that the action creates a draft only; publishing is a separate governed step.

## 7. API and data requirements

These are logical responsibilities, not authorization to create or change database objects.

| Entity / record | Purpose |
|---|---|
| Workflow definition versions | Immutable structure, version and digest |
| Publication lifecycle events | Draft validation, approval, publish and retirement history |
| Workflow instances | Current state, pinned version, business reference and optimistic version |
| Workflow transitions | Append-only transition history |
| Workflow idempotency records | Original request/result replay protection |
| Role definitions and assignments | Application-scoped roles and actor eligibility |
| Rule definitions / versions | Typed, validated and versioned rule sets |
| Workflow tasks / assignments | Current work ownership, due date and status |
| Workflow outbox events | Durable downstream event delivery |
| Outbox delivery records | Claims, leases, retries, acknowledgement and dead-letter status |
| Audit events | Attributable evidence of allowed and denied actions |

The existing execution design documents PostgreSQL-backed instances, transition history, idempotency, role assignment and outbox records with tenant/application row-level isolation. Avoid duplicate entities if canonical equivalents already exist.

API contract areas: draft create/update/retrieve; validation and simulation; version comparison/publication; role/actor administration; start instance; retrieve instance/history; submit transition; inspect delivery/dead-letter state; separately authorized audited recovery/replay.

Tenant and actor identity must come from trusted server-side identity, not request-body fields.

## 8. Reliability, security and governance

- Derive tenant/application scope from trusted server-side identity and durable membership.
- Recheck role, permission, assignment, entitlement and current access at every transition.
- Recheck authority immediately before external side effects.
- Derive target activity and branch from the pinned definition and server-side rule evaluation.
- Use expected-version concurrency checks to prevent competing transitions overwriting each other.
- Keep audit history append-only and correlate it with instance and request.
- If database, policy lookup, audit persistence or authorization is unavailable, fail closed.
- Never use in-memory fallback for protected workflow state.
- Publication does not itself authorize live external execution.
- State transition and its audit/outbox records commit together. External delivery is separate and retryable.
- Delivery retry must not repeat the business transition. Consumers/dispatchers deduplicate using stable event identity.
- Replay may requeue an event; replay alone does not authorize a provider call.

## 9. UI/UX specification

Required screens:
1. Workflow Studio — list, search, create and edit workflows within selected application.
2. Visual Designer — graph canvas, activity properties, connectors, validation and version comparison.
3. Rule Builder — reusable rule sets, typed conditions, evaluation preview and usage references.
4. Simulation — sample inputs, expected path, evaluation trace and validation errors.
5. Publication Review — version changes, author, reason, approvals and confirmation.
6. Task Inbox — work assigned to current actor with role-appropriate actions.
7. Instance Detail — current state, pinned version, activity history, participants and due dates.
8. Delivery Operations — outbox health, retries, dead letters and audited requeue.\n9. Assisted Creation — user request, eligible reference selection, provenance/diff preview, editable draft and explicit save.\n10. Suggestions — advisory cards with rationale, source references, accept/dismiss controls; no side effects before acceptance.

Every screen must distinguish loading, empty, validation error, unauthorized, stale version/conflict, unavailable service and success. Preview/simulation must never be styled or labelled as live execution. Suggestions must be visually distinct from saved drafts and published workflows; assisted-generation screens must show that no changes occur until the user confirms.

Design package requirements: editable source files; role-based journeys; desktop/tablet/mobile responsive screens; interaction, loading, empty, validation, unauthorized, conflict and exception states; reviewed SVG/vector source; PDF and high-resolution PNG exports. Track UI/UX completion separately from specification and engineering.

## 10. Application scenarios

| ID | Application | Workflow example |
|---|---|---|
| F003-S01 | School ERP | Admission → document review → fee verification → approval → enrollment |
| F003-S02 | Construction ERP | Work request → technical review → budget check → approval → work order |
| F003-S03 | Recruitment | Candidate application → screening → interview → selection → offer → onboarding |
| F003-S04 | E-commerce | Return request → eligibility → inspection → refund approval → closure |
| F003-S05 | CRM | Lead qualification → assignment → follow-up → proposal → negotiation → conversion |
| F003-S06 | HR ERP | Leave request → manager approval → HR review → attendance update |
| F003-S07 | Professional services | Client request → estimation → resource approval → delivery → acceptance |
| F003-S08 | Support platform | Ticket intake → triage → assignment → resolution → customer confirmation |

These are shared capability examples, not separate workflow-engine implementations.

## 11. Validation and test catalogue

These are proposed acceptance tests, not evidence of execution.

| Test | Validation | Expected result |
|---|---|---|
| F003-T01 | Create valid draft | Saved in authorized application scope |
| F003-T02 | Add unreachable activity | Publication blocked |
| F003-T03 | Reference undefined role | Publication blocked |
| F003-T04 | Incompatible rule field types | Rule validation fails |
| F003-T05 | Ambiguous routing | Rejected |
| F003-T06 | Simulate approval path | Trace shown; no live side effects |
| F003-T07 | Publish valid workflow | Immutable version, digest and audit created |
| F003-T08 | Modify published workflow | New draft/version; old version unchanged |
| F003-T09 | Start unpublished/retired workflow | Start rejected |
| F003-T10 | Start with unauthorized actor | Rejected and audited |
| F003-T11 | Stale expected version | Conflict; no overwrite |
| F003-T12 | Replay identical idempotent request | Original result; no duplicate effect |
| F003-T13 | Client selects unauthorized branch | Ignored/rejected; pinned rules route |
| F003-T14 | Revoke actor before transition | Transition denied |
| F003-T15 | Cross-tenant instance access | Denied without data disclosure |
| F003-T16 | Audit persistence failure | Protected transition fails closed |
| F003-T17 | Restart service during execution | Durable recovery without duplicate transition |
| F003-T18 | Transient dispatch failure | Bounded retry |
| F003-T19 | Repeated dispatch failure | Dead-letter disposition with reason |
| F003-T20 | Worker loses lease | Stale worker cannot acknowledge or mutate event |
| F003-T21 | Replay dead-letter event | Audited requeue; replay alone does not dispatch |
| F003-T22 | Change workflow during active instance | Instance remains pinned to original version |
| F003-T23 | Unauthorized rule edit | Denied at API and persistence boundaries |
| F003-T24 | Arbitrary script/SQL in rule | Rejected; no dynamic execution |
| F003-T25 | Notification/integration failure | State consistent; delivery independently recoverable |
| F003-T26 | Inspect workflow history | Actor, timestamp, action, version and correlation available |
| F003-T27 | User explicitly requests assisted creation | Eligible account workflows may be used to prepare a new editable draft |
| F003-T28 | User only views or receives a suggestion | No workflow/draft is created or modified; no execution or publication occurs |
| F003-T29 | Attempt to use another tenant's or unauthorized application's workflow as a reference | Retrieval and generation denied; no information disclosed |
| F003-T30 | Accept assisted draft and attempt publication | Draft remains editable; publication requires separate validation, approval and explicit authorized publish action |

Previously documented integration coverage includes duplicate starts/submissions, competing approvals, cross-tenant/application denial, service recreation and response replay. Load testing remains separate; historical results must not be represented as a new test run.

## 12. Acceptance criteria — evidence required

Do not mark F-003 complete until evidence demonstrates:
- Customer Admin designs/modifies only within assigned tenant/application scope.\n- Assisted creation is initiated by an explicit user action; AI cannot autonomously create, save, modify, activate or publish workflows.\n- Suggestions remain advisory and side-effect-free until the user explicitly accepts and initiates a creation action.\n- Assisted drafts preserve source provenance and do not mutate source workflows or running instances.
- Definitions, rules and versions persist durably; published versions are immutable and digest-verifiable.
- Instances remain pinned to original versions.
- Rule evaluation is typed, deterministic, versioned and server-side.
- Invalid graphs, dangling references and ambiguous routing are rejected.
- Start and every transition enforce tenant, application, actor, role, permission and entitlement checks.
- Tasks, approvals, rejection, revision, delegation policy and separation-of-duties are enforced.
- State, transition, idempotency, audit and outbox are transactionally consistent.
- Duplicate/concurrent requests cannot create duplicate business effects.
- Retry, timeout, cancellation, dead-letter and recovery paths are tested.
- Workers revalidate authorization immediately before protected actions.
- Operations can inspect workflow state and delivery health.
- UI, API and background execution use consistent rules and lifecycle states.
- Restart, recovery, tenant-isolation, authorization-negative and load tests are evidenced.
- Production host, approved dispatcher, supervision, dashboards, alerts and deployment configuration are approved and tested before live external dispatch.

The supplied source has these criteria checked, but they remain source assertions until linked to current, reproducible evidence.

## 13. Current implementation versus remaining work

Evidence in the supplied completeness register describes an implemented, CI-validated execution slice on main:
- Immutable application-scoped publication.
- PostgreSQL workflow instances and append-only transitions.
- Application-scoped roles and authorization checks.
- Expected-version concurrency and idempotent replay.
- Same-transaction audit and transactional outbox.
- Reusable outbox worker with bounded processing, lease renewal, lease-loss fencing, retry and dead-letter behaviour.

This is meaningful evidence for those specific foundations only; it does not establish full F-003 completion.

| Area | Evidence position in supplied source | Remaining work |
|---|---|---|
| Workflow publication | Implemented / CI-validated slice | Full customer design/publication journey |
| Instances and transitions | Implemented / CI-validated slice | Broader acceptance and operational evidence |
| Role assignment and authorization | Implemented / CI-validated slice | Full cross-store authorization and revocation |
| Idempotency and concurrency | Integration-tested documented cases | Load and broader failure testing |
| Transactional outbox worker | CI-validated component | Production host wiring, restricted worker pool and approved dispatcher |
| Dead-letter and recovery | Implementation and audited requeue documented | Runbooks, alerts and recovery evidence |
| Visual Workflow Designer | Not established complete | Full customer-facing designer and edit-existing journey |
| Customer Rule Engine | Partial foundations | Authoring, versioning, tests, traces and two-way designer integration |
| SLA, escalation and delegation | Requirements identified | End-to-end implementation and tests |
| Split-store and MongoDB runtime | Open | Consistent state and authorization across stores |
| Production operation | Not ready | Supervision, dashboards, alerts, load/recovery tests and deployment approval |

Historical baseline remains **35%**. Previously recorded 74/74 targeted tests and workflow CI checks support only the documented slices; they are not new runs in this check-in and do not justify increasing the estimate.

## 14. Dependencies and open decisions

Dependencies:
- F-001 execution routing and capability boundaries.
- F-002 tenant/application membership, assignment and configuration.
- Identity, roles, permissions and entitlements.
- Durable PostgreSQL persistence and tenant/application isolation.
- Audit and event/outbox infrastructure.
- Notifications and integration adapters.
- Application-specific forms and data models.

Open decisions — not approved:
1. Which workflow changes require maker-checker approval before publication?
2. Which activities support delegation, and what limits apply?
3. Default SLA calendars, holidays, time zones and pause rules?
4. Policy for migrating a running instance to a newer workflow version?
5. Which exception paths may Customer Admin configure versus central governance?
6. Which workflow events may trigger external integrations, and which need separate approval?
7. Retention and archival for definitions, instances, transitions and delivery records?
8. Approved production hosting and supervision model for the outbox worker?

## 15. Evidence and closure tracker

| Work item | Priority | Status | Closure evidence required |
|---|---|---|---|
| F003-W01 Workflow Designer | P1 | Open | Reviewed UI, API and persistence journey |
| F003-W02 Rule Engine | P1 | Open | Rule schema, evaluator, versioning and negative tests |
| F003-W03 Publication lifecycle | P1 | Partial | End-to-end customer journey and immutable version evidence |
| F003-W04 Execution engine | P1 | Partial | Full acceptance suite and integration evidence |
| F003-W05 Authorization and isolation | P1 | Partial | Cross-tenant, revocation and worker-boundary evidence |
| F003-W06 SLA and escalation | P1 | Open | Configurable timer and escalation scenarios |
| F003-W07 Outbox production operations | P1 | Partial | Approved host, dispatcher, supervision and operations evidence |
| F003-W08 Application scenarios | P1 | Draft | Reviewed scenarios and application-specific acceptance |
| F003-W09 UI/UX | P1 | Draft | Screen flows, states, permissions and usability review |
| F003-W10 Documentation integration | P1 | Draft | Controlled-document integration and technical review |
| F003-W11 User-initiated assisted creation | P1 | Draft | UX journey, scoped retrieval, provenance, editable draft and explicit confirmation tests |
| F003-W12 Intelligent suggestions | P1 | Draft | Advisory-only UX, acceptance boundary and no-side-effect negative tests |

Product Owner/design authority remains with the user for product decisions and approvals. Engineering ownership and individual ETAs are not assigned in this draft.

## 16. Governance and closure position

- Specification prepared from supplied F-003 source material.
- No code changes, database migrations, merges, deployment, production dispatch or UAT authorization are performed by this documentation package.
- Business UAT remains **HOLD — NOT AUTHORIZED**.
- Documentation integration, technical review, evidence reconciliation and formal approval remain pending.
