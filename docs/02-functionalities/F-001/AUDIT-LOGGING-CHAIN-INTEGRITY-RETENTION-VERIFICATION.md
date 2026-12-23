# F-001 — Audit Logging, Chain Integrity and Evidence Retention Verification

**Assessment type:** Read-only source review  
**Assessment date:** 18-Dec-2026  
**Status:** Partial implementation observed; operational assurance and acceptance remain OPEN  
**Authority:** Documentation only. This assessment does not authorize database changes, retention operations, export, deployment or Business UAT.

## 1. Executive assessment

EPER contains two distinct audit-evidence models and must not conflate them:

1. **Cross-cutting PostgreSQL audit event ledger** — `eper_audit_events` and `eper_audit_chain_head`, with a transactional append writer, SHA-256 event envelopes, predecessor hashes, a global chain-head lock, an append-only trigger pair and a chain verifier.
2. **Capability requirement evidence** — `audit_evidence` with in-memory and JSON-file adapters, tenant-scoped reads, per-entry SHA-256 integrity hashes and append-only mutation triggers in the capability migration.

The repository also contains a cross-cutting audit trail specification describing required coverage, access, retention and acceptance controls. That specification is broader than the observed runtime wiring. It explicitly records that the PostgreSQL writer is disabled by default, that the documented initial runtime seam was limited, and that runtime-wide instrumentation, search/export, retention and production verification remain open.

**Conclusion:** source-level building blocks exist, but there is no evidence in this review of complete event coverage, applied production schema, live role/ACL verification, scheduled chain verification, independent signed checkpoints, archive durability, approved retention schedules, legal-hold operations, export workflow, restore continuity certification or compliance acceptance.

## 2. Source inventory and evidence boundary

| Source | What it establishes | What it does not establish |
|---|---|---|
| `eper/packages/audit/audit-event-store.ts` | Event envelope, payload sanitizer, canonical SHA-256 hash, transactional append, chain head, readiness probe and verifier | Runtime-wide instrumentation, applied schema, complete visibility or scheduled verification |
| `eper/packages/audit/migrations/001_audit_events.sql` | Event table, chain-head singleton, indexes, update/delete rejection triggers | That migration ran in any target database or that privileged owners cannot bypass controls |
| `eper/packages/capabilities/audit-evidence.ts` | In-memory requirement evidence, tenant-scoped lookup and per-entry integrity hash | Durable production evidence or cross-event chain |
| `eper/packages/capabilities/json-file-audit-evidence-store.ts` | Local JSON-file persistence, read-time hash validation and duplicate detection | Concurrent multi-process safety, off-host durability, encryption, backup or retention |
| `eper/packages/capabilities/migrations/002_rls_force_audit_append_only.sql` | FORCE RLS on capability tables and append-only trigger for capability `audit_evidence` | RLS on cross-cutting `eper_audit_events`; the migration targets a different table |
| `eper/docs/audit-trail-and-activity-evidence.md` | Broad required activity coverage and explicitly partial implementation status | Proof that the proposed route/job coverage and operational controls exist |
| `eper/tests/audit-event-store.test.mjs` | Test source for append, rollback, readiness and chain-integrity cases | Tests passing on the current head or live database |
| `eper/tests/audit-evidence*.test.mjs` | Test source for immutability, tenant scoping, tamper detection and JSON-file corruption | Applied migration, production storage, archive or legal-hold evidence |
| `eper/tests/persistent-audit-reporting.test.mjs` | Test source for JSON-file evidence persistence across adapter recreation | Cross-process safety, PostgreSQL durability or governed export |

This is a repository source inspection. No tests, migrations, SQL statements, database catalog queries, exports, restores or retention operations were run for this document.

## 3. Canonical event attribution and coverage

The cross-cutting writer's typed envelope includes tenant and application, environment, actor type and actor ID, effective roles, action, outcome, reason code, resource, operation, correlation/request IDs, source, operation name, service version, approval and parent-event references, idempotency key, before/after hashes, payload and schema version.

The audit trail specification additionally requires coverage of authentication/authorization, sensitive reads and exports, data mutations, workflow transitions, agent/AI lifecycle, configuration/security changes, integrations/automation and platform operations.

