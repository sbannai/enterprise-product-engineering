# F-001 — UX/UI Design Specification

**Design status:** Initial responsive design source added; design-owner review pending.  
**Evidence boundary:** Conceptual UX for the specified execution-routing capability. This is not a claim that these screens exist in the deployed application.

## Users and access
- **Platform Admin / Architecture Owner:** inspect capability-family registry, operation routes, versions and governance status.
- **Application Admin:** inspect only the routes and operations available to assigned tenant/application scope; no platform-wide mutation.
- **Support / Auditor:** read-only, permission-scoped trace inspection with redaction.

## Primary journey
1. Open the Execution Routing workspace.
2. Review six capability families and the controlled-registry status.
3. Select an operation to inspect its schema/version and owning capability.
4. Inspect route validation, policy decision, dispatch and persistence/outbox outcome.
5. Open a correlated execution trace; review sanitized request/result and audit reference.
6. For an unavailable or denied operation, inspect the stable reason and next authorized action.

## Screen inventory
| Screen | Purpose | Primary actions |
|---|---|---|
| Routing overview | Show six families, registry state and route health | Filter, open family |
| Capability detail | Show owned operations and contract versions | Inspect operation |
| Operation detail | Show schema, policy requirements and destination | View contract, simulate safely |
| Execution trace | Show validation → authorization → dispatch → persistence → response | Inspect sanitized trace |

## Interaction and exception states
- Loading: skeleton rows and explicit loading label.
- Empty: explain that no routes match the selected scope; offer clear filters.
- Registry unavailable: show stale/unavailable state; do not imply route approval.
- Unauthorized: deny detail access and avoid leaking route or tenant metadata.
- Invalid contract: show stable error code and field-level validation without secrets.
- Policy denied: show denied outcome and policy reference to authorized users only.
- Dispatch failure: distinguish retryable from terminal failure; expose correlation ID.
- Partial persistence/outbox failure: show recovery-required state; never display success prematurely.
- Read-only roles: hide mutation affordances and enforce server-side authorization regardless of UI.

## Responsive behavior
- **Desktop (1440):** persistent family navigation, overview cards, operation table and trace detail pane.
- **Tablet (900):** collapsible family navigation; cards become two columns; trace details stack below selection.
- **Mobile (390):** single-column cards, compact family selector, operation rows become stacked summaries; trace steps are vertical and actions remain reachable.

## Accessibility and visual review requirements
Use semantic headings, labelled controls, visible keyboard focus, non-color status text, adequate contrast, 44px minimum touch targets where practical, and accessible names for icon-only controls. Validate keyboard order, screen-reader announcements, zoom/reflow and contrast before sign-off.

## Source assets
Editable SVG sources are in `wireframes/` for desktop, tablet and mobile. These are vector source assets, not a native Figma project. PNG/PDF exports and design-owner approval remain outstanding.


## Failure and recovery interaction design — 18-Dec-2026

The failure catalogue and proposed acceptance scenarios are maintained in `FAILURE-RECOVERY.md`. The UI must distinguish these outcomes rather than using one generic error banner:

- **Rejected:** request did not dispatch or the requested transition was not accepted.
- **Denied:** policy/entitlement prevented dispatch; show only safe reason categories.
- **Retryable failure:** transient failure is known and retry is safe under the operation's idempotency contract.
- **Outcome unknown:** dispatch or commit may have occurred; disable duplicate submission and offer status reconciliation where supported.
- **Pending delivery:** durable work is queued, but provider delivery/completion is not yet confirmed.
- **Recovery required:** automated recovery stopped or evidence is incomplete; show an authorized support reference.
- **Terminal failure:** no further automatic retry; expose only authorized remediation actions.

For each state, show a stable error category, correlation/request reference where safe, last confirmed stage, and a clear next action. Do not expose stack traces, credentials, raw policy rules, SQL errors or unredacted payloads. Retry buttons must be hidden/disabled unless the server contract confirms the operation is safe to retry; UI controls never replace server-side authorization.

Responsive behavior: on mobile, render the stage history as a vertical timeline; keep the state label and next safe action visible without horizontal scrolling. On tablet and desktop, show the stage timeline beside the redacted request summary. Screen-reader announcements must distinguish denied, pending, unknown and completed states.


## RBAC and permission-management interaction design — 18-Dec-2026

The approved target UX must keep authentication, tenant/application assignment, application role grants, operation authorization, module entitlement and resource-level scope visibly distinct. See `RBAC-PERMISSION-MATRIX.md`.

- Keep the active tenant/application scope visible on routing, role and trace screens.
- Show effective operation access as permitted, denied, entitlement missing, assignment missing, configuration unavailable or unknown.
- Role management presents scope, role status, version, explicit permission groups, delegable flag and assignment history.
- Permission changes require a before/after review and confirmation; stale versions show a conflict instead of overwriting.
- Support and auditor screens are read-only by default, with different field-redaction and export permissions.
- Hiding a button is not authorization: all actions must be enforced server-side.
- A role grant does not imply the independent `capability.execute` module entitlement.
- Do not display a global Platform Admin role or cross-tenant controls until the platform identity and governance boundary are approved.

Responsive design: desktop uses a role list and permission detail panel; tablet stacks role and permission sections; mobile uses single-column role cards with collapsible permission groups. Keep scope, status and save/conflict feedback accessible at every breakpoint.


## API contract and error-state UX — 18-Dec-2026

- Registry search must expose the actual supported filters, bounded limit/offset pagination, total count and deterministic chapter/sequence ordering.
- Registry detail displays canonical requirement/BRD/SRS/pattern/capability/service and data/API/event contract identifiers.
- Execution screens must distinguish disabled route, authentication failure, unknown requirement, invalid payload, entitlement denial, configuration/service unavailable and capability execution failure.
- Display a safe request ID for support correlation; never expose bearer tokens, internal exception messages or sensitive payloads.
- Do not show execution history, health, cancellation, retries or idempotency controls as available until their APIs/contracts are implemented and evidenced.
- The current execution result is opaque at the HTTP route; detailed result rendering remains dependent on approved per-capability response schemas.


## Data contracts and entity relationship UX — 18-Dec-2026

- Data views must show trusted tenant/application scope and avoid implying application-level isolation where the underlying capability entity is tenant-only.
- Requirement detail screens should link the canonical requirement ID to its data/API/event contract identifiers and mapped persistence owner.
- Execution trace views must distinguish capability audit evidence, cross-cutting audit events, immutable outbox event facts and mutable delivery status.
- Record and role edits must expose version/conflict states; workflow and approval histories are read-only evidence ledgers.
- Report screens must show source requirement lineage and publication identity; do not invent report definitions or refresh status until corresponding contracts exist.
- Use field-level redaction and scoped query results for all entity lists, detail screens, exports and relationship visualizations.
- The ER diagram is an architecture aid; only solid FK relationships are enforced database references. Dashed links are logical references.


