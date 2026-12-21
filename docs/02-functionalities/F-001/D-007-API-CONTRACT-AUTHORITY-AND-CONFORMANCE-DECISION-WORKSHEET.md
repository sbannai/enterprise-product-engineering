# F-001 — D-007 API Contract Authority and Conformance Decision Worksheet

**Decision:** D-007  
**Status:** Prepared for API Owner / Architecture Owner disposition — PENDING  
**Scope:** Level 3 API authority, route-family inventory, identity modes, schema/versioning, errors, idempotency, concurrency, async operations, correlation and contract conformance.  
**Evidence boundary:** This worksheet organizes decisions and evidence requirements from existing source-reconciled API artifacts. It does not approve a public API, promise route behavior not present in source, change implementation or claim conformance testing.

## 1. Decision objective

Approve the governance and conformance profile for each EPER API family. The existing architecture is layered, not a universal contract. Every route family must declare its transport, identity/authorization, domain schema, durable-operation, event/provider and audit obligations as applicable.

A route appearing in source, an OpenAPI document, a TypeScript interface or a proposed workflow command catalogue does not by itself establish deployment, enablement, compatibility, runtime conformance or external interoperability.

## 2. Source baseline facts to preserve

The existing API design and error catalogue identify:
- an OpenAPI 3.1.0 read-only Requirement Registry API;
- shared JSON response helpers with legacy and opt-in versioned-envelope behavior;
- registry read routes and local/UAT capability execution routes in source;
- route families whose authentication modes differ;
- partial route-family schema and response conformance;
- offset pagination in the registry API;
- no idempotency key, payload fingerprint, operation-status resource, timeout, cancellation or retry contract in the inspected capability execution handlers;
- a possible mismatch between HTTP request ID and execution-context correlation;
- proposed workflow command/event contracts that are not proof of those HTTP contracts;
- typed provider/event interfaces that do not establish live provider or broker connectivity.

The exact source baseline and reviewed commit must be recorded by the API Owner before any conformance assertion. The observations above are not a route-by-route live runtime test.

## 3. D-007 decision areas

| ID | Decision area | Required owner disposition | Safe interim position |
|---|---|---|---|
| API-DEC-01 | API ownership | Name accountable API owner per route family, schema owner, security reviewer, consumer owner and change approver. | Existing role labels do not appoint named individuals. |
| API-DEC-02 | Route inventory | Approve in-scope route list, method/path, exposure class, feature gate, lifecycle state and environment availability. | Source presence is not deployment or public availability. |
| API-DEC-03 | Contract layers | Approve which transport, identity, domain, operation, event/provider and audit layers apply to each route. | Do not infer universal contract coverage. |
| API-DEC-04 | Identity mode | For each route, select browser session, machine identity, scoped bearer or other approved mode; specify issuer/audience, scope and revocation. | Do not treat shared-token routes as equivalent to tenant-aware customer identity. |
| API-DEC-05 | Trusted context | Define trusted resolution of tenant, application, actor and service identity; forbid caller-controlled authority fields. | Never trust request-body or unsigned-header identity claims. |
| API-DEC-06 | Authorization contract | Bind permission, entitlement, resource scope, approval and denial behavior to each route. | D-006 remains the policy dependency; no route is authorized by persona label alone. |
| API-DEC-07 | Request schemas | Approve JSON/media type, required fields, unknown-field behavior, size limits, validation, content encoding and schema version. | Existing 1 MiB JSON body limit is a source observation, not a universal route rule. |
| API-DEC-08 | Response schemas | Approve success/error schemas, bodyless statuses, content negotiation and field stability per route. | Legacy and versioned envelopes coexist; do not promise one mandatory shape. |
| API-DEC-09 | Versioning | Select URL/media/schema version strategy, compatibility guarantees, deprecation notice period, sunset authority and consumer migration. | An `apiVersion` response field alone is not an approved versioning policy. |
| API-DEC-10 | Error model | Approve stable machine codes, HTTP mappings, safe messages, validation details, retryability, disclosure and correlation behavior. | Do not expose SQL, stack traces, credentials, provider payloads or cross-tenant existence. |
| API-DEC-11 | Pagination and filtering | Approve stable ordering, page-size maximum, cursor/offset semantics, continuation, total-count disclosure and filter limits per collection. | Registry offset pagination is route-specific, not a universal standard. |
| API-DEC-12 | Idempotency | For every mutation, approve key syntax, scope, retention, payload fingerprint, same-key replay and conflicting-payload behavior. | Do not tell clients a POST is safe to retry unless that route implements the contract. |
| API-DEC-13 | Concurrency | Approve ETag/If-Match or expected-version semantics, conflict response, retry guidance and mutation atomicity. | Workflow expected-version proposals do not prove HTTP handler support. |
| API-DEC-14 | Async operation | Decide which operations are synchronous or durable asynchronous; define acceptance receipt, operation ID, status resource, terminal states and completion events. | Accepted is not completed; do not invent a status route. |
| API-DEC-15 | Timeout/cancellation | Approve request deadlines, worker deadlines, cancellation authority, cancellation race semantics and outcome-unknown handling. | No standard cancellation endpoint is established by current source inventory. |
| API-DEC-16 | Correlation/causation | Define canonical request, trace, correlation, causation, command, operation, event and provider identifiers and propagation. | Correlation is trace metadata, never authorization. |
| API-DEC-17 | Events and webhooks | Decide route-to-event mapping, schemas, signatures, replay protection, consumer acknowledgement and delivery contract. | D-008/D-011 remain event-governance dependencies; no broker/webhook estate assumed. |
| API-DEC-18 | Provider integrations | Approve provider binding, credential boundary, payload references, timeout/retry classification and external side-effect controls. | Synthetic adapters/interfaces do not establish live connectivity. |
| API-DEC-19 | Audit/evidence | Approve audit events, actor attribution, retention, export access and traceability to exact request/operation. | D-013 remains audit-custody dependency. |
| API-DEC-20 | Conformance profile | Approve schema validation, positive/negative tests, compatibility tests, security tests, exact-head evidence and waiver process. | Documentation review is not API conformance testing. |

