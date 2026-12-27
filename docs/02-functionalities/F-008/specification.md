F-008 — Payment Vendor Configuration and Gateway Adapters
Partial implementation · P1 Specification in progress

Historical planning baseline: 25% — unchanged by this documentation work.

F-008 provides the controlled configuration and integration layer between EPER's payment services and external payment providers.

It allows authorized administrators to select approved payment vendors, configure sandbox environments, manage credentials securely, validate connectivity and enable payment methods for assigned applications.

The key architectural principle is:

EPER applications must communicate through a provider-neutral payment interface. They must not contain provider-specific payment logic or credentials.

The existing design describes a vendor configuration interface with sandbox mode, server-side credential readiness indicators and production mode locked. Razorpay, Stripe and Adyen are identified as planned adapters, not verified live integrations. 
Pasted text(20261214-150100).txt

1. Purpose and business outcomes
F-008 makes payment providers replaceable, governable and secure.

Expected outcomes:

Support multiple approved payment providers.

Configure providers centrally and within authorized tenant/application boundaries.

Separate sandbox and production environments.

Keep provider secrets outside the application database and browser.

Support secure credential rotation and revocation.

Provide provider-neutral payment operations.

Normalize provider responses into EPER transaction states.

Validate signed callbacks and webhook events.

Prevent duplicate processing and replay attacks.

Support provider health, readiness and operational diagnostics.

Control provider activation through explicit approval.

Allow additional providers without rewriting EPER application functionality.

2. Scope boundaries and related functionalities
Functionality

Responsibility

F-005

Payment lifecycle, transaction processing and receipt generation

F-006

Receipt identity, immutability and idempotency

F-007

Market price, currency and tax determination

F-008

Payment vendor configuration and provider adapters

F-009

Audit trail and evidence retrieval

F-008 does not decide the customer's price or tax treatment. It receives the accepted amount and currency from F-007/F-005 and communicates those exact values to the selected provider.

It must not independently modify the payment amount, currency, tax components or accepted quote.

3. Roles and responsibilities
Role

Responsibility

Platform Admin

Approve providers, adapter versions, platform policies and production eligibility

Customer Admin

Configure entitled providers for assigned applications

Finance Administrator

Review provider readiness and transaction/reconciliation status

Security Administrator

Govern secret references, rotation and access policy

Developer / Integration Engineer

Implement and test provider adapters

Tester

Validate sandbox lifecycle, callbacks, errors and negative cases

Customer / End User

Select an available payment method and complete checkout

EPER Payment Service

Route requests, enforce policy and normalize provider responses

Separation of duties: a Customer Admin may configure an entitled provider, but cannot independently approve a new production adapter or bypass platform security policy.

Production activation should require separate authorization and evidence.

4. Provider-neutral architecture
EPER Application Checkout

School ERP · Construction ERP · E-commerce · SaaS · Other applications

EPER Payment API

Common create · verify · status · refund · callback contracts

Provider Router and Policy Gate

Tenant · application · entitlement · market · currency · environment · provider readiness

Sandbox Adapter

EPER test provider

Razorpay Adapter

Planned

Other Adapters

Stripe / Adyen / approved providers

Provider Response Normalizer

Common status · error · transaction reference · event identity

F-005 Transaction Service

Verification · durable state · reconciliation · receipt handoff

Architecture rules

Applications call EPER's payment contract, never a provider SDK directly.

The router selects only an approved, enabled and compatible adapter.

Adapters translate EPER's canonical request into provider-specific requests.

Provider-specific response formats are normalized before returning to EPER.

Provider credentials are resolved server-side from secure secret references.

Provider callbacks enter through dedicated verification handlers.

A provider-specific failure must not corrupt the common transaction lifecycle.

5. Provider configuration lifecycle
Provider configuration must have a controlled lifecycle independent of payment transaction status.

Configuration state

Meaning

Draft

Settings being prepared

Incomplete

Required fields or secret references missing

Pending validation

Configuration awaiting checks

Sandbox validated

Sandbox connectivity and required tests passed

Approved

Configuration reviewed and authorized

Enabled

Available for permitted application checkout

Suspended

Temporarily disabled

Revoked

Configuration or credentials no longer trusted

Retired

No longer available for new payment requests

Configuration workflow

