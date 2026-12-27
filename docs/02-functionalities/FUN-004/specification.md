# FUN-004 — Run history and execution status

**Functionality series:** FUN-001–FUN-023 (distinct from F-001–F-023)  
**Historical baseline:** **20% — Partial / simulation** (27-Nov-2026 inventory; preserve baseline)  
**Current source assessment:** Durable execution and transition records exist in mainline source; a complete customer-facing run history/status query experience is not evidenced.  
**Documentation status:** Draft; product acceptance and UI/UX review pending.

## 1. Outcome

Give authorized users a trustworthy, tenant/application-scoped view of workflow runs: current status, current activity, version, timestamps, business reference, actor actions and a chronological transition history. Users should be able to understand what happened, what is happening now, why an action failed, and what action is permitted next—without exposing data from another tenant/application or presenting unverified delivery as completed business work.

The run history is a read-only operational view over the durable workflow instance projection and append-only transition/audit records. It must distinguish workflow execution state from asynchronous event-delivery state.

## 2. Historical baseline and evidence interpretation

The historical FUN-004 inventory records **20% — Partial / simulation**. This is the retained baseline, not a newly calculated completion percentage.

Mainline source review found:
- A durable PostgreSQL workflow execution service with start and transition operations.
- Durable workflow instance records containing status, current activity, pinned definition version/digest, optimistic version, created/updated/completed timestamps and pending activity execution reference.
- Append-only transition rows written with instance updates, idempotency and audit in the same transaction.
- Start/transition API route source under customer application paths, guarded by an opt-in feature flag and trusted identity.
- Unit/API/PostgreSQL integration test source for execution invariants.

The reviewed service exposes `start` and `transition` primitives. No customer-facing GET/list/history API route or service query method was established in the inspected source. No customer run-history screen or verified browser journey was found. Durable write-side records are not equivalent to a complete history feature.

## 3. Current implementation evidence

| Area | Mainline source | Assessment |
|---|---|---|
| Durable instance status | `eper/packages/workflows/postgres-workflow-execution-service.ts` | Implemented source: status, current activity, version, timestamps and pinned definition metadata persisted. |
| Durable transition history | Same service and `eper/packages/workflows/migrations/001_workflow_execution.sql` | Implemented source: transition rows carry action, actor, activity edges, version pair, idempotency/correlation and payload digest. |
| Atomicity and audit | Same service; audit store | Instance, transition, idempotency and audit changes are transactionally coupled in the execution path. |
| Start/transition API | `eper/apps/api/server.ts` | Start and transition route declarations found; feature-flagged and trusted identity-derived. |
| Query API | Service and server route inspection | Customer-facing instance detail/list/history GET surface not established. |
| UI | Workflow Studio source | Generated task preview exists but is not a run history dashboard and must not be represented as one. |
| Tests | `eper/tests/postgres-workflow-execution-service.test.mjs`, `postgres-workflow-execution.integration.test.mjs`, `workflow-execution-api.test.mjs`, `workflow-execution-migration-contract.test.mjs` | Test source exists; this documentation task did not run tests or assert current CI results. |
| Operational deployment | Design document | Workflow execution target is local development and PostgreSQL integration tests; production/UAT is not enabled. |

**Status vocabulary:** Implemented (source exists), Verified (tests/evidence passed on exact candidate SHA), Deployed (running in target environment), Accepted (business owner sign-off). These states must never be conflated. This package only records source inspection; it does not promote a test, deployment or acceptance state.

## 4. Actors and access

- **Customer Admin:** may inspect runs in applications to which the trusted identity is actively assigned, subject to explicit read permission.
- **Workflow actor / assignee:** may inspect runs and history only where workflow/application access policy permits.
- **Approver:** may inspect approval steps assigned to an authorized role and view the decision history.
- **Auditor / Support:** read-only, least-privilege access with tenant/application scope and auditable access.
- **Product Admin / Platform Admin:** platform governance only; do not implicitly inherit customer data access.

All tenant, application, actor, role and permission context must be derived from trusted server-side identity and assignment stores. A caller-supplied tenant/application/actor field is not an authorization grant. Cross-tenant and cross-application resource probes should return not-found where appropriate to avoid resource existence disclosure.

## 5. Run status model

The execution service currently defines these instance statuses:
- `running`
- `waiting_for_data`
- `completed`
- `rejected`
- `cancelled`
- `failed`

The UI must display the exact canonical status and a plain-language explanation. Do not collapse `waiting_for_data` into `running`; it represents a distinct blocked/waiting state. Status changes must be sourced from the durable instance record, not inferred from the latest UI action or an outbox event.

### Separate event-delivery status

Workflow outbox delivery has its own states (including pending, processing, delivered and dead-letter). These describe downstream event delivery, not the business workflow instance. Show them only in a clearly separated diagnostics panel with explicit labels. An event delivered does not mean the workflow is completed; a dead-lettered event does not by itself mean the workflow instance failed.

## 6. Functional requirements

