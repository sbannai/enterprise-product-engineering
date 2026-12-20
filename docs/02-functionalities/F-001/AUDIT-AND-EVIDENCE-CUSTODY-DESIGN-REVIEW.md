# F-001 — Audit and Evidence Custody Design Review

**Review date:** 20-Dec-2026  
**Criterion:** L3-09 — Audit and evidence  
**Review type:** Source-mapped cross-artifact design review  
**Disposition:** READY FOR REVIEW — AUDIT / DATA GOVERNANCE / SECURITY / LEGAL / OPERATIONS REVIEW REQUIRED  
**Authority boundary:** No audit policy, retention period, legal interpretation, evidence custody provider, signer, key, purge role, or compliance acceptance is approved by this review.

## 1. Sources inspected

- `AUDIT-LOGGING-CHAIN-INTEGRITY-RETENTION-VERIFICATION.md`
- `AUDIT-EVIDENCE-CUSTODY-LIFECYCLE.csv`
- `AUDIT-EVIDENCE-ABUSE-CASE-MATRIX.csv`
- `eper/docs/audit-trail-and-activity-evidence.md`
- `eper/packages/audit/audit-event-store.ts`
- `eper/packages/audit/migrations/001_audit_events.sql`
- `eper/packages/capabilities/audit-evidence.ts`
- `eper/packages/capabilities/json-file-audit-evidence-store.ts`
- `eper/packages/capabilities/migrations/002_rls_force_audit_append_only.sql`
- `eper/tests/audit-event-store.test.mjs` and related audit evidence test sources.

## 2. Executive assessment

The source establishes two distinct audit-evidence models:
1. The cross-cutting PostgreSQL event ledger, `eper_audit_events` with singleton `eper_audit_chain_head`, transactional append writer, SHA-256 predecessor chain, append-only triggers and a read-only verifier.
2. Capability-level `audit_evidence`, with in-memory and JSON-file adapters, tenant-scoped reads, per-entry integrity hashes and append-only protection in the capability persistence migration.

The audit trail specification defines broad required activity coverage and explicitly states that the PostgreSQL writer is disabled by default, runtime-wide instrumentation is incomplete, and search/export, retention and integrity operations remain open. The evidence custody lifecycle and abuse-case catalogues are useful target controls, but all lifecycle controls and abuse cases are proposed/not executed.

**Conclusion:** this is a meaningful audit foundation, not a complete auditable system or certified evidence archive. End-to-end event coverage, effective runtime privilege boundaries, independent checkpoints, off-host custody, approved retention/legal-hold policy, authorized search/export, restore continuity and operational assurance remain unresolved.

## 3. Distinct stores and trust boundaries

| Store | Source-observed purpose | Scope / integrity model | Important limitation |
|---|---|---|---|
| `eper_audit_events` + `eper_audit_chain_head` | Cross-cutting attributable activity ledger | Tenant/application fields on event; one global predecessor chain; SHA-256 envelope hash | Migration 001 defines append-only triggers but does not itself define RLS; writer disabled by default per audit specification |
| Capability `audit_evidence` | Requirement/capability evidence records | Tenant-scoped store; per-entry integrity hash; append-only trigger in capability migration | Not the same schema, chain or custody guarantee as the cross-cutting ledger |
| JSON-file audit evidence adapter | Local persistence adapter | File-backed serialized entries and read-time hash validation | Not evidence of multi-process concurrency safety, encrypted off-host custody, backup or retention |

Do not combine these stores, hashes or guarantees into one implied audit chain. The capability migration's FORCE RLS list includes capability `audit_evidence`; it does not apply RLS to the separate cross-cutting `eper_audit_events` table.

## 4. Event envelope, attribution and coverage

The PostgreSQL writer constructs an envelope with event ID/time, tenant/application/environment, actor type/ID/effective roles, action/outcome/reason, resource and operation identifiers, correlation/request IDs, source/operation/service version, approval/parent references, idempotency key, schema version, before/after hashes, payload and predecessor hash. It derives a canonical serialization and SHA-256 digest, inserts the event and advances the chain head in the caller's transaction. A standalone append helper owns its own transaction; callers that need atomic business-state coupling must use the in-transaction helper on the same database transaction.

The cross-cutting specification calls for authentication and authorization, sensitive reads/exports, data mutations, workflow transitions, AI/agent activity, configuration/security changes, integration/automation and platform operations, including security-relevant denials and failures.

**Critical coverage gap:** the audit specification says the writer defaults to disabled and the initial runtime seam covered only a limited agent route. A schema, append API, migration or test file does not establish that all routes, jobs, workers, transitions, denials, exports and privileged operations invoke it. No complete route/job/state-transition-to-event matrix or current-head instrumentation evidence was established by this review.