Platform Admin approvesprovider adapter
Provider appears in approvedcatalogue
Customer Admin selectsentitled provider
Select tenant and applicationscope
Choose sandbox environment
Configure non-secret settings
Attach secure secret references
Configure callback endpointand event policy
Validate required fields andsecret readiness
Configuration valid?
Show safe validation errors
Run connection and contracttests
Tests pass?
Keep disabled; record evidence
Review and approve
Enable sandbox provider
Monitor and audit
Separate production readinessprocess
No
Yes
No
Yes
A successful connection test is not equivalent to production approval. It proves only the checks actually performed.

6. Provider adapter contract
Every adapter must implement a common interface. The exact method signatures will be reconciled with EPER's canonical service contracts before implementation.

Operation

Purpose

validateConfiguration

Check required configuration and secret readiness

testConnection

Perform a safe connectivity/readiness check

createPayment

Create a provider-side payment/order

verifyPayment

Independently verify the provider's payment result

getPaymentStatus

Retrieve current provider transaction status

verifyWebhook

Verify authenticity of callback/event payload

normalizeEvent

Convert provider event to canonical EPER event

refundPayment

Request an authorized refund, if supported

getRefundStatus

Verify refund outcome

healthCheck

Return provider and adapter readiness

revokeConfiguration

Disable use of a provider configuration

Canonical request fields

EPER transaction and idempotency references.

Tenant and application scope.

Accepted quote reference.

Exact amount in provider-compatible minor units.

ISO currency code.

Customer reference and permitted billing information.

Callback/correlation reference.

Environment and provider account reference.

Canonical response fields

Provider transaction reference.

Provider event reference, where applicable.

Normalized status.

Amount and currency reported by provider.

Safe error code and message.

Verification outcome.

Timestamp and correlation reference.

The adapter must not return secrets, raw credentials, sensitive authentication data or unredacted payment payloads to the application UI.

7. Provider selection and routing rules
Provider selection must be deterministic and policy-controlled.

Selection inputs

Tenant and application entitlement.

Customer/application provider configuration.

Approved provider and adapter version.

Environment: sandbox or production.

Market and currency compatibility.

Supported payment method.

Provider availability and operational status.

Commercial restrictions and platform policy.

Routing behavior

Use only providers enabled for the exact tenant/application.

Reject providers not approved for the selected environment.

Reject currency or market combinations not supported by the provider configuration.

Do not automatically fail over to another provider after an uncertain payment outcome.

Failover is allowed only under an approved policy that can prove no duplicate charge will occur.

Preserve the selected provider and adapter version on the payment transaction.

Existing transactions must remain traceable even after a provider is suspended or retired.

Tax and market alignment: F-007 must determine the market-specific tax and accepted amount before provider routing. F-008 must pass that exact amount and currency to the provider. It must not choose a provider that cannot support the required settlement currency or applicable payment flow.

8. Credential and secret management
Mandatory security boundary
Raw provider secrets must never be stored in browser storage, ordinary configuration tables, source code, logs or API responses.

Required design

Store secret values in an approved secret manager or protected server-side environment configuration.

Persist only a secret reference, provider account identifier and non-sensitive metadata in the application database.

Resolve secrets at runtime only within the authorized adapter process.

Return readiness indicators, never secret values.

Restrict secret access by service identity and least privilege.

Separate sandbox credentials from production credentials.

Never copy sandbox credentials into production configuration.

Support rotation, revocation and emergency disablement.

Record who changed the secret reference and when, without recording its value.

Ensure secret rotation does not silently alter or invalidate the identity of historical transactions.

Credential lifecycle

Create a secret through the approved secure process.

Associate its reference with the correct provider, tenant/application and environment.

Validate that the reference resolves without exposing its value.

Test using sandbox credentials.

Approve and enable the configuration.

Rotate by attaching a new secret reference.

Validate the new credential before retiring the old one, subject to provider policy.

Revoke compromised credentials and suspend the configuration.

Audit all lifecycle actions.

9. Webhook and callback processing
Callbacks are untrusted until verified.

Required verification sequence

Receive the event over an approved HTTPS endpoint.

Enforce request size and content-type limits.

Identify the configured provider and environment.

Resolve the correct webhook secret reference.

Verify provider signature using the provider's documented algorithm and raw request bytes where required.