## 4. Route-family contract inventory template

Complete one row for every route, not just every service. Include internal and machine routes where they form part of the F-001 execution path.

| Field | Required record |
|---|---|
| Route ID / family | PENDING |
| Method and path | PENDING |
| Owner and consumer(s) | PENDING |
| Exposure and environment | PENDING |
| Feature gate / enablement authority | PENDING |
| Identity mode and trusted context source | PENDING |
| Tenant/application/actor scope | PENDING |
| Permission, entitlement and approval gates | PENDING |
| Request schema and content type | PENDING |
| Response schema and negotiation | PENDING |
| API/schema version and compatibility policy | PENDING |
| Error catalogue and HTTP mapping | PENDING |
| Pagination/filtering | PENDING / N/A with rationale |
| Idempotency and payload binding | PENDING / N/A with rationale |
| Concurrency and expected-version | PENDING / N/A with rationale |
| Async receipt/status/cancellation | PENDING / N/A with rationale |
| Correlation/causation propagation | PENDING |
| Event/provider contracts | PENDING / N/A with rationale |
| Audit/evidence references | PENDING |
| Contract tests and exact-head evidence | PENDING |
| Approval record / effective version | PENDING |

## 5. Proposed common contract profile

The following is a proposal for review; each item requires route-family applicability and owner ratification.

### 5.1 Transport and schemas
- Explicitly document method, path, content type, accepted media types, maximum request size and unknown-field handling.
- Publish request and response schemas, including success, validation, authentication, authorization, conflict, dependency and unexpected-failure responses.
- Use stable opaque identifiers and RFC 3339 timestamps with explicit UTC/offset semantics.
- Define pagination with bounded page size and deterministic ordering; cursors should be opaque if cursor pagination is selected.
- Treat schema additions, removals, optionality and enum expansion under an explicit compatibility policy.

### 5.2 Authentication and authorization
- Resolve actor/tenant/application from trusted authenticated server context.
- Distinguish browser customer session from machine/service identity and scoped bearer-token modes.
- Apply permission, entitlement, resource scope and approval gates independently.
- Reject or safely ignore caller-supplied identity/role/scope claims.
- Fail closed when a required identity or authorization dependency is unavailable.
- Define revalidation at long-running operation transitions and revocation-sensitive mutation boundaries.

### 5.3 Errors
Every error should have:
- stable machine-readable code;
- safe, bounded human-readable message;
- HTTP status mapping;
- field-level validation detail where appropriate;
- retryability classification and any retry-after guidance;
- request/correlation reference;
- explicit indication of whether a durable operation was accepted, if applicable.

Do not leak SQL, stack traces, secret material, raw provider response bodies, sensitive payloads or out-of-scope resource existence.

### 5.4 Idempotency and concurrency
For each mutation, specify:
- whether an idempotency key is required;
- key format, tenant/application/actor/operation scope and retention;
- canonical request fingerprint and treatment of same key with different payload;
- duplicate response semantics and durable result replay;
- expected version / ETag / If-Match and conflict behavior;
- atomic boundary between command acceptance, state change, audit and outbox;
- safe client retry guidance.

Do not assume an idempotency implementation in a provider worker automatically makes the HTTP route idempotent.

### 5.5 Asynchronous operations
Where work is asynchronous, define:
- durable acceptance boundary and receipt;
- stable command/operation identifier;
- status/read resource and access rules;
- lifecycle states and terminal outcomes;
- correlation/causation propagation;
- timeout, cancellation and late-completion semantics;
- reconciliation behavior for unknown external outcomes.

No status or cancellation endpoint should be published until approved and implemented.

## 6. Versioning and compatibility decision questions

1. Is the major version carried in the URL, media type, schema identifier or a documented combination?
2. Are legacy and versioned response shapes supported simultaneously? For how long, and who can retire legacy behavior?
3. Which changes are additive, conditionally compatible or breaking for JSON fields, enums, headers, errors and event schemas?
4. What is the consumer notification and migration window?
5. How are unknown fields, unknown enum values and newer response versions handled by clients?
6. How are OpenAPI documents, SDKs and event schemas released and pinned to an exact commit?
7. Who approves an emergency compatibility exception and how is its expiry tracked?

## 7. Correlation and durable-operation trace

The target trace should be capable of linking, where applicable:

1. inbound request and authenticated principal reference;
2. resolved tenant/application and authorization decision reference;
3. command identity and idempotency record;
4. durable operation ID and aggregate version;
5. capability/provider operation reference;
6. event ID, causation/correlation and delivery attempt;
7. consumer deduplication/receipt reference;
8. audit/evidence record and terminal outcome.

Identifiers must be propagated by trusted components. Correlation IDs must not grant access, establish identity or substitute for authorization. Sensitive payloads and credentials must not be copied into traces.

## 8. Proposed conformance evidence profile — not executed