## Event integration UX — 18-Dec-2026

- Event monitoring views must distinguish durable queued, claimed/processing, delivered, retry-pending and dead-letter states; never label a committed outbox insert as consumer delivery.
- Show event ID, event type/version, tenant/application scope, aggregate reference, occurred time, correlation ID, attempt count and safe error code/message where authorized.
- Dead-letter inspection and replay controls must be tenant/application scoped, permission-gated and audited. Replay must preserve original event identity or use a separately governed replay identity; this policy remains an approval decision.
- Show lease ownership/fencing status to operators; prevent stale workers from acknowledging a newer claim.
- Consumer diagnostics must show deduplication outcome and processing receipt without exposing sensitive payload fields.
- Distinguish audit evidence from integration events and immutable event facts from mutable delivery projections.
- No live event monitor, broker, consumer activation or replay control is claimed by these conceptual UX requirements.


## Security and privacy UX requirements — 18-Dec-2026

- Hide or mask secrets, session identifiers, authorization headers, sensitive personal data and restricted business fields in screens, exports, logs and diagnostic panels.
- Show the active tenant and application scope in administrative context; scope changes require explicit authorization and must be auditable.
- Denied access must not reveal whether another tenant's resource exists. Present safe error messages and a correlation/request reference.
- Session screens should expose safe metadata (issuer label, created/last-seen/expiry, active/revoked) but never raw session tokens or PKCE material.
- Approval and privileged-action screens must show policy outcome, approver identity/reference, scope and expiry only when host policy supplies them; do not invent thresholds or dual-control rules.
- Event and audit inspectors must enforce field-level redaction and separate immutable evidence from mutable delivery status.
- Exports must repeat server-side authorization and redaction; hiding a field in the browser is not a security boundary.
- Provide clear session-expired, re-authentication-required, assignment-revoked, entitlement-denied and policy-unavailable states without leaking sensitive internals.


## Error and recovery UX requirements — 18-Dec-2026

- Present stable error code, safe explanation and request/correlation reference; never display stack traces, credentials or raw provider responses.
- Separate validation errors, access denial, not-found, concurrency conflict, dependency unavailable and unexpected failure states.
- For optimistic concurrency, preserve user input and offer refresh/reconcile rather than silently overwriting newer data.
- Exception workspace should show state, owner, age, retry count, last safe error, version and next permitted action.
- Outbox monitoring must distinguish pending, processing, delivered and dead-letter states and show attempts, next retry time, lease/claim generation and safe failure reason.
- Dead-letter replay requires authorized role, explicit reason and idempotency key; show prior attempt history and audit reference.
- Clearly distinguish cancellation/interruption and ambiguous provider outcome from confirmed failure or confirmed success.
- Never offer a generic retry control for non-idempotent actions unless the operation's retry/reconciliation contract explicitly permits it.
- Display circuit-breaker status only after a real dependency-specific breaker is implemented; do not simulate an operational state in the UI.


## Testing evidence UX requirements — 18-Dec-2026

- Each requirement must expose its test case IDs, level, preconditions, expected result, negative assertions and evidence reference.
- Show separate statuses for authored, executed, passed/failed/skipped, reviewed and accepted.
- Show commit SHA, environment identity, test command, run timestamp and artifact links with every result.
- A skipped or blocked test must never be rendered as passed.
- Display live DB role/database identity and migration-ledger evidence without exposing credentials.
- Defect views must preserve severity, owner, reproducibility, affected requirement, candidate SHA and retest evidence.
- Acceptance controls must be permission-gated and record reviewer, date and decision; Business UAT authorization remains a separate gate.
- Evidence dashboards must distinguish source/test inventory completeness from execution coverage and UI/UX review completion.


## Operations and monitoring UX requirements — 18-Dec-2026

- Provide separate views for API liveness/build identity, subsystem readiness and dependency diagnostics; do not conflate them.
- Show deployed commit SHA, environment, service, probe timestamp and explicit readiness blockers.
- Operations overview should surface API availability/latency/errors, worker heartbeat and last successful pass, outbox backlog age, retries/dead letters, database pressure and audit verification state.
- Workflow delivery console must distinguish pending, processing, delivered and dead-letter; show attempts, last safe error, updated time, scope and replay audit reference.
- Tenant/application filters must be enforced server-side and remain visible in the UI; no cross-scope data may leak through search, pagination or exports.
- Separate read-only monitoring from privileged replay/configuration actions. Show permission denial without revealing protected queue details.
- Correlation drill-down must connect request, audit event and worker activity without exposing secrets or raw sensitive payloads.
- Alerts should display severity, affected subsystem, start time, runbook link, owner and acknowledgement state once the alerting service exists.
- Responsive operations views must support desktop, tablet and mobile; tables need accessible labels, keyboard navigation, empty/loading/error states and safe confirmation for privileged actions.
- Proposed metrics, dashboards and alert states must not be presented as live until their telemetry backend is implemented and verified.


## Deployment and release UX requirements — 18-Dec-2026

- Provide an environment promotion view showing local, CI, release candidate, controlled technical UAT, Business UAT and production as distinct stages.
- Display source commit, workflow/run ID, artifact ID, SHA-256 digest, build ID, migration baseline and configuration manifest revision at every stage.
- Block promotion if artifact identity changes or required evidence/approval is missing.
- Show configuration readiness by variable name, owner, validation state and dependency; never reveal secret values.
- Separate feature-flag visibility from authorization and clearly show safe default/off states and dependency blockers.
- Display migration plan, target database identity, backup/recovery point, applied ledger, compatibility decision and operator/approver references before execution.
- Keep deployment execution, database migration and rollback as separate privileged operations with explicit confirmation and audit evidence.
- Present technical preflight separately from Business UAT acceptance and production release approval.
- Provide release-gate states: PASS, BLOCKED, NOT VERIFIED, NOT EXECUTED and NOT APPLICABLE, each with evidence reference and accountable owner.
- Provide rollback decision and execution views with last-known-good artifact, schema compatibility, restore plan, decision owner, timestamps and verification evidence.
- Responsive desktop/tablet/mobile layouts must include loading, missing-evidence, blocked, failure, rollback and completed states; never display a false green release state.


## Backup, restore and continuity UX requirements — 18-Dec-2026