Validate timestamp or replay protection where supported.

Validate provider account and event identity.

Validate the payment/order reference, amount and currency against EPER's persisted transaction.

Deduplicate the event using a durable unique event identity.

Persist the verified event and processing result.

Pass it to F-005's idempotent transaction reconciliation process.

Return the provider-required response without exposing internal details.

Failure behavior

Invalid signature: reject and audit.

Unknown provider account: reject or quarantine.

Duplicate event: acknowledge safely according to provider contract without repeating the financial operation.

Amount or currency mismatch: quarantine; never mark paid.

Out-of-order event: reconcile against authoritative provider status.

Secret unavailable: fail closed.

Database unavailable: do not acknowledge success if doing so would lose the event; use provider-appropriate retry behavior.

10. Functional essentials
ID

Essential capability

Required behavior

F008-E01

Provider catalogue

Maintain approved payment vendors and adapter versions

F008-E02

Provider configuration

Configure entitled providers for tenant/application scope

F008-E03

Environment separation

Isolate sandbox and production settings

F008-E04

Secret references

Use secure server-side credential references

F008-E05

Credential readiness

Validate presence and usability without revealing secrets

F008-E06

Credential rotation

Rotate and revoke credentials with audit evidence

F008-E07

Provider adapter contract

Implement a common provider-neutral interface

F008-E08

Provider routing

Select only eligible, approved and compatible providers

F008-E09

Payment creation

Create provider payments using the accepted quote amount

F008-E10

Payment verification

Independently verify provider transaction outcomes

F008-E11

Webhook verification

Authenticate and validate provider callbacks

F008-E12

Event idempotency

Prevent duplicate callback processing

F008-E13

Response normalization

Map provider statuses and errors to EPER's canonical contract

F008-E14

Market/currency compatibility

Reject unsupported market, currency or payment method combinations

F008-E15

Provider health

Expose safe readiness and availability indicators

F008-E16

Provider lifecycle

Support draft, validate, approve, enable, suspend, revoke and retire

F008-E17

Refund adapter operations

Support provider-specific refund operations under F-005 authorization

F008-E18

Audit and traceability

Record configuration, credential lifecycle and provider events

F008-E19

Failure and recovery

Handle timeouts, retries, uncertain outcomes and provider outages

F008-E20

Production activation gate

Require separate evidence and approval before live activation

F008-E21

Adapter compatibility

Version adapter contracts and prevent incompatible upgrades

F008-E22

Provider reconciliation

Support safe comparison of provider and EPER transaction states

F008-E23

Configuration export/import

Allow controlled non-secret configuration migration

F008-E24

Multi-provider administration

Support multiple approved providers per tenant/application subject to policy

11. API and database requirements
These are logical responsibilities, not authorization to create or alter database objects.

Logical entities

Entity / record

Responsibility

Provider catalogue

Approved provider identity, capabilities and status

Adapter registry

Adapter version, contract compatibility and support status

Provider configurations

Tenant/application/environment-specific settings

Secret references

Secret-manager locator and non-sensitive metadata

Provider capability matrix

Supported markets, currencies, payment methods and operations

Webhook registrations

Endpoint identity, provider account and event subscriptions

Provider event inbox

Durable received event identity and processing state

Provider operation records

Create, verify, refund and status-query attempts

Provider health observations

Readiness and availability results

Provider audit records

Configuration and credential lifecycle evidence

Provider reconciliation records

Differences between provider and EPER transaction state

API contract areas

List approved providers and capabilities.

Retrieve provider configuration readiness.

Create/update a draft configuration.

Attach or replace a secret reference.

Validate configuration and test sandbox connectivity.

Approve, enable, suspend, revoke or retire a configuration.

Retrieve provider health and adapter version.

Receive and process webhooks.

Retrieve provider operation history.

Reconcile provider and EPER transaction status.

Persistence and isolation

Tenant/application scope must be enforced for customer-owned provider configurations.

Provider account identifiers must be unique within the appropriate provider/environment scope.

Sandbox and production configurations must be unambiguously separated.

Webhook event IDs must be unique within their provider account/environment scope.

Configuration changes must be versioned and auditable.

Provider event processing must be durable and idempotent.

Secret values must not be stored in these entities.

Existing transactions must retain their provider and adapter version references.

