# F-001 — Data Privacy, Classification, Retention, Consent and Secure Erasure

**Assessment date:** 18-Dec-2026  
**Source baseline:** EPER `main`, read-only source review  
**Status:** Several scoped lifecycle controls exist; enterprise privacy governance and subject-rights workflows are not evidenced as complete  
**Authority:** Documentation only. No personal data was accessed or changed; no deletion, export, migration, retention job or deployment was run.

## 1. Executive assessment

EPER already contains useful data-lifecycle mechanisms in specific domains:
- Tenant/application scoped data models and RLS in application-data, identity, provider and asset schemas.
- Customer account lifecycle states (active, inactive, suspended, disabled) with reason, version and audit integration. These states control access; they are not data erasure.
- OIDC subject revocation revokes associated browser sessions; sessions carry idle and absolute expiry, and login transactions expire.
- Remote Desktop Sharing has explicit consent grants, expiry and revocation timestamps, scoped by tenant/application.
- Customer assets have lifecycle states, actor-attributed deletion metadata, quarantine and upload-session expiry. Binary bytes live in an external storage provider, so metadata state alone does not prove byte deletion.
- Provider request payloads use AES-256-GCM envelope encryption, host-injected keys, versioned keyring support, explicit expiry metadata, legal hold and audited tombstones that scrub ciphertext while preserving minimal references/digests.
- Audit events are append-only and hash chained. Audit retention and lawful deletion therefore require a separate governed policy; ordinary application deletion cannot remove historical audit rows.
- Payment receipt records and issued PDF bytes are intentionally immutable. Ticket replies and application records may contain personal data, but general retention/erasure policy was not evidenced in reviewed sources.
- Backup runbook explicitly says production backup destination, encryption-key custody, retention schedule, PITR, RPO/RTO and restore certification are not established.

**Conclusion:** Domain-specific deletion and revocation must not be presented as a complete data-subject-rights (DSR) programme. No complete intake, identity verification, search/export, rectification, erasure, restriction, portability, objection, legal-hold exception, appeal or response-deadline workflow was evidenced in the reviewed repository scope.

## 2. Classification model — proposed pending approval

Use the following classification as a governance starting point, not as a claim that all existing fields have been inventoried or tagged.

| Class | Description | Examples in EPER source | Minimum handling |
|---|---|---|---|
| C0 Public | Approved public product information | Public provider catalogue metadata, published product documentation | Integrity and change control |
| C1 Internal | Operational metadata not intended for public disclosure | Build IDs, non-secret health status, workflow status | Authenticated access; avoid unnecessary disclosure |
| C2 Confidential | Customer/business information and operational records | Tenant/application settings, workflow definitions, tickets, support replies, provider connection metadata | Tenant/application isolation, least privilege, audit, retention |
| C3 Personal | Data relating to identifiable people | OIDC issuer/subject, actor IDs, session metadata, consent subject ID, created_by/updated_by | Purpose limitation, access controls, minimization, retention and subject-rights process |
| C4 Restricted | Credentials, secrets, sensitive financial evidence, private content or high-impact records | Provider credentials (external secret reference), encrypted provider request payloads, payment/receipt evidence, customer asset content, authentication/session secrets | Strong encryption/secret isolation, narrow access, audited use, explicit lifecycle and legal hold |

Classification is contextual: a tenant ID or actor ID can become personal data when linkable to an individual. Avoid placing raw personal or confidential content in audit metadata, logs, analytics, test evidence or support exports.

## 3. Data inventory and lifecycle observations

