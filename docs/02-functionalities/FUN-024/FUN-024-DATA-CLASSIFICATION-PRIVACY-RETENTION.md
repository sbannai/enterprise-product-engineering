# FUN-024 — Data classification, privacy and retention matrix

**Status:** Proposed classification and lifecycle policy; privacy/compliance owner approval pending.
**Business UAT:** HOLD — NOT AUTHORIZED.

## 1. Policy intent

Classify data by sensitivity and operational purpose before selecting payload, event, log, audit, UI or export fields. Classification labels below are proposed working labels, not a substitute for the organization's approved information classification policy or legal basis assessment.

## 2. Proposed classification levels

| Level | Meaning | Handling baseline |
|---|---|---|
| PUBLIC | Approved for unrestricted public disclosure | Integrity and publication approval still apply |
| INTERNAL | Routine operational/business information | Authenticated access, tenant/application scope and approved retention |
| CONFIDENTIAL | Customer, employee, commercial or sensitive business data | Need-to-know access, encryption, minimization, controlled export and audited access |
| RESTRICTED | Credentials, authentication secrets, payment authentication data, highly sensitive personal data or security-critical material | Never place in general event/proposal/audit/log payload; use protected secret/data references and dedicated controls |

## 3. Data inventory and handling matrix

| Data element | Proposed class | Allowed purpose | Storage/logging rule | Access/export rule |
|---|---|---|---|---|
| Tenant/application identifiers | INTERNAL | Scope enforcement and routing | Store as trusted references; avoid public logs | Scoped operators only |
| User/worker actor IDs and actor type | CONFIDENTIAL | Attribution, authorization and audit | Store minimum stable identity reference | Role-scoped; export only when required |
| Workflow definition and transition metadata | INTERNAL/CONFIDENTIAL by content | Process execution and provenance | Version/digest; inspect embedded business data | Scope-bound access |
| Action type, side-effect class and schema version | INTERNAL | Policy and routing | Persist stable identifiers and version | Operational/audit roles |
| Customer/employee target identifiers | CONFIDENTIAL | Resolve authorized business target | Prefer opaque references; avoid broad payload duplication | Domain-authorized detail access |
| Action payload/business fields | CONFIDENTIAL or RESTRICTED by field | Perform approved business operation | Field allow-list; minimize; protect at rest; avoid generic logs | Purpose-bound access; export minimized |
| Approval reason/comment | CONFIDENTIAL | Decision rationale and audit | Limit free text; prevent secrets/unnecessary personal data | Approver/auditor need-to-know |
| Provider credentials/tokens/private keys | RESTRICTED | Authenticate provider call | Secret manager only; never proposal/event/log/audit/export | Secret-broker access only |
| Provider account and endpoint mapping | CONFIDENTIAL | Route to approved provider account | Versioned protected configuration | Integration/security admin only |
| Idempotency key | CONFIDENTIAL | Deduplication | Store protected value or safe fingerprint; never expose in general logs | Restricted operational diagnostics |
| Provider request/response body | CONFIDENTIAL/RESTRICTED by field | Dispatch and reconciliation | Store minimum digest/status/reference; sensitive raw body only if explicitly approved | Restricted evidence access |
| Callback signature and raw callback | CONFIDENTIAL/RESTRICTED by content | Authenticity and outcome handling | Verify raw bytes; retain minimum evidence and redact secrets | Security/integration access |
| Audit event and evidence manifest | CONFIDENTIAL | Accountability and assurance | Integrity-protected; append-only where approved | Auditor/compliance scoped access |
| Security incident evidence | CONFIDENTIAL/RESTRICTED | Incident response and investigation | Separate incident access controls and retention | Security/legal need-to-know |
| Evidence export | Same as included data, never lower | Audit, regulatory or owner-approved purpose | Manifest, minimization, expiry and integrity digest | Explicit export permission and access logging |

## 4. Data minimization rules

- Keep business payload out of workflow history, logs and audit unless a field is strictly necessary for the recorded purpose.
- Prefer stable object references, schema version, canonical digest and outcome metadata over copying full records.
- Reject unknown/unapproved fields; do not silently discard them where that could conceal caller intent.
- Never place credentials, access tokens, private keys or provider secrets in proposals, events, approval comments, logs, telemetry, audit or exports.
- Avoid unnecessary free text in approval/rejection/reconciliation reasons; provide controlled reason codes plus optional minimized explanation.
- Mask or omit sensitive values in queue listings, screenshots, diagnostics and support exports.
- Define separate access to aggregate queue counts and record-level details.
- Keep data subject identity separate from service actor identity; do not infer a human actor from a worker.

## 5. Purpose and lawful processing

For each action category, the domain/privacy owner must document purpose, data subjects, data categories, lawful basis/authority where applicable, consent/notice dependency, recipient/provider, transfer location, retention purpose and data-subject request handling. Consent is not assumed to be the lawful basis for every processing activity. If the action depends on consent, validate current consent and purpose at execution time.

## 6. Retention and deletion policy

No retention period is invented here. Owners must approve a schedule by record category and applicable jurisdiction. The schedule must define:

- Active workflow, proposal, approval, execution and outbox retention.
- Provider request/response and callback evidence retention.
- Security event, audit trail and evidence manifest retention.
- Dead-letter and reconciliation record retention.
- Incident/legal-hold preservation and release authority.
- Export expiry, recipient access expiry and secure disposal.
- Backup, replica, archive and downstream copy treatment.
- Data subject correction/deletion requests and legally required exceptions.
- Cryptographic key lifecycle and deletion evidence where cryptographic erasure is used.

Deletion must not silently break required audit linkage. Where retention law or a legal hold requires preserving an audit fact, minimize or pseudonymize personal data where legally permitted and document the authority. Compliance/privacy/legal owners approve the conflict-resolution policy.

## 7. Cross-border and provider processing

Before enabling a provider, record processing location, subprocessors, transfer mechanism/assessment where required, data residency constraints, provider retention/deletion behavior, breach notification obligations and support-access model. No provider, region or transfer route is selected by this document.

## 8. Privacy acceptance evidence

- Approved data inventory and classification by field, including all 12 candidate action types.
- Purpose/lawful-basis/consent assessment for each applicable action category.
- Provider/subprocessor and cross-border review where applicable.
- Payload minimization, unknown-field rejection, redaction and secret-leakage tests.
- Role-based access review for requester, approver, operator, auditor and administrator.
- Retention schedule, legal-hold, deletion and backup lifecycle approval.
- Export authorization, minimization, manifest integrity and access-expiry tests.
- Incident and data-subject request procedures with named owners.
- Privacy sign-off tied to exact candidate commit and provider/adapter version.

## 9. Open owner decisions

- Adopted enterprise classification taxonomy and field-level mapping.
- Legal basis, notice, consent and purpose per business action.
- Retention periods and legal-hold rules per record class.
- Provider processing locations, subprocessors and transfer requirements.
- Pseudonymization, deletion and audit-linkage policy.
- Evidence export recipients, format, expiry and approval.

## 10. Non-claims

This is a proposed design matrix, not a completed DPIA/PIA, legal opinion, records-of-processing entry, retention schedule or compliance certification. No personal-data inventory from a live environment was accessed. Business UAT remains **HOLD — NOT AUTHORIZED**.