12. Security, compliance and governance
No provider secret in source code, frontend bundles, database plaintext, logs or API responses.

No production credentials in development or sandbox environments.

No production provider activation without explicit approval and acceptance evidence.

No unapproved provider or adapter version in the routing catalogue.

No callback trusted solely because it reached the endpoint.

No duplicate transaction operation caused by repeated callback delivery.

No automatic failover when the previous provider outcome is uncertain.

No cross-tenant access to provider configuration, transaction metadata or credentials.

No unrestricted access to webhook payloads or provider account information.

No logging of full card data, security codes, authentication tokens or secret values.

Provider suspension must block new payment initiation while preserving transaction inquiry and reconciliation capability where authorized.

Secret revocation must invalidate subsequent use and trigger controlled investigation of affected transactions.

Provider and adapter upgrades must be versioned, tested and approved.

Audit failure or configuration uncertainty must fail closed for sensitive changes.

Provider terms, local market requirements and data residency obligations must be reviewed before activation.

13. UI/UX specification
Federation Management - Sports Federation Software Solutions | Stupa Sports Analytics
Provider Catalogue

Approved vendors, adapter versions and capabilities.

Payment Gateways: Mollie API
Provider Configuration

Tenant/application scope, environment and non-secret settings.

n8n 기초 사용법부터 AI 연동까지 완벽 가이드 - Blocktalker
Credential Readiness

Secret references, rotation status and safe readiness indicators.

Webhook Event Logs
Webhook Monitor

Event verification, deduplication and processing outcomes.

Required screens

Provider Catalogue — approved providers, supported capabilities and adapter versions.

Provider Configuration — tenant, application, provider account and environment.

Credential Readiness — secret reference status, last validation and rotation status.

Sandbox Test Centre — connection test, create/verify simulation and callback test.

Provider Approval — configuration review, test evidence and approval history.

Provider Health — availability, errors and safe readiness indicators.

Webhook Monitor — received events, verification status, duplicates and failures.

Provider Operations — transaction references, provider status and reconciliation.

Adapter Version Management — compatibility, release status and rollback controls.

Audit History — configuration, approval, credential rotation and revocation events.

UI/UX safeguards

Production mode must be visibly locked until all approval gates are satisfied.

Secret fields must never display previously stored values.

Display only safe readiness information, such as “configured”, “missing”, “invalid” or “rotation required”.

Clearly distinguish a connection test from a real payment transaction.

Sandbox test transactions must be visibly labelled as test data.

Show provider and environment on every configuration and transaction screen.

Do not let a customer administrator activate a provider that platform policy has disabled.

Provide actionable errors without exposing secret values, signature material or raw sensitive payloads.

14. Application scenarios
ID

Application

Provider integration scenario

F008-S01

School ERP

Configure an approved gateway for tuition and admission payments

F008-S02

Construction ERP

Configure a tenant-approved provider for milestone payments

F008-S03

E-commerce

Route customer checkout to a provider supporting the selected market and currency

F008-S04

SaaS / CRM

Configure a subscription payment provider for recurring billing, if supported

F008-S05

Events / Webinars

Enable sandbox-tested payment methods for registration

F008-S06

HR ERP

Configure a permitted provider for employee service payments

F008-S07

Professional services

Configure different provider accounts for permitted customer applications

F008-S08

Multi-market customer

Select a compatible provider based on approved market and currency policy

F008-S09

Finance operations

Reconcile an uncertain provider response without initiating a second charge

F008-S10

Security operations

Rotate a compromised credential and suspend the affected configuration

F008-S11

Platform operations

Approve a new adapter version after contract and regression tests

F008-S12

Customer administration

Disable a provider for new transactions while retaining historical inquiry access

15. Validation and test catalogue
These are proposed acceptance tests, not newly executed tests.

Test ID

Scenario

Expected result

F008-T01

List approved providers

Only platform-approved providers returned

F008-T02

Configure provider for assigned application

Draft configuration created

F008-T03

Configure provider for unassigned application

Denied

F008-T04

Customer selects unapproved provider

Rejected

F008-T05

Configure sandbox mode

Sandbox settings isolated

F008-T06

Attempt production mode before approval

Blocked

F008-T07

Missing required secret reference

Configuration remains incomplete

F008-T08

Secret reference cannot be resolved