| Evidence ID | Required evidence | Status |
|---|---|---|
| API-EV-01 | Approved route inventory and named owner per route | PENDING |
| API-EV-02 | OpenAPI/JSON Schema or equivalent contract for each applicable route | PENDING |
| API-EV-03 | Contract lint and schema validation on exact release head | PENDING |
| API-EV-04 | Positive and negative authentication/authorization tests | PENDING |
| API-EV-05 | Tenant/application isolation and non-disclosure tests | PENDING |
| API-EV-06 | Error code/status/content-negotiation tests | PENDING |
| API-EV-07 | Idempotency duplicate/conflict and retention tests | PENDING |
| API-EV-08 | Concurrency/version conflict tests | PENDING |
| API-EV-09 | Async acceptance/status/cancellation tests where applicable | PENDING |
| API-EV-10 | Correlation and audit propagation tests | PENDING |
| API-EV-11 | Compatibility tests against supported consumers | PENDING |
| API-EV-12 | Provider/webhook contract tests where applicable | PENDING |
| API-EV-13 | Exact commit SHA, workflow run and non-skipped check evidence | PENDING |
| API-EV-14 | Independent API/Architecture/Security/Integration review | PENDING |

A missing route or non-applicable feature requires an explicit owner-approved N/A disposition; it must not be silently omitted. Test evidence must identify exact commit, command/workflow, environment, result and relevant logs. Source inspection and document authoring are not execution evidence.

## 9. Proposed acceptance scenarios — not executed

| ID | Scenario | Expected result |
|---|---|---|
| API-D007-01 | Client submits caller-controlled tenant/actor/role authority fields | Fields cannot override trusted server context. |
| API-D007-02 | Route has no approved identity mode | Route remains unavailable/not publishable. |
| API-D007-03 | Required identity or authorization dependency is unavailable | Protected operation fails closed. |
| API-D007-04 | Client sends unsupported media type | Route returns documented safe error. |
| API-D007-05 | Request body exceeds route's approved size limit | Bounded request-size error; no partial side effect. |
| API-D007-06 | Request violates schema or contains prohibited unknown fields | Deterministic validation response. |
| API-D007-07 | Client requests unsupported API version | Documented version-negotiation error. |
| API-D007-08 | Additive schema change reaches older supported client | Compatibility behavior matches approved policy. |
| API-D007-09 | Same idempotency key and same payload are repeated | One logical operation; documented duplicate result. |
| API-D007-10 | Same idempotency key is reused with a different payload | Deterministic conflict; no second side effect. |
| API-D007-11 | Mutation uses stale expected version | Version conflict; no lost update. |
| API-D007-12 | Async command is accepted but not completed | Receipt clearly distinguishes accepted from completed. |
| API-D007-13 | Client loses connection after acceptance | Client can safely discover durable outcome without duplicate side effect. |
| API-D007-14 | Cancellation races with completion | Approved terminal/race semantics are preserved and audited. |
| API-D007-15 | Request and worker/event trace identifiers cross async boundary | One auditable correlation/causation chain is retained. |
| API-D007-16 | Error contains internal provider/SQL details | Response redacts internal details and exposes safe code only. |
| API-D007-17 | Client accesses another tenant's operation ID | Denial does not disclose cross-tenant existence. |
| API-D007-18 | Provider adapter is synthetic or not configured | No claim or dispatch of live external connectivity. |

These are proposed design scenarios, not executed tests or requirement-specific approved acceptance oracles.

## 10. Owner disposition

| Decision | Accountable role in existing register | Disposition | Evidence |
|---|---|---|---|
| D-007 — API contract authority and conformance | API Owner / Architecture Owner | PENDING | PENDING |

Role labels are copied from the existing decision register; they do not appoint named individuals. Record route-owner assignments, rationale, approver, timestamp and exact evidence before changing D-007 status.

## 11. Dependencies and non-actions

Dependencies include D-006 canonical RBAC/entitlement boundary, D-008 event transport/schema governance, D-009 tenant/application scope, D-011 event applicability, D-013 audit custody, D-014 recovery authority and D-019 requirement-specific acceptance oracles.

This worksheet does not:
- declare all existing routes conformant or externally available;
- approve new public endpoints, status routes, cancellation routes or client retry promises;
- approve a universal API version, error, pagination or idempotency policy;
- change code, schemas, generated clients, database, migrations, credentials or infrastructure;
- run contract, integration, security or compatibility tests;
- activate provider integrations, webhooks or external messaging;
- close D-007 or L3-05, authorize Business UAT or advance Level 4.

## 12. Related artifacts

