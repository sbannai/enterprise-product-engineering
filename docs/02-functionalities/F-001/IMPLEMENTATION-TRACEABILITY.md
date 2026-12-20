# F-001 — Mainline Implementation Traceability

**Review basis:** read-only source inspection of `main` at base commit `4697bf7a4718b1d36c211076b4185c5b590fa273` (18-Dec-2026 review).  
**Documentation branch:** `docs/eper-functionalities-46`  
**Evidence class:** repository source inspection only. No tests, migrations, database queries, deployment, or live API calls were performed for this traceability note.

## 1. Important taxonomy reconciliation

The F-001 draft specification and architecture infographic currently use these six *working business-domain labels*: Tenant & Application Administration; Workflow & Execution; Commercial & Payments; Identity, Policy & Audit; Engagement, CRM & AI; Integrations, Assets, Support & Analytics.

The current mainline requirement registry does **not** use those labels as its six execution patterns. It defines six requirement patterns and service bindings:

| Pattern | Registry capability | Service | Contract family |
|---|---|---|---|
| XX01 | authoritative-records | AuthoritativeRecordService | authoritative-domain / capability-resource / material-lifecycle |
| XX02 | authorization | AuthorizationService | identity-policy / secured-capability / authorization-audit |
| XX03 | business-validation | BusinessValidationService | domain-rules / validated-command / validation-outcome |
| XX04 | audit-evidence | AuditEvidenceService | audit-record / audit-retrieval / audit-material-event |
| XX05 | exception-handling | ExceptionHandlingService | workflow-exception / recovery-command / exception-lifecycle |
| XX06 | governed-reporting | GovernedReportingService | derived-reporting / report-query / report-refresh |

**Disposition:** Design Authority decision D-001 (20-Dec-2026) approved the two-axis separation with qualification. The six business-domain labels remain provisional organizational groupings pending separate ratification of definitions, boundaries, ownership and assignment rules. XX01–XX06 remain the controlled technical execution patterns and router dispatch keys. Do not silently rename, equate or map the two axes. The 228 business-domain assignments remain unassigned.

## 2. Router and registry source mapping

| Layer | Mainline source | Observed responsibility | Evidence boundary |
|---|---|---|---|
| Requirement registry | `eper/packages/requirements/registry.ts` | Defines RequirementBinding fields: id, BRD, SRS, chapter, sequence, pattern, capability, service and data/API/event contract identifiers. | Source definition only; not proof every binding is approved or runtime-enabled. |
| Router | `eper/packages/capability-router.ts` | `executeIntegratedRequirement(requirement,input,services)` dispatches through `services[requirement.pattern]`. | Thin pattern dispatch; it does not itself implement authentication, policy, persistence or audit. |
| HTTP API | `eper/apps/api/server.ts` | Exposes opt-in read-only `GET /v1/requirements` and `GET /v1/requirements/:id`; execution routes are `POST /internal/requirements/:id/execute` and controlled `POST /uat/requirements/:id/execute`. | Routes are feature/configuration gated and bearer-authenticated. Presence does not establish deployed reachability. |
| Service composition | `eper/packages/capabilities/services.ts`, `eper/packages/capabilities/postgres-services.ts` | Creates six services for XX01–XX06, with in-memory/JSON-file and PostgreSQL implementations. | Runtime persistence depends on explicit configuration; default composition is memory when persistence setting is absent or `memory`. |
| Persistence | `eper/packages/capabilities/postgres-stores.ts`, `eper/packages/capabilities/postgres-transaction.ts` | PostgreSQL stores use tenant transactions; observed governed record writes include audit evidence and outbox event writes. | Source presence only; applied migrations, configured pool and live database state not verified. |
| Runtime test source | `eper/tests/runtime-six-capability-families.test.mjs` | Test defines one HTTP execution case for each XX01–XX06 pattern through the local internal route. | Test source inspected, not executed in this review. Its local token/env setup is not production or UAT evidence. |

## 3. API-to-service traceability

| API / operation | Source binding | Service selection | Scope / control observed |
|---|---|---|---|
| `GET /v1/requirements` | `requirementBindings` | Registry read | Opt-in via `EPER_REQUIREMENTS_API_ENABLED=true`; bearer token must be configured; supports chapter, capability, pattern and SRS filters. |
| `GET /v1/requirements/:id` | `requirementBindings.find(id)` | Registry read | Same opt-in and bearer controls; returns one registry binding. |
| `POST /internal/requirements/:id/execute` | Registry binding by requirement ID | `executeIntegratedRequirement` → service keyed by XX pattern | Local API opt-in and bearer token; tenant/principal come from configured local environment; if entitlement enforcement is enabled, local route also requires the entitlement check. |
| `POST /uat/requirements/:id/execute` | Registry binding by requirement ID | `executeIntegratedRequirement` → service keyed by XX pattern | UAT API opt-in, bearer token, tenant/principal/application/role configuration, explicit public-endpoint acknowledgement, and mandatory entitlement enforcement plus module mapping. |