- Provide a recovery readiness dashboard with backup freshness, checksum/archive verification, last successful restore drill and policy compliance.
- Display approved RPO/RTO targets beside measured recovery point/time; show PENDING until business owners approve objectives.
- Provide a backup inventory with environment, source database identity, backup ID, timestamp, size, checksum, encryption/key-version reference and retention/legal-hold state; never show secrets or backup contents.
- Provide a controlled restore wizard with isolated target selection, source verification, recovery-point confirmation, dependency checklist, operator/reviewer approvals and explicit no-cutover default.
- Display post-restore checks for schema/migration ledgers, RLS/grants, audit-chain continuity, payment/receipt integrity, workflow/outbox state, application-data intents and external asset reconciliation.
- Surface uncertain provider/payment outcomes as reconciliation-required, not as successful or failed by assumption.
- Separate restore completion from traffic cutover and business return-to-service approval.
- Provide incident timeline, severity, owners, escalation, communications and evidence references.
- Show blocked states for missing backup, invalid checksum, unavailable encryption key, unverified RPO/RTO, failed tenant isolation or incomplete business acceptance.
- Responsive desktop/tablet/mobile variants must include loading, no-backup, stale-backup, restore-in-progress, restore-failed, validation-failed, recovery-approved and cutover-blocked states.


## Data governance lifecycle UX requirements — 18-Dec-2026

- Add data inventory with owner, service, tenant/application scope, classification, purpose, storage locations, consumers and policy version.
- Add policy administration with effective dates, triggers, approval references, review dates and explicit warning when policy is missing or ambiguous.
- Show legal holds as blocking overlays with scope, issuing authority, review date and release authorization.
- Provide subject-request case management: identity verification, discovery scope, legal review, decision, execution, downstream propagation and closure evidence.
- Provide archive workflow with checksum, retrieval test, authorization and restore/rehydration status.
- Provide secure-deletion workflow with scoped preview, dependency checks, policy/hold recheck, actor authorization, idempotency key, audit reference and post-operation verification.
- Display separate lifecycle states for asset metadata, stored bytes, upload reservations, provider payloads, payment records, audit evidence and backups; do not imply one generic delete action.
- Show key IDs and envelope versions only; never render key material, raw secrets, payload plaintext or sensitive exports in operational dashboards.
- Include exception states: unowned dataset, unclassified data, policy conflict, legal hold, retention unresolved, key unavailable, archive verification failed, deletion blocked, partial downstream completion and audit failure.
- Provide responsive desktop/tablet/mobile variants with loading, empty, review, approval, blocked, in-progress, failed and completed states.


## API and integration UX requirements — 18-Dec-2026

- Add API catalogue views by service, endpoint, method, version, auth mode, tenant/application scope, permission, owner and maturity.
- Show contract status separately: specified, implemented, contract-tested, CI-verified, externally integrated and production-authorized.
- Provide request/response schema exploration with redacted examples, status codes, stable error catalogue and pagination/size constraints.
- Display identity context and required permissions without exposing credentials or raw tokens.
- Show operation lifecycle from accepted through queued, leased, dispatched, reconciled and terminal; distinguish timeout/unknown from definitive failure.
- Provide event catalogue with schema version, producer, consumer, delivery semantics, deduplication and dead-letter status.
- Provide provider integration status that clearly distinguishes synthetic adapter, test adapter, configured real adapter and approved live activation.
- Show correlation, causation, request, operation and event references in a unified trace view.
- Include conflict, unauthorized, tenant mismatch, rate-limited, dependency unavailable, timeout, retrying, dead-lettered and reconciliation-required states.
- Support responsive desktop/tablet/mobile variants for API catalogue, operation detail, event detail, integration configuration and audit trace; include empty/loading/error/permission-denied states.


## NFR-driven UX and accessibility requirements — 18-Dec-2026

- Proposed WCAG 2.2 AA as the target, pending product/design authority approval and independent assessment.
- Include keyboard-only operation, visible focus, semantic structure, accessible names, error associations, screen-reader announcements and non-color status cues.
- Include zoom/reflow, responsive desktop/tablet/mobile, touch-target and reduced-motion requirements.
- Ensure charts, diagrams, status dashboards and data tables have accessible text equivalents.
- Design explicit loading, empty, stale, error, retrying, offline/dependency-unavailable and permission-denied states.
- Include timeout/session-expiry warnings and accessible recovery paths for interrupted work.
- Track accessibility defects separately from visual design completeness; automated scans alone cannot establish conformance.
- No accessibility audit or responsive usability test was performed in this documentation increment.


## UX implications of decision governance — 18-Dec-2026

- ADRs affecting user journeys must identify role, tenant/application context, responsive screen impact, accessibility impact, error/exception states and evidence owner.
- UX decisions that affect permissions, approval flows, data visibility, session behavior, retention or external integrations require corresponding API/data/security decision references.
- Proposed WCAG 2.2 AA remains a target pending explicit approval; do not describe the product as conformant before assessment.
- UI/UX design packages remain independently tracked; a signed ADR does not replace editable design sources, responsive variants, interaction/exception states, exports or design review.


## Requirement-to-UX traceability controls — 18-Dec-2026

- The 228-row matrix includes separate role-journey, screen-locator and responsive-design evidence fields.
- Bind each requirement to approved role-based journeys and stable screen IDs only after product/UX review.
- Link desktop, tablet and mobile variants, interaction states, validation/exception states and accessibility evidence.
- Do not infer a requirement-level UI mapping from generic F-001 wireframes or from shared capability patterns.
- Maintain UI/UX package completion separately from technical test and business acceptance status.


## Data-backed UX traceability — 18-Dec-2026

- UI data views and actions must identify their source entity, tenant/application visibility boundary and authorized actor context.
- Customer-shared assets require explicit application links; application-restricted assets must remain scoped to their owner application.
- Workflow screens must distinguish immutable transition/event history from mutable delivery status.
- Payment screens must respect immutable receipt identity/document behavior and display payment status from authoritative transaction state.
- Audit and identity event views must preserve append-only semantics and avoid exposing sensitive payloads or provider secrets.
- These are design constraints derived from schema source; they do not certify route authorization or live database enforcement. Map each requirement to reviewed screens and exact schema/permission evidence before approval.


## Database authorization and visibility UX constraints — 18-Dec-2026

- Each role-specific screen/action must map to an application permission and the runtime database service boundary; a visible UI control is not authorization.
- Tenant and application context must come from authenticated server-side identity and authorized assignment, not user-editable request fields.
- Distinguish customer-visible ticket replies from internal-only notes.
- Separate privileged platform administration, provider catalogue, worker operations, customer/application workflows and support operations.
- Hide or disable actions when permissions are absent, but also enforce authorization server-side and database-side; record denied outcomes where required.
- Do not expose database role names, secrets, raw provider payloads, session hashes or privileged connection details in end-user screens.
- These are design constraints, not proof of route authorization or live database enforcement.


