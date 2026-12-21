# D-013 — Audit Coverage and Evidence Custody Owner Decision Worksheet

**Decision ID:** D-013  
**Criterion:** L3-09 — Audit Evidence  
**Accountable roles:** Audit Owner / Data Owner / Legal Reviewer  
**Priority:** P0  
**Status:** PENDING — no enterprise audit coverage, retention schedule, legal-hold authority or disposition policy is approved by this worksheet.

## 1. Decision objective

Obtain owner decisions for authoritative audit coverage, evidence classification and custody, integrity verification and independent checkpoints, archive/export, retention/legal hold, restore continuity, retrieval permissions and final disposition. Keep the two existing audit/evidence stores distinct unless an explicit architecture decision establishes a controlled relationship.

## 2. Source-grounded baseline and limits

- Two distinct stores are present in the reviewed design: cross-cutting PostgreSQL eper_audit_events with a hash chain, and capability audit_evidence with tenant-scoped requirement evidence and per-entry hashes. They are not interchangeable and no unified ledger is assumed.
- The cross-cutting PostgreSQL writer is documented as disabled by default and runtime-wide instrumentation remains incomplete. A route/job-to-event inventory and exact-head evidence are required to prove coverage.
- The audit migration contains append-only triggers and a chain-head structure, but this does not prove applied production schema, live least-privilege ACL/RLS, resistance to privileged rewrite, independent custody or complete event capture.
- The verifier establishes consistency of the visible chain; it does not prove completeness, trusted capture or independent immutable archive. No scheduled verifier, alert threshold, incident workflow or retained verification report was evidenced.
- No independent signed checkpoint, off-host immutable archive, approved retention schedule, legal-hold workflow, governed search/export API, restore continuity certification or purge workflow was evidenced.
- Capability audit_evidence and JSON-file adapters do not establish cross-event chain integrity, multi-process safety, off-host durability, encryption, backup or retention.
- The custody lifecycle CSV contains 16 proposed controls marked PROPOSED_NOT_EXECUTED. They are design controls, not completed tests.
- Privacy classification and retention design is proposed; data-owner/legal approval is pending. Existing domain-specific tombstone/expiry controls do not constitute an enterprise retention or data-subject-rights programme.

Sources: AUDIT-LOGGING-CHAIN-INTEGRITY-RETENTION-VERIFICATION.md; AUDIT-EVIDENCE-CUSTODY-LIFECYCLE.csv; AUDIT-EVIDENCE-CONTROLS-MATRIX.csv; SECURITY-PRIVACY-DATA-PROTECTION.md; DATA-PRIVACY-CLASSIFICATION-RETENTION-AND-ERASURE.md.

## 3. Decision register

| ID | Decision area | Required owner decision |
|---|---|---|
| D13-A | Audit coverage catalogue | Which actions, events, reads, exports, failures and administrative operations must be recorded, by route/job/worker and data class? |
| D13-B | Store authority and relationship | Which store is authoritative for each evidence class; whether/how references may link the stores; no implicit replication or merge |
| D13-C | Event envelope and minimization | Mandatory actor, tenant/application, action, outcome, resource, time, correlation, schema and evidence fields; prohibited payloads |
| D13-D | Integrity and verification | Hash/chain algorithm and canonicalization, verifier ownership/cadence, key lifecycle, independent checkpoint and failure handling |
| D13-E | Custody and archive | Archive package, manifest, encryption, storage/custodian, retention lock, independent retrieval and restore proof |
| D13-F | Retrieval and export authority | Roles, purpose, scope, approval, redaction, search, export, watermark/expiry, recipient controls and audit-of-audit |
| D13-G | Retention and legal hold | Category/jurisdiction-specific schedule, clock semantics, hold creation/release, review, exceptions and conflicts |
| D13-H | Disposition authority | Who may request, approve, execute and verify expiry, deletion, tombstone, anonymization or other disposition |
| D13-I | Restore and continuity | Backup/archive restore boundaries, chain continuity, duplicate prevention, deleted-record replay and verification |
| D13-J | Operational assurance | Coverage metrics, verifier/alert thresholds, incident response, custodians, escalation and independent review |

## 4. Audit coverage and authoritative-store mapping

Build a controlled catalogue by route, worker, scheduled job, event transition and privileged operation. Do not infer coverage from a schema, helper, test fixture or design requirement.