**Coverage gap:** a schema and append function do not prove that every route, worker, scheduled job, state transition, privileged action and failure path invokes the writer. The source documentation itself says the writer defaults to disabled and runtime-wide coverage is open. A route/job-to-event inventory and exact-head instrumentation evidence are therefore mandatory.

Required controls:
- Actor and tenant context must be derived from trusted server-side authentication and authorization, not caller-controlled fields.
- Success, denial and security-relevant failure paths must be recorded.
- Critical mutation and audit evidence must share an atomic transaction/outbox where possible; otherwise the operation must fail closed or follow a separately approved degraded-mode policy.
- Sensitive reads, exports, role changes, audit configuration changes and break-glass access must themselves be auditable.
- Evidence should reference protected resources and safe hashes/identifiers, not duplicate whole sensitive records.

## 4. Hash-chain integrity and verifier limits

The PostgreSQL writer serializes chain-head selection with a transaction-scoped advisory lock, locks the singleton chain-head row, builds a canonical envelope, computes SHA-256, inserts the event with its predecessor hash and advances the stored head in the same transaction.

The verifier reads a repeatable-read, read-only snapshot, traverses predecessor pointers, recomputes each event hash, detects multiple successors/forks, unreachable/orphan rows and a mismatch between computed and stored head. It deliberately follows predecessor links rather than timestamps because the event timestamp is assigned before lock acquisition.

Important assurance limits:
- A valid result proves consistency only for rows visible to the database role and snapshot used by that invocation.
- The global chain has one serialization point and is not a per-tenant independent chain.
- A database owner or sufficiently privileged operator may be able to alter data, triggers, functions or the chain head; append-only triggers are not equivalent to an independently witnessed immutable archive.
- The source contains no demonstrated external signed checkpoint or independent witness that would detect a privileged rewrite of the entire chain.
- The readiness probe checks table presence, two enabled trigger names and one chain-head row. It does not run the verifier or prove event coverage, ACL posture, trigger function integrity or independent durability.
- No scheduled verifier, alerting threshold, incident workflow or retained verification report was evidenced in the reviewed sources.

Required assurance: run verifier on a controlled schedule and after restore; preserve signed/independently stored reports or checkpoints; alert on failure, unexpected zero coverage, chain-head discontinuity and verification lag; retain the exact commit, database identity, role, time range, row count and verifier result.

## 5. Append-only and tenant-isolation controls

The cross-cutting migration installs BEFORE UPDATE and BEFORE DELETE triggers on `eper_audit_events`. The capability migration applies FORCE ROW LEVEL SECURITY to capability tables and installs an update/delete rejection trigger on `audit_evidence`.

These are separate tables and controls. The reviewed capability RLS migration does not establish RLS for `eper_audit_events`. The cross-cutting migration 001 itself does not create RLS policies. The prior database-security review also identified the initial audit migration as lacking RLS.

Required live verification includes:
- Table owner, superuser and BYPASSRLS identities.
- LOGIN/NOLOGIN role membership and SET ROLE paths.
- INSERT/SELECT/UPDATE/DELETE/TRUNCATE/TRIGGER/REFERENCES privileges.
- PUBLIC grants, default privileges, sequence/function ACLs and SECURITY DEFINER functions.
- Trigger enabled state and trigger/function owner and definition.
- Tenant/application filters in search and export queries.
- Cross-tenant negative tests under the actual runtime role.
- Separate break-glass and retention-administrator roles with approval and audit evidence.

Do not infer that append-only trigger coverage prevents TRUNCATE, DDL, owner-level bypass, restore-time rewrite or privileged trigger disablement.

## 6. Redaction and privacy

The cross-cutting payload sanitizer redacts values when key names match a sensitive-key expression, limits nesting, object entry and array sizes, and truncates long strings. This is a useful defensive layer, not a complete data-loss-prevention policy.

Known limitation: sensitive values stored under innocuous or domain-specific keys may not match the key-name expression. Arbitrary strings can still contain personal data, secrets or provider response fragments. Truncation is not equivalent to redaction.

Required controls:
- Define an allowlisted event payload schema by event type; reject unknown fields for high-risk event classes.
- Apply classification-aware redaction/tokenization before persistence.
- Test nested arrays/objects, alternate key spellings, free text, encoded values and provider error payloads.
- Keep secrets, authentication headers, raw tokens, payment credentials and hidden model reasoning out of events.
- Apply the same authorization and redaction rules to UI, API, support tooling and export.
- Audit access to audit evidence and all export/download actions.