## Migration and schema-change UX constraints — 18-Dec-2026

- Administrative migration status views must distinguish source baseline, applied ledger, live schema drift and target environment.
- Show migration family, version, checksum, applied timestamp, runner, lock state, operator and execution result as separate evidence fields.
- Display duplicate or missing version identifiers and checksum mismatches as blocking exceptions, not warnings that can be silently dismissed.
- Separate reversible, forward-only/compensating and irreversible changes; require named approvals and recovery evidence for destructive operations.
- Never expose database connection strings, credentials or raw secret values in the interface.
- These are UX requirements, not evidence that a migration dashboard or live drift detector currently exists.


## Backup, restore and disaster-recovery UX constraints — 18-Dec-2026

- Show backup freshness, backup type, source commit, destination failure domain, encryption/key status and retention expiry separately.
- Show WAL/PITR availability and replication lag only when supported by observed provider evidence.
- Separate configured, observed, restore-tested, failover-tested and certified states.
- Display approved RPO/RTO beside measured recovery results; never infer recovery readiness from a configured schedule or green CI job.
- Restore and failover actions must require target identity confirmation, explicit authorization, named operator and independent reviewer where required.
- Preserve drill evidence links, timestamps, validation results, exceptions and remediation owners; never expose secrets or connection strings.
- These are UX requirements; no live recovery dashboard or operational control panel is claimed to exist.


## Audit evidence and governance UX — 18-Dec-2026

Add a dedicated audit governance workspace to the F-001 design package. Required role journeys: scoped auditor read-only review; security operator integrity incident response; data-governance owner retention/legal-hold review; and authorized administrator export approval. Screens must include:

- **Audit search:** tenant/application scope, time range, actor, action, outcome, resource, correlation and requirement filters; explicit empty/loading/error/denied states.
- **Event detail:** immutable event identity, trusted actor context, authorization/approval references, before/after hashes, predecessor/event hashes, schema version and redacted payload.
- **Integrity monitor:** last verified range/time, event count, chain head, independent checkpoint reference, verifier status, lag and incident reference. Never display “verified” without a real verifier result.
- **Export review:** purpose, requester, scope, field-redaction preview, approval status, manifest/checksum, encryption and expiry; download access is audited.
- **Retention and legal hold:** policy class, jurisdiction, effective date, retention clock, hold scope/status/review date, expiry eligibility and purge approval. No destructive control is available without server-side authorization and policy evaluation.
- **Recovery review:** source backup/archive identity, restore boundary, expected/actual event counts, chain continuity, checkpoint match and reviewer disposition.

Responsive requirements: desktop uses filter rail plus event table/detail; tablet stacks filters and results; mobile uses filter drawer and vertical event/verification timeline. Provide keyboard navigation, screen-reader status announcements, non-color integrity labels and visible scope at every breakpoint. All designs remain conceptual until complete editable screen sources, desktop/tablet/mobile variants, exception states, SVG/PDF/high-resolution PNG exports and design-owner review are committed. No live dashboard, export or retention control is claimed.


## Observability and incident-response UX — 18-Dec-2026

Add a role-based operations and incident workspace to the F-001 design package:

- **Service health:** separate API build/liveness from dependency-specific readiness, show environment/build SHA, probe time and safe blocker codes.
- **Worker operations:** heartbeat, last successful pass, contexts visited, claimed/delivered/retried/dead-lettered, lease loss, interruption and last safe error.
- **Outbox health:** pending depth/age, processing lease age, retry trend, dead-letter age/depth and audited replay history. Requeue must never be presented as delivery confirmation.
- **Database health:** pool pressure, active/idle sessions, lock waits, deadlocks, latency percentiles and capacity trend; no query text or sensitive labels in general metrics.
- **Audit integrity:** last verifier time/range, events checked, chain head/checkpoint match, failure category and incident reference. Never show green verification without a real report.
- **Incident workspace:** severity, owner, acknowledgement, timeline, affected service/environment/build, safe correlation reference, evidence manifest, containment/recovery actions and post-incident corrective tasks.
- **Release context:** immutable commit/artifact identity, migration baseline, environment and promotion/rollback evidence.

Desktop: service navigation with health summary and incident timeline. Tablet: collapsible service filters and stacked signal panels. Mobile: vertical service/incident cards with severity, owner and next permitted action visible. Include loading, stale telemetry, no data, probe timeout, dependency unavailable, alert firing/resolved, worker stalled, backlog growth, audit verification failed and access denied states. Scope and permissions are server-enforced; privileged actions require confirmation and are audited.

All screen designs remain conceptual until editable desktop/tablet/mobile sources, role journeys, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review are committed. No live dashboard or alert state is claimed.


## Configuration governance UX — 18-Dec-2026

Add a governed configuration workspace to the F-001 design package:

- **Catalogue:** resource, purpose, owner, environment, tenant/application scope, sensitivity and source of truth.
- **Feature flags:** default state, current state by environment, prerequisites, dependencies, expiry/review date, activation approval and rollback state.
- **Version history:** schema version, current/approved version, canonical digest, requester, approver, implementer, reason and audit reference.
- **Secrets:** show secret reference, owner, consumers, rotation date and health only; never reveal secret values or permit export.
- **Drift:** approved versus effective version/digest, classification, first-seen time, impact, owner and controlled remediation status.
- **Promotion:** immutable artifact SHA, environment binding, migration baseline, approval and verification evidence.
- **Rollback:** last-known-good reference, preconditions, authorized forward-revert/flag action and post-change checks.

Desktop: catalogue with detail/change history and approval panel. Tablet: stacked configuration cards with version and drift status. Mobile: compact resource/flag cards, clear environment label and permitted next action. Include draft, validation error, stale-version conflict, approval pending/rejected, drift detected, expired flag, secret rotation due, promotion blocked, rollback in progress, audit failure and access denied states. Server-side tenant/environment scope is mandatory; privileged actions are confirmed and audited.

The package remains conceptual until editable source designs, role journeys, desktop/tablet/mobile screens, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review are committed.


## Identity administration UX — 18-Dec-2026

Add an identity administration workspace with provider status (no secret values), masked subject bindings, actor/tenant mapping history, browser session inventory and revocation, separate tenant/application ownership and actor/application membership panels, scoped role/permission assignments, privileged platform credentials, access decision/audit timeline, recertification queue and pending revocations.

