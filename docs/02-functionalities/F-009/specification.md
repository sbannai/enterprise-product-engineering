F-009 — Audit Trail and Evidence Retrieval
P1 · Partial foundation · Not release-certified
Purpose: Ensure every important EPER action can be traced to a trustworthy, tamper-evident record—and that authorized people can retrieve the evidence needed for operations, support, security investigations and compliance.

The historical tracker records an audit implementation foundation and some audit tests, but does not certify complete runtime coverage or end-to-end evidence retrieval. The historical planning estimate is 35%; this is a baseline, not a newly verified completion score.

The required baseline includes actor, tenant, application, timestamp, action, target, before/after state, outcome, correlation ID, immutability and failure atomicity.

1. Business outcomes and scope
F-009 is the cross-cutting evidence layer for all six EPER capability families—not merely an activity log for one screen.

It must provide:

Accountability: identify who or what performed an action, under which effective roles and authority.

Traceability: connect an action to its tenant, application, environment, resource, request and related business transaction.

Integrity: make unauthorized alteration, deletion, reordering or omission detectable.

Investigation: let authorized personnel reconstruct what happened, when, why and with what outcome.

Compliance evidence: support controlled retention, legal holds, export, backup and restoration.

Operational assurance: detect audit-write failures, integrity breaks, unusual access and evidence-export activity.

In scope

User, service, worker, integration, administrator, workflow, configuration, security and privileged actions.

Successful, denied, failed, rejected and partially completed actions.

Before/after change summaries, subject to sensitive-data redaction.

Append-only persistence, cryptographic integrity, tenant-scoped retrieval, evidence exports and audit operations.

Audit coverage across APIs, background jobs, scheduled work, webhooks, payment operations, administrative interfaces and data access.

Out of scope

Replacing application logs, metrics, traces or security monitoring tools.

Treating browser-generated activity as authoritative evidence.

Storing passwords, access tokens, payment credentials, private keys or unrestricted personal data in audit payloads.

Allowing application administrators to edit or delete historical audit records.

Treating a successful log write as proof that the underlying business action was authorized or correct.

2. Roles and responsibilities
Role

Permitted responsibility

Platform Admin / Security Admin

Govern platform-wide audit policy and authorized platform-level investigations.

Customer Admin

Search evidence only within assigned tenant and application scope, subject to permission.

Auditor / Compliance Reviewer

Read and export authorized evidence; no alteration rights.

Support Engineer

Investigate assigned support cases using approved, time-bound access.

Developer / Service Account

Append events for authorized operations; no unrestricted historical read or mutation.

Tester

Verify audit coverage, integrity, denial behavior and export correctness in approved test environments.

System / Worker

Record attributable automated actions, retries, failures and outcomes.

Separation of duties is important: the person who administers a business capability must not automatically gain unrestricted access to its audit evidence or the ability to alter it.

3. End-to-end workflow
Audit capture and evidence retrieval
Business action occurs — a user, service, integration or worker initiates an operation.

Resolve trusted context — authenticate the actor and establish tenant, application, environment, effective roles, permissions and correlation identifiers from trusted server-side context.

Build canonical event — normalize the event type, action, target, outcome, reason, timestamps, source and permitted change summary.

Persist with integrity linkage — serialize the append, calculate the event hash and predecessor linkage, and persist the audit event with the required business transaction.

Enforce the write decision — acknowledge the protected mutation only after required audit persistence succeeds. Otherwise roll back or fail closed, unless a separately approved and evidenced degraded-mode policy applies.

Store append-only evidence — prevent application roles from updating or deleting prior events; monitor the chain head and write health.

Authorize retrieval — check the caller's role, tenant, application, purpose and requested evidence scope on the server.

View or export evidence — apply redaction, limits and export reason requirements. Record the search and export actions themselves in the audit trail.

Verify and retain — periodically replay integrity checks, monitor anomalies, enforce retention and legal holds, and verify backup restoration.

Immutable Audit Trails: From Logs to Cryptographic Proof
Critical failure rule: a high-risk mutation must not be acknowledged as successful if its required audit record was not durably persisted. A degraded mode cannot be silently introduced; it needs explicit approval, a narrow scope, monitoring, a time limit and a reconciliation process.

4. Canonical audit event requirements
Every event should follow a versioned schema. Minimum fields:

Field group

Required information

Identity

Event ID; actor ID; actor type; effective roles/permissions; authenticated subject.

Scope

Tenant ID; application ID; environment.

Time

Trusted UTC occurrence time; server-recorded persistence time.

Action

