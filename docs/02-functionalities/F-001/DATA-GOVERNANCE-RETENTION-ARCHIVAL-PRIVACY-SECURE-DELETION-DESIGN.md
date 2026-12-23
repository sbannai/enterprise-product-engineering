# F-001 — Data Governance, Retention, Archival, Privacy and Secure Deletion Design

**Status:** Design and source reconciliation; enterprise-wide data governance policy is not approved or fully implemented.  
**Source baseline:** Main branch inspected 18-Dec-2026.  
**Purpose:** Define how EPER classifies, owns, accesses, retains, archives, protects, exports, corrects and securely disposes of data across tenants, applications and service domains.

## 1. Executive decision and current-state summary

EPER has meaningful data-protection controls in specific domains:
- Tenant/application-scoped access and PostgreSQL row-level security (RLS) in identity, workflow and other data stores.
- Append-only audit event and identity-event records, with audit hash-chain integrity metadata.
- Encrypted provider payloads using AES-256-GCM, versioned envelopes and key identifiers.
- Explicit retention metadata for provider payloads: expiry, legal hold and policy ID/version.
- Actor-attributed, authorized, audited provider-payload tombstoning that preserves references and digests.
- Expiry processing for abandoned customer-asset upload reservations.
- Immutable payment/receipt snapshots and idempotent workflow replay.

These controls are domain-specific. They do not establish a complete enterprise data inventory, universal classification taxonomy, approved retention schedule, subject-rights workflow, records archive, legal-hold service, universal deletion orchestrator, or organization-wide privacy compliance.

**Decision:** Adopt this document as F-001's target governance design, subject to approval by the product/design authority, security/privacy owner, data owners and legal/compliance authority. Do not treat proposed policy values as approved or trigger destructive data operations from this document.

## 2. Governance principles

1. **Purpose limitation:** Collect and process only data required for a declared product, contractual, security, operational or legal purpose.
2. **Data minimization:** Avoid copying personal, payment, provider or sensitive operational data into logs, analytics, support tickets, test fixtures or evidence packages.
3. **Tenant isolation:** Tenant scope is mandatory; application scope is additionally enforced wherever the data model and business ownership require it.
4. **Accountability:** Every privileged access, export, retention change, legal hold, key rotation and deletion must be attributable and auditable.
5. **Explicit policy:** No implicit retention period, silent expiry, or automatic purge when policy is missing or ambiguous.
6. **Preservation before disposal:** Legal hold, investigation, dispute, audit and recovery requirements take precedence over routine expiry.
7. **Least privilege:** Separate data owner, data steward, operator, security/key custodian, auditor and deletion authority.
8. **Secure lifecycle:** Protect data at collection, use, transfer, storage, backup, archive, restore and disposal.
9. **Reversibility where appropriate:** Use quarantine/tombstones and staged deletion when recovery or reconciliation is necessary; irreversible disposal needs explicit authorization.
10. **Evidence without exposure:** Record what happened, who authorized it, policy version and digest/reference; do not log raw sensitive content or key material.

## 3. Data classification and handling model

The following is a proposed classification scheme, not an assertion that every EPER field has already been classified.

| Class | Examples | Minimum handling |
|---|---|---|
| Public | Approved public product descriptions and published material | Integrity and publication approval |
| Internal | Non-public configuration metadata, operational runbooks | Authenticated access, controlled sharing |
| Confidential | Tenant business records, customer assets, workflow data, identity metadata | Tenant/application authorization, RLS, encryption in transit/at rest, access audit |
| Restricted | Authentication secrets, session credentials, provider payload plaintext, payment-sensitive data, encryption keys | Strongest least-privilege controls, secret/key custody, redaction, narrow access, no plaintext logging |

For every data element or dataset, maintain a register with:
- Dataset/table/object and owning service.
- Business owner and technical custodian.
- Tenant/application scope and data subjects/affected parties where applicable.
- Purpose, source, collection basis and downstream consumers.
- Classification, sensitivity and residency constraints.
- Storage location, replicas, caches, logs, backups and external processors.
- Retention policy ID/version, legal-hold behavior and disposal method.
- Encryption/key reference, access roles and audit events.
- Export/correction/deletion workflow and evidence location.

