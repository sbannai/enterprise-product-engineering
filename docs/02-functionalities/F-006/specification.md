F-006 — Receipt Uniqueness, Idempotency and Immutable Snapshots
Partial implementation · P1 Specification in progress

17-Dec-2026 planning baseline: 30% — unchanged by this documentation work.

F-006 protects the integrity of every receipt EPER issues. It ensures that one confirmed payment produces one canonical receipt, that retries and duplicate callbacks cannot create additional receipts, and that a receipt remains an accurate record of the transaction as it was confirmed.

This is a financial evidence capability, not merely a PDF-generation feature.

Core principle: once a receipt has been issued, its original financial snapshot must never be silently overwritten. Corrections, refunds and adjustments must be represented as separately attributable records linked to the original receipt.

The historical tracker records receipt and transaction persistence contracts, but says that live/persistent proof remains incomplete. It specifically calls for uniqueness, replay, immutable snapshot, byte-identical repeated download and applied migration validation. 
EPER_Status_Report_2026-11-27.xlsx

1. Purpose and business outcomes
F-006 provides confidence that customers, finance teams, auditors and support staff are referring to the same durable financial document.

Expected outcomes:

One canonical receipt per qualifying payment transaction.

Stable, unique receipt identification.

Idempotent receipt creation under retries and duplicate events.

Immutable order-time and transaction-time snapshots.

Exact preservation of receipt content and document bytes.

Reliable repeat downloads without regenerating a different document.

Traceable corrections, cancellations, refunds and adjustments.

Tenant/application isolation for receipt retrieval.

Durable storage and recovery across application restarts.

Verifiable evidence linking the receipt to its confirmed payment.

2. Scope boundaries and related functionalities
Functionality

Responsibility

F-005

Payment processing and initial receipt generation

F-006

Receipt identity, uniqueness, idempotency and immutable snapshots

F-007

Pricing, currency and market price resolution

F-008

Payment provider configuration and adapters

F-009

Audit trail and evidence retrieval

F-006 consumes the confirmed transaction from F-005. It must preserve the commercial facts that were agreed at order/payment time, even if the customer later changes its price book, application settings, branding or contact information.

The original receipt must not be recalculated from today's data.

3. Core concepts
Concept

Meaning

Receipt identity

Stable unique identifier for the issued receipt

Payment reference

Identifier of the confirmed payment transaction

Order snapshot

Immutable commercial details captured when the payable order was accepted

Transaction snapshot

Immutable confirmed amount, currency, provider reference and transaction outcome

Receipt snapshot

Exact set of values used to issue the receipt

Document bytes

Persisted original PDF or other approved receipt format

Content digest

Cryptographic digest used to verify stored document integrity

Idempotency key

Stable request/event key used to prevent duplicate creation

Adjustment

Separate record representing a permitted correction or financial change

Receipt version

Controlled document version or replacement record; never a silent overwrite

Three distinct guarantees

Uniqueness: a qualifying transaction cannot have two independent original receipts.

Idempotency: repeating the same logical request returns the same receipt result.

Immutability: the issued snapshot and stored original document cannot be silently changed.

All three are necessary. A unique receipt number alone does not prevent duplicate financial documents or content alteration.

4. End-to-end receipt lifecycle
Verified payment confirmed byF-005
Load immutable ordersnapshot
Load confirmed transactionsnapshot
Validate tenant, applicationand transaction relationship
Eligible for receipt?
Reject generation and audit
Derive deterministic receiptidentity
Check existing receipt /idempotency key
Receipt already exists?
Return existing canonicalreceipt
Build receipt snapshot
Render approved documentbytes
Calculate content digest
Persist receipt, snapshot anddocument atomically
Persistence committed?
Rollback; recover safely onretry
Record audit and receipt event
Authorize receipt retrieval
Return stored original bytes
Verify digest and recorddownload outcome
No
Yes
Yes
No
No
Yes
Critical sequencing rule: receipt creation must be driven by a confirmed payment record, not by a browser redirect or an unverified callback. The receipt record, immutable snapshot, document bytes and relevant uniqueness/idempotency constraints must be coordinated so partial creation cannot leave a misleading receipt.

5. Receipt content and immutable snapshot
A receipt should preserve the values that were true when the transaction was confirmed.

Proposed receipt fields

Group

Required information

Identity

Receipt number, issue date/time, receipt status

Organization