| Domain / store | Data and scope | Observed lifecycle controls | Privacy gaps / caution |
|---|---|---|---|
| OIDC subject bindings | Issuer + subject → tenant/actor | Active/revoked binding, version, revoker and timestamp; RLS | Subject value persists after revocation; no erasure/retention process evidenced |
| Browser sessions | Hashed session token, issuer/subject, tenant/actor, last seen, idle/absolute expiry, revocation | Session token hash only; session expiry and revocation; identity events append-only | Expiry is not demonstrated physical purge; cleanup/retention policy for expired session rows not evidenced |
| OIDC login transactions | State/nonce hashes, encrypted PKCE verifier, issuer, redirect, expiry, consumed time | Short expiry (store rejects beyond 10 minutes), one-time consume | Purge of expired/consumed transaction rows not evidenced |
| Customer account | Tenant, status, reason, effective time, version, updater | Audited status transition and access/tariff coordination | Inactive/suspended/disabled is not account deletion or data erasure |
| Application data | Tenant/application/entity records and model versions | Tenant/application keys, RLS, ACTIVE/ARCHIVED state | Archive is not deletion; no general retention, subject search/export or erasure workflow evidenced |
| Audit events | Actor, tenant, action, resource references, payload, hashes | Append-only triggers and hash chain | Payload sanitizer is key-name based; audit immutability conflicts with blanket erasure and requires approved minimization/retention/legal basis |
| Customer assets | Metadata, filenames, uploader, checksum, provider references; binary external | Tenant/application RLS, lifecycle active/quarantined/deleted, deleted_by/deleted_at, audit; upload session expiry worker | Metadata deletion does not prove external object purge; retention, replicas, versions, provider backups and proof of deletion need adapter-level evidence |
| Provider connections | Tenant connection, application bindings, policy, status and secret references | Scoped RLS; revoke/suspend lifecycle; secrets are references only | Secret provider, retention of validation history and deletion of external credentials require integration-specific evidence |
| Provider operation payloads | Encrypted request payload, digest, tenant/application, operation and key metadata | AES-256-GCM, keyring, policy expiry, legal hold, audited tombstone | Policy resolver and bounded legal-hold-aware purge runner remain open; no implicit expiry |
| Remote desktop sessions/consent | Tenant/application, subject, endpoint, session status, grant, expiry/revocation | Consent grant required for accepted/active sessions; expiry and revocation fields; RLS | Consent purpose, notice/version, evidence of presentation, renewal and post-session retention policy not fully evidenced |
| Payments and receipts | Orders, provider webhook digests, transactions, receipt identity/PDF bytes, snapshots | Idempotency, trusted authority, immutable issued receipt records and document bytes | Retention/legal basis and privacy request exception process not evidenced; do not mutate immutable financial evidence without approved policy |
| Tickets/support | Tenant/application ticket and reply body, creator and status | Tenant/application references and bounded reply body | Free-text can contain personal/sensitive content; no general retention/redaction/export policy evidenced |
| Backups | Logical DB dumps, potentially all included records | Local disposable backup/restore smoke and runbook | Production off-host storage, encryption, retention, legal hold, purge and restore-chain certification not established |

This is a source-derived inventory of selected high-value data domains, not a complete column-level data map. External object stores, identity providers, payment providers, logs, email/WhatsApp and analytics require separate connector inventories.

## 4. Consent and lawful-purpose governance

Consent is not a generic authorization flag and must not be inferred from an active account, login, application assignment or accepted terms in an unrelated domain.

For each consent-dependent activity, record:
- Controller/business purpose and lawful basis selected by the accountable privacy/legal owner.
- Data categories, subject, tenant/application and processing activity.
- Notice and consent text/version shown, language, presentation timestamp and collection channel.
- Affirmative action and actor/representative authority where consent is the chosen basis.
- Scope, duration, expiry, withdrawal timestamp/reason and downstream revocation result.
- Evidence reference and retention rule; avoid storing unnecessary raw notice/session data.

Remote Desktop Sharing consent schema currently has a tenant/application-scoped subject, grant ID, granted time, expiry and revoked time; sessions require a consent grant before accepted/active state. This is a scoped product-consent mechanism, not proof of platform-wide privacy consent, cookie consent, marketing consent or all legal-basis requirements.

Withdrawal must stop future processing that relies on that consent, propagate to dependent sessions/workers/providers, and preserve only records required for a separately documented lawful basis or legal obligation. The correct treatment is domain- and jurisdiction-specific; do not promise deletion where retention is legally required.

## 5. Data subject rights / privacy request workflow — proposed

Establish a controlled case workflow with:
1. **Intake:** record request type, received timestamp, jurisdiction, preferred response channel and requested scope.
2. **Identity verification:** proportionate verification; do not disclose whether a record exists before verification. Authorized representative handling requires proof of authority.
3. **Scope discovery:** resolve issuer/subject, actor, tenant/application, linked records, asset references, provider references, support records and relevant backups using controlled queries.
4. **Classification and exception review:** identify personal data, third-party data, legal claims, financial/audit evidence, security logs, legal holds and statutory retention.
5. **Decision:** approve, partially approve, deny or seek clarification with documented reason, policy/legal basis and reviewer.
6. **Execution:** perform approved access/export, correction, restriction, consent withdrawal, anonymization or erasure using domain-specific handlers. Never issue ad hoc SQL deletion as the process.
7. **Propagation:** external storage, identity provider, connected processors, caches, indexes, replicas and scheduled jobs must receive the authorized action.
8. **Verification:** prove intended data is no longer accessible/retained in target systems, or document retained exceptions and expiry.
9. **Response and closure:** record response, evidence references, exceptions, approver, completion time and any appeal/escalation.
10. **Audit minimization:** preserve only the minimum evidence needed to prove the request and lawful disposition; do not copy the erased content into the audit record.