Desktop: identity/assignment tables with detail and audit side panel. Tablet: stacked records with scoped actions. Mobile: compact identity/session cards with explicit tenant/application context and confirm-before-revoke. Include invalid issuer, callback failure, unbound identity, expired session, CSRF denial, assignment conflict, cross-tenant denial, store unavailable, role revoked, privileged grant rejected, revoke pending/complete and audit failure states. Never expose tokens, cookies, client secrets or unnecessary personal claims; server-side enforcement is mandatory.

Editable source designs, role journeys, desktop/tablet/mobile screens, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review are still required before UI/UX completion.


## API governance UX requirements — 18-Dec-2026

Add an API catalogue showing family, version, owner, consumer, lifecycle state and requirement traceability; endpoint detail with method/path, request/response/error schemas, authentication, permission and tenant scope; idempotency/concurrency behavior; compatibility/deprecation status; contract test evidence; provider connection state and safe diagnostics; and rate-limit/usage metrics only when implemented. Webhook delivery/replay UI is conditional on secure webhook intake being implemented and approved.

Desktop: searchable catalogue with endpoint detail and compatibility side panel. Tablet: grouped endpoint cards and compact schema preview. Mobile: read-only endpoint/status cards and safe copyable examples. Include draft/approved/deprecated, auth denied, validation error, version conflict, rate limited, provider unavailable, webhook signature failure, duplicate delivery, retry pending, dead letter, replay requested, schema mismatch and compatibility warning states. Never expose credentials, tokens or secret values.

Editable design source, role journeys, responsive desktop/tablet/mobile screens, interaction/exception states, exported SVG/PDF/high-resolution PNG and design-owner review remain outstanding.


## Delivery Operations UX requirements — 18-Dec-2026

Add a tenant/application-scoped event delivery workspace showing event ID/type/version, producer, resource reference, age, attempts and delivery state; worker lease/claim diagnostics for authorized operators; safe last-error classification; dead-letter root-cause ownership; controlled replay request with reason, idempotency and confirmation; replay history linked to audit evidence; and provider/consumer health metrics only when telemetry is connected.

Desktop: delivery queue table with event detail, timeline and replay panel. Tablet: grouped event cards with compact history. Mobile: read-only status cards; replay controls only if security review approves. Include pending, processing, lease expired, retry scheduled, delivered, dead-lettered, replay pending, replay conflict, approval revoked, provider unavailable, duplicate delivery, ambiguous outcome and audit failure states. Do not expose raw sensitive payloads, tokens or secrets.

Editable design sources, role-based journeys, responsive variants, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review remain outstanding.


## Security and secure SDLC UX requirements — 18-Dec-2026

Add a role-scoped security assurance workspace for threat register, asset/data classification, trust boundaries, findings, severity, owner, due date, remediation evidence, exception expiry and release-gate status. Provide traceability from threat → control → test → finding → remediation → release evidence. Expose only safe metadata; never display secret values, raw credentials or sensitive request payloads.

Desktop: threat/control register with filters and evidence detail. Tablet: grouped findings by severity and owner. Mobile: read-only urgent findings and approval status; risk acceptance actions only where explicitly authorized. Include open, mitigated, accepted exception, overdue, false positive, reopened, evidence missing, scan failed and release blocked states. Security risk acceptance must capture authority, rationale, scope, expiry and compensating controls.

Editable design sources, role-based journeys, responsive variants, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review remain outstanding.


## Privacy and data lifecycle UX requirements — 18-Dec-2026

Add a restricted privacy case workspace linking verified subject, request type, jurisdiction, tenant/application scope, discovery status, affected data domains, legal holds, retention exceptions, decision, execution tasks, processor acknowledgements and closure evidence. Separate access/export, rectification, restriction, objection, consent withdrawal and erasure journeys. Enforce least privilege and case-based purpose; never reveal record existence before identity verification.

Desktop: case timeline with domain-level discovery and disposition matrix. Tablet: grouped domain cards and reviewer checklist. Mobile: status and approvals summary, with high-risk export/erase execution limited to explicitly authorized roles. Include unverified identity, clarification requested, in-scope, out-of-scope, legal hold, partial fulfillment, provider unavailable, deletion pending, verification failed, retained exception and closed states. Export artifacts require scoped access, encryption, expiry and download audit. Erasure evidence must not reproduce erased content.

Editable design sources, role-based journeys, responsive variants, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review remain outstanding.


## Business continuity and incident management UX requirements — 18-Dec-2026

Add a role-scoped operations command workspace with incident timeline, severity, affected services, assigned commander/technical owners, dependency map, current mitigation, recovery objective, decision approvals, evidence references, communications and corrective actions. Separate operational alert acknowledgement from incident declaration and from recovery authorization.

Desktop: incident command board with service health, dependency graph, UTC event timeline and recovery checklist. Tablet: grouped service-impact and owner cards with approval progress. Mobile: concise incident status, escalation contacts, next update and safe acknowledgement; destructive recovery controls remain unavailable unless explicitly authorized. Include detected, investigating, declared, contained, recovering, monitoring, resolved, reopened, false alarm and postmortem states. Recovery steps require preconditions, abort criteria, dual review where policy requires it, exact build/database identity and immutable evidence links.

Editable design sources, role-based journeys, responsive variants, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review remain outstanding.


## Governance, risk and compliance workspace UX requirements — 18-Dec-2026

Add role-scoped governance workspaces for decision register, risk register, policy catalogue, exception requests, compliance obligations, control testing and evidence review. Every record shows stable ID, scope, owner, reviewer, status, rationale, version, dates, linked requirements/controls, evidence and next action. Display pending/expired/blocked distinctly; never render a draft, accepted risk or approved exception as a control PASS.

Desktop: portfolio dashboard with risk heatmap (only after approved scoring), decision queue, exception expiry, compliance obligations and control-effectiveness status. Tablet: prioritized owner queues and decision detail. Mobile: read/acknowledge/escalate and approve only when explicit delegated authority, authentication and full context are available; no broad one-tap waiver. Include create, assess, review, approve, reject, defer, revoke, expire, renew, remediate, verify and close states with immutable decision history and maker-checker constraints.

Editable design sources, role-based journeys, responsive variants, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review remain outstanding.


## Master data, configuration and tenant lifecycle UX requirements — 18-Dec-2026

Provide role-scoped tenant and application administration with a lifecycle timeline, application assignment matrix, master-data registry, configuration catalogue, schema/version history, validation results, ownership/steward metadata, effective dates, audit history and quality exceptions. Show customer-wide settings separately from application-specific settings. Never display secret material; show only masked reference/status metadata.