The HTTP server generates a correlation ID for execution context. The local route and UAT route are distinct security/configuration paths and must not be conflated.

## 4. Persistence and UI implications

- The capability composition factory supports memory, JSON-file and PostgreSQL modes. The source selects memory when `EPER_CAPABILITY_PERSISTENCE` is unset or set to `memory`; PostgreSQL mode requires a pool and `EPER_AUDIT_PERSISTENCE=postgres`.
- The PostgreSQL capability services expose XX01–XX06 service implementations. PostgreSQL store source includes tenant-scoped transactions; the authoritative-record create/update/delete paths write audit evidence and outbox events in the transaction.
- Do not present a UI status such as “durable”, “healthy”, “live” or “production” solely because a service or migration source exists. The UI must distinguish configured persistence mode, readiness/verification evidence, unavailable state and unknown state.
- The execution trace UI should be derived from actual available registry and execution evidence. A complete customer-facing query/list/detail execution-history API was not established by this source review; do not imply one exists.
- The current source review did not establish a general-purpose endpoint that returns all six family health states or a browsable full execution trace. Treat these as target UX until separately evidenced.

## 5. Required design corrections / decisions

1. Implement the recorded D-001 qualified two-axis disposition consistently across documentation and design assets; separately ratify the six provisional business-domain definitions, boundaries, ownership and assignment rules.
2. Depict business-domain groupings and XX01–XX06 as separate layers. Do not assign requirements to business domains without approved source-backed mapping rules.
3. Correct the mobile wireframe so the sixth label is not truncated semantically; it must retain the full approved label including Analytics, or use an approved compact label with the full name available accessibly.
4. Keep the routing overview, family detail, operation detail and trace screens explicitly marked as conceptual until their supporting read APIs and data contracts are verified.
5. Add API response schemas, error-code catalogue, role/permission matrix and data-source references to the UI specification before design sign-off.
6. Validate the local route and UAT route separately. Never use local test configuration as UAT or production evidence.

## 6. Open evidence gates

| Gate | Status | Closure evidence |
|---|---|---|
| Two-axis taxonomy relationship | APPROVED WITH QUALIFICATION | D-001 decision recorded; business-domain definitions/boundaries/ownership and 228 assignments remain provisional/pending |
| XX01–XX06 service/contract mapping | Source-mapped | Reviewed mapping against approved requirement registry |
| Registry API availability/configuration | OPEN | Exact environment configuration and authenticated read test |
| Execution API security and entitlement behavior | Source-mapped | Exact-head route tests and configuration evidence for each route |
| PostgreSQL persistence mode and applied migrations | OPEN | Intended local test-bed connection, migration ledger/checksums and integration test evidence |
| Customer-facing execution history/detail API | NOT EVIDENCED | Approved API contract, implementation and tests |
| Responsive UI labels and accessibility review | OPEN | Corrected design source, rendered exports and review evidence |

## 7. Explicit non-actions

This review changed no application code, database, migration, provider configuration, deployment or cloud resource. No tests were run. No production provider was called. Business UAT remains **HOLD — NOT AUTHORIZED**.


## Taxonomy reconciliation work package update — 20-Dec-2026

A controlled decision is recorded at `TAXONOMY-RECONCILIATION-AND-DESIGN-AUTHORITY-DECISION.md`. D-001 was approved with qualification on 20-Dec-2026: the six working business-domain groupings and XX01–XX06 are separate dimensions. The six domain labels remain provisional pending separate ratification; the registry supports execution-pattern bindings but does not supply business-domain assignment for the 228 requirements.

`TAXONOMY-REQUIREMENT-CROSSWALK.csv` carries all 228 requirement identities and registry pattern/service/data/API/event bindings, with domain assignment explicitly `UNASSIGNED` pending Design Authority disposition. `diagrams/f001-two-axis-taxonomy.mmd` is the editable conceptual diagram. This avoids inventing a many-to-many mapping while making the missing classification visible.

**Disposition:** two-axis relationship APPROVED WITH QUALIFICATION; six domain labels and 228 requirement-domain assignments remain pending separate ratification. L3-01's relationship decision is resolved; L3-02 remains OPEN for requirement-specific semantics and design bindings. No registry, requirement baseline, application code, tests, database, migrations or deployment were changed.


## Requirement source locator audit — 20-Dec-2026

The mainline tree contains 228 generated requirement modules, one per controlled REQ ID. Exact paths are now bound in the F-001 end-to-end traceability matrix, pattern design crosswalk and acceptance-oracle catalogue. All 228 are explicitly labelled **GENERATED STUB ONLY**; the modules establish identity/pattern/boundary metadata, not approved requirement semantics, contracts, UX, controls or implementation completion. See `REQUIREMENT-LEVEL-SOURCE-LOCATOR-AUDIT.md`. L3-02 remains open.