| Coverage family | Candidate actions requiring owner disposition | Required mapping evidence |
|---|---|---|
| Identity and access | Authentication, session creation/revocation, authorization decisions, role/assignment changes, privilege elevation | Route/action, trusted actor, outcome, source identity, scope and exact writer call/evidence |
| Business data | Create/read/update/delete, sensitive reads, bulk operations, imports, exports and failed mutations | Resource class, operation, purpose, outcome, scope, redaction and retention class |
| Workflow | Definition authoring/review/publication, instance transitions, task/approval decisions, timers and exceptions | Transition/command, actor/service, version, expected version, reason and event/evidence reference |
| Integration | Provider connection, credential lifecycle, outbound dispatch, callbacks/webhooks, retries and reconciliation | Provider/operation reference, trusted source, idempotency, outcome and secret-safe evidence |
| Audit administration | Search, read, export, verification, checkpoint, archive, hold, retention, restore and disposition | Audit-of-audit record, requester/approver, scope, result and evidence manifest |
| Security/configuration | Policy/configuration changes, key/secret lifecycle, support access, break-glass and incident response | Change identity, approval, before/after references, reason and review |
| Reporting/analytics | Report definition, refresh, publication, access, export, correction/restatement | Report/publication identity, lineage, scope, freshness and access evidence |
| Platform operations | Worker/admin actions, queue replay, deployment/configuration, backup/restore and privileged DB activity | Service identity, change/operation reference, environment, outcome and custody |

### 4.1 Store authority matrix

| Evidence class | Candidate authoritative store | Relationship / boundary to confirm | Owner disposition |
|---|---|---|---|
| Cross-cutting attributable activity | eper_audit_events | Runtime coverage, tenant/application context, append permissions, chain and verifier | PENDING |
| Requirement-specific capability evidence | capability audit_evidence | Requirement linkage, tenant scope, integrity and durable adapter authority | PENDING |
| Workflow transition and command facts | Workflow persistence/outbox plus audit reference | Distinguish domain state, event delivery and audit evidence | PENDING |
| Diagnostic telemetry | Logs/metrics/traces | Not authoritative evidence unless separately bound and governed | PENDING |
| Export/archive package | Approved archive location | Package is a controlled copy; canonical source and checkpoint remain identified | PENDING |

Do not collapse the two audit stores or treat outbox delivery as proof of audit custody. Decide how evidence references cross stores without duplicating sensitive payloads or implying stronger guarantees than each store provides.

## 5. Canonical evidence record and integrity contract

Owner must approve required fields by evidence class. Candidate fields for review:
- Stable event/evidence ID and schema version.
- Trusted actor or service identity, authentication context and delegated authority reference where applicable.
- Tenant and application scope from trusted server-side context.
- Action, resource type and safe resource reference; outcome and stable reason code.
- Event time, ingestion/record time, clock source and timestamp confidence.
- Request, command, operation, correlation and causation references where applicable.
- Source component, version, environment and exact release/build reference.
- Minimal approved evidence payload or protected evidence pointer; classification and redaction result.
- Integrity digest, canonicalization version and predecessor/checkpoint reference where applicable.

Owner decisions required: hash algorithm/version; canonical serialization; chain partitioning and ordering; key custody and rotation; verifier identity/privileges; checkpoint cadence and event range; external witness; immutable archive boundary; clock synchronization and drift handling; and treatment of missing, late, duplicate, malformed or unverifiable records.

Integrity states must distinguish at least: NOT_CHECKED, VERIFIED_VISIBLE_CHAIN, CHECKPOINT_VERIFIED, ARCHIVE_VERIFIED, RESTORE_VERIFIED, FAILED, PARTIAL and UNKNOWN. Exact names are proposals pending approval. Never display a green integrity state from stale, partial or incomplete verification.

## 6. Checkpoint, archive and restore custody

| Lifecycle stage | Required owner policy and evidence |
|---|---|
| Captured | Trusted attribution, approved schema, source identity, scope, time and stable ID |
| Integrity-checked | Verifier version, source/build SHA, database identity/role, time range, row counts, digest and result |
| Checkpointed | Signed checkpoint or independent witness, chain-head digest, covered event range, signer/key version, timestamp, custody location and independent verification |
| Archived | Export manifest, scope/range/count/schema versions, digests, checkpoint, encryption/key metadata, authorization and archive acknowledgement/retention lock |
| Restore-verified | Isolated target, source archive identity, expected/actual counts, object digests, checkpoint match, chain continuity, duplicate/replay handling and verifier report |
| Retention-reviewed | Approved data-class/jurisdiction schedule, effective date, holds, investigations, statutory/contractual exceptions and reviewer |
| Disposition-authorized | Exact scope, policy version, hold check, requester, independent approver where required, execution boundary and expiry |
| Disposition-verified | Deletion/tombstone certificate, affected-object inventory, processor acknowledgements, backup/replica treatment, residual-retention exceptions and post-action verification |