Issuing entity name, registered address and approved tax identifiers, where applicable

Customer

Payer/customer name and approved billing details

Application

EPER application name and tenant reference

Payable item

Invoice, fee, order, subscription or service reference

Financial details

Description, quantity where applicable, subtotal, discount, tax, total

Currency

Currency code and exact monetary values

Payment

Payment method label, confirmed date, EPER transaction reference

Provider

Provider transaction reference where safe and appropriate

Evidence

Snapshot version, document digest and receipt correlation reference

Sensitive payment credentials and full card details must never appear on receipts.

Snapshot rules

Capture the order and payable amount before payment initiation.

Capture the verified transaction outcome when payment is confirmed.

Generate the receipt from those persisted snapshots.

Store the rendered document bytes and a cryptographic digest.

Repeated downloads return the original stored document.

Later changes to customer profile, application branding, tax configuration or price book must not alter an already-issued receipt.

If a legally required correction is needed, preserve the original and create a linked correction, replacement or adjustment record under an approved policy.

A receipt should be reproducible as evidence from its snapshot metadata, but regeneration must not replace the original stored document.

6. Uniqueness and idempotency design
Uniqueness constraints to reconcile with the canonical schema

Constraint

Purpose

Unique receipt identifier

Prevent two receipts sharing the same public identity

Unique qualifying payment-to-original-receipt relationship

Prevent duplicate original receipts for one payment

Unique idempotency scope/key

Prevent repeated logical generation requests

Unique document version identity

Prevent accidental version collision

Unique adjustment reference

Prevent duplicate correction/adjustment records

The exact keys and scope must be confirmed against existing payment and receipt tables before any migration is proposed.

Idempotent behavior

Situation

Required result

Same payment event delivered twice

One receipt

Same receipt-generation request retried

Existing receipt returned

Two workers generate concurrently

One canonical receipt wins; other retrieves it

Request times out after commit

Retry returns committed receipt

Worker crashes before commit

Safe retry creates receipt once

Worker crashes after commit

Retry retrieves existing receipt

Same key reused for a different payment

Reject as idempotency conflict

Document download repeated

Original bytes returned, not a newly rendered variant

A transaction-level uniqueness constraint is the final protection against concurrent application-level races. An in-memory check is not sufficient.

7. Document storage and integrity
Recommended logical storage pattern

Store receipt metadata and immutable snapshot in PostgreSQL.

Store document bytes in the approved durable document/object storage layer or the existing database-backed document store, subject to the canonical architecture decision.

Store the digest, byte length, media type, storage reference and document version with the receipt record.

Keep the original document immutable.

Ensure the receipt record cannot point to a different tenant's storage object.

Make retrieval authorization independent of possession of a receipt URL.

Integrity verification

For each issued document, persist a SHA-256 digest over the exact stored bytes:

D
i
g
e
s
t
=
S
H
A
256
(
stored document bytes
)
Digest=SHA256(stored document bytes)
On retrieval or integrity audit, compare the digest of the retrieved bytes with the persisted digest. A mismatch must trigger an integrity failure and operational alert; the system must not silently regenerate and return a replacement.

Important distinction: byte-identical repeat download is a stronger guarantee than merely rendering the same data again. PDF creation metadata, timestamps, fonts or renderer versions can change the bytes. Returning the stored original avoids this ambiguity.

8. Functional essentials
ID

Essential capability

Required behavior

F006-E01

Unique receipt identity

Issue a stable, unique receipt number

F006-E02

Payment linkage

Link original receipt to one confirmed payment

F006-E03

Order snapshot

Preserve accepted commercial details

F006-E04

Transaction snapshot

Preserve verified payment details

F006-E05

Receipt snapshot

Persist the exact fields used to issue the document

F006-E06

Idempotent generation

Repeated requests return the same canonical receipt

F006-E07

Concurrency safety

Prevent duplicate receipt creation under concurrent workers

F006-E08

Immutable document

Preserve original rendered bytes

F006-E09

Content digest

Verify document integrity

F006-E10

Repeat download

Return byte-identical original document

F006-E11

Tenant/application isolation

Enforce scoped access to metadata and bytes

F006-E12

Correction and adjustment

Preserve original and link later approved changes

F006-E13

Audit

Record creation, retrieval, correction and integrity events

F006-E14

Recovery

Recover safely from crashes and partial failures

F006-E15

Receipt history

Display original and linked adjustment history

