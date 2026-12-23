# FUN-008 — Audit trail and evidence retrieval

**Series:** FUN-001–FUN-023; distinct from F-008 (Payment vendor configuration and gateway adapters).  
**Historical baseline:** **40% — Partial / backend + wireframe** (27-Nov-2026 inventory; retained without remeasurement).

## 1. Purpose

Provide attributable, tamper-evident, tenant/application-scoped audit records and controlled retrieval of activity/evidence for operations, security review, compliance, incident investigation and requirement traceability. The experience must let authorized users find relevant events, inspect provenance and integrity status, and export bounded evidence without exposing another tenant's information or leaking secrets/personal data.

Audit records are not a replacement for business records, workflow history, payment ledgers, approval ledgers or requirement acceptance decisions. An audit event proves that an instrumented event was recorded; it does not by itself prove the underlying business action was correct or that all actions are covered.

## 2. Mainline source audit

Read-only source review on main found:

| Source | Evidence observed | Boundary / gap |
|---|---|---|
| `eper/packages/audit/audit-event-store.ts` | PostgreSQL append service; required context validation; SHA-256 canonical event envelope; advisory transaction lock and chain-head row; transactional append; readiness check for schema and append-only triggers; chain verifier checking forks, predecessor links, event hashes and stored head | Writer and verifier source do not establish full event coverage, applied schema, live chain validity or customer retrieval APIs/UI |
| `eper/packages/audit/migrations/001_audit_events.sql` | Event table, chain-head singleton, tenant/time, actor, action, correlation and resource indexes; UPDATE/DELETE rejection triggers | Migration file presence does not prove application to the intended database |
| `eper/packages/capabilities/audit-evidence.ts` | In-memory evidence store with tenant-keyed get/list, SHA-256 integrity hash, validation, duplicate rejection and mutation-safe cloning | In-memory adapter is not durable across process restart |
| `eper/packages/capabilities/json-file-audit-evidence-store.ts` | Local JSON persistence, tenant-keyed get/list, integrity validation on read, tamper detection and defensive cloning | Explicitly isolated-UAT/local adapter; not safe for concurrent multi-process writers |
| `eper/packages/capabilities/migrations/002_rls_force_audit_append_only.sql` | FORCE RLS on audit_evidence and other capability tables; append-only trigger for audit_evidence | Does not establish that RLS is configured correctly for every reader or migration has run |
| `eper/apps/api/server.ts` | Audit writer imported and used for customer asset download outcome events, including success/denied/failure context | A single observed integration is not proof of comprehensive instrumentation or audit query routes |
| `eper/docs/audit-trail-and-activity-evidence.md` | Cross-cutting audit coverage requirement spanning identity, data access/mutation, workflows, agents, configuration and integrations | Requirement document is a target control, not implementation evidence |
| `eper/tests/audit-event-store.test.mjs` | Test source for append/chain behavior and tamper/fork verification | Not executed for this documentation package |
| `eper/tests/audit-evidence.test.mjs`, `audit-evidence-immutability.test.mjs`, `json-file-audit-evidence-store.test.mjs` | Test source for tenant isolation, integrity verification, malformed inputs, duplicate IDs, cloning and tamper detection | Not executed for this documentation package |

### Current evidence interpretation

- PostgreSQL event writer uses a global chain head/advisory transaction lock. The verifier traverses predecessor links, detects forks/unreachable rows/hash mismatch and compares computed/stored head. It documents that verification covers only rows visible to the database role at read time.
- Event payload sanitizer redacts keys matching password/token/secret/authorization/cookie/API-key/card/bank-credential patterns, bounds depth, item counts and string length. This is defense in depth, not permission to store raw sensitive content.
- SQL migration creates append-only event triggers and useful indexes. A separate readiness function checks event/chain tables, enabled no-update/no-delete triggers and singleton chain-head initialization.
- The generic evidence adapters expose tenant-keyed get and list-by-requirement, but the JSON-file adapter explicitly warns against concurrent multi-process writers.
- Server source shows a customer asset download audit integration. Comprehensive coverage across all high-risk routes, workflows, admin actions, exports and external effects was not established.
- No customer-facing audit search/filter/detail/export UI or complete tenant/application-authorized evidence retrieval API was established by this review.
- No database migration execution, current chain verification, exact-head test run or browser validation was performed in this documentation task.