The initial inventory must cover PostgreSQL schemas, object/provider storage, event/outbox payloads, audit and identity events, application logs/metrics/traces, CI artifacts, backups, test data, release artifacts, support exports and third-party provider copies.

## 4. Data ownership and responsibility

| Role | Accountability |
|---|---|
| Business/data owner | Defines purpose, classification, business criticality, retention and acceptable use |
| Tenant administrator / customer controller role | Manages tenant-level authorized users and customer policy choices within product capability |
| Application owner | Defines application-specific use, access and lifecycle constraints |
| Data steward | Maintains inventory, quality, classification and policy mapping |
| Privacy/legal authority | Determines applicable legal basis, notices, rights, holds and statutory retention |
| Security owner | Approves controls, threat treatment, encryption, access reviews and incident response |
| Platform/database operator | Executes approved technical backup, archive, restore and disposal procedures |
| Key custodian | Controls encryption keys, rotation, recovery and retirement |
| Auditor/reviewer | Independently verifies approvals and evidence; cannot silently alter source records |

Names, approval authorities and deputy coverage remain to be assigned in the governance register. Do not infer that a tenant administrator can authorize every legal or irreversible deletion.

## 5. Retention policy model

A retention policy must be explicit, versioned and bound to the data scope and purpose. A proposed policy record includes:
- Policy ID and immutable version.
- Dataset/data class and processing purpose.
- Applicable tenant/application scope or approved global baseline.
- Trigger event (creation, closure, contract end, last activity, legal event or other approved trigger).
- Retention duration or explicit end date, with calculation rule and timezone.
- Archive eligibility and required archive class.
- Legal-hold precedence and exception process.
- Deletion/tombstone method and downstream propagation obligations.
- Approver, effective date, review date and change rationale.
- Applicable jurisdiction/contract reference, where confirmed by legal authority.

**No default duration is approved by this document.** A missing or unresolved policy means no automatic destructive purge. Policy changes must not silently shorten retention for existing records. Retroactive application requires an explicit, reviewed, audited decision.

### Proposed lifecycle states

`ACTIVE → RETENTION_PENDING → ARCHIVE_ELIGIBLE → ARCHIVED → DISPOSAL_ELIGIBLE → TOMBSTONED / PURGED`

Parallel states/overlays:
- `LEGAL_HOLD`: blocks disposal and may block archive movement depending on evidence requirements.
- `REVIEW_REQUIRED`: missing policy, conflicting policy, unresolved owner or disputed record.
- `RESTORE_PENDING`: data restored from backup and undergoing integrity/reconciliation checks.
- `DISPOSAL_BLOCKED`: active dependency, provider uncertainty, legal hold or failed authorization.

State transitions must be guarded by policy and actor authority, not just elapsed time.

## 6. Current domain controls and limitations

### 6.1 Provider payloads

Source review confirms:
- AES-256-GCM envelope v1 and v2; v2 binds key ID into authenticated additional data.
- v1 compatibility must remain while retained v1 payloads exist.
- Migration 042 adds `key_id`, `expires_at`, `legal_hold`, `retention_policy_id` and `retention_policy_version`; NULL expiry means not eligible for automatic purge.
- Migration 044 permits ciphertext/nonce/tag scrubbing while retaining reference, digest, scope, envelope version, key ID, retention metadata and operation relationship.
- PostgreSQL deletion requires an actor-bearing authorization decision, terminal operation state, explicit expiry and policy ID/version, no legal hold, and a transactional audit event. It is idempotent and fails closed.
- Current lifecycle design explicitly says policy resolver and bounded purge runner remain open. Current store exposes single-reference audited tombstoning, not a universal scheduled purge service.

Do not infer that all provider payloads have a resolved retention policy or that automatic purge is operational.

### 6.2 Customer assets and upload reservations