F006-E16

Retention and archival

Apply approved retention and preservation rules

9. API and database requirements
These are logical contracts, not permission to execute migrations or alter the current schema.

API contract areas

Generate or retrieve receipt for a confirmed payment.

Retrieve receipt metadata by authorized reference.

Download original receipt document.

Verify document integrity.

Retrieve receipt and adjustment history.

Initiate a controlled correction request.

Approve or reject a correction under the applicable policy.

Retrieve receipt evidence for authorized audit/reconciliation.

Logical data responsibilities

Entity / record

Responsibility

Payment order snapshot

Accepted payable-item details

Payment transaction snapshot

Confirmed transaction facts

Receipt registry

Receipt identity and transaction relationship

Receipt snapshot

Immutable issue-time values

Receipt document

Original stored document bytes and metadata

Receipt digest

Content integrity reference

Receipt idempotency record

Request/event identity and result

Receipt adjustment

Linked correction, replacement or financial adjustment

Receipt audit

Creation, access, correction and integrity history

PostgreSQL constraints and transaction behavior

Unique receipt identifier.

Unique original receipt relationship to qualifying payment.

Scoped idempotency uniqueness.

Foreign-key integrity between payment, receipt and snapshot records.

Tenant/application ownership checks.

Append-only or otherwise protected snapshot and audit history.

Atomic persistence of receipt metadata, snapshot, document reference/bytes and idempotency result.

Explicit handling for storage/database transaction boundaries if document bytes live outside PostgreSQL.

If object storage is used, a database transaction cannot atomically commit an external object write. Use a durable staged-write/commit protocol: write to a non-public staging reference, verify digest and size, commit the receipt record and durable publication intent, then finalize visibility. Recovery must reconcile orphaned staged objects and committed records with missing objects.

10. Security, privacy and governance
Only confirmed and eligible payments can produce original receipts.

Receipt identifiers must not be treated as authorization credentials.

Enforce tenant/application and actor authorization on every metadata and document request.

Do not reveal whether another tenant's receipt exists.

Keep original receipt snapshots and document bytes protected from normal update/delete operations.

Corrections require explicit authorization, reason and audit trail.

Preserve the original receipt after refund or chargeback; link subsequent financial events.

Protect storage references against unauthorized direct access.

Verify digest before returning documents where integrity verification is required.

Restrict receipt access logs to necessary metadata; avoid logging full document contents or sensitive payer information.

Apply approved retention, archival and legal-hold rules.

Fail closed when payment confirmation, authorization or required integrity evidence cannot be verified.

Governance rule: no administrator should be able to silently edit an issued receipt to make it reflect a later price, customer name or tax setting. A correction must be visible as a separate, traceable event.

11. UI/UX specification
Free Excel Invoice Templates | Download & Customize Now
Receipt Viewer

Original receipt, issue details, transaction reference and download.

SpendNote — Cash Handoff Tracking & Receipts for Teams
Receipt Register

Search, filter, status, payment link and issue date.

Document Comparison – Egnyte
Receipt History

Original, corrections, adjustments and audit events.

Bahamian VAT Audit Defense Dashboard — CoralLedger Comply
Integrity Operations

Digest verification, storage status and exception handling.

Required screens

Receipt Register — search by receipt number, payment reference, customer and date.

Receipt Viewer — display the original issued receipt and its verified status.

Download — retrieve original stored bytes.

Receipt History — show original, corrections and linked adjustments.

Correction Request — submit a reason and proposed correction without changing the original.

Approval Queue — review and approve/reject corrections under policy.

Integrity Monitor — display digest mismatches, missing documents and storage exceptions.

Audit View — retrieve attributable receipt lifecycle evidence.

UX states

Receipt not yet available because payment is pending.

Receipt available and verified.

Download temporarily unavailable.

Integrity check failed; document withheld pending investigation.

Correction requested, approved, rejected or completed.

Receipt archived or retained under a legal hold.

Unauthorized access denied without disclosing another tenant's receipt.

The interface must distinguish an original receipt from a correction or adjustment. It must never present a corrected document as though it were the untouched original.

12. Application scenarios
ID

Application

Receipt scenario

F006-S01

School ERP

Tuition fee receipt remains unchanged after fee schedule updates

F006-S02

School ERP

Duplicate payment callback does not create two admission-fee receipts

F006-S03

Construction ERP

Milestone receipt preserves the approved contract and payment snapshot

