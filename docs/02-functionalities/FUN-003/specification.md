# FUN-003 — Flow studio and workflow editing

**Functionality series:** FUN-001–FUN-023 (distinct from F-001–F-023)  
**Historical implementation status:** Backend draft/publish foundations implemented; editor remains a prototype/initial vertical slice. No numeric completion percentage is carried forward because none is established in the retrieved source.  
**Evidence baseline:** Main branch source reviewed at `4697bf7a4718b1d36c211076b4185c5b590fa273` (17-Dec-2026 snapshot).  
**Documentation status:** Draft; product acceptance and complete UI/UX review pending.

## 1. Outcome

Enable an authorized Customer Admin to design, validate, version, save, inspect and publish application-scoped business workflows through a visual authoring studio. The published definition is an immutable, versioned execution snapshot. Existing workflow instances remain pinned to the version with which they started.

The capability includes workflow identity and metadata, activities, transitions, generated form fields, role/permission references and deterministic routing rules. Draft authoring, publication and runtime execution are distinct lifecycle stages.

## 2. Evidence-backed current state

Mainline source review found the following implementation foundations:

| Area | Repository evidence | Evidence boundary |
|---|---|---|
| Studio UI | `eper/apps/api/admin-workflow-ui.ts`; `GET /customer/workflow-studio` | Includes activity editor, visual activity/transition overview, basic single-condition rule builder, application selection, draft load/save and publish hand-off. Does not establish a complete drag/drop editor or full actor-role administration in the studio. |
| Workflow documentation | `eper/docs/workflow-studio-and-access.md` | Describes role model, draft lifecycle, rule model and known limitations. |
| Durable drafts | `eper/packages/workflows/postgres-workflow-definition-draft-store.ts` | PostgreSQL list/get/replace, tenant/application scoping, expected-version concurrency, advisory locking, assignment rechecks and transactional audit. |
| Draft persistence schema | `eper/packages/workflows/migrations/014_workflow_definition_drafts.sql` | Draft JSONB table with tenant/application key, version, attribution and forced row-level security. Source presence does not prove the migration is applied in a particular database. |
| Immutable publication | `eper/packages/workflows/workflow-definition-publisher.ts`; `workflow-publication-manifest.ts` | Validates and publishes versioned immutable definitions and publication manifest, with assignment/role checks and audit. |
| API coverage | `eper/tests/workflow-definition-draft-api.test.mjs`; `workflow-definition-draft-api-concurrency.test.mjs`; `workflow-definition-publisher.test.mjs` | Test source exists; this documentation task did not run tests. |
| PostgreSQL integration | `eper/tests/postgres-workflow-definition-draft-store.integration.test.mjs` | Source includes application isolation and save-versus-publish race scenarios; current local test-bed execution is not asserted. |
| Browser E2E | `eper/tests/customer-workflow-studio.browser.e2e.mjs` | Source covers two-application isolation, stale editor conflict/reload and browser runtime errors; current run status is not asserted. |
| Rule validation/runtime | `eper/packages/workflows/workflow-configuration.ts`, `workflow-rule-engine.ts`, publisher and runtime tests | Typed rule evaluation and validation foundations exist; visual multi-condition group authoring remains a gap. |

**Assessment:** A meaningful backend and browser-studio vertical slice exists in source. It is not evidence that every acceptance criterion, editor interaction, OIDC browser journey, approval lifecycle or production runtime integration is complete. No test, migration, database, deployment or UAT action was performed for this documentation package.

## 3. Roles and ownership

- **Customer Admin:** authors application-scoped workflow drafts and initiates permitted publication. Identity is mapped server-side to a tenant and actor with `roleKey: "customer_admin"`; active tenant/application assignment and actor/application assignment are required.
- **Workflow actor / assignee:** sees and acts on activities only through the published workflow and trusted role membership/permission evaluation.
- **Approver:** may approve only when the assigned role has the required approval permission.
- **Product Admin / Platform Admin:** retain platform governance responsibilities; do not gain customer workflow-authoring rights through customer endpoints.
- **Auditor / Support:** read-only access only where explicitly authorized.

Tenant, application, actor and role identity must not be accepted as authority from browser-supplied payload fields. Actor-to-role assignment is separately administered and checked by preview/runtime APIs; it is not fully managed inside the current studio.