## 7. Retention, archive, legal hold and evidence recovery

The reviewed audit event migration contains no retention policy, expiry scheduler, archive manifest, legal-hold state or purge workflow. The audit evidence adapters do not implement retention or legal hold. The cross-cutting audit trail document requires explicit retention schedules, controlled expiry and verified purge evidence, but labels these controls open.

The separate enterprise data-governance design records retention/legal hold/tombstone requirements for several data classes. That is a design-level governance direction and does not establish a universal audit archive or legal-hold service.

Required policy and service capabilities:
1. Data-class and jurisdiction-specific retention schedule with policy owner, effective date, rationale and approval.
2. Legal hold create/release workflow, scope, custodian, authority, expiry/review date and immutable audit events.
3. Archive export with manifest, event range, tenant/application scope, schema version, hash/checkpoint, encryption metadata and independent integrity verification.
4. Off-host immutable/WORM-capable storage, key custody, access logs, retention lock and recovery testing.
5. Controlled expiry/purge only after retention and legal-hold evaluation, with dual authorization where policy requires and a signed deletion certificate.
6. Restore/replay procedure that preserves chain continuity, prevents duplicate ingestion and records the restored source, time boundary and verification result.
7. Subject-rights and privacy requests must reconcile legal obligations and holds; no silent mutation of historical evidence.

No retention period, legal interpretation, archive provider, WORM configuration or purge authority is approved by this document.

## 8. Evidence export and search

The reviewed cross-cutting audit specification calls for permissioned search/export and says those operations must themselves be audited. The reviewed runtime sources do not establish a complete governed search/export API or operator workflow.

Before acceptance, export must:
- Enforce tenant/application/resource scope server-side.
- Require a dedicated permission and purpose/reason.
- Apply field-level redaction and bounded time/range/volume limits.
- Produce a manifest with query parameters, requester, approval reference where required, generation time, event count, schema version, checksum and chain-verification status.
- Encrypt output and govern link expiry, recipient access and download audit.
- Preserve evidence of failed, denied and completed export attempts.
- Support verifiable re-import/recovery without rewriting the canonical ledger.

## 9. Proposed verification and acceptance matrix

The companion `AUDIT-EVIDENCE-CONTROLS-MATRIX.csv` is the control-level register. Each control remains OPEN or PARTIAL until linked to exact-head tests, live database evidence, operator procedure and reviewer decision.

Minimum acceptance gates:
- Every critical route/job/action mapped to an event type and tested for success, denial and failure.
- Actual runtime configuration and applied migration recorded for the target environment.
- Runtime database role proven least-privileged, tenant-isolated and unable to mutate prior evidence.
- Tamper, fork, orphan, deletion, head mismatch and verifier visibility cases tested against a disposable PostgreSQL instance.
- Independent checkpoint/archive restore tested with chain continuity verification.
- Retention, legal hold, export, expiry and purge are approved and exercised in a non-production evidence set.
- UI/API/export access is permissioned, redacted and itself audited.
- Operational monitoring, ownership, alerting and incident runbooks are reviewed.
- Complete UI/UX assets include role-based audit review, event detail, integrity status, export approval, legal hold, retention and failure states across desktop/tablet/mobile; review and exports are tracked separately.

## 10. Explicit non-actions and decision boundaries

This increment is documentation-only. No tests were executed; no migration or SQL was applied; no live database or role was inspected; no event was inserted, changed, exported, archived, anonymized or purged; no retention schedule or legal hold was configured; no deployment or cloud resource was provisioned.

Production readiness, compliance certification, F-001 acceptance and Business UAT are not claimed. Business UAT remains HOLD — NOT AUTHORIZED.


## 11. Evidence custody lifecycle and independent verification

The companion `AUDIT-EVIDENCE-CUSTODY-LIFECYCLE.csv` defines a proposed, evidence-gated lifecycle. It is a control design, not an implemented state machine. Every transition must be attributable, scoped, versioned and independently reviewable; no transition may silently rewrite the canonical event ledger.

### 11.1 Lifecycle states