F006-S04

E-commerce

Repeated order receipt download returns the same original PDF

F006-S05

SaaS / CRM

Subscription receipt retains the plan and price accepted at purchase

F006-S06

Events / Webinars

Registration receipt remains linked to the confirmed attendee payment

F006-S07

Professional services

Invoice receipt preserves the original billed amount and currency

F006-S08

HR ERP

Employee service-fee receipt remains linked to the original transaction

F006-S09

Support platform

Paid-service receipt is accessible only to authorized customer actors

F006-S10

Finance / Audit

Auditor verifies receipt digest and traces it to the payment transaction

13. Validation and test catalogue
These are proposed acceptance tests. Historical migration/test evidence is described separately; this catalogue has not been executed in this documentation session.

Test ID

Test scenario

Expected result

F006-T01

Generate receipt for confirmed payment

One canonical receipt created

F006-T02

Attempt generation for pending payment

Rejected; no receipt

F006-T03

Attempt generation for failed payment

Rejected; no receipt

F006-T04

Generate receipt twice with same idempotency key

Same receipt returned

F006-T05

Generate receipt twice with different keys for same payment

Existing original receipt returned

F006-T06

Concurrent workers generate for same payment

Unique constraint prevents duplicate

F006-T07

Reuse idempotency key for another payment

Conflict rejected

F006-T08

Crash before database commit

No partial canonical receipt

F006-T09

Crash after commit but before response

Retry retrieves committed receipt

F006-T10

Change customer profile after issuance

Original receipt unchanged

F006-T11

Change price book after issuance

Original amount and currency unchanged

F006-T12

Change application branding after issuance

Original stored document unchanged

F006-T13

Attempt direct update to immutable snapshot

Update rejected

F006-T14

Attempt deletion of original receipt

Deletion blocked or governed retention procedure enforced

F006-T15

Download same receipt repeatedly

Byte-identical document returned

F006-T16

Compare retrieved document digest

Matches stored digest

F006-T17

Modify stored document bytes

Integrity failure detected; document withheld

F006-T18

Receipt metadata exists but document is missing

Exception detected; no fabricated replacement

F006-T19

Document staged but receipt transaction rolls back

Staged object reconciled or removed safely

F006-T20

Database commit succeeds but object finalization fails

Durable recovery intent resolves incomplete publication

F006-T21

Cross-tenant receipt retrieval

Denied without existence disclosure

F006-T22

Unauthorized direct document URL access

Denied

F006-T23

Receipt correction requested

Original preserved; request recorded

F006-T24

Authorized correction approved

Linked correction created with audit evidence

F006-T25

Refund occurs after receipt issuance

Original receipt retained; refund linked separately

F006-T26

Duplicate correction request

Idempotent or explicitly rejected

F006-T27

Service restarts after receipt creation

Receipt and document remain retrievable

F006-T28

Concurrent receipt download and correction request

Original remains consistent and traceable

F006-T29

Tenant/application retention policy applies

Archive/retention process preserves required evidence

F006-T30

Audit record unavailable during mandatory receipt issuance

Issuance fails closed or remains safely recoverable under approved transaction policy

14. Acceptance criteria
F-006 must not be marked complete until all applicable criteria have evidence:


Every qualifying confirmed payment has at most one original receipt.

Receipt identifiers are unique and stable.

Repeated generation requests are idempotent.

Concurrent generation cannot create duplicate original receipts.

Order, transaction and receipt snapshots are immutable.

Original document bytes are durably stored.

Repeated downloads return byte-identical content.

Digest verification detects document alteration.

A receipt cannot be generated for pending, failed or unverified payments.

Cross-tenant and cross-application retrieval is denied.

Corrections and adjustments preserve the original record.

Database/object-storage failure paths recover safely.

Restart and concurrent-worker tests pass.

Migration checksums and applied migration ledger are verified on the intended database.

Receipt audit history is retrievable and attributable.

UI, API and document-storage behavior meet the same authorization and immutability requirements.
15. Current implementation versus remaining work
F-006 planning estimate

30%
technical contract foundation

No completion uplift from this specification.

The payment migration integration test source documents the following receipt-related migration sequence:

003_receipt_document_bytes.sql

004_unique_public_payment_identifiers.sql

005_immutable_receipt_records.sql

006_immutable_receipt_transaction_snapshot.sql

007_immutable_order_transaction_snapshot.sql