Required coverage inventory must bind each operation to:
- Trusted authenticated actor/service/system identity and tenant/application/resource scope.
- Action, outcome and stable reason code, including denial/failure paths.
- Event schema/version and safe resource reference.
- Correlation/request/operation and parent/approval references where applicable.
- Business mutation and audit transaction boundary or approved degraded-mode behavior.
- Search/export visibility, retention class and acceptance scenario.

## 5. Hash-chain integrity and verifier limits

Source behavior:
- Append obtains a transaction-scoped advisory lock and locks the singleton chain-head row.
- Event insertion and chain-head update occur within the same transaction.
- The verifier uses a repeatable-read, read-only transaction, traverses predecessor pointers rather than timestamps, recomputes event hashes, detects forks and unreachable/orphan events, and compares computed and stored chain heads.
- The verifier source explicitly limits its report to rows visible to the database role at read time.
- The readiness probe checks schema presence, enabled append-only triggers and exactly one initialized chain-head row; it does not certify event coverage, effective role privilege, RLS, independent custody or chain validity.

A valid hash chain proves consistency of the visible sequence, not completeness of captured activity, trusted attribution, resistance to privileged rewrite, or independent immutable custody. A privileged actor able to alter data and recompute the chain may defeat an unanchored hash chain. A checkpoint created after an omission cannot prove the omitted event was ever captured.

The current global chain serializes writers across all tenants. That is a source-observed design property; capacity, availability and tenant-isolation implications require architecture/operations review rather than assumed performance or correctness.

## 6. Append-only, isolation and privilege boundary

The cross-cutting migration creates BEFORE UPDATE and BEFORE DELETE triggers for `eper_audit_events`. The inspected migration does not define RLS policies or an explicit least-privilege application writer/reader/verifier role for that table. Trigger presence alone is not a complete privilege boundary: table owners, superusers, privileged DDL paths or trigger-disabling authority may bypass ordinary protections.

The separate capability migration applies FORCE RLS to capability tables and makes capability `audit_evidence` append-only for ordinary application paths. That does not certify the cross-cutting ledger.

Required evidence:
- Effective table owner, role attributes, membership/inheritance and grants for every audit writer, reader, verifier, operator and migration identity.
- Whether any runtime principal can own the table, bypass RLS, disable triggers or alter the schema.
- Explicit RLS/tenant/application policy decision for cross-cutting ledger access, including whether verifier is intentionally global and how scoped read/export is enforced.
- Negative tests for cross-tenant search, export, counts and resource identifiers using actual least-privilege roles.
- Separation of audit writing, verification, checkpoint signing, archive custody, retention administration and disposition approval.

No live catalog, grant, RLS or role verification was performed.

## 7. Redaction and data minimization

The writer's sanitizer redacts object properties whose keys match a forbidden-key pattern, limits nesting, array/object entry counts and string length, and canonicalizes the resulting envelope. This is useful defense-in-depth but is not a complete data-loss-prevention or classification control. Key-name filtering cannot reliably detect secrets or personal data embedded in free text, innocuously named fields, encoded content or arbitrary identifiers. Truncation can also leave a sensitive prefix.

Required design:
- Per-event-type allowlisted payload schemas and field classification.
- Minimize event payloads to opaque references, stable reason codes and approved hashes.
- Reject or redact sensitive content before it reaches persistent audit storage, logs or exports.
- Canary-secret and adversarial personal-data tests across nested values, free text, arrays and encoded payloads.
- Retain redaction decisions and schema versions without retaining the sensitive value.

## 8. Search, export and operational audit

The audit specification requires server-side tenant/role filtering and permissioned search/export, and requires audit search/export and configuration changes to themselves be audited. The reviewed source inventory does not establish a complete production search/export workflow, route-level authorization, export manifest, expiry, watermarking, recipient controls or audit-of-audit coverage.

Search and export must:
- Resolve trusted tenant/application and resource scope server-side.
- Prevent existence/count leakage through filters, pagination and error behavior.
- Apply field-level redaction and purpose limitation.
- Require explicit export authority, reason and scope; bind approval to the exact export request.
- Record request, denial, result count, manifest digest, requester, approver, destination and expiry without copying the exported content into the audit event.
- Audit audit-log access, verifier execution, configuration, hold changes, retention actions, restore and disposition attempts.

## 9. Evidence custody lifecycle

The existing lifecycle catalogue defines Captured → Committed → Integrity-checked → Checkpointed → Archived → Restore-verified → Retention-reviewed → Disposition-authorized → Disposition-verified. This separation is sound and should be preserved.