1. **Captured** — a source event or evidence object is created with stable identity, trusted tenant/application attribution, actor/service identity, event time, schema version and correlation references. Missing required attribution blocks acceptance into the governed evidence set.
2. **Committed** — the business mutation and its audit fact are committed atomically, or a separately approved outbox/degraded-mode contract records the pending evidence obligation. A successful API response alone is not proof of durable audit commit.
3. **Integrity-checked** — canonical serialization, event digest, predecessor linkage and current chain-head consistency are verified. Record verifier version, source/build SHA, database identity, role, snapshot/time range, counts and result.
4. **Checkpointed** — a signed checkpoint or equivalent independent witness binds a specific chain-head digest and event range. Signing authority, key version, timestamp, custody location and independent verification result are recorded. A checkpoint does not prove event completeness or prevent omission before checkpoint creation.
5. **Archived** — a bounded, encrypted evidence package is exported with a manifest containing scope, event range, count, schema versions, content digests, checkpoint reference, encryption/key metadata and export authorization. Archive acknowledgement and retention-lock evidence are required before the package is considered archived.
6. **Restore-verified** — a controlled restore is performed into an isolated target; source archive identity, expected/actual counts, object digests, checkpoint match, chain continuity, duplicate/replay handling and verifier report are recorded. Restore verification is distinct from production failover or disaster-recovery certification.
7. **Retention-reviewed** — an approved data-class/jurisdiction schedule and effective date are resolved; legal holds, investigations, contractual obligations and subject-rights exceptions are evaluated by authorized owners. Missing or conflicting policy means retain and escalate, not purge.
8. **Disposition-authorized** — an authorized decision records exact scope, rationale, policy version, hold check, requester, independent approver where required, execution boundary and expiry. Approval is not execution.
9. **Disposition-verified** — an approved process produces a deletion/tombstone certificate, affected-object inventory, processor acknowledgements where applicable, backup/replica treatment, residual-retention exceptions and post-action verification. Evidence of disposition must not reproduce the content that was removed.

### 11.2 Non-negotiable invariants

- Preserve the distinction between the cross-cutting `eper_audit_events` chain and capability `audit_evidence`; their hashes, scope and storage guarantees are not interchangeable.
- Hash-chain verification establishes consistency of the visible chain, not completeness, trusted event capture, privileged-rewrite resistance or immutable off-host custody.
- Independent checkpoints must be stored outside the authority that can rewrite the primary ledger; key custody and signer authorization require separate approval and evidence.
- Archive packages are not trusted merely because upload succeeded. Verify manifest, object digests, encryption metadata, retention lock and independent retrieval.
- Restores must not append historical events again or silently reset the canonical chain head. Any replay into a new ledger requires an explicit migration/recovery identity and approved reconciliation record.
- Retention clocks, legal holds and jurisdictional obligations must be resolved before disposition. Unknown policy, unknown hold status, incomplete archive verification or missing approval blocks destructive action.
- A successful purge of a primary copy does not prove deletion from replicas, backups, exports, caches or processors. Each location needs an explicit disposition or approved residual-retention exception.
- All lifecycle transitions, access, verification failures, exports, hold changes, restore operations and disposition decisions must themselves be auditable.
- Evidence references must be immutable or version-pinned; mutable URLs or branch names alone are insufficient. Store exact commit/build, artifact digest, database identity and verifier version where relevant.

### 11.3 Failure and recovery handling

Treat checksum mismatch, missing predecessor, fork, orphan, checkpoint mismatch, archive retrieval failure, expired/unknown key, restore count mismatch, duplicate replay, missing hold decision, processor non-acknowledgement and incomplete replica disposition as explicit blocked or incident states. Preserve the last verified boundary, quarantine suspect packages, prevent automatic overwrite/retry where outcome is ambiguous, and require an owner-assigned investigation. Do not display a green status from a partial or stale verification.

### 11.4 Acceptance evidence required

The CSV defines 16 proposed lifecycle controls (AEC-001–AEC-016), each with preconditions, expected outcome, evidence, owner, priority and status. All are `PROPOSED_NOT_EXECUTED`. Closure requires approved policy and authority, controlled non-production test data, exact source/build identity, reproducible verification output, evidence custody location, independent reviewer and recorded decision. No lifecycle control is closed by this document alone.

No signer, key, archive provider, WORM configuration, retention period, legal interpretation, purge role or production workflow is selected or authorized here. This increment did not run tests, create checkpoints, export/archive evidence, restore data, change retention, alter a database, deploy services or provision cloud resources.