1. Provide a customer-facing workflow run list scoped to authorized tenant/application.
2. Support filtering by status, workflow, date range, business reference and permitted actor/assignee.
3. Provide stable run ID, workflow name/ID, immutable definition version/digest, business reference, current activity, canonical status, created/updated/completed timestamps and optimistic version.
4. Provide run detail with current state and permitted next action, without exposing unauthorized form data.
5. Provide chronological transition history with occurred-at timestamp, actor, action, source/target activity, prior/resulting version, correlation reference and outcome.
6. Show safe, traceable error codes and human-readable explanations; do not expose stack traces, secrets or sensitive payloads.
7. Distinguish workflow instance status from outbox delivery status.
8. Support paging and stable ordering for large histories; prevent unbounded reads.
9. Support authorized filters and search without permitting cross-tenant enumeration.
10. Preserve immutable transition/audit history; corrections use new events, never silent history edits.
11. Provide an explicit empty state, loading state, denied state, not-found state and recoverable service-error state.
12. Refresh state safely and indicate the last successful refresh; never fabricate live updates.
13. Display idempotent replay as the original operation result, not a duplicate history event.
14. Preserve version-pinned definition information so later workflow edits do not rewrite the historical interpretation.
15. Provide export only if separately approved, permissioned, redacted and audited.

## 7. Proposed query/API contract

These are proposed additions, not claims that the routes already exist:

| Method | Proposed route | Purpose |
|---|---|---|
| GET | `/customer/applications/:applicationId/workflow-instances` | Paged run list with allowed filters |
| GET | `/customer/applications/:applicationId/workflow-instances/:instanceId` | Authorized run detail |
| GET | `/customer/applications/:applicationId/workflow-instances/:instanceId/history` | Chronological transition history |

Contract requirements:
- Derive tenant/actor from trusted authentication; validate active application assignment and read permission on every request.
- Use stable cursor pagination (occurredAt + transition ID or equivalent deterministic key).
- Return a bounded page size and validated filter values.
- Apply RLS and explicit tenant/application predicates in the query transaction.
- Return 404 for cross-scope or absent resources where existence must be concealed.
- Return consistent error envelopes and correlation IDs.
- Redact payloads by field-level policy; return payload digest/reference rather than raw sensitive data by default.
- No API route should trust actor/tenant/application/role claims from request JSON.

## 8. Run lifecycle and history semantics

A run starts only from an active, verified published workflow definition. Start stores the immutable definition version/digest and first activity. Each permitted transition:
1. Authenticates and resolves trusted scope.
2. Locks the instance and checks expected version.
3. Verifies pinned publication manifest and active assignment/role permission.
4. Validates action, required/unknown fields and permitted target.
5. Applies deterministic rule routing where configured.
6. Writes instance projection, append-only transition, idempotency response and audit event atomically.
7. Returns the committed state/version.

The history view reads the durable transition ledger in chronological order. It must not synthesize missing events from the current instance row. If a run has no transition rows or audit references are incomplete, surface an integrity warning rather than fabricate a timeline.

## 9. Non-functional and security requirements

- Tenant/application row-level security and trusted identity on every list/detail/history query.
- Bounded page sizes, indexed filters, deterministic cursor ordering and query timeouts.
- Redact secrets and sensitive business fields; do not display raw payloads by default.
- Audit read/export access where policy requires it.
- Append-only history; no update/delete endpoint for transition records.
- Explicitly separate workflow status, pending application-data state and outbox delivery status.
- Use stable error codes and correlation IDs for support diagnosis.
- Accessible table/list, status text, keyboard filters, focus management and responsive layout.
- No production deployment, provider dispatch or chargeable cloud resource implied by this documentation.

## 10. Proposed acceptance scenarios — NOT RUN for this package

1. Unauthenticated user cannot list, view or read run history.
2. User without application assignment cannot enumerate runs.
3. User cannot access another tenant/application's run by guessing UUID.
4. Caller-supplied tenant/actor/role values cannot override trusted identity.
5. Authorized run list returns only matching tenant/application rows.
6. Status filters distinguish running, waiting_for_data, completed, rejected, cancelled and failed.
7. Date, workflow, business-reference and actor filters validate and remain scoped.
8. Pagination has stable ordering with no duplicate/omitted records across pages.
9. Detail view displays pinned workflow version/digest and timestamps.
10. History returns ordered transition records with actor/action/activity/version/correlation metadata.
11. History cannot be mutated through customer API.
12. Sensitive payload fields are redacted; digest/correlation references remain traceable.
13. Instance status and outbox delivery status are visually and semantically distinct.
14. Outbox delivered does not imply instance completed.
15. Outbox dead-letter does not silently rewrite instance status.
16. Idempotent request replay does not create a second transition row or timeline entry.
17. Concurrent transitions produce one valid winner and a conflict for stale expectedVersion.
18. A completed/rejected/cancelled instance displays a terminal state and disallows further transitions.
19. waiting_for_data is clearly shown with the outstanding dependency state.
20. Missing or inconsistent transition/audit data displays an integrity warning.
21. Read-query failure produces a safe recoverable error with correlation ID.
22. Browser run list/detail/history works at desktop, tablet and mobile breakpoints.
23. Keyboard and screen-reader users can navigate filters, status, details and timeline.
24. Exact candidate SHA, command, environment, test output and browser evidence are recorded.

These are proposed acceptance scenarios, not assertions of test execution.

## 11. Definition of done

FUN-004 is complete when authorized run listing, detail and chronological history query surfaces are durable, paginated, tenant/application-isolated, redacted and auditable; canonical status is accurate; workflow status is separated from event delivery; UI states are accessible and responsive; API/DB/UI integration is tested on the exact candidate SHA; deployment evidence is recorded separately; and the business owner accepts the capability.

**Current disposition:** Durable execution state and transition ledger exist in source; customer-facing run list/detail/history query and UI are not evidenced. Historical baseline remains **20% — Partial / simulation**. Business UAT remains **HOLD — NOT AUTHORIZED**.