Key controls:
- Atomic business/audit commit or an explicitly approved fail-closed/degraded-mode obligation.
- Verifier output tied to exact source/build, database identity, role, snapshot/range, counts and verifier version.
- Independent signed checkpoint with signer authorization, key version, custody and independent verification.
- Encrypted archive manifest binding tenant/scope, range, counts, schema versions, digests, checkpoint and export approval.
- Independent archive retrieval and retention-lock proof; upload acknowledgement alone is not archive assurance.
- Isolated restore with count/digest/head continuity and duplicate/replay reconciliation.
- Approved data-class/jurisdiction schedule, effective date and legal-hold/investigation precedence.
- Exact-scope disposition authorization separated from execution; unknown/conflicting hold or missing policy blocks destructive action.
- Post-disposition inventory across primary, replicas, backups, exports, caches and processors, with authenticated acknowledgements or explicit residual-retention exceptions.

The lifecycle catalogue AEC-001–AEC-016 is marked PROPOSED_NOT_EXECUTED. The abuse-case matrix AE-ABUSE-001–018 is also proposed/not executed. These are design coverage, not test results or operational controls.

## 10. Failure, recovery and incident states

Checksum mismatch, missing predecessor, fork, orphan, chain-head mismatch, checkpoint mismatch, archive retrieval failure, unknown/expired key, restore count mismatch, duplicate replay, unknown hold status, processor non-acknowledgement and incomplete replica disposition must remain explicit blocked/incident states.

Preserve the last independently verified boundary, quarantine suspect evidence, retain original identities and manifests, prevent downstream approval/export/disposition while integrity is in doubt, and require accountable investigation and explicit release. Never overwrite or silently repair the original evidence. Do not equate successful upload, processor acknowledgement or green cached dashboard with verified custody.

## 11. Owner decisions and dependencies

| Decision | Register ID | Status | Required closure |
|---|---|---|---|
| Audit coverage and evidence custody | D-013 | PENDING | Approved event catalogue, retention/legal-hold policy, retrieval/export roles, archive custody, integrity checkpoints and disposition authority |
| Security risk method and thresholds | D-012 | PENDING | Approved risk method and authority for integrity/security incident acceptance |
| Event transport/schema governance | D-008 | PENDING | Event schema, producer/consumer ownership, delivery and retention alignment |
| Capability data scope | D-009 | PENDING | Scope and isolation boundary for capability evidence vs tenant/application access |
| Independent review/sign-off | D-020 | PENDING | Named independent reviewers, resolved findings and exact-scope Design Authority decision |

No retention duration, jurisdictional rule, legal interpretation, signer, key custodian, archive provider, WORM mode, purge role or maker-checker policy is inferred.

## 12. Verification plan (not executed)

When explicitly authorized, use an isolated local/integration test bed and controlled synthetic data:
1. Prove event capture for every route/job/state transition and success/denial/failure path in the approved coverage matrix.
2. Inject audit-store failure during protected mutation and verify atomic rollback or approved durable degraded-mode behavior.
3. Run concurrent append tests; verify predecessor uniqueness, no forks and stable chain-head update.
4. Test payload allowlists, redaction, canary secrets and sensitive free-text/encoded values.
5. Verify actual writer/reader/verifier/admin role privileges, RLS scope, trigger protections and owner/BYPASSRLS boundaries.
6. Tamper, fork, orphan and head-mismatch fixtures; record verifier version and exact database snapshot.
7. Verify independent checkpoint signature, custody separation, archive retrieval/retention lock and manifest integrity.
8. Restore to isolated target and prove counts, digests, chain continuity and replay idempotency.
9. Test cross-tenant/application search/export denial, audit-of-audit and manifest/expiry behavior.
10. Exercise unknown/legal hold, partial processor deletion, backup/replica residuals and disposition denial.
11. Bind all outputs to exact commit, migration identity, database identity, test command, non-skipped output and independent reviewer.

No test, verifier, migration, database query, export, checkpoint, archive, restore or disposition operation was executed in this review.

## 13. Review disposition and non-actions

L3-09 remains **READY FOR REVIEW**. The package defines a strong target lifecycle and has source-level append/hash-chain and capability evidence components, but runtime-wide capture, cross-cutting ledger least privilege/isolation, independent checkpoint/custody, governed search/export, retention/legal hold and restore/disposition assurance remain open. D-013 is the principal owner decision.

Documentation-only review. No audit data, personal data, credentials, live database or archive was accessed. No test, verifier, migration, SQL, export, checkpoint, archive, restore, retention change, purge, deployment or cloud resource was executed or provisioned. Business UAT remains **HOLD — NOT AUTHORIZED**.