Desktop: tenant portfolio and lifecycle dashboard, application assignment table, configuration comparison/version diff, catalogue schema and data-quality views. Tablet: tenant/application detail with assignment and configuration review. Mobile: safe status, audit history and issue acknowledgement; high-impact lifecycle and configuration changes require full-context review and delegated authorization. Include request, review, provision, activate, suspend, reactivate, archive, decommission, draft, validate, approve, publish, deprecate, revoke and conflict/rollback states. Show expected/current versions and reject stale updates visibly.

Editable design sources, role-based journeys, responsive variants, interaction/exception states, SVG/PDF/high-resolution PNG exports and design-owner review remain outstanding.


## Enterprise integrations UX/UI requirements — 18-Dec-2026

Provide separate Product Admin provider catalogue and Customer Admin connection workspaces. Product Admin screens: provider definition list/detail, adapter/version compatibility, capability/auth-mode registry, schema validation, approval, suspend/deprecate and immutable change history. Customer Admin screens: application-scoped provider catalogue projection, connection list/detail, explicit application binding, safe validation status, credential-reference status/rotation, capability policy and connection version. Never show secret references or values to unauthorized users; never display raw provider payloads or response bodies.

Operations screens: provider operation queue, oldest age, bounded states, retry/dead-letter counts, lease status, safe error code, correlation ID, provider status and audited replay request. Require reason and idempotency key for replay; show clearly that requeue does not mean delivered. Provide integration health and vendor dependency inventory, supported version, mandatory update and evidence freshness.

Desktop: catalogue/connection governance, policy diff and operations dashboards. Tablet: application connection review and delivery operations. Mobile: read-only status/incident acknowledgement with high-risk mutations gated to full-context authorization. Include draft, active, suspended, deprecated, pending validation, degraded, revoked, retrying, ambiguous, dead-letter, replay requested, credential resolver unavailable, provider unavailable, schema mismatch and policy-denied states.

Editable design sources, role-based journeys, responsive variants, exception/interaction states, SVG/PDF/high-resolution PNG exports and design review remain outstanding.


## Workflow orchestration UX package — 18-Dec-2026

The dedicated workflow orchestration design package is maintained in `WORKFLOW-ORCHESTRATION-UX-UI.md`. It adds the workflow catalogue/editor, validation and publication review, process inbox, task detail, approval decision, process timeline, SLA operations, exception workbench and policy administration journeys.

Editable responsive vector wireframes:
- `wireframes/workflow-orchestration-desktop.svg`
- `wireframes/workflow-orchestration-tablet.svg`
- `wireframes/workflow-orchestration-mobile.svg`

The companion infographic is `diagrams/workflow-orchestration-infographic.svg`; the actual editable technical flow is `workflows/business-process-lifecycle.mmd`. These are separate asset types. Design-owner review, rendered visual validation, accessibility review, native design source and PNG/PDF exports remain pending. No deployed UI is claimed.


## Data governance acceptance and evidence UX — 19-Dec-2026

Add a scenario-linked evidence panel to the data lifecycle workspace. Each DG-AT item must show its linked PRIV control IDs, accountable owner role, priority, proposed/executed status, evidence locator, source/build identity, reviewer and closure decision. Proposed scenarios must be visibly distinct from executed test evidence.

Provide explicit exception journeys for missing classification/purpose, unresolved retention policy, active legal hold, cross-scope denial, subject identity verification failure, partial erasure, processor acknowledgement pending, archive checksum mismatch, provider deletion unknown outcome, backup replay failure and privacy incident escalation. Destructive actions remain unavailable until policy, scope, authority, dependency and legal-hold checks are evidenced; the UI must never imply that a request submission equals approval or completion.

The design remains conceptual. Native editable design source, rendered responsive screens, interaction/exception-state exports, accessibility/visual review and design-owner sign-off remain pending. No dashboard or operational control was configured or deployed.


## Audit evidence custody lifecycle UX — 19-Dec-2026

Add a custody timeline that distinguishes Captured, Committed, Integrity-checked, Checkpointed, Archived, Restore-verified, Retention-reviewed, Disposition-authorized and Disposition-verified. Each state must show the evidence ID, tenant/application scope, source/build identity, verifier version, event/object range, count, digest/checkpoint reference, timestamp, accountable owner, reviewer and immutable evidence locator where applicable.

Provide separate panels for checkpoint signature/key version and independent custody; archive manifest, encryption and retention-lock acknowledgement; restore source/boundary/count reconciliation; retention schedule and legal-hold evaluation; disposition approval versus execution; and replica/backup/processor acknowledgement. A green state is permitted only when the underlying evidence is current, complete for the declared scope and independently reviewed. Show partial, stale, unknown, mismatch, quarantined, hold-blocked, approval-pending, processor-pending and verification-failed states explicitly.

Role journeys: auditor read-only verification; security/key custodian checkpoint review; operations archive/restore evidence; data-governance/legal retention and hold review; authorized disposition requester and independent approver. Never combine requester and approver where maker-checker applies. Mobile is read-only for evidence review; high-impact disposition remains full-context and explicitly authorized. All screens remain conceptual until editable design source, responsive desktop/tablet/mobile screens, interaction/exception variants, SVG/PDF/high-resolution PNG exports, accessibility/visual review and design-owner sign-off are committed. No live custody dashboard or destructive control is claimed.


## Audit evidence security and abuse-case UX — 19-Dec-2026

Extend the audit custody workspace with a threat/assurance view linked to AE-ABUSE-001–018. Each case displays threat actor class, protected asset/trust boundary, preconditions, required control, severity, accountable owner, proposed/executed status and evidence locator. Keep security findings separate from control effectiveness and residual-risk acceptance.

Provide dedicated incident states for suspected ledger rewrite, trigger/DDL bypass, checkpoint signature failure, archive substitution, stale restore, event omission, attribution spoofing, cross-tenant export attempt, sensitive payload exposure, hold conflict, approval-scope mismatch, processor acknowledgement mismatch, stale verifier result and quarantine bypass. Display last independently verified boundary and incident reference; suppress downstream PASS, export, approval and disposition actions while compromise remains unresolved.

Do not expose secret values, signer material, full sensitive payloads or cross-tenant existence. Security/key custodians see checkpoint and key-version metadata; database operators see safe catalog/control evidence; auditors see scoped verification evidence; legal/data-governance roles see hold and disposition records. All roles remain least-privilege and server-enforced. The designs are conceptual; editable screen sources, responsive variants, exception-state exports, SVG/PDF/high-resolution PNG, accessibility/visual review and sign-off remain pending. No security incident dashboard or live control is claimed.


## Human-in-the-loop approval and intervention UX — 19-Dec-2026

The governed approval journey, authority model and proposed scenarios are specified in `HUMAN-IN-THE-LOOP-GOVERNANCE-APPROVAL-AND-INTERVENTION.md`; its editable flow is `diagrams/human-in-the-loop-approval-governance-flow.mmd`.