Source review confirms:
- Asset metadata is tenant-scoped and distinguishes `customer_shared` from `application_restricted`; shared visibility is explicitly linked to applications.
- Upload file policy fails closed if absent, malformed, ambiguous or empty.
- Upload-expiry worker processes bounded tenant/application scopes and batches, reports expiry count/queue age and uses retry/backoff.
- Migration 028's security-definer expiry function validates tenant context, bounds batch size, uses `FOR UPDATE SKIP LOCKED`, and changes only stale upload reservations to expired.
- The expiry worker is for abandoned upload reservations, not a general retention/purge engine for customer asset bytes.

Asset binary deletion, storage-provider lifecycle, shared-link revocation, legal hold, archive and downstream copies need an explicit policy and end-to-end verification.

### 6.3 Audit and identity records

- Audit event schema is append-only at database trigger level and stores tenant/application, actor, action, outcome, correlation references and hash-chain fields.
- Identity migration stores hashed browser session tokens, bounded session expiries, revocation metadata and append-only identity events; login transaction records have expiry.
- Audit event sanitization redacts values under sensitive-looking key names and bounds recursion/collection/string sizes. This does not prove that every sensitive value under an innocuous key is removed.
- Append-only audit tables mean routine deletion is not a valid retention operation. Audit retention, archival, legal hold and eventual disposal need a separately approved records-management mechanism that preserves verifiable chain continuity and legal obligations.

### 6.4 Payments and workflow

- Payment order and receipt records preserve immutable transaction/commercial snapshots and receipt document identity/digest.
- Workflow dead-letter replay is tenant/application scoped, requires active `workflow:admin`, a reason and idempotency key, and appends replay audit evidence in the same transaction.
- Workflow outbox events are at-least-once and provider-side idempotency is mandatory. Retention or deletion must not remove unresolved events, replay evidence or references needed to reconcile external effects.
- No universal payment, workflow, audit, identity or asset retention policy is established by these source controls.

## 7. Privacy and data-subject request handling

Subject-rights obligations vary by jurisdiction, contractual role and processing purpose. The product must support a legally reviewed, configurable request process without assuming that every request can be fulfilled by direct hard deletion.

Proposed request types:
- Access/copy of personal data.
- Correction of inaccurate personal data.
- Restriction or objection where applicable.
- Erasure/deletion where legally applicable.
- Portability/export where applicable.
- Processing-basis, status and outcome communication.

### Request workflow

1. Receive request through an authenticated, documented channel.
2. Verify requester identity and authority proportionately; do not disclose whether an account exists before verification.
3. Identify tenant, applications, data subjects, aliases and relevant processors.
4. Search the approved data inventory across primary stores, object storage, logs, event/outbox systems, backups and subprocessors.
5. Determine applicable law/contract, lawful basis, exemptions, statutory/financial/audit retention and legal holds with privacy/legal authority.
6. Approve, partially approve, reject or defer with recorded rationale and deadline.
7. Execute correction, restriction, export, anonymization, tombstone or deletion using scoped least-privilege operations.
8. Propagate to authorized processors and downstream copies where required; document backup expiry limitations and restore reapplication controls.
9. Verify completion and residual retained records; do not promise immediate deletion from immutable backups if policy/legal controls require expiry through backup lifecycle.
10. Notify requester through approved channel and close with evidence.

Request records should store minimum identity data necessary to prove handling; never store copies of the full sensitive export in general audit payloads.

## 8. Archival and retrieval

Archival is not deletion. An archive design must specify:
- Eligibility and policy version.
- Format, schema version and metadata manifest.
- Encryption, key version and independent access control.
- Integrity checksum and verification method.
- Search/index metadata with minimization.
- Retrieval authorization, SLA and audit trail.
- Legal-hold and export behavior.
- Migration/format obsolescence and periodic readability checks.
- Restore and rehydration procedure, including tenant/application boundary checks.

Archive movement must preserve relationships among records, audit evidence, immutable documents, outbox references and provider-operation identifiers. A record must not be removed from its active store until archive integrity and retrieval have been verified and the owner approves the transition.