Readiness fails; no payment allowed

F008-T09

Retrieve provider configuration API

Secret values never returned

F008-T10

Rotate sandbox credentials

New reference validated and audited

F008-T11

Revoke credentials

Subsequent provider operations blocked

F008-T12

Sandbox connection test succeeds

Readiness evidence recorded

F008-T13

Sandbox connection test fails

Provider remains disabled

F008-T14

Create payment through adapter

Provider request uses accepted amount and currency

F008-T15

Provider returns unexpected response

Safe normalized failure

F008-T16

Provider reports success without verifiable transaction

No payment marked paid

F008-T17

Verify provider transaction

Amount, currency and reference match

F008-T18

Webhook has invalid signature

Rejected and audited

F008-T19

Webhook event replayed

No duplicate processing

F008-T20

Webhook amount mismatch

Quarantined; no success state

F008-T21

Webhook currency mismatch

Quarantined; no success state

F008-T22

Duplicate event ID

Idempotent result

F008-T23

Out-of-order provider events

Reconciled against authoritative state

F008-T24

Provider timeout after possible capture

Unknown/reconciliation state; no blind retry

F008-T25

Provider outage

New operations fail safely

F008-T26

Provider suspended

New payment initiation blocked

F008-T27

Historical transaction after provider retirement

Historical inquiry remains available

F008-T28

Provider lacks required market/currency

Routing rejects provider

F008-T29

Provider failover after uncertain outcome

Blocked pending reconciliation

F008-T30

Adapter version upgrade

Compatibility and regression gates required

F008-T31

Cross-tenant provider configuration lookup

Denied

F008-T32

Cross-tenant webhook event access

Denied

F008-T33

Database unavailable during webhook receipt

No falsely acknowledged lost event

F008-T34

Audit persistence fails during credential change

Change fails closed

F008-T35

Production credentials appear in sandbox configuration

Configuration rejected

F008-T36

Provider callback uses retired secret

Rejected unless approved rotation overlap policy applies

F008-T37

Refund request submitted

Authorized adapter operation and provider result tracked

F008-T38

Provider readiness check

Safe status returned without revealing secrets

F008-T39

Sandbox and production transaction references collide

Correct environment isolation maintained

F008-T40

Provider response includes sensitive data

Redacted before logs, audit summaries and UI

16. Current implementation versus remaining work
F-008 planning estimate

25%
partial technical boundary

Historical estimate; no completion uplift from this specification.

The historical status register describes F-008 as a partial technical boundary with no verified sandbox transaction or credential lifecycle evidence at that time. It identifies fail-closed and sandbox-only design boundaries, and calls for local/mock testing before any live provider calls. 
EPER_Status_Report_2026-11-27.xlsx

A later admin-interface source provides more specific design evidence:

EPER Sandbox is presented as the available test provider.

Razorpay, Stripe and Adyen are listed as adapters pending implementation.

Production mode is disabled pending gateway approval.

Provider credentials are expected to be supplied through server-side secret management or environment configuration.

The interface returns readiness indicators rather than secret values.

Signed webhook verification and durable quote/payment storage are shown as pending in that source. 
Pasted text(20261214-150100).txt

Area

Evidence available

Remaining work

Provider configuration UI

Configuration interface source exists

Verify integrated API and persistence on canonical main

Sandbox boundary

Sandbox-only design and environment gate

Execute reproducible local/mock and sandbox contract tests

Secret management

Server-side secret-reference design

Prove runtime resolution, rotation and revocation

Provider-neutral API

Architectural boundary described

Validate canonical adapter contract

EPER Sandbox

Identified as test provider

Full transaction lifecycle and evidence

Razorpay adapter

Listed as pending

Implementation, sandbox verification and approval

Stripe adapter

Listed as pending

Implementation, sandbox verification and approval

Adyen adapter

Listed as pending

Implementation, sandbox verification and approval

Webhook verification

Required in design

Signature, replay, deduplication and mismatch tests

Durable transaction integration

Pending in the surfaced interface evidence

Reconcile with F-005 and current PostgreSQL implementation

Production activation

Disabled

Separate security, compliance, provider and operational approval

Implementation boundary: a configuration screen does not prove that an adapter works. A successful sandbox connection does not prove that payment creation, callback verification, reconciliation, refunds and failure recovery all work.