Event type, action, capability/module, operation and outcome.

Target

Resource type, resource ID and relevant parent reference.

Change

Redacted before/after summary or changed-field list, where applicable.

Reason

Reason code, denial/failure explanation or approved administrative justification.

Correlation

Correlation ID, request ID, trace ID and idempotency reference where applicable.

Origin

API, UI, worker, integration, webhook or scheduled job; source/build/commit reference.

Integrity

Schema version, canonical event hash, predecessor hash and chain reference.

Additional requirements:

Use stable event identifiers and stable action names; avoid relying on display labels.

Distinguish the initiating actor from the effective actor and the executing service.

Preserve original event time and server receipt/persistence time separately.

Represent missing values explicitly; do not fabricate an actor or outcome.

Use structured reason codes alongside human-readable explanations.

Capture denied access and failed attempts without disclosing protected resource contents.

Store only the minimum data needed to reconstruct the event; reference large evidence objects by controlled identifiers and verified digests.

5. Functional essentials
Capture events across all six capability families and shared platform operations.

Support user, service, worker and integration actors.

Record effective roles and authorization context at action time.

Record successful, denied, failed, cancelled and retried outcomes.

Capture tenant, application and environment scope on every applicable event.

Support correlation across API request, workflow execution, payment, provider callback and background worker.

Capture relevant before/after changes without exposing secrets or unnecessary personal data.

Persist critical audit events durably and transactionally with protected business mutations.

Serialize concurrent appends and preserve an unambiguous chain order.

Calculate canonical SHA-256 event hashes and predecessor links.

Maintain a verifiable chain head and detect gaps, unexpected ordering and tampering.

Enforce append-only behavior through database privileges and protective controls.

Support authenticated search by time, actor, action, outcome, resource and correlation ID.

Enforce tenant/application scope on every search and evidence retrieval request.

Support bounded evidence exports with a mandatory reason and authorized format.

Redact sensitive fields consistently in search results and exports.

Audit searches, views, downloads, exports, integrity checks and privileged access.

Monitor audit writer failures, persistence lag, chain mismatches and unusual access.

Support retention schedules, legal holds and controlled archival.

Support restoration and post-restore integrity verification.

Version the event schema without rewriting historical records.

Provide an explicit, controlled procedure for any exceptional retention-driven purge; never expose ordinary delete functionality to application roles.

Provide evidence coverage mapping from requirements and business actions to implemented event types and tests.

Clearly distinguish preview screens from live, authenticated evidence functionality.

6. API and database requirements
Illustrative API contract — proposed, not a statement of existing routes

Operation

Illustrative endpoint

Expected behavior

Append event

Internal service operation

Accept only trusted server-generated event context; validate schema and scope.

Search events

GET /api/audit/events

Authorized, tenant-scoped, paginated search with bounded filters.

Event detail

GET /api/audit/events/{eventId}

Return only evidence the caller is authorized to view.

Verify chain

POST /api/audit/integrity/verify

Run an authorized integrity check; record the check itself.

Create export

POST /api/audit/exports

Require reason, filters, permission and bounded scope.

Export status

GET /api/audit/exports/{exportId}

Return status and authorized download reference.

Download export

Controlled download route

Re-authorize access, validate expiry and record the download.

Logical database model

These are proposed logical entities, not approved physical table names:

audit_events — canonical immutable event records.

audit_chain_head — current chain position, hash and update timestamp.

audit_export_requests — export scope, requester, purpose, status and result digest.

audit_access_events — access/search/export evidence, or an equivalent self-audited event type.

audit_retention_policies — versioned retention rules and scope.

audit_legal_holds — hold scope, reason, authority and release history.

audit_integrity_checks — verification runs, coverage, results and findings.

audit_archival_records — archived range, storage reference, digest and verification outcome.

Integrity model

For each event, define a canonical serialization and compute:

H
n
=
SHA256
⁡
(
C
(
E
n
)
∥
H
n
−
1
)
H 
n
​
 =SHA256(C(E 
n
​
 )∥H 
n−1
​
 )
Where 
C
(
E
n
)
C(E 
n
​
 ) is the deterministic canonical representation of the event and 
H
n
−
1
H 
n−1
​
  is the preceding event hash.

The implementation must specify:

Canonical field ordering, encoding, null handling and timestamp normalization.

Which fields are included in the hash.

Chain partitioning and ordering rules, including how concurrent writers serialize.

How the chain head is protected and independently verified.

How archival, backup and restoration preserve verifiable continuity.

How a verifier detects missing events, altered payloads, predecessor mismatches and a replaced chain head.