- Approval inbox distinguishes pending, overdue, delegated, escalated, decided and expired items.
- Review surface binds the action to immutable subject/version/digest, tenant/application/resource scope, policy version, evidence and deadline.
- Self-approval conflicts, incomplete quorum, stale subject, expired delegation and changed policy are explicit blocking states.
- AI recommendations are labelled advisory; no automated approval affordance is provided.
- Emergency intervention is visually distinct, requires reason and scope confirmation, and displays retrospective review status.
- Desktop uses a review queue plus detail panel; tablet stacks queue and detail; mobile uses a single-column review with persistent scope and decision summary.
- Read-only auditor journey exposes scoped, redacted decision history and evidence references.
- All screens require keyboard, screen-reader, contrast, responsive and authorization review. These are design requirements, not completed browser evidence.


## Governance compliance operations UX — 20-Dec-2026

Add a role-scoped compliance operations workspace linked to the governance operating playbook and obligation/effectiveness registers.

- **Obligation intake:** source title/issuer/version/effective date, authoritative reference, jurisdiction/entity/customer/contract scope and intake owner. Show source freshness and superseded versions.
- **Applicability review:** separate NOT ASSESSED, INTERPRETATION PENDING, APPLICABLE and NOT APPLICABLE. Require rationale, reviewer identity, authority source and timestamp before recording a conclusion. Never prepopulate jurisdiction or statute assumptions.
- **Traceability view:** obligation → control objective → EPER requirement/control → evidence. Surface unmapped obligations, orphan controls, partial coverage and conflicting interpretations.
- **Control ownership:** distinguish accountable owner, operator, independent tester and evidence custodian; display unassigned roles and segregation conflicts.
- **Effectiveness review:** show declared population/period, sample method/size, test procedure, result, evidence SHA/version/environment, independent conclusion, finding and retest. Keep design, implementation and operating effectiveness as separate dimensions.
- **Review calendar and escalation:** show next review, overdue status, source-change trigger, expired evidence and exception expiry. Escalation actions require authorized role and immutable decision record.
- **Exception handling:** display linked gap and risk, compensating controls, approver authority, scope, start/expiry and renewal status. Never display an approved exception as a PASS or compliant state.
- **Auditor journey:** read-only, scope-filtered history with evidence provenance and redacted content; no edit or approval affordance unless separately authorized.
- **Responsive behavior:** desktop uses register, detail and traceability panes; tablet uses stacked list/detail; mobile is read-only for evidence review and does not expose high-impact approval or disposition actions without full-context authorization.
- **Accessibility/security:** keyboard-first review, screen-reader labels, clear status text beyond color, accessible tables, tenant/application isolation, least privilege and redaction.

These are UX requirements only. Native editable screen sources, desktop/tablet/mobile screen designs, interaction/exception-state assets, SVG/PDF/high-resolution PNG exports, visual/accessibility review, browser evidence and design-owner sign-off remain pending.


## Risk appetite, accountability and delegated authority UX — 20-Dec-2026

- **Risk appetite workspace:** versioned domain/scope statements, metric definitions, tolerance and warning/stop thresholds, measurement window, source freshness, owner, approving authority and effective period. Display NOT APPROVED until exact-version decision evidence exists.
- **Risk register view:** inherent/residual assessment, treatment, linked controls/gates, appetite comparison, owner, review date, trigger and escalation. Do not invent numeric risk scores or imply calibrated severity.
- **Owner directory:** distinguish accountable role, named principal, deputy, operator, approver, independent reviewer and evidence custodian. Show UNASSIGNED where appointment evidence is missing.
- **Delegation management:** display authority source, permitted/prohibited decisions, tenant/application/environment scope, limits, start/expiry, revocation and conflict checks. Expired or uncertain delegation blocks approval; do not expose broad inherited authority.
- **Exception authority:** show linked gap/risk/control/gate, rationale, compensating controls, approver authority, maker-checker, start/expiry and renewal decision. An exception remains visibly distinct from PASS.
- **Governance calendar:** show approved review cadence, event triggers, overdue status, decision records, actions, owners, dependencies, blockers and escalation. Scheduling a meeting is not completion evidence.
- **Responsive journeys:** desktop supports matrix and audit history; tablet supports scoped review queues; mobile supports read/acknowledge/escalate. High-impact approvals require full scope/context and explicit current delegated authority.
- **Accessibility and audit:** keyboard-operable tables, explicit status text, accessible conflict explanations, immutable decision history, scope filtering and redaction.

Requirements only. Editable design sources, full desktop/tablet/mobile screen assets, exception states, SVG/PDF/PNG exports, visual/accessibility review, browser evidence and design-owner sign-off remain pending.


## Governance decision management and auditability UX — 20-Dec-2026

- **Decision workspace:** versioned proposal and register with scope, trigger, problem, options, analysis, rationale, assumptions, consequences, reversibility, linked requirements/risks/controls, owner, authority, quorum, conditions, effective date and expiry/review.
- **Approval surface:** show exact decision version and scope, authority source, required concurrence, conflict declarations, maker-checker status and approval conditions. Missing/expired authority or quorum is a blocking state.
- **Minutes and evidence:** show agenda, pre-read, attendance, quorum, conflicts, questions, options, exact decision wording, votes/concurrence, actions, owners/due dates, approved minutes version/checksum and attachment custody.
- **Challenge and dissent:** allow authorized submission of evidence-backed challenge; preserve submitter, concern, alternative, response owner, due date, disposition, independent review and escalation. Do not hide unresolved dissent.
- **Decision history:** display immutable version transitions, corrections, expiry, revocation and supersession links; never overwrite a previously approved record.
- **Implementation and closure:** link PR/change, exact commit, environment, tests/evidence, conditions, independent reviewer and closure result. Distinguish approved, implementation pending, verified and closed.
- **Audit export:** purpose/authority, tenant and time scope, selection, redaction preview, secrets/privacy checks, checksum, recipient, delivery and access history. Cross-scope export is denied by default.
- **Responsive/accessibility:** desktop supports decision comparison and evidence panes; tablet uses review queue/detail; mobile is read/acknowledge/escalate only unless full context and explicit authority are available. Keyboard access, screen-reader labels and status text are mandatory.

Requirements only. Native editable design sources, responsive high-fidelity screens, challenge/approval/expiry/export exception states, SVG/PDF/PNG exports, visual/accessibility review, browser evidence and design-owner sign-off remain pending.

## Governance policy lifecycle UX — 20-Dec-2026

