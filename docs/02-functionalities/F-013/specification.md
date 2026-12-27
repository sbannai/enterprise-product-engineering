# F-013 — Provider Encrypted Payload Storage and Worker Runtime

**Priority:** P1  
**Historical planning baseline:** 40% — candidate implementation described; not release-certified.

## Purpose

Provide a secure, durable execution foundation for sensitive provider payloads and background jobs. The two linked capabilities are authenticated encrypted payload storage and a recoverable worker runtime.

## Business outcomes

Protect payloads at rest; keep plaintext and key material out of logs/queues/job metadata; survive process restarts and lost wake signals; prevent duplicate or stale-worker completion; enforce tenant/application/provider/operation authorization; support key rotation/revocation/retention; expose safe operational telemetry and audit.

## Scope and boundaries

Encryption/decryption, integrity and key versioning; durable payload references; key lifecycle; durable job/outbox; claim/lease/fencing; worker startup/shutdown/heartbeat/cancellation/recovery; wake notifications; bounded retry/dead-letter/reconciliation; health/lag/redacted diagnostics; retention and audit.

Not a replacement general-purpose secrets vault, arbitrary code execution environment, unrestricted payload inspection facility, or blanket permission to retry all jobs. Queue notifications are wake-up hints only; durable job storage remains source of truth.

## Roles

Platform/Security Admin (policy and key lifecycle); Tenant/Application Admin (permitted processing policy); Integration Service (authorized payload/job submission); Worker Service Identity (scoped execution); Support Engineer (approved time-bound investigation); Auditor (authorized lifecycle evidence).

No admin role automatically receives plaintext payload or key access.

## Core execution workflow

1. Validate caller, tenant, application, provider and operation.
2. Validate payload schema/classification and size.
3. Resolve approved key reference and active key version.
4. Encrypt with authenticated encryption; bind tenant/application/purpose metadata as associated data.
5. Persist ciphertext and durable job/outbox atomically.
6. Publish wake notification after commit; worker polls durable store as recovery.
7. Worker claims job under lease and fencing token.
8. Revalidate authorization, configuration and key status immediately before execution.
9. Decrypt only in authorized execution context and verify integrity.
10. Execute bounded task; persist outcome.
11. On uncertain outcome reconcile before replay; bounded safe retry or dead-letter.
12. Apply retention/legal hold, audit and redacted operational metrics.

## Functional requirements

- Approved AEAD construction and nonce uniqueness; authenticated associated data binds scope.
- Key material accessed only through approved key-management interface; payload stores key version/reference, never raw key.
- Rotation/revocation and old-key decrypt policy explicitly governed.
- Ciphertext, metadata, job and outbox have durable transactional lifecycle.
- No reliance on in-memory queue for correctness.
- Lease expiry, fencing and idempotent completion prevent stale worker writes.
- Revalidate tenant/application/provider/purpose policy immediately before decrypt and execution.
- Timeouts, cancellation, graceful shutdown and heartbeat.
- Bounded retries per job type; unknown external outcome reconciled before retry.
- Dead-letter and controlled operator replay with audit.
- Retention, legal hold and deletion controls.
- Metrics expose queue lag, age, attempts, failures and worker health without payload content.

## Data concepts

EncryptedPayload, KeyReference/KeyVersion, DurableJob, JobOutbox, JobLease, FencingToken, JobAttempt, JobResult, DeadLetterRecord, ReconciliationRecord, RetentionPolicy and WorkerAuditEvent.

## Security and failure controls

Threat-model review; tenant/purpose binding; authenticated encryption; nonce discipline; no plaintext/key leakage; key unavailability fails closed; tamper detection quarantines; stale leases cannot commit; wake-source loss recovers through polling; shutdown/cancellation is bounded; retry is job-specific; audit failure is visible and governed.

## Application scenarios

Payments: provider request/response and reconciliation. Webhooks: signed event processing. Messaging: approved notification dispatch. Assets: general file-security scanning/processing. Conferencing: provider create/revoke. Workflow engine: scheduled steps. CRM/marketing: approved audience snapshot and opt-out recheck. Reporting: tenant-isolated aggregation.

POS scanner-specific workflows remain a future deployment use case; general file-security scanning remains in scope.

## Validation catalogue

38 proposed tests, not executed: encryption/tampering/associated data/nonce/key rotation/plaintext leakage; tenant isolation/decrypt authorization; durable commit/lost wake/concurrent claim/lease expiry/fencing; crash recovery/timeout/shutdown/cancellation/config revalidation; retry/dead-letter/unknown outcome/duplicate completion; retention/legal hold/audit failure; heartbeat/monitoring/backup-restore/schema upgrade/UI role separation.

## Acceptance criteria

Independent cryptographic threat-model review; no plaintext/key leakage; negative tenant/application/purpose authorization tests; payload/job/outbox survive restart and wake loss; fencing prevents stale completion; timeout/cancellation/shutdown/recovery proven; bounded retries and unknown-outcome reconciliation; key rotation/revocation/retention/legal-hold tested; safe dashboards; exact-head CI/PostgreSQL integration/security review; UI/UX accepted separately.

## Historical engineering reference

PR #392 and head `312a9358150c1967feba9307f1b71fbffd8cb8f5` are historical candidate references only. Seven historical workflow runs were reported successful, but this does not establish current merge, current-main integration or release certification. Outstanding historical concerns included timeout/cancellation, wake-source behavior, tenant/configuration revalidation and retention.

## Open decisions

Key-management service/custody; per-payload DEK strategy; payload size/classification; retention by jurisdiction; rotation/re-encryption policy; queued/in-flight work on key revocation; job-specific idempotency/retry; tenant concurrency quotas; maker-checker operations; RTO/RPO.

## Dependencies

F-008 provider configuration/secret references; F-009 audit/evidence; PostgreSQL, durable outbox, observability and approved key-management capability.

## Governance

40% historical baseline retained. No code, migrations, merges, deployments, production key activation or provider execution authorized. No chargeable AWS resources or second deployment. Business UAT: **HOLD — NOT AUTHORIZED**.