## 4. Workflow definition model

A workflow definition contains:
- Stable workflow `id`, name, optional description and lifecycle status (`DRAFT` / `ACTIVE`).
- Ordered activities with stable IDs, title, type (`TASK`, `FORM`, `APPROVAL`), assigned `roleId`, required permission and outgoing `nextActivityIds`.
- Generated form fields using supported types: text, textarea, number, date, select and checkbox. Select options must be explicit.
- Optional version-pinned `rules`; activities may reference them through `routingRuleIds`.
- Optional governed application-data bindings only when explicitly validated against approved requirement/entity/operation contracts.

Validation requires unique activity IDs, valid transition targets, existing roles, valid field definitions and safe rule references. Unsupported or malformed definitions fail closed.

### Rule model

Rules have stable IDs, names, numeric priorities, permitted target activity IDs and typed expressions. Supported expression structure includes nested `all`, `any`, `not` and conditions with `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `contains` and `exists`.

- Field paths are bounded and safe; evaluation uses own-property access.
- Do not execute user-supplied scripts, SQL or arbitrary code.
- Numeric comparisons do not coerce strings.
- Highest-priority matching rule selects the next activity.
- No match or equal-priority ambiguity fails closed.
- A rule target must be one of the source activity's declared outgoing transitions.
- Published rule definitions are embedded in the immutable workflow JSONB snapshot; running instances remain pinned to that version.

## 5. Draft and publication lifecycle

1. Authenticate Customer Admin using trusted server-side identity mapping.
2. Select an application from the caller's authorized active application assignments.
3. Load application-scoped draft definitions and role definitions.
4. Create or edit workflow metadata, activities, fields, transitions and supported rules.
5. Validate graph integrity, role references, field schemas, rule expression safety and capability composition.
6. Save draft with expected version; stale versions return conflict and must not overwrite the winner.
7. Review the draft and submit a publish request.
8. Publisher rechecks active tenant/application assignment, actor/application assignment, active role and required permission under transaction/lock.
9. Publish a new immutable version and publication manifest with audit evidence.
10. New instances use the selected published version; existing instances remain pinned to their prior version.

**Important:** Publication is not equivalent to a maker-checker approval workflow. The approval lifecycle and business owner sign-off remain explicit acceptance gaps unless separately evidenced.

## 6. API contract observed in source

| Method | Route | Purpose |
|---|---|---|
| GET | `/admin/applications/:applicationId/workflow-definitions` | List authorized application's drafts |
| GET | `/admin/applications/:applicationId/workflow-definitions/:workflowId/draft` | Read a draft |
| PUT | `/admin/applications/:applicationId/workflow-definitions/:workflowId/draft` | Validate and save using expected draft version |
| POST | `/admin/applications/:applicationId/workflow-definitions/:workflowId/publish` | Publish saved draft as immutable version |

The Customer Workflow Studio is served at `GET /customer/workflow-studio`. The legacy `/admin/workflow-ui` alias remains for compatibility. Application ID in a route is a resource selector, not proof of authorization; server-side identity and assignment checks remain mandatory.

## 7. Functional requirements

1. Provide an application-scoped studio entry point for authorized Customer Admins.
2. List and select only applications assigned to the trusted caller.
3. List/read workflow drafts within the selected tenant/application.
4. Create a workflow with stable ID, name and description.
5. Add, edit, reorder and remove activities in a draft.
6. Configure activity type, assigned role, permission and outgoing transitions.
7. Configure supported form fields and select options with schema validation.
8. Render a visual activity/transition overview that reflects the saved definition.
9. Create and edit supported deterministic routing rules.
10. Validate references, graph reachability/transition constraints and rule safety before save/publish.
11. Save drafts durably with optimistic concurrency and clear conflict handling.
12. Preserve tenant/application isolation in storage and API responses.
13. Recheck tenant/application and actor/application assignments in the save/publish transaction.
14. Publish a new immutable version without mutating existing instances.
15. Preserve publication manifest, digest, actor attribution and audit correlation.
16. Keep actor-to-role administration separate and enforce it at preview/runtime.
17. Provide clear loading, empty, validation, denied, conflict, server-error and session-expiry states.
18. Provide accessible responsive authoring, preview and review experiences.

## 8. Non-functional and security requirements

- Forced PostgreSQL RLS for durable draft records; transaction-local tenant/application context.
- Parameterized SQL and bounded identifier/collection lengths.
- Advisory lock and expected-version check for draft saves and publish races.
- Atomic audit with mutation; fail closed on identity, assignment, role or persistence lookup failure.
- Immutable publication versions and digest/manifest traceability.
- Never store bearer tokens in browser storage; use session memory only where a bearer-token pilot is still used.
- No secrets in workflow definitions; use governed references only.
- Accessible keyboard navigation, visible focus, semantic labels, error summary and reduced-motion support.
- Reuse shared design system and accessible toast center.
- No production activation or external side effect from a design preview.

## 9. Known gaps / explicit exclusions

- Multi-condition visual rule-group editor is not complete; the current UI offers a simple single-condition rule form although the domain evaluator supports nested boolean groups.
- Rich drag-and-drop graph editing is not established.
- Full actor-role assignment administration inside the studio is not established.
- Customer OIDC-session-backed browser experience remains follow-on work; do not imply the bearer-token pilot is the final production identity design.
- The generated task preview does not itself execute a business transaction.
- Publication approval/maker-checker lifecycle and business owner sign-off remain to be evidenced.
- Complete runtime rule-routing integration coverage, tenant-boundary negative tests and full browser E2E acceptance must be verified on the intended candidate commit.
- Do not claim all EPER-CW-056/057 acceptance criteria complete from the initial integrated vertical slice.

## 10. Proposed acceptance scenarios — NOT RUN for this package

1. Unauthenticated studio/API access is denied.
2. Non-Customer-Admin principal cannot create or save drafts.
3. Product/Platform Admin does not inherit Customer Admin authoring permission.
4. Application not assigned to tenant is not selectable.
5. Actor without active application assignment cannot save or publish.
6. Tenant/application IDs supplied in payload cannot override trusted identity.
7. Draft list/read is isolated to authorized tenant and application.
8. Same workflow ID in two applications remains isolated.
9. Duplicate activity IDs are rejected.
10. Transition to unknown activity is rejected.
11. Missing/disabled role reference is rejected.
12. Activity permission must match activity type.
13. Unsupported or malformed form field is rejected.
14. Unsafe rule field path or unsupported operator is rejected.
15. Rule target outside declared outgoing edges is rejected.
16. Equal-priority ambiguity fails closed.
17. No matching rule follows the documented safe failure behavior.
18. Draft save increments version and records actor/reason/timestamp.
19. Stale editor save returns conflict without overwriting the newer revision.
20. Concurrent save/publish race never publishes an unintended stale revision.
21. Database failure during save rolls back mutation and audit.
22. Publication rechecks tenant/application and actor/application assignments.
23. Missing/disabled/insufficient role permission blocks publication.
24. Publication creates a new immutable version and manifest digest.
25. Existing workflow instances remain pinned to their original version.
26. Draft API and publisher enforce tenant/application RLS boundaries.
27. Browser flow creates, reloads and edits an application-scoped draft without page errors.
28. Browser flow confirms stale editor conflict, refresh and winning revision.
29. Browser flow verifies two application drafts do not leak across applications.
30. Keyboard-only authoring, focus order and accessible validation work.
31. Responsive behavior is verified at 320, 375, 390, 768, 1024 and 1440 CSS px.
32. Preview actions do not execute business transactions or bypass authorization.
33. Exact candidate SHA, test command, environment and evidence artifact are recorded.

These are proposed acceptance scenarios, not claims that the tests were executed in this documentation task.

## 11. Definition of done

FUN-003 is complete only when the full Customer Admin authoring journey, secure application scoping, graph and rule authoring, durable versioned drafts, conflict-safe publication, immutable instance pinning, runtime authorization, maker-checker/business approval where required, responsive accessible UI, negative-path coverage and exact-head CI/browser evidence are reviewed and accepted.

**Current disposition:** Backend draft/publish and rule-validation foundations exist in source. Editor remains an initial vertical slice; advanced visual editing, complete identity/approval and full acceptance evidence remain open. No numeric completion percentage asserted. Business UAT remains **HOLD — NOT AUTHORIZED**.