## 3. Product outcomes

1. Search authorized audit events by time range, actor, action, outcome, resource, operation, correlation/request ID and requirement/evidence reference.
2. Scope every query to the authenticated tenant and permitted application/environment set, enforced server-side.
3. Show event context, outcome, actor, source, resource reference, timestamps, correlation, approval and integrity metadata without exposing sensitive payloads.
4. Support evidence lookup by requirement and linked artifact/reference.
5. Show chain/evidence integrity status and verification scope/time; distinguish NOT CHECKED, VALID, INVALID and INCOMPLETE.
6. Provide bounded pagination, deterministic ordering and reproducible export snapshots.
7. Record retrieval/export access itself as an audit event without recursive unbounded logging.
8. Retain append-only semantics and governed retention/legal-hold controls.

## 4. Personas and permissions

- **Tenant Auditor:** read-only search and export within explicitly assigned tenant/application scope.
- **Tenant Administrator:** review permitted administrative and operational activity; no ability to alter audit records.
- **Application Owner:** view events for assigned applications and environments only.
- **Security/Compliance Reviewer:** investigate denied/failed/privileged actions and integrity alerts within authorized scope.
- **Platform Auditor:** platform-wide view only under a distinct platform permission and approved access process.
- **Support Operator:** narrowly scoped, time-bound access with reason, approval and audit trail.

Do not infer permission from hidden UI controls. Resolve actor, tenant, application membership, environment scope and roles from trusted server-side identity. Every search, detail, verification and export request must enforce the same scope.

## 5. Event and evidence data contract

Minimum event fields: event ID, occurred-at timestamp, tenant ID, application ID, environment, actor type/ID, effective roles, action, outcome, reason code, source, operation name, resource type/ID, operation/correlation/request IDs, approval/parent event references, idempotency key, schema version, before/after hashes, sanitized payload, previous event hash and event hash.

Evidence references should additionally identify requirement ID, evidence/artifact ID, source commit/build/test/run, capture timestamp, owner/producer, content digest, storage locator or controlled reference, classification and verification result. Do not put raw secrets, credentials, tokens, payment credentials, full sensitive records or hidden model reasoning into payloads. Prefer stable references, counts, hashes and redacted summaries.

## 6. Retrieval/search contract — proposed, not verified routes

Proposed API shape only:
- GET /customer/audit/events — bounded search with time, actor, action, outcome, resource, correlation and pagination filters.
- GET /customer/audit/events/:eventId — authorized event detail and redacted payload.
- GET /customer/audit/requirements/:requirementId/evidence — requirement-linked evidence references.
- POST /customer/audit/verification-runs — request bounded integrity verification.
- GET /customer/audit/verification-runs/:runId — retrieve verification status/result.
- POST /customer/audit/exports — create an immutable filtered evidence snapshot.
- GET /customer/audit/exports/:exportId — retrieve status/download under original scope.

These are target contracts, not claims of existing endpoints. Require strict filter allowlists, bounded time windows, page-size caps, stable cursor semantics, deterministic sort, query timeouts, correlation IDs and safe error envelopes. Never accept caller-supplied tenant IDs as authorization.

## 7. Integrity, verification and retention

