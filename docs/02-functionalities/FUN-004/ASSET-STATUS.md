# FUN-004 Asset and Evidence Status

**Functionality:** Run history and execution status  
**Historical baseline:** 20% — Partial / simulation (27-Nov-2026 inventory; preserved).  
**Current source assessment:** Durable write-side execution state and transition records exist; customer-facing query/history UI not evidenced.

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | Historical baseline, source evidence, proposed APIs, requirements and acceptance scenarios |
| UX/UI specification | Included | Role journeys, UI-01–UI-08, exception states, responsive/accessibility requirements |
| Editable Mermaid workflow | Included | Start/transition → durable projection/ledger → read model/UI target |
| Architecture infographic SVG | Included | Durable execution records, query API target, UI and audit |
| Desktop wireframe SVG | Included | Run list and detail concept |
| Tablet wireframe SVG | Included | Responsive run list/detail concept |
| Mobile wireframe SVG | Included | Run cards and timeline concept |
| Detailed UI-01–UI-08 screen designs | Pending | Current wireframes are representative concepts |
| Interaction/exception-state designs | Pending | Detailed state variants and diagnostics/redaction visuals remain pending |
| Editable native design source | Pending | No native design project included |
| PDF exports | Pending | Not generated/committed |
| High-resolution PNG exports | Pending | Not generated/committed |
| High-fidelity prototype | Pending | No complete run-history prototype evidenced |
| Product/design/accessibility review | Pending | No review sign-off attached |
| Durable instance status model | Observed in source | `PostgresWorkflowExecutionService` and migration source |
| Append-only transition ledger | Observed in source | Written transactionally with instance, idempotency and audit |
| Start/transition API | Observed in source | Feature-flagged route source; source presence does not prove deployed |
| Customer run list/detail/history GET APIs | Not evidenced | Proposed in this package; no corresponding GET route/service query method found in reviewed source |
| Customer-facing run history UI | Not evidenced | Generated task preview is not a history screen |
| Unit/API/PostgreSQL test source | Observed | Test files exist; this documentation update did not run them |
| Exact-head test/CI evidence | Pending | No tests run for this documentation change |
| Migration applied to target DB | Not verified | Migration file presence is not applied-ledger evidence |
| Deployment / operational monitoring | Pending | Workflow engine design states local development and PostgreSQL integration scope; production/UAT not enabled |
| Business acceptance | Pending | Business UAT HOLD — NOT AUTHORIZED |

## Mainline source references reviewed

- `eper/docs/WORKFLOW_EXECUTION_ENGINE_DESIGN.md`
- `eper/packages/workflows/postgres-workflow-execution-service.ts`
- `eper/packages/workflows/migrations/001_workflow_execution.sql`
- `eper/apps/api/server.ts`
- `eper/tests/postgres-workflow-execution-service.test.mjs`
- `eper/tests/postgres-workflow-execution.integration.test.mjs`
- `eper/tests/workflow-execution-api.test.mjs`
- `eper/tests/workflow-execution-migration-contract.test.mjs`

Source presence is not proof of successful execution, applied migrations, deployment or acceptance. Historical completion remains 20%; no new percentage is inferred.

## Completion rule

Do not mark FUN-004 complete until customer run list/detail/history APIs and UI, pagination, tenant/application authorization, redaction, integrity handling, status/outbox separation, responsive accessible screen assets, exact-head tests, browser evidence and business review are satisfied.