008_immutable_commercial_acceptance_snapshot.sql

It also describes checks for checksummed/re-runnable payment migrations and immutable order-time transaction snapshots. This is evidence of a technical contract and test design, not proof that every migration has been applied to the current intended database or that full receipt acceptance has passed. 
Pasted text(20261120-132034).txt

Area

Existing evidence

Remaining gap

Receipt document persistence

Migration contract for document bytes

Verify applied schema and durable storage behavior

Public receipt identity

Unique identifier migration contract

Verify constraints and concurrency behavior

Immutable receipt record

Migration contract exists

Prove runtime update/delete protection

Transaction snapshot

Migration contract and test source

Verify current DB persistence and immutability

Order snapshot

Migration contract and test source

Verify complete commercial snapshot behavior

Idempotency

Payment/receipt contract foundation

Prove duplicate and concurrent generation on canonical main

Repeat download

Explicit acceptance requirement

Prove byte-identical output and digest validation

Corrections/refunds

Required lifecycle design

Implement and validate linked adjustment history

Storage recovery

Logical design defined

Prove object-store/DB recovery if external storage is used

Operational audit

Existing audit foundations elsewhere in EPER

Complete receipt-specific retrieval and integrity monitoring

Do not merge F-006 completion with F-005 completion. Payment-store CI does not establish immutable receipt correctness, and migration files in a repository do not establish that those migrations have been applied to the current test database.

16. Dependencies and open decisions
Dependencies

F-001 — execution routing and capability boundaries.

F-002 — tenant/application ownership and configuration.

F-004 — receipt access permissions and actor assignments.

F-005 — verified payment and transaction persistence.

F-007 — trusted pricing and commercial snapshots.

F-008 — provider transaction references and verification.

F-009 — audit and evidence retrieval.

PostgreSQL migration management and durable document storage.

Decisions requiring approval

Is the receipt number globally unique or unique within an issuing entity?

Which receipt numbering format and sequence-reset rules apply?

Which document formats are mandatory: PDF only, or PDF plus structured data?

Which receipt fields are mandatory for each application and market?

Which roles may request a correction?

Which corrections require maker-checker approval?

Can a correction produce a replacement receipt, or must it always produce a separate adjustment document?

What retention and legal-hold rules apply to original receipts?

Is document storage PostgreSQL-backed or an approved object-storage service?

What digest-verification frequency and alert thresholds are required?

These decisions must be reconciled with financial, legal and application requirements before schema or implementation changes are approved.

17. Evidence and closure tracker
Work item

Priority

Status

Closure evidence

F006-W01 — Unique receipt identity

P1

Partial

Database uniqueness and concurrency tests

F006-W02 — Payment-to-receipt linkage

P1

Partial

One-original-receipt invariant

F006-W03 — Immutable order snapshot

P1

Partial

Applied migration and update-negative tests

F006-W04 — Immutable transaction snapshot

P1

Partial

Applied migration and persistence tests

F006-W05 — Immutable receipt snapshot

P1

Partial

Mutation prevention and audit evidence

F006-W06 — Idempotent generation

P1

Open

Duplicate, replay and concurrency tests

F006-W07 — Original document bytes

P1

Partial

Durable storage and digest evidence

F006-W08 — Repeat download

P1

Open

Byte-identical repeated download

F006-W09 — Correction and adjustment

P1

Open

Linked correction lifecycle and approvals

F006-W10 — Storage recovery

P1

Open

Crash, staging and reconciliation tests

F006-W11 — Access and audit

P1

Partial

Cross-tenant denial and receipt audit retrieval

F006-W12 — Controlled documentation

P1

Draft

Reviewed specification and canonical schema reconciliation

Ownership and governance

Product Owner / design authority: you retain decision and approval authority.

Engineering and testing owners: not assigned in this draft.

ETAs: not invented.

No migration, code change, merge, deployment or provider operation was performed.

No chargeable AWS resources or second deployment.

Business UAT: HOLD — NOT AUTHORIZED.

F-006 documentation checkpoint
F-006 specification

Draft prepared
17 sections
16
Functional essentials

10
Application scenarios

30
Proposed validation tests

12
Closure work items

Specification and infographic prepared. Controlled-document integration, schema reconciliation, engineering review and formal acceptance remain pending.

F-006 is drafted. Next in sequence: F-007 — Localized Pricing, Price Book and Market Price Resolver.

next