No enterprise archive service, archive destination, archive schedule or retrieval SLA was evidenced in the reviewed source baseline.

## 9. Secure deletion and anonymization

Deletion methods must be selected by data class and storage type:
- **Logical deletion / tombstone:** retain a minimal non-sensitive reference, digest, policy provenance and deletion evidence while denying ordinary reads.
- **Cryptographic erasure:** retire/destroy a dedicated encryption key only when all retained data governed by that key is eligible and no legal hold, backup or recovery obligation requires it.
- **Physical purge:** remove data and replicas from active stores under bounded, authorized, concurrency-safe operations.
- **Anonymization:** irreversibly transform or remove identifying linkage; pseudonymization is not anonymization.
- **Backup expiry:** dispose of backup media/copies only under approved retention and legal-hold policy.

Every destructive operation must:
1. Resolve a versioned policy and exact target scope.
2. Verify actor/system identity and delegated authority.
3. Check legal holds, active workflow/provider/payment operations, retention, dependencies and unresolved disputes.
4. Use bounded batches, tenant/application isolation and concurrency-safe claims.
5. Re-check eligibility inside the same transaction that changes data.
6. Commit audit evidence atomically with the state change wherever possible.
7. Be idempotent and safe under retries.
8. Preserve minimum required tombstone/provenance where policy requires it.
9. Verify storage-provider and downstream deletion outcomes.
10. Emit evidence without raw data, secrets or key material.

A deletion request must not automatically delete append-only audit records, receipts, financial records, workflow evidence or legally held data. The privacy/legal owner determines lawful exceptions and alternate treatment.

## 10. Access, exports and secondary use

- All reads, exports and bulk queries must resolve tenant/application scope from authenticated server-side identity, never client-supplied identity alone.
- Sensitive exports require explicit permission, purpose, bounded scope, expiry, encryption and an audit record.
- Avoid exports to unmanaged local devices or shared links; where permitted, record recipient, purpose, expiry and revocation.
- Analytics, AI, search indexing, vector stores, logs and test datasets must have a declared purpose, minimization rules and retention policy.
- Use synthetic or irreversibly anonymized test data where practical; never copy production personal data into developer fixtures by default.
- Provider sharing and subprocessors require approved contract, purpose, data category, location, access and deletion obligations.
- Review role assignments and privileged service identities periodically; access revocation must include sessions, tokens, keys and provider credentials as applicable.

## 11. Security and privacy control requirements

| Control | Required behavior | Current status |
|---|---|---|
| Tenant isolation | RLS and server-side tenant context; test cross-tenant denial | Domain-specific implementation present; complete estate verification required |
| Application isolation | Enforce application scope where required by data model | Present in identity/workflow/asset paths; not universal across every reviewed schema |
| Encryption at rest | Approved storage/database encryption and key lifecycle | Provider payload encryption implemented; whole-estate coverage not evidenced |
| Encryption in transit | TLS and authenticated service links | Deployment-wide evidence not established by this review |
| Secret management | No secrets in source, logs, audit or exports | Design requirement; production secret-manager coverage requires verification |
| Auditability | Actor, scope, purpose/reason, outcome, correlation and integrity | Audit mechanisms present; coverage across all data operations not established |
| Redaction | Prevent sensitive values entering logs/events | Key-based redaction exists; needs schema allowlists and adversarial tests |
| Retention | Explicit versioned policy, hold precedence, no implicit expiry | Provider payload model present; policy resolver and purge runner open |
| Deletion | Authorized, idempotent, bounded, audited, verified | Provider payload tombstone implemented; universal deletion orchestration absent |
| Data subject requests | Verified request, search, legal review, scoped execution and response | Workflow design only; no complete product capability evidenced |
| Archive | Integrity-verified archive and authorized retrieval | Not evidenced as a platform service |
| Breach/incident | Preserve evidence, contain, assess, notify per approved obligations | Operational ownership and procedure need approval/evidence |