17. Acceptance criteria
F-008 is not complete until all applicable criteria have reproducible evidence:


Approved provider catalogue and adapter versions are governed.

Customer provider configuration is restricted to assigned tenant/application scope.

Sandbox and production credentials and settings are isolated.

Secrets are resolved server-side and never returned to clients.

Credential rotation and revocation are tested.

Provider-neutral adapter contract is implemented and versioned.

Provider selection respects market, currency, entitlement and environment.

Payment creation uses the exact accepted F-007 quote.

Provider verification matches transaction reference, amount and currency.

Webhook authenticity, replay protection and event idempotency are demonstrated.

Provider failures and uncertain outcomes are reconciled safely.

Provider suspension prevents new payment initiation without losing historical inquiry.

Refund operations are authorized and tracked.

Audit records cover configuration, approval, secret-reference changes and provider events.

Local/mock tests pass, followed by approved sandbox acceptance.

Production activation remains disabled until separate formal approval.
18. Dependencies and open decisions
Dependencies

F-001 — capability routing and execution policy.

F-002 — tenant/application administration and configuration.

F-004 — provider administration permissions and separation of duties.

F-005 — payment transaction lifecycle.

F-006 — receipt and transaction evidence.

F-007 — localized pricing, tax and currency resolution.

F-009 — audit and evidence retrieval.

Approved secret-management capability.

PostgreSQL-backed transaction and event persistence.

Decisions requiring approval

Which payment provider should be the first real adapter after EPER Sandbox?

Should each customer configure its own provider merchant account, or can EPER provide a centrally managed account where commercially and legally permitted?

Which provider-selection policy should apply when multiple adapters are enabled?

Which payment methods and currencies are in the initial rollout?

What secret manager is approved for the first deployment?

Who approves provider onboarding and production activation?

What is the credential rotation and emergency-revocation procedure?

Which provider events are mandatory for reconciliation?

What is the permitted failover policy after a provider timeout?

Which local market, data residency and payment-provider compliance reviews are mandatory before enabling a provider?

These are open decisions; no provider has been approved for production by this specification.

19. Evidence and closure tracker
Work item

Priority

Status

Closure evidence

F008-W01 — Provider catalogue

P1

Partial

Approved provider and adapter registry

F008-W02 — Configuration lifecycle

P1

Partial

Durable draft, validation, approval and suspension

F008-W03 — Sandbox/production isolation

P1

Partial

Environment separation and negative tests

F008-W04 — Secret management

P1

Open

Secure resolution, rotation and revocation evidence

F008-W05 — Provider-neutral adapter

P1

Open

Common contract and adapter conformance suite

F008-W06 — EPER Sandbox

P1

Partial

Full create, verify, callback and recovery tests

F008-W07 — Razorpay adapter

P1

Open

Sandbox adapter and end-to-end evidence

F008-W08 — Stripe adapter

P1

Open

Sandbox adapter and end-to-end evidence

F008-W09 — Adyen adapter

P1

Open

Sandbox adapter and end-to-end evidence

F008-W10 — Webhook verification

P1

Open

Signature, replay and event-idempotency evidence

F008-W11 — Provider routing

P1

Open

Market, currency and tenant-routing tests

F008-W12 — Provider reconciliation

P1

Open

Timeout, mismatch and recovery tests

F008-W13 — Audit and operations

P1

Partial

Durable audit, health and operational monitoring

F008-W14 — Production approval gate

P1

Open

Security, provider, compliance and operational sign-off

Ownership and governance

Product Owner / design authority: you retain decision and approval authority.

Engineering and testing owners: not assigned in this draft.

ETAs: not invented.

No live provider calls, production credentials, code changes, migrations, merges or deployments performed.

No chargeable AWS resources or second deployment.

Business UAT: HOLD — NOT AUTHORIZED.

F-008 documentation checkpoint
F-008 specification

Draft prepared
19 sections
24
Functional essentials

12
Application scenarios

40
Proposed validation tests

14
Closure work items

Infographic prepared: Provider-neutral payment architecture, gateway routing, credential controls, sandbox/production separation and implementation status.

Controlled-document integration, engineering review and formal approval remain pending.

F-008 is drafted. Next in the 46-functionality sequence: F-009 — Audit Trail and Evidence Retrieval.

next