Required request types include access, copy/portability, rectification, erasure, restriction, objection, consent withdrawal, correction of inaccurate identity linkage and appeal. Timelines and jurisdiction-specific exemptions must be approved by privacy/legal counsel; no generic statutory deadline is assumed here.

## 6. Retention schedule — no invented defaults

A retention schedule must be approved per data category and purpose. For every class, specify:
- Policy ID/version, owner, lawful basis/purpose and data subject/category.
- Trigger (creation, last activity, contract end, consent withdrawal, account closure, event completion).
- Retention period and time zone/clock semantics.
- Legal hold and regulatory/financial/security exceptions.
- Scope: primary DB, external object, replicas, caches, logs, search index, exports, backup and disaster-recovery copies.
- Disposal method, verification evidence, retry/quarantine path and exception escalation.
- Retroactive policy change approval and effect on already-created records.

**Do not assume a 30/90/365-day default.** Existing provider-payload engineering contract explicitly rejects an implicit 90-day default and leaves retention period to product/data governance. An unresolved policy yields no automatic expiry and is not purge-eligible.

## 7. Secure deletion and anonymization design

### Deletion states
- Requested → identity verified → scope mapped → hold/exception review → approved → scheduled → executing → verified → closed.
- Blocked/partially fulfilled states must identify retained categories, legal basis, owner and review/expiry date.
- A deleted UI state is not proof of byte removal; a tombstone is not proof every replica, backup or external copy is gone.

### Domain-specific treatment
- **Sessions:** revoke immediately; expire credentials; separately define physical row cleanup and identity-event retention.
- **Subject binding:** revoke mapping and sessions; consider pseudonymization only after identity resolution and legal review. Avoid breaking immutable audit references.
- **Customer account:** disable access first; separately schedule eligible records for retention/erasure. Status change alone is not erasure.
- **Application data:** archive is reversible state; implement approved per-entity export/rectification/erase semantics with relationship and FK review.
- **Assets:** mark access unavailable/quarantined, revoke download grants, delete provider object and versions through provider adapter, verify object absence, handle replicas/backups and then retain minimal tombstone/audit evidence.
- **Provider payload:** use existing actor-authorized transactional tombstone only for terminal operations, expired policy and no legal hold; current bounded purge runner/policy resolver remain incomplete.
- **Audit:** do not delete chain rows through normal application flow. Minimize payloads before append; define legal basis and schedule for audit records; evaluate irreversible redaction/cryptographic erasure only through a separately approved design that preserves chain-verification semantics.
- **Payments/receipts:** preserve immutable financial evidence as required by approved retention rules; restrict access and minimize linked personal details where lawful. Do not rewrite issued receipts.
- **Tickets:** implement case-level retention and selective redaction that preserves necessary case/audit integrity while removing unnecessary personal free-text.
- **Backups:** define expiry and deletion across backup generations, immutable retention locks and restore reapplication. A record deleted in primary DB can reappear after restoring an older backup unless deletion ledger/replay is governed.

### Verification evidence
Record request ID, approved policy version, target system, tenant/application, object reference (not content), operation ID, actor/system identity, timestamps, result, provider confirmation, retry state and audit correlation. Evidence must not retain the personal content being erased.

## 8. Privacy engineering controls

- Data minimization at collection and schema design; no collection "just in case".
- Purpose limitation and explicit tenant/application context for every data access.
- Classification labels and field-level handling for C2–C4.
- Encryption in transit and at rest with separately managed key lifecycle.
- Pseudonymize analytics and test fixtures; synthetic data only in CI.
- Redact secrets and sensitive values from logs, errors, audit payloads and support exports. Current audit sanitizer is key-name based and cannot guarantee detection of sensitive values under innocuous keys.
- Access logging and least privilege for subject search/export and privileged deletion.
- No broad support/admin query without tenant scope, purpose, case ID and approval.
- Avoid placing subject IDs, email addresses, filenames or free text in metrics labels.
- Treat data exports as high-risk artifacts: encrypt, scope, watermark where appropriate, expire and record recipient/access.
- Reassess privacy impact before new integrations, profiling, AI processing, remote access, biometrics, location or large-scale sensitive-data processing.