A hash chain makes unauthorized changes detectable; it does not, by itself, prevent a sufficiently privileged attacker from replacing both the records and the chain head. Independent backup, restricted key/administrative access and verification are still required.

7. Security, privacy and governance
Deny by default; derive scope from authenticated server-side identity and durable membership.

Apply tenant and application isolation to search, event detail, export and download—not just the UI.

Use least-privilege database roles. Application writer roles may append but must not update or delete historical events.

Do not expose database superuser or table-owner privileges to application services.

Do not log passwords, access tokens, secret references that reveal sensitive infrastructure, payment credentials or private keys.

Apply field-level redaction and controlled access to sensitive change details.

Require a reason for privileged searches and exports; audit the reason and resulting access.

Use bounded pagination, query windows, export size limits, expiry and download authorization.

Prevent cross-tenant existence disclosure in error responses.

Require independent approval for exceptional legal-hold release or evidence purge.

Monitor append failures, chain verification failures, unusual export activity and privileged access.

Define retention by legal and business requirements; do not assume one universal retention period.

Verify backup encryption, key custody, restore integrity and operational recovery procedures.

8. UI/UX specification
Screen

Main elements

Important states

Audit Overview

Event volume, write health, integrity status, last verification, alerts

Healthy, delayed, failed, integrity warning, unavailable

Audit Search

Date range, actor, action, outcome, resource, correlation ID

Empty, results, no permission, invalid filter, loading

Event Detail

Canonical fields, redacted change summary, chain reference, related events

Authorized, redacted, not found, access denied

Evidence Export

Selected filters, purpose/reason, format, record limits

Draft, queued, ready, failed, expired

Integrity Verification

Scope, verification run, verified range, findings

Passed, mismatch, incomplete, failed

Retention & Legal Hold

Policy version, hold reason, authority, affected scope

Active, pending approval, released, exception

Audit Operations

Writer failures, lag, chain alerts, restore status

Normal, warning, critical, recovering

UI rules

Never label a static wireframe as a live audit console.

Show the active tenant/application scope prominently.

Distinguish event occurrence time from persistence time.

Make redaction visible rather than silently hiding that data was withheld.

Show export reason, requester, scope, creation time, expiry and digest.

Do not make integrity claims in the browser; display only server-verified results.

Record searches, views, verification runs, exports and downloads as audit events.

9. Application scenarios
Application

Events that must be traceable

School ERP

Admission changes, student/parent access, fee adjustments, receipt generation, role changes and result publication.

Construction ERP

Project creation, BOQ revisions, vendor approvals, work certifications, payment approvals and document access.

E-commerce

Product and price changes, order lifecycle, payment verification, refunds, fulfilment and customer-data access.

CRM / SaaS

Lead ownership, customer configuration, subscription changes, entitlement updates, campaign approvals and user access.

HR ERP

Employee record changes, leave approvals, payroll access, role changes and sensitive document downloads.

Events / Webinars

Registration changes, attendance corrections, payment status, access grants and certificate issuance.

Support operations

Ticket reassignment, privileged support access, customer impersonation where explicitly authorized, and resolution actions.

Integrations

Credential rotation events without secret values, webhook verification, callback failures, retries and provider configuration changes.

Platform operations

Tenant suspension, application activation, privileged access, policy changes, retention changes and integrity verification.

Multi-market commerce

Price and tax determination, accepted quote, payment, invoice/receipt, tax adjustment and export of compliance evidence.

Cross-cutting scenario: an administrator changes a customer application's tax configuration. EPER records the authenticated actor, effective authority, tenant/application scope, old and new configuration summaries, reason, correlation ID and resulting policy version. If audit persistence fails, the protected configuration change must not be acknowledged as successful. A later authorized reviewer can retrieve the event and verify its integrity without gaining access to unrelated tenants.

10. Validation and test catalogue
These are proposed acceptance tests. They are not claims that the tests have already been executed.

Test ID

Scenario

Expected result

F009-T01

Capture a successful user action

Complete canonical event is persisted.

F009-T02

Capture a denied action

Denial and reason are recorded without exposing protected data.

F009-T03

Capture a worker action

Service identity, initiating context and execution outcome are attributable.

F009-T04

Missing trusted actor context

Protected operation is rejected or handled under an explicitly approved system-actor policy.

F009-T05

Missing tenant/application context

Tenant-owned operation fails closed.

F009-T06

Cross-tenant search attempt

No other tenant's events or existence are disclosed.

F009-T07

Cross-application search attempt

Unauthorized application evidence is denied.