## 12. Operational dashboards and exception states

The governance console should display:
- Data inventory completeness and unowned datasets.
- Classification and policy coverage by service, tenant/application and data class.
- Policies awaiting owner/legal approval or review.
- Records with missing/ambiguous retention policy.
- Active legal holds, scope, owner and review date.
- Archive queue, archive checksum/retrieval test and failures.
- Deletion requests by verification/approval/execution/verification status.
- Tombstone/purge outcomes and downstream propagation exceptions.
- Key versions and retained ciphertext references without exposing key material.
- Access/export events and overdue access reviews.
- Backup copies containing retained personal data and their expiry status.
- Audit chain verification and evidence retention status.

Required UI states: loading, empty inventory, unclassified data, policy missing, policy conflict, legal hold active, approval pending, deletion blocked, archive pending, export expired, partial completion, downstream deletion pending, verification failed, completed and exception escalated.

No governance dashboard or unified alerting surface is established by the reviewed source.

## Application closure, backup handover and purge — owner direction 22-Dec-2026

For an application closure, the owner-confirmed sequence is:

1. EPER prepares a complete backup of the application's data, including the audit archive and required relationships/evidence.
2. EPER verifies backup completeness and integrity before handover.
3. If verification fails, handover stops and purge is prohibited. The original application data remains available while a corrected backup is prepared and verified.
4. The backup is handed to the Application Admin.
5. The Application Admin confirms receipt. No other role substitutes for this confirmation under the current owner decision.
6. Only after successful verification and the Application Admin's receipt confirmation may EPER proceed with application-data and audit-archive purge, subject to resolution of any applicable legal hold or mandatory retention restriction.
7. The handover, verification, Admin confirmation and purge outcome must be auditable. A separate purge-completion certificate format has not yet been decided.

This is an application-closure disposition, not permission to delete individual audit entries during an application's life. Audit records remain immutable during normal operation; final archive disposition occurs only through the controlled closure process. Backup verification, handover and purge are target requirements; no actual backup, handover or purge is claimed to have occurred.

## 13. Proposed acceptance scenarios — not executed

1. Every in-scope dataset has a named owner, classification and declared purpose.
2. Missing retention policy blocks automated destructive action.
3. Policy version and trigger are persisted and auditable for each governed record.
4. Policy change cannot silently shorten an existing retention period.
5. Legal hold blocks deletion, purge, key retirement and archive disposal as applicable.
6. Tenant/application boundary tests deny cross-scope reads, exports and deletion.
7. Provider payload tombstone preserves reference/digest/policy provenance and blocks decryption.
8. Unknown provider payload key ID and authentication failure fail closed.
9. v1 payload remains readable until lawful disposal; key retirement is blocked while references remain.
10. Asset upload expiry affects only stale reservations, not customer asset content.
11. Asset deletion verifies object bytes/provider outcome and shared-link revocation.
12. Audit and identity events remain append-only and chain integrity verifies after archive/restore.
13. Sensitive-value redaction tests include misleading key names and nested payloads.
14. Subject access/export request verifies requester and applies tenant/application scope.
15. Erasure request is reviewed against financial, audit, legal-hold and backup obligations.
16. Correction/erasure propagates to approved processors and secondary stores, with exceptions tracked.
17. Archive retrieval verifies checksum, schema and authorization.
18. Deletion job is bounded, concurrency-safe, idempotent and audited atomically.
19. Backup restore re-applies post-backup deletion/hold decisions before data is exposed.
20. Export links expire and cannot be used across tenants or by revoked actors.
21. Retention review and access recertification produce owner sign-off.
22. Privacy/security incident workflow preserves evidence and records required decisions.

These are proposed acceptance criteria. Source inspection is not test execution, legal review, privacy certification or UAT evidence.

## 14. Decisions and open actions