- Keep audit append-only for ordinary application roles; corrections are compensating events, not mutation of prior rows.
- Verify chain using predecessor pointers, not timestamp sort; concurrent writers can commit in a different order than occurred-at assignment.
- Report event count, computed head, stored head, forks, missing/unreachable events and hash mismatches.
- A valid verification result is explicitly bounded by database visibility, selected scope and verification timestamp; it is not proof of universal event coverage.
- Separate evidence integrity hash from audit-chain hash and from file/object content digest.
- Define retention by data class, legal obligation and approved owner. Legal hold overrides routine deletion; disposal must itself be authorized and evidenced. No retention period is invented here.
- Keep backups, key management, privileged DBA access, restore verification and independent evidence custody in the security/operations control plan.
- Avoid exposing the global chain head or cross-tenant metadata to tenant-scoped users.

## 8. UX information architecture

1. Audit overview: recent activity, failed/denied trends, integrity alerts and coverage warnings.
2. Search/filter: time range, application, environment, actor, action, outcome, resource, correlation and requirement.
3. Results table: timestamp, actor, action, resource, outcome, source and integrity marker.
4. Event detail: redacted payload, actor/role context, references, correlation chain and hashes.
5. Requirement evidence: evidence references, source/build/test metadata, digest and verification.
6. Integrity verification: run scope, started/completed time, rows checked, result and anomalies.
7. Export center: filters, scope, format, snapshot digest, expiry and download status.
8. Access/retention panel: permitted scope, legal hold/retention status and privileged access history, visible only to authorized roles.

## 9. Proposed acceptance scenarios — NOT RUN

1. Unauthenticated access is denied.
2. Tenant A cannot search, enumerate, fetch or export tenant B events/evidence.
3. Application access is restricted to active actor assignments and permitted environments.
4. Caller-supplied tenant/application identifiers cannot override trusted identity.
5. Every search/detail/verification/export is authorized and access is itself audited.
6. Search filters reject invalid ranges, unknown fields, excessive time spans and invalid page sizes.
7. Cursor pagination has stable ordering and no duplicate/omitted rows under a fixed snapshot.
8. Denied and failed actions are represented with reason codes and correlation references.
9. Secret-like payload keys are redacted and payload bounds are enforced.
10. Sensitive values in payloads are not returned by detail or export.
11. Append-only triggers reject UPDATE and DELETE for ordinary roles.
12. Missing/disabled schema or append-only triggers fail readiness closed.
13. Concurrent append operations preserve a single predecessor chain without forks.
14. Tampered event payload/hash is detected by verifier.
15. Broken predecessor, fork, orphan and stored-head mismatch are detected.
16. Verification result states row visibility and exact verification scope/time.
17. Evidence lookup is tenant-scoped and requirement-scoped.
18. Duplicate evidence identity and malformed evidence are rejected.
19. Evidence payload mutation through caller/returned references cannot alter stored evidence.
20. JSON adapter detects persisted tampering and is never represented as multi-process safe.
21. Export is bounded, immutable, redacted, scope-preserving and expiring.
22. Retention/legal hold prevents unauthorized disposal; approved disposal is evidenced.
23. Browser matrix and accessibility checks cover search, tables, detail and export states.
24. Exact-head PostgreSQL, API, authorization, integrity, retention and browser tests pass with reproducible evidence.
25. Instrumentation coverage matrix links high-risk routes/jobs to event types and tests.

## 10. Definition of done

Complete event instrumentation coverage; trusted tenant/application/environment authorization on all retrieval paths; safe payload redaction; durable append-only storage and verified chain; tenant-scoped search/detail/requirement evidence retrieval; bounded audited exports; retention/legal-hold and operational recovery controls; reviewed responsive accessible UI; route/job-to-event traceability; and exact-head database/API/security/browser evidence.

**Disposition:** Historical baseline remains **40% — Partial / backend + wireframe**. PostgreSQL append/chain and readiness/verifier source, generic tenant-keyed evidence adapters, append-only migration sources and a limited asset-download audit integration are present. Full event coverage, applied-schema proof, current chain verification, customer retrieval API/UI, retention operations, exact-head test execution and browser evidence remain unverified/open. Business UAT remains **HOLD — NOT AUTHORIZED**.