Checkpointing does not prove events were captured before the checkpoint. Archive upload success does not prove integrity, encryption, retention lock or retrievability. Restore verification does not certify production disaster recovery. Primary-store deletion does not prove deletion from replicas, backups, exports, caches or processors.

## 7. Retrieval, search and export authority

Owner must define:
- Authorized roles and purpose for ordinary evidence read, sensitive evidence read, search, bulk export, archive retrieval and verifier access.
- Tenant/application and resource-level scope enforcement before filtering, pagination, aggregation or existence disclosure.
- Independent approval requirements for bulk/high-risk export and break-glass access.
- Redaction, minimization, field-level authorization, watermarking, encryption, download expiry and recipient restrictions.
- Export manifest fields: requester, approver, purpose, query/filter, scope, time range, event count, schema versions, generation time, digest, checkpoint/verification state and recipient.
- Logging of denied, failed, completed and downloaded export attempts; audit-of-audit coverage.
- Retention and secure disposal of generated export copies, caches and temporary files.

## 8. Retention, legal hold and disposition

No retention period or legal interpretation is proposed as approved. For each evidence category and jurisdiction, owner must provide:

| Field | Owner input |
|---|---|
| Data/evidence class and purpose | PENDING |
| Controller/owner and lawful basis / authority | PENDING |
| Jurisdiction and applicable obligation | PENDING |
| Policy ID/version, approval and effective date | PENDING |
| Retention start event and clock/timezone semantics | PENDING |
| Retention duration and review interval | PENDING |
| Legal-hold trigger, requester and approver | PENDING |
| Hold scope, custodian, review/expiry and release authority | PENDING |
| Exceptions for investigation, security, finance, contract or statutory retention | PENDING |
| Covered locations: primary, replicas, backups, archives, exports, caches, logs and processors | PENDING |
| Disposition method and proof requirements | PENDING |
| Appeal/escalation and conflicting-policy resolution | PENDING |

Safety rule pending owner ratification: unresolved retention policy, unknown hold status, incomplete archive verification or missing approval must block destructive disposition and escalate; do not invent an expiry default or purge authority.

## 9. Roles and separation of duties

| Responsibility | Role appointment / authority to record |
|---|---|
| Audit policy owner | PENDING |
| Evidence data owner / classification owner | PENDING |
| Legal/privacy reviewer | PENDING |
| Evidence producer/service owner | PENDING |
| Verifier operator | PENDING |
| Independent checkpoint signer/key custodian | PENDING |
| Archive custodian | PENDING |
| Search/export requester and approver | PENDING |
| Retention administrator | PENDING |
| Disposition executor and independent verifier | PENDING |
| Incident/recovery owner | PENDING |

Request, approval, execution and verification should be separated for destructive, privileged or high-impact actions where policy requires. Database/platform administrators must not be silently treated as independent evidence custodians.

## 10. Proposed acceptance scenarios — not executed