## 9. Privacy risk register

| ID | Risk | Priority | Required evidence |
|---|---|---|---|
| PRIV-001 | No complete column-level data inventory/classification | P0 | Owner-approved inventory and data-flow map |
| PRIV-002 | No complete DSR intake and identity verification workflow | P0 | Approved case lifecycle, access controls and response evidence |
| PRIV-003 | Retention schedules not approved across data domains | P0 | Signed purpose-specific schedule and exception rules |
| PRIV-004 | Customer account disablement confused with erasure | P0 | Separate account closure and data disposition workflow |
| PRIV-005 | External asset object deletion not proven by metadata state | P0 | Provider deletion API, version/replica handling and verification |
| PRIV-006 | Audit append-only history may contain personal data | P0 | Payload minimization, retention/legal basis and redaction strategy |
| PRIV-007 | Backups may restore previously deleted data | P0 | Backup retention, deletion ledger replay and restore procedure |
| PRIV-008 | Session/login transaction expiry not equivalent to physical purge | P1 | Bounded cleanup, audit and retention tests |
| PRIV-009 | Application-data ARCHIVED state not equivalent to erasure | P1 | Per-entity retention and export/erase semantics |
| PRIV-010 | Ticket free-text may contain sensitive personal content | P1 | Retention/redaction and export controls |
| PRIV-011 | Remote desktop consent purpose/version evidence incomplete | P1 | Notice version, presentation evidence, withdrawal propagation |
| PRIV-012 | Provider payload expiry resolver and bounded purge runner incomplete | P0 | Approved policy resolver, legal hold-aware concurrent purge |
| PRIV-013 | Payment/receipt retention and DSR exception rules not evidenced | P0 | Finance/legal-approved retention and restricted-access design |
| PRIV-014 | Audit sanitizer cannot identify all sensitive values | P1 | Schema-based allowlist and adversarial redaction tests |
| PRIV-015 | Connected processors and analytics data inventory incomplete | P1 | Processor register, data flow and deletion propagation evidence |

## 10. Acceptance gates

| Gate | Acceptance evidence | Current status |
|---|---|---|
| PRIV-G01 | Approved inventory, classification and data-flow register | Not evidenced |
| PRIV-G02 | Purpose/lawful basis and notice mapping per processing activity | Not evidenced |
| PRIV-G03 | Approved category-specific retention schedule | Not evidenced |
| PRIV-G04 | DSR intake, verification, search and response workflow | Not evidenced |
| PRIV-G05 | Export/portability format, access control and expiry | Not evidenced |
| PRIV-G06 | Rectification/restriction/objection workflows | Not evidenced |
| PRIV-G07 | Domain-specific erasure and exception handling | Partial source controls only |
| PRIV-G08 | External object deletion and replica verification | Not evidenced |
| PRIV-G09 | Audit minimization, integrity and retention policy | Partial; append-only/hash chain source |
| PRIV-G10 | Backup deletion and restore replay procedure | Not evidenced |
| PRIV-G11 | Consent notice/version/withdrawal propagation | Partial remote-desktop-specific model |
| PRIV-G12 | Privacy request negative tests, race tests and evidence retention | Not evidenced |
| PRIV-G13 | Processor/subprocessor and cross-border data map | Not evidenced |
| PRIV-G14 | Privacy owner/legal review and documented release acceptance | Not evidenced |

## 11. Priority actions

1. Appoint privacy/data-governance owner and legal reviewer; approve processing purposes and lawful bases.
2. Build full data inventory and map personal data across databases, object stores, identity providers, payment processors, logs, analytics and backups.
3. Approve retention schedule per category, including legal hold and statutory financial/audit requirements.
4. Design DSR case workflow and controlled search/export/rectification/restriction/erasure services.
5. Define deletion adapters and proof for external assets, provider payloads, sessions, tickets and application data.
6. Design backup restore replay so deleted records are not silently resurrected.
7. Harden audit payload schemas to allowlisted metadata and document non-erasure exceptions.
8. Add tests for cross-tenant request isolation, identity verification, partial fulfillment, legal hold, concurrent deletion, retry, provider failure, restore and audit rollback.

## 12. Non-actions and release position

This increment is documentation-only. No personal data was accessed, exported, modified or deleted. No retention policy was set, no legal hold was changed, no consent was granted/revoked, no session was revoked, no object was deleted, and no purge or migration was run. No tests, CI, deployment or cloud resources were executed or provisioned. All privacy acceptance gates remain open pending policy decisions and evidence; Business UAT remains unauthorized.