- **Policy catalogue:** searchable/filterable stable ID, class, owner, status, version, scope, effective date, review due, source and linked controls.
- **Policy authoring:** structured metadata and content editor; source references; version compare; impact assessment; traceability gaps; immutable candidate preview and digest.
- **Review workspace:** role-specific review queues, comments, findings, conflict declarations, independent challenge and change requests.
- **Approval:** exact version/digest/scope confirmation, authority/delegation validation, required concurrence and conditions; missing/expired authority blocks.
- **Publication:** scheduled effective date, immutable published view, audience selection, delivery evidence and accessible historical versions.
- **Acknowledgement:** policy-specific required/not-required state, target population, delivery, receipt, deadline and approved escalation; distinguish receipt from training/compliance.
- **Lifecycle:** supersession, withdrawal, expiry, review overdue, exception reference and retirement; show dependent controls and affected workflow/configuration links.
- **Responsive/accessibility:** desktop comparison and impact panes; tablet review queues; mobile reading and acknowledgement with secure identity; keyboard/screen-reader support and non-color status cues.

Requirements only. Native editable design source, high-fidelity desktop/tablet/mobile screens, all lifecycle/exception states, SVG/PDF/PNG exports, visual/accessibility review, browser evidence and design-owner sign-off remain pending.


## Screen-level role/state traceability — 20-Dec-2026

The consolidated 14-screen matrix is maintained in `UX-UI-SCREEN-ROLE-STATE-TRACEABILITY.csv`. It covers the four routing workspace screens (RT-UI-01–04) and ten workflow orchestration screens (WF-UI-01–10), with primary roles, journeys, actions, exception states, responsive behavior, accessibility checks, existing asset references and explicit requirement-mapping/review status.

The matrix is a design inventory, not evidence that all screens have high-fidelity editable assets or have been reviewed. Only the six existing SVG wireframes are currently inventoried (routing desktop/tablet/mobile and workflow orchestration desktop/tablet/mobile). Dedicated screen assets for the remaining inventory, native Figma/equivalent source, complete state variants, PDF/PNG exports, visual review, keyboard/screen-reader review and Design Owner approval remain open.


## Screen-specific responsive design sources — 20-Dec-2026

Added dedicated editable SVG sources for all 14 indexed F-001 screens under `wireframes/screens/`. Each file contains desktop, tablet and mobile artboards and is linked from the screen traceability CSV. Added `F-001-SCREEN-STATE-AND-RESPONSIVE-DESIGN-SPECIFICATION.md` to define screen-specific states and interaction behavior. These are conceptual designs; requirement binding and UX/Design Authority review remain pending. No deployed UI or accessibility conformance is claimed.

## Owner-confirmed delegation, audit and application-closure UX — 22-Dec-2026

These are additional screen and interaction requirements for the F-001 conceptual design package. They must be mapped to stable screen IDs, role journeys and requirement IDs before design completion. They are not evidence of implemented screens or reviewed visual assets.

### Application Admin — delegation management

Provide one application-scoped delegation management workspace. It must show each Manager's active, expired and revoked delegations, including:
- Manager identity and application scope.
- Transaction workflows covered.
- Maximum amount and currency.
- Department/business-unit boundary.
- Permitted actions: approve, reject, return for correction and reverse, only where the workflow permits.
- Permanent/temporary mode, start and expiry.
- Current status and change/revocation history.

Only the Application Admin may grant, change, extend or revoke a delegation. Every grant/change/extension/revocation requires a reason. The change preview must show old and new limits and the effective time. The Manager receives a notification; the UI must not require acknowledgement for the authority change to take effect.

### Manager — my delegation

Provide a read-only view of the Manager's own delegation limits and status. Show allowed workflows, amount ceiling, department/business-unit scope, permitted actions, permanent/temporary mode, start/end and restrictions. Do not expose another Manager's delegation details or provide controls to change or subdelegate authority.

### Transaction review and decision

The transaction review screen must keep business details read-only for both Manager and Application Admin reviewers. Provide only the actions permitted by the transaction workflow and the current actor's authority: approve, reject, return for correction or reverse where expressly authorized. Require a reason for rejection, return and reversal. If correction is needed, return the transaction to the responsible user; do not provide reviewer edit controls.

At action time, show a clear blocked state when delegation expired/revoked/changed, amount or scope exceeds the current boundary, or workflow eligibility fails. Pending work outside the current delegation returns to the Application Admin assignment queue. If another eligible Manager completes the approval step first, show the completed state and prevent duplicate approval, including concurrent submission conflicts.

When an existing transaction is explicitly moved to another workflow by the Application Admin, show the original workflow and approvals as historical evidence, the new workflow version, the reason and the new approval steps. Do not imply that old approvals automatically satisfy new steps.

### Audit history and integrity incident

Audit views must be read-only and permission-scoped. Each event detail shows person, system, role, action, target, timestamp, outcome, permissions/limits checked and delegation reference where applicable. No edit/delete controls are available to application administrators, technical operators or product administrators. Corrections appear as linked new entries.

For an audit-integrity incident, notify the Application Admin first and the Technical Team second. Show the Application Admin the incident description, affected records, status, findings/outcome and required actions, but not confidential technical evidence. The Technical Team can view confidential evidence but cannot download, edit or delete original evidence; it can add findings and resolution notes as new audit-linked records. Only the Technical Team closes or reopens the investigation. The Application Admin can request reopening.

Keep notification subscriptions separate from investigation access. The Application Admin manages recipients and application-level access. Adding a recipient during an active investigation sends a short current-status notice and future updates, not the full historical notification trail. Removing a recipient stops future notifications but does not automatically revoke investigation access. Show the 90-day access-review due date, reminders and overdue state; do not silently revoke access solely because a review is overdue.

### Application closure — backup handover and purge

Provide a controlled closure journey with:
1. Backup preparation status and included data/audit archive scope.
2. Completeness and integrity verification result.
3. A blocked state when verification fails; no handover or purge action is available.
4. Handover to the Application Admin.
5. Explicit Application Admin receipt confirmation.
6. Purge eligibility only after successful verification and receipt confirmation, with legal-hold/mandatory-retention blockers visible.
7. Audited purge outcome.

Do not imply that a backup was handed over or data purged merely because a request was submitted. A separate purge-completion certificate design remains undecided.

### Required visual states and responsive variants

For these screens, include desktop, tablet and mobile layouts plus loading, empty, denied, expired, revoked, over-limit, workflow-ineligible, concurrent approval conflict, correction returned, reversal pending, audit verification failed, investigation reopened/closed, backup verification failed, handover awaiting Admin confirmation, purge blocked and purge completed states. Native editable design sources, exported SVG/PDF/high-resolution PNG, accessibility review and design-owner signoff remain outstanding.