| ID | Decision/action | Owner | Priority | Status |
|---|---|---|---|---|
| DG-01 | Approve enterprise data classification taxonomy | Design authority + Security | Critical | Pending |
| DG-02 | Assign data owners and complete dataset inventory | Product/data owners | Critical | Pending |
| DG-03 | Approve retention schedules by dataset/jurisdiction | Data owners + Legal | Critical | Pending |
| DG-04 | Define legal-hold intake, scope, review and release | Legal + Compliance | Critical | Pending |
| DG-05 | Build policy resolver and bounded purge runner for provider payloads | Engineering + Data Governance | High | Open in source design |
| DG-06 | Define customer asset binary deletion and storage-provider lifecycle | Assets owner + Security | High | Pending |
| DG-07 | Define audit/identity archive and lawful disposal model | Security + Legal | High | Pending |
| DG-08 | Define subject-rights request operating model and SLA | Privacy + Product | High | Pending |
| DG-09 | Inventory logs, analytics, AI/vector stores, caches and subprocessors | Platform + Data owners | High | Pending |
| DG-10 | Define export controls and access recertification | Security + Product | High | Pending |
| DG-11 | Add data lifecycle dashboard and exception alerts | Product + Platform | Medium | Proposed |
| DG-12 | Execute privacy/security acceptance suite and independent review | QA + Security + Legal | Critical | Not run |

## 15. Source inventory reviewed

- `eper/docs/PROVIDER_PAYLOAD_RETENTION_AND_KEY_LIFECYCLE.md`
- `eper/packages/audit/migrations/001_audit_events.sql`
- `eper/packages/audit/migrations/028_customer_asset_cross_application_expiry.sql`
- `eper/packages/audit/migrations/040_encrypted_provider_payload_store.sql`
- `eper/packages/audit/migrations/042_provider_payload_lifecycle_metadata.sql`
- `eper/packages/audit/migrations/044_provider_payload_tombstones.sql`
- `eper/packages/integrations/postgres-encrypted-provider-payload-store.ts`
- `eper/packages/integrations/provider-payload-keyring.ts`
- `eper/packages/identity/migrations/001_customer_oidc_sessions.sql`
- `eper/packages/identity/postgres-customer-identity-session-store.ts`
- `eper/packages/assets/customer-asset-file-policy.ts`
- `eper/packages/assets/customer-asset-upload-expiry-worker.ts`
- `eper/packages/assets/customer-asset-upload-expiry-config.ts`
- `eper/packages/assets/postgres-customer-asset-repository.ts`
- `eper/packages/workflows/workflow-outbox-dead-letter-replay.ts`
- `eper/packages/payments/postgres-payment-store.ts`

## 16. Explicit non-actions and status

The application-closure backup/handover/purge sequence above records owner direction; it does not claim execution. No legal hold was created/released; no personal data was exported; no record was archived, anonymized, tombstoned or purged; no key was rotated or destroyed; no database, migration or cloud resource was changed.

**Current decision:** Enterprise data governance, retention and privacy lifecycle are NOT FULLY ESTABLISHED. Domain-specific controls exist as listed above. Business UAT remains HOLD — NOT AUTHORIZED.


## 17. Acceptance traceability and evidence control

The 22 proposed scenarios in `DATA-GOVERNANCE-ACCEPTANCE-TRACEABILITY.csv` provide the execution-oriented traceability layer for the acceptance criteria in Section 13. They map each scenario to the privacy control catalogue (`DATA-PRIVACY-RETENTION-ERASURE-CONTROLS.csv`), an accountable owner role, priority and minimum evidence artifact.

**Status rule:** all DG-AT-001 through DG-AT-022 are `PROPOSED_NOT_EXECUTED`. They are not test results, implementation evidence, policy approval, legal advice, privacy certification or Business UAT evidence. Closure requires an approved owner, controlled test environment, exact source/build identity, reproducible result, retained evidence reference and independent review where required.

The scenario matrix is additive to (not a replacement for) the 30 PRIV controls. A PRIV control describes a governance/control objective; a DG-AT scenario describes a testable acceptance condition and evidence expectation. Do not mark a PRIV control closed solely because a proposed scenario exists.