| ID | Scenario | Expected outcome |
|---|---|---|
| D13-AC-01 | Required route/job/worker action occurs | Exact approved event/evidence is attributable and traceable to source and outcome |
| D13-AC-02 | Required route/job has no writer instrumentation | Coverage gap is visible and blocks claimed completeness |
| D13-AC-03 | Sensitive read or export is denied | Denial is recorded without leaking protected content |
| D13-AC-04 | Actor or tenant scope is caller-forged | Trusted server context governs attribution; forged scope is rejected |
| D13-AC-05 | Capability evidence and cross-cutting audit both exist | References remain distinct and do not imply one store's guarantees for the other |
| D13-AC-06 | Audit payload contains a secret or prohibited personal data | Approved minimization/redaction prevents unsafe persistence/export |
| D13-AC-07 | Historical row or chain head is modified by privileged actor | Independent checkpoint detects covered rewrite; limits before checkpoint are disclosed |
| D13-AC-08 | Visible-chain verifier passes but coverage is incomplete | Status does not claim complete audit coverage |
| D13-AC-09 | Scheduled verifier misses its window or fails | Alert, owner, evidence preservation and incident handling follow approved policy |
| D13-AC-10 | Checkpoint signer key is expired/revoked/unknown | Checkpoint status is FAILED/UNKNOWN; no green trust state |
| D13-AC-11 | Archive upload succeeds but digest/manifest mismatch occurs | Package is quarantined and not considered archived |
| D13-AC-12 | Archive object is altered or unavailable | Integrity/retrieval failure is visible and escalated |
| D13-AC-13 | Restore produces count mismatch or broken chain | Restore remains unverified; canonical history is not silently rewritten |
| D13-AC-14 | Historical replay would duplicate evidence | Replay identity/dedupe prevents duplicate canonical evidence or quarantines conflict |
| D13-AC-15 | Export request crosses tenant/application scope | Query is denied or scoped before aggregation; no existence disclosure |
| D13-AC-16 | Export is approved but download is not completed | Approval and execution/download are distinct evidence states |
| D13-AC-17 | Legal hold is active at retention expiry | Destructive disposition is blocked and hold is preserved |
| D13-AC-18 | Retention schedule is missing or jurisdiction is unknown | No automatic purge; escalation and policy resolution required |
| D13-AC-19 | Disposition is approved but execution fails partway | Partial result, affected locations and retry/reconciliation state are recorded |
| D13-AC-20 | Primary copy is purged but backup/replica remains | Disposition is not reported complete; residual copy is tracked or exception approved |
| D13-AC-21 | Evidence export or hold change is performed by privileged operator | Action itself is audited and independently reviewable |
| D13-AC-22 | User requests erasure of data referenced by immutable audit evidence | Approved legal/privacy policy determines minimization, restriction or disposition without corrupting chain |
| D13-AC-23 | Audit service is unavailable during a protected action | Action follows explicitly approved fail-safe policy; no silent audit loss |
| D13-AC-24 | Dashboard displays old verification report | Staleness and coverage are visible; no current verified badge is shown |

These are design proposals, not executed tests or approved requirement-specific acceptance oracles.

## 11. Dependencies and boundaries

| Dependency | Boundary |
|---|---|
| D-002 — Requirement semantics | Supplies approved requirement-level event and audit coverage bindings |
| D-008 — Event transport/schema | Governs event transport, schemas and delivery; does not replace audit evidence custody |
| D-009 — Data scope | Governs tenant/application key and isolation decisions |
| D-010 — Reporting lineage | Governs report provenance, publication and freshness |
| D-011 — Event applicability | Determines which candidate business events are required |
| D-012 — Security risk method | Governs risk scoring, exceptions and security acceptance |
| D-016 — Resilience targets | Governs recovery objectives and related service expectations |
| D-020 — Independent review/sign-off | Governs independent review and exact-scope design approval |

## 12. Owner decision and approval record

| Field | Required entry |
|---|---|
| Audit Owner / appointment evidence | PENDING |
| Data Owner / appointment evidence | PENDING |
| Legal Reviewer / appointment evidence | PENDING |
| Approved audit coverage catalogue/version | PENDING |
| Store authority and cross-reference decision | PENDING |
| Approved integrity/checkpoint/archive policy | PENDING |
| Retrieval/export authority matrix | PENDING |
| Retention and legal-hold schedule/version | PENDING |
| Disposition and restore authority matrix | PENDING |
| Independent review evidence | PENDING |
| Decision date and exact commit SHA | PENDING |

No approval is implied by creating this worksheet. D-013 remains PENDING until authorized owners approve decisions with evidence.

## 13. Explicit non-actions

Documentation-only work. No audit data was queried or changed; no verifier, test, SQL, migration, checkpoint, archive/export, restore, retention, legal hold, purge or deployment was run or configured. No cloud resource was provisioned. Business UAT remains **HOLD — NOT AUTHORIZED**.

## User design input captured — 21-Dec-2026

See [`USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md`](./USER-DESIGN-INPUT-CONSOLIDATION-2026-12-21.md) Sections 3 and 4 for the user's direction on immutable audit entries, correction-by-new-entry, audit access and export, digital integrity verification, external verification, access-attempt logging, retention baseline, emergency revocation, investigation confidentiality and disciplinary/appeal evidence. This input informs D13-A through D13-J, especially retrieval/export authority, retention/legal hold, archive and disposition. It does not establish runtime coverage, approved retention schedules, legal authority, independent custody or operational assurance. D-013 remains **PENDING**.