- `API-CONTRACT-INTEGRATION-INTEROPERABILITY-DESIGN.md`
- `API-CONTRACT-ERROR-CATALOGUE.md`
- `WORKFLOW-ORCHESTRATION-RUNTIME-COMMANDS-AND-EVENT-CONTRACTS.md`
- `EVENT-CONTRACTS-INTEGRATION-DESIGN.md`
- `API-AND-INTEGRATION-CONTRACT-DESIGN-REVIEW.md`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`
- `LEVEL-3-DESIGN-GAP-AND-EVIDENCE-TRACKER.csv`

## User design input captured — 21-Dec-2026

See [`USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md`](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md) Sections 6 and 7 for the proposed customer-provided versus EPER-provided asset storage arrangements and Client-selected Google Meet, Zoom or Microsoft Teams integration using the Client's own account. Provider list, credential/OAuth model, delegated scopes, API capability, token lifecycle, errors, revocation and conformance remain undecided. This input does not approve any provider integration or credential handling. D-007 remains **PENDING**.


### Storage-provider selection clarification — 21-Dec-2026

The Customer chooses from the storage-provider options made available by EPER and connects the selected provider using the Customer's own credentials/authorization. EPER must maintain the supported-provider catalogue; it must not choose a provider silently. The secure delegated-authorization/secret-custody model, provider catalogue, selection granularity, scopes, token lifecycle, folder provisioning and failure behavior remain unresolved owner/technical decisions. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#71-clarification--customer-selected-external-storage). This clarification does not approve a provider or authorize credential collection/integration implementation.


### Storage-provider connection scope — 21-Dec-2026

The user selected a flexible scope: the Customer may connect one provider at Customer-account level for use by its Applications, or configure different providers for individual Applications. This choice does not merge application data or asset access; Application and Client boundaries remain independently enforced. Connection inheritance/override, credential sharing and revocation semantics remain technical/security owner decisions. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#storage-provider-selection-scope--user-decision-21-dec-2026). No provider connection or credential operation is authorized.

### Storage connection failure behavior — 21-Dec-2026

The user selected **C**: on expiry, revocation or unavailability of a storage connection, notify the Customer and stop affected storage operations; do not silently switch to EPER-provided storage or another provider; preserve existing data in its current location without moving or deleting it; resume only after the connection is restored and validated. Applications with separate, unaffected connections may continue operating. Retry behavior, notification channels, health validation, queued-operation handling and recovery audit events remain technical/security owner decisions. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#storage-connection-failure-behavior--user-decision-21-dec-2026).

### Interrupted upload handling — 21-Dec-2026

The user selected **C**: retain uploads interrupted by a storage connection failure as incomplete operations; do not mark them successful. Resume only after the connection is restored and validated, verify integrity before completion, and make retries idempotent to prevent duplicate files. Preserve operation status and failure/recovery history for audit. Incomplete-upload retention, resumability protocol, checksum algorithm, idempotency-key scope, conflict handling and cleanup policy remain technical/security owner decisions. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#interrupted-upload-handling--user-decision-21-dec-2026).

### Expiry and cleanup of incomplete uploads — 21-Dec-2026

The user selected **C**: retain incomplete uploads for a configurable period, notify the Customer before expiry and allow retry during that period. On expiry, delete only the temporary/incomplete upload data and record the cleanup outcome. This cleanup must never delete previously completed files. Retention bounds, notice timing/channels, exception or hold handling, cleanup retries and audit evidence fields remain technical, security and data-retention owner decisions. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#expiry-and-cleanup-of-incomplete-uploads--user-decision-21-dec-2026).

### Authority for incomplete-upload retention period — 21-Dec-2026

The user selected **C**: Super Admin defines the permitted minimum and maximum retention bounds for incomplete uploads; Application Admin selects the Application's retention period within those bounds; Customers receive advance notice before expiry. Exact bounds, provider/data-class variation, notice lead time/channels and exception/hold authority remain authorized policy, security and data-retention owner decisions. Application Admin must not configure a period outside the Super Admin range. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#authority-for-incomplete-upload-retention-period--user-decision-21-dec-2026).

### Customer ownership and lifecycle control of stored assets and video-call data — 21-Dec-2026

The user clarified that Customer-provided/connected storage remains the Customer's asset domain: Customer-owned content stays in the Customer's storage and the Customer decides whether to retain, archive, delete or move it. EPER must not independently delete, relocate or dispose of Customer-owned content. This includes incomplete upload content already written into Customer-controlled storage; the earlier configurable expiry/cleanup decision is not authority to delete Customer storage content. EPER-managed temporary staging data, transfer metadata and technical logs must be separately identified and governed without altering Customer assets.

For video meetings, recordings and other meeting content remain under the Customer's chosen storage and retention controls. EPER must not assume authority to record, retain, move or delete meeting content. Recording consent/notice, destination, provider permissions and lifecycle behavior require explicit Customer choice and policy/legal/security review. This clarification limits the earlier incomplete-upload cleanup decision to EPER-managed temporary data only; it does not authorize deletion from Customer-controlled storage. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#customer-ownership-and-lifecycle-control-of-stored-assets-and-video-call-data--user-clarification-21-dec-2026).

### Video-call recording ownership and EPER recording tariff — 21-Dec-2026

The user decided that video-call recordings reside in Customer assets/storage and remain under Customer control. If the Customer wants EPER to provide/perform recording, the applicable tariff plan changes; recording must not be treated as included in the standard plan or activated without explicit Customer choice and a valid plan entitlement. The recording destination remains in the Customer asset domain unless the Customer explicitly approves otherwise. Consent/participant notice, provider capability, storage authorization, access controls, tariff definition, billing effective date, retention and deletion controls require product, legal, security and commercial owner specification. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#video-call-recording-ownership-and-eper-recording-tariff--user-decision-21-dec-2026).

### Video-call provider subscription responsibility — 21-Dec-2026

The user selected **A**: the Customer pays Google Meet, Zoom, Microsoft Teams or another selected video-call provider directly through the Customer's own provider account and remains responsible for its subscription, charges and provider relationship. EPER integrates with the Customer-authorized account and does not bundle or assume the third-party subscription charge. Any separate EPER tariff for EPER-provided recording capability remains distinct from the third-party provider subscription. Provider plan prerequisites, API limitations and authorization scopes require technical/commercial validation. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#video-call-provider-subscription-responsibility--user-decision-21-dec-2026).

### Video-meeting initiation authority — 21-Dec-2026

The user selected **A**: any Application user may initiate a video meeting when their assigned role permissions authorize the action. Meeting initiation follows the existing Application RBAC model and is not inherently restricted to Managers or Application Admins. Permission granularity for scheduling, starting, inviting participants, managing and ending meetings, default grants and corresponding audit events must be defined in the Application role/permission configuration and reviewed by the authorized Application Admin. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#video-meeting-initiation-authority--user-decision-21-dec-2026).

### Video-meeting role permissions — 21-Dec-2026

The user selected **C**: Application Admin configures which existing Application roles may schedule, initiate/start and manage video meetings. Permissions follow the Application role model and its established authority boundaries; no provider-wide meeting privilege is implied. The exact action-level permissions (schedule, start, invite, admit, mute/remove participants, end, settings and recording access), defaults, delegation and audit events remain detailed specification/review items. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#video-meeting-role-permissions--user-decision-21-dec-2026).

### External video-meeting invitations — 21-Dec-2026

The user selected **C**: Application Admin configures by existing Application role who may invite external participants, including whether participants outside the Application may join. External-invitation authority is explicit and separate from general meeting scheduling/starting permissions. Invitations and relevant participant-join events must be auditable. External-participant categories, domain restrictions, guest identity/verification, waiting-room/admission controls, invitation expiry, participant data handling and audit fields remain detailed specification and security/privacy review items. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#external-video-meeting-invitations--user-decision-21-dec-2026).

### Video-meeting recording authorization and policy — 21-Dec-2026

The user selected **C**: Application Admin defines the Application's permitted recording policy, but EPER may record only when the Customer has explicitly authorized EPER recording and the applicable EPER recording tariff entitlement is active. Both are mandatory, together with applicable meeting-level authorization and participant consent/notice requirements. Recordings remain in Customer assets/storage and under Customer control. Neither Application policy nor organizer action alone authorizes EPER recording or substitutes for active tariff entitlement. Authorization evidence, renewal/revocation, meeting-level controls, participant consent/notice, tariff activation/deactivation and audit events remain product, legal, security and commercial specification items. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#video-meeting-recording-authorization-and-policy--user-decision-21-dec-2026).

### Cancellation timing for EPER recording tariff — 21-Dec-2026

The user selected both cancellation choices: immediate cancellation or cancellation at the end of the current billing period. The consequences/terms of immediate cancellation depend on elapsed time since Customer account creation. Account-age thresholds and resulting terms (fees, refunds, credits, notice or restrictions) are unspecified and must not be invented; the precise account-age reference event also requires confirmation. Recording entitlement ends at the applicable effective timestamp. Existing recordings remain in Customer assets under Customer control; EPER must not delete or relocate them. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#cancellation-timing-for-eper-recording-tariff--user-decision-21-dec-2026).

### Immediate cancellation refund basis for EPER recording tariff — 21-Dec-2026

The user clarified that immediate-cancellation refunds must be based on the value of work EPER has already performed/delivered for the Customer. Account age may be relevant context but must not, by itself, impose an arbitrary penalty or determine the refund. Assess completed work against amounts paid and initiate the remaining eligible refund under the agreed policy. Valuation method, evidence categories, partially completed work, non-recoverable third-party costs, taxes, legal/contract requirements, approval authority and processing timeline require authorized product, finance, legal and commercial decisions. No percentage, fee, tenure bracket or automatic pro-rata formula is approved. Existing recordings remain in Customer assets and under Customer control. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#immediate-cancellation-refund-basis-for-eper-recording-tariff--user-clarification-21-dec-2026).

### Customer account-tenure bands for immediate cancellation assessment — 21-Dec-2026

For immediate-cancellation assessment, classify tenure from the original Customer account-creation timestamp into: **under 3 months** (before the 3-calendar-month anniversary); **3 months to under 12 months** (from the 3-month anniversary until before the 12-month anniversary); and **12 months or more** (from the 12-month anniversary onward). Use calendar-month anniversaries under the authoritative timestamp/time-zone policy, not fixed 30-day approximations. These bands are assessment context only: no automatic refund percentage, fee, forfeiture or penalty is approved. Refund assessment remains grounded in the value of work actually performed/delivered and amounts paid. Any distinct treatment by band and the evidence-based valuation method require authorized product, finance, legal and commercial approval before operational use. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#customer-account-tenure-bands-for-immediate-cancellation-assessment--user-direction-21-dec-2026).

### Customer-tenure refund percentages for immediate recording-tariff cancellation — 21-Dec-2026

The user specified immediate-cancellation refund milestones for the EPER recording tariff: **3 months = 75%; 6 months = 50%; 9 months = 25%.** The percentage calculation base is not yet confirmed (total tariff amount paid versus amount remaining after valuing work performed/delivered). Treatment before 3 months, after 9 months, exact boundary dates, partial billing periods, and whether these are fixed bands or interpolated values are unresolved. Do not infer rates or rules. The schedule must be reconciled with the earlier user direction that refund assessment recognizes the value of EPER work performed/delivered; interaction between the percentage schedule and work valuation needs explicit confirmation and authorized finance/legal/commercial review before implementation. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#customer-tenure-refund-percentages-for-immediate-recording-tariff-cancellation--user-direction-21-dec-2026).

### Immediate recording-tariff cancellation refund schedule — 21-Dec-2026

The user clarified and superseded the earlier milestone-only percentages with the following immediate-cancellation bands: **0–3 months: 25%; over 3–6 months: 50%; over 6–9 months: 75%; over 9–12 months: 0%.** Apply the band at the **nearest upper tenure limit** (3, 6, 9 or 12 months), never round down to the previous completed band. Tenure is measured from original Customer account creation; exact boundary instants and calendar-month/time-zone semantics require consistent specification.

The new schedule supersedes the earlier 3-month = 75%, 6-month = 50%, 9-month = 25% milestone-only entries. The percentage base is still unconfirmed (total eligible tariff amount paid versus an amount adjusted for work delivered). Reconcile the earlier work-value principle with this explicit schedule; do not invent a deduction or combine calculation methods without user confirmation. This schedule applies to immediate cancellation; end-of-billing-period cancellation remains separate. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#immediate-recording-tariff-cancellation-refund-schedule--user-clarification-21-dec-2026).

### Scope of immediate-cancellation refund schedule — 21-Dec-2026

The user clarified that the tenure-based immediate-cancellation refund schedule (0–3 months: 25%; over 3–6 months: 50%; over 6–9 months: 75%; over 9–12 months: 0%, applying the nearest upper tenure limit) applies **only to the EPER video-recording tariff/capability**. It does not apply to the base EPER subscription, other EPER modules/services or third-party video-meeting provider subscriptions paid directly by the Customer. Refund calculation must not use the total EPER account invoice or unrelated services. The amount base and the interaction with the separately stated value-of-work assessment within the video-recording tariff refund still require explicit specification; do not infer deductions or double-count work value. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#scope-of-immediate-cancellation-refund-schedule--user-clarification-21-dec-2026).


### Separate charges for video-recording-related work — 21-Dec-2026

The user clarified that the work activities identified during the immediate-cancellation discussion are **chargeable invariably** and must not be treated as complimentary or automatically absorbed into the Video Recording Tariff refund. The tenure-based refund schedule remains limited to the EPER Video Recording Tariff; applicable work-activity charges are a separate commercial item, and cancellation alone does not waive them.

Discussed activity categories: initial setup; provider integration and validation; Application recording-permission configuration; recording operations; storage integration and validation; technical support; and agreed recording-related deliverables. The service catalogue, prices/rates, charge trigger and recurrence, bundling rules, work evidence, invoice/tax treatment, and reconciliation of amounts already paid against any refund remain unresolved owner decisions. Avoid duplicate recovery of the same work value. No price list or billing implementation is approved by this note. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#separate-charges-for-video-recording-related-work--21-dec-2026).


### Refundability boundary between Video Recording Tariff and work-activity charges — 21-Dec-2026

The user clarified that, of the two recording-related financial components, **only the Video Recording Tariff is refundable**. Separately chargeable work-activity charges are **non-refundable**. The refund schedule applies only to the Video Recording Tariff and must not be applied to setup, integration, configuration, recording operations, storage integration, support or other agreed work charges.

Keep tariff and work-activity charges as distinct billing components. The tariff refund base and treatment of taxes, credits, partial billing periods and invoice reconciliation remain open owner decisions. No prices or billing implementation are approved by this clarification. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#refundability-boundary-between-the-two-recording-related-components--21-dec-2026).


### End-of-billing-period cancellation refund eligibility — 21-Dec-2026

The user clarified that cancellation effective at the end of the current billing period is also eligible for a refund of the Video Recording Tariff. Work-activity charges remain non-refundable. The immediate-cancellation tenure schedule must not be assumed to apply to end-of-billing-period cancellation: its amount/formula, refund base, effective date and unused-period treatment remain undecided. No refund amount or pro-rata rule is approved by this clarification. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#refund-eligibility-for-cancellation-at-the-end-of-the-billing-period--21-dec-2026).


### Same tenure-based refund schedule for both cancellation timings — 21-Dec-2026

The user confirmed that the immediate-cancellation tenure-based refund schedule also applies to cancellation effective at the end of the current billing period: **0–3 months: 25%; over 3–6 months: 50%; over 6–9 months: 75%; over 9–12 months: 0%**, using the nearest upper tenure limit measured from original Customer account creation. Only the Video Recording Tariff is refundable; work-activity charges remain non-refundable. The monetary calculation base and detailed billing/tax/credit treatment remain open and must not be inferred. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#same-refund-schedule-for-end-of-billing-period-cancellation--21-dec-2026).


### Refund after 12 months of Customer account tenure — 21-Dec-2026

The user confirmed **0% Video Recording Tariff refund at 12 months of Customer account tenure or more**, for both immediate and end-of-billing-period cancellation. Work-activity charges remain non-refundable. This confirms the post-12-month band and does not alter the other recorded bands. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#refund-after-12-months-of-customer-account-tenure--21-dec-2026).


### Tenure reference date for Video Recording Tariff refunds — 21-Dec-2026

The user confirmed that refund-schedule tenure is measured from the **original Customer account creation date**, not the Video Recording Tariff activation date. This applies to both cancellation timings. Calendar-month anniversary and authoritative timestamp/timezone semantics must be specified consistently. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#tenure-reference-date-for-video-recording-tariff-refunds--21-dec-2026).


### End-of-cycle refund tenure ignores tariff activation/deactivation dates — 21-Dec-2026

The user clarified that Video Recording Tariff activation/deactivation timing does not affect tenure-band selection for an end-of-billing-cycle cancellation. Use the original Customer account creation date, regardless of tariff activation, deactivation or reactivation; do not calculate tenure from tariff-active days or reset the account-tenure clock after inactivity. Refund remains limited to eligible Video Recording Tariff amounts actually paid. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#tenure-treatment-despite-video-recording-tariff-activationdeactivation--21-dec-2026).


### New Video Recording Tariff purchase carries its own refund eligibility — 21-Dec-2026

The user confirmed that a new Video Recording Tariff purchase after a prior cancellation/refund carries its **own refund eligibility schedule** as part of the tariff. A prior purchase/refund does not consume the new purchase's eligibility. Each purchase/term and its eligible tariff payments/refund history must be separately identifiable; the tenure band still references the original Customer account creation date, not tariff activation/deactivation. Work-activity charges remain non-refundable. Define overlapping terms, partial periods, credits and duplicate-payment prevention in the tariff/billing contract. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#refund-eligibility-for-a-newly-purchased-video-recording-tariff--21-dec-2026).


### Automatic renewal of Video Recording Tariff — 21-Dec-2026

The user clarified that the **Video Recording Tariff automatically renews at the end of each billing cycle**, unlike the Customer's account tariff. Treat the Video Recording Tariff renewal behavior independently; do not infer or change account-tariff renewal behavior. Cancellation may still be immediate or effective at the end of the current billing cycle. The cancellation cut-off, prevention of the next renewal, payment failure/retry, notice and audit details remain to be specified. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#automatic-renewal-of-the-video-recording-tariff--21-dec-2026).


### Renewal notice and collection with account tariff; activation only on Customer request — 21-Dec-2026

The user clarified that EPER must notify the Customer before each automatic Video Recording Tariff renewal, including the applicable amount and billing date. The charge is collected together with the Customer's account-tariff payment, but remains a distinct tariff line/item for entitlement, refund, accounting and reporting; this does not merge the recording tariff with the account tariff or change the recording-only refund scope.

The Video Recording Tariff is activated and charged only when the Customer requests the conferencing and recording capability; it is not a default account charge. After activation, it renews automatically each billing cycle unless cancelled under the agreed policy. Define the exact capability bundle, opt-in evidence, notice lead time/channel, payment failure/retry and cancellation cut-off. Do not activate or charge without explicit Customer request. Third-party meeting-provider subscriptions remain Customer-paid and separate. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#renewal-notice-conditional-activation-and-collection-with-the-account-tariff--21-dec-2026).


### Capability cancellation stops recording tariff renewal; account tariff remains active — 21-Dec-2026

The user confirmed that cancellation of conferencing and recording must prevent the next automatic Video Recording Tariff renewal while leaving the Customer's main account tariff active and unchanged. The cancellation scope is the conferencing/recording capability and its distinct tariff only. Effective timing follows the selected immediate or end-of-current-billing-cycle option and the agreed tariff refund rules. Other account services remain unaffected. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#cancellation-stops-video-recording-tariff-renewal-without-affecting-account-tariff--21-dec-2026).


### Paid reactivation of conferencing and recording — 21-Dec-2026

The user clarified that following cancellation, conferencing and recording may be activated again only when the Customer pays the applicable Video Recording Tariff. Reactivation is not free or automatic and does not require creation of a new Customer account. Each reactivation is a new paid tariff purchase/term with its own refund eligibility schedule, while tenure-band selection continues to use the original Customer account creation date. Define tariff amount, billing-cycle alignment, activation effective time and payment confirmation in the tariff/billing contract. Work-activity charges remain separately chargeable and non-refundable. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#paid-reactivation-of-conferencing-and-recording--21-dec-2026).


### Conferencing and recording are one combined paid capability — 21-Dec-2026

The user confirmed that conferencing and recording form **one combined paid capability** under the Video Recording Tariff. They cannot be separately purchased, activated, renewed, cancelled or reactivated. Customer request and payment activate the combined capability; cancellation applies to the combined capability and its tariff only, leaving the main account tariff unaffected. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#conferencing-and-recording-are-one-combined-paid-capability--21-dec-2026).


### Conferencing-provider change gated by required Customer assets — 21-Dec-2026

The user clarified that the Customer may change the single selected conferencing provider only after providing the required assets for the replacement provider. EPER must validate the provider-specific assets and access/authorization before switching; a provider name alone is insufficient. Define the exact asset checklist, secure provision/authorization method, validation criteria, transition timing, impact on existing meetings/recordings and audit evidence. Customer-owned recordings/assets must not be moved or deleted during provider switching without explicit Customer authorization. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#conferencing-provider-change-requires-customer-provided-assets-and-authorization--21-dec-2026).


### Provider replacement sequence — stop old provider before validating/activating replacement — 21-Dec-2026

**Owner decision: Option B selected.** The currently selected conferencing provider is stopped first. EPER activates the replacement provider only after the Customer has supplied the required provider-specific assets and access/authorization and EPER has successfully validated them. The old provider need not remain active during replacement validation; therefore, a service interruption between stopping the old provider and activating the replacement is an accepted consequence of this selected sequence. Do not infer a continuity guarantee or automatic rollback. Define failure states and recovery if replacement validation fails, notifications, in-flight meeting treatment, transition audit events and exact activation semantics. Customer-owned recordings/assets remain under Customer control and must not be moved or deleted without explicit Customer authorization. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#provider-replacement-sequence--old-provider-stops-before-new-provider-validation--21-dec-2026).


### Customer responsibility for replacement-provider validation failures — 21-Dec-2026

**Owner decision:** Troubleshooting a failed replacement-provider validation is the Customer's responsibility. EPER displays the validation failure and relevant technical error details and notifies the Customer. EPER does not automatically reactivate the old provider, select an alternative provider or make further provider changes without Customer instruction. The replacement remains unavailable until the Customer resolves the issue and requests another validation attempt. Error taxonomy, safe diagnostic disclosure, notification channel and retry workflow remain specification items. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#customer-responsibility-for-replacement-provider-validation-failures--21-dec-2026).


### Scheduled meetings during conferencing-provider replacement — 21-Dec-2026

**Owner decision: Option B selected.** Retain existing scheduled meeting records when the old provider is stopped. Do not automatically cancel or delete them. Mark meetings that depend on the old provider as unavailable until the Customer updates them for the replacement provider. EPER must not silently rewrite meeting links or migrate provider-specific configuration; the Customer is responsible for updating affected meetings. Specify the unavailable state, notification, update workflow, handling of invitations already sent and audit events. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#scheduled-meetings-during-conferencing-provider-replacement--21-dec-2026).


### Invitations already sent during conferencing-provider replacement — 21-Dec-2026

**Owner decision: Option A selected.** Invitations already sent with the old provider's meeting link remain unchanged. EPER does not automatically amend, recall or resend them. The Customer is responsible for communicating updated meeting details and issuing replacement invitations where needed. Existing meeting records remain retained and marked unavailable until the Customer updates them for the replacement provider. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#invitations-already-sent-during-conferencing-provider-replacement--21-dec-2026).


### Historical meeting records after conferencing-provider replacement — 21-Dec-2026

**Owner decision: Option A selected.** Retain historical meeting records associated with the old conferencing provider after a provider switch. Provider replacement must not delete those records. This does not transfer control of Customer-owned recordings or other meeting assets to EPER; those remain under Customer control and must not be moved or deleted without explicit Customer authorization. Define retention duration, access permissions, export and audit requirements. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#historical-meeting-records-after-conferencing-provider-replacement--21-dec-2026).


### Access to recording links — dual EPER and Customer-storage authorization — 21-Dec-2026

**Owner decision: Option C selected.** Access to a recording link is subject to both EPER Application authorization and Customer storage authorization. The Application Admin controls which Application roles/users may access recordings through EPER; the Customer's storage permissions provide the final access check at the recording location. Both checks must allow access. EPER authorization must not bypass Customer storage permissions, and possession of a link alone must not grant access through EPER. Recordings remain in Customer-controlled storage; EPER retains the meeting record and link/reference rather than duplicating or moving the recording. Specify permission synchronization and revocation, link security/expiry, access auditing and permission-change handling. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#access-to-recording-links--dual-eper-and-customer-storage-authorization--21-dec-2026).


### Immediate denial when EPER recording permission is revoked — 21-Dec-2026

**Owner decision: Option A selected.** When the Application Admin removes or revokes a user's recording-access permission, EPER immediately blocks that user's access, even if Customer storage permissions would otherwise permit it. Both EPER authorization and Customer storage authorization must remain valid; a denial by either control prevents access. Specify enforcement, cache/session invalidation, revocation propagation and audit evidence. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#immediate-denial-when-eper-recording-permission-is-revoked--21-dec-2026).


### Sharing recording links — recipient must pass both authorization checks — 21-Dec-2026

**Owner decision: Option B selected.** A user with recording access may copy and share its link. The link itself does not grant access. Each recipient must independently pass both EPER Application authorization and Customer storage authorization. Both controls must allow access; a denial or revocation by either blocks access. Forwarding a link must not bypass authentication or authorization. Specify recipient identity handling, link format/expiry, external-user eligibility, sharing audit events and abuse protections. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#sharing-recording-links--recipient-must-pass-both-authorization-checks--21-dec-2026).


### Customer-authorized external recording recipients — 21-Dec-2026

**Owner decision: Option B selected.** A Customer may explicitly authorize an external person who is not a registered EPER Application user to access a recording. Sharing a link alone does not grant access. The external recipient must complete secure identity verification, have explicit Customer authorization for the relevant recording or permitted scope, and pass the Customer storage permission check. EPER must enforce and audit the external-recipient authorization; forwarded links must not bypass these controls. This is an exception to the ordinary registered-Application-user access path, not an exception to dual authorization. Specify the Customer role permitted to authorize, scope/expiry, identity-verification method, revocation, audit events and storage-provider constraints. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#customer-authorized-external-recording-recipients--21-dec-2026).


### Automatic expiry of external recording access — 21-Dec-2026

**Owner decision: Option A selected.** External-recipient authorization must have a Customer-specified expiry duration and must expire automatically; it cannot be open-ended. The Customer may revoke access earlier. Both expiry and revocation terminate access. Specify permitted duration bounds, reauthorization, expiry-time semantics, notifications and audit events. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#automatic-expiry-of-external-recording-access--21-dec-2026).


### No advance reminder to external recipient before recording-access expiry — 21-Dec-2026

**Owner decision: Option B selected.** EPER does not send an advance reminder to the external recipient before recording access expires. Access ends automatically at the Customer-defined expiry time. This decision concerns reminders to the external recipient only; it does not decide whether the Customer receives notifications or whether the expiry event is audited. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#no-advance-reminder-to-external-recipient-before-recording-access-expiry--21-dec-2026).


### External recording authorization limited to one recording — 21-Dec-2026

**Owner decision: Option A selected.** Each external-recipient authorization is scoped to one specific recording only. It does not extend to other recordings from the same meeting, other meetings or future recordings. Each additional recording requires a separate authorization. Secure identity verification, Customer storage authorization, Customer-defined automatic expiry and revocation requirements continue to apply. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#external-recording-authorization-limited-to-one-recording--21-dec-2026).


### External recipient may download an authorized recording — 21-Dec-2026

**Owner decision: Option A selected.** An external recipient explicitly authorized for one specific recording may download that recording while the authorization remains valid. Download permission does not extend to other recordings or bypass identity verification, EPER authorization, Customer storage permissions, Customer-defined expiry or early revocation. Specify the download delivery mechanism, protection of downloaded copies, watermarking or other controls, and whether Customer policy may disable downloads. Expiry or revocation blocks future EPER-mediated access but cannot by itself guarantee deletion or retrieval of a copy already downloaded by the recipient. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#external-recipient-may-download-an-authorized-recording--21-dec-2026).


### Download is included whenever external recording access is granted — 21-Dec-2026

**Owner decision: Option B selected.** Granting an external recipient access to a specific recording includes permission to download it. The Customer cannot separately disable download while permitting that external access. Identity verification, EPER authorization, Customer storage permission, Customer-defined expiry and early revocation remain mandatory. This decision applies to external-recipient access only and does not define download rights for other user categories. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#download-is-included-whenever-external-recording-access-is-granted--21-dec-2026).


### No separate download-event tracking for external recording downloads — 21-Dec-2026

**Owner decision:** Separate per-download event tracking is not required. EPER need not create a distinct event for each external recipient download containing recipient, recording, date and time. The external access authorization record and its lifecycle controls remain. This decision does not waive general security, storage-provider or legally required audit logging that applies independently. See [user design-input consolidation](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md#no-separate-download-event-tracking-for-external-recording-downloads--21-dec-2026).
