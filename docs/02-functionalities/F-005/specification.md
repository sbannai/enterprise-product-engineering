# F-005 — Payment Integration & Receipt Generation

**Priority:** P1  
**Implementation status:** Partial implementation  
**Specification status:** Draft — controlled review pending  
**Planning baseline (17-Dec-2026):** 35%, unchanged by this documentation work

## 1. Purpose and business outcomes

F-005 connects EPER checkout to a payment service, verifies the payment outcome, records the transaction and makes the resulting receipt available to an authorized user.

**Non-negotiable rule:** A receipt confirming payment may be issued only after payment has been independently verified and durably recorded. A browser redirect, screenshot, client-side success message or unverified gateway callback is not payment proof.

Expected outcomes:
- Customers can review and pay authorized fees/invoices.
- Amount and currency originate from trusted server-side payable/order data.
- Providers are integrated through controlled adapters.
- Payment results are independently verified and durably persisted.
- Successful payments trigger receipt generation.
- Authorized users can view/download receipts.
- Failed, pending, disputed and uncertain outcomes remain distinguishable.
- Reconciliation safely resolves provider/database discrepancies.
- Payment and receipt events are auditable.

The historical tracker reports PostgreSQL payment-store integration CI evidence on a candidate workflow, not complete end-to-end acceptance. Checkout, gateway amount, callback/idempotency, receipt generation and mandatory download validation remain required on final main using sandbox-only testing.

## 2. Scope boundaries and related functionalities

| Functionality | Primary responsibility |
|---|---|
| F-005 | Payment integration, transaction processing and receipt generation |
| F-006 | Receipt uniqueness, idempotency and immutable snapshots |
| F-007 | Localized pricing, price books and market price resolution |
| F-008 | Payment vendor configuration and gateway adapters |

F-005 consumes a trusted payable amount. F-007 determines amount resolution; F-008 governs provider configuration and adapter lifecycle; F-006 governs receipt identity, immutability and replay guarantees. Do not collapse or duplicate these responsibilities.

## 3. Actors and responsibilities

| Actor | Responsibility |
|---|---|
| Platform Admin | Govern payment capability, commercial policy and approved provider standards |
| Customer Admin | Configure permitted payment options for assigned applications |
| Fee Accountant / Finance User | View and reconcile authorized transactions/refunds/reports |
| Customer / Student / Applicant | Review payable amount, initiate payment, retrieve receipt |
| Payment Service | Create intent/order and maintain transaction state |
| Gateway Adapter | Communicate with configured provider through approved interfaces |
| Callback/Webhook Handler | Verify provider events and process safely |
| Reconciliation Worker | Resolve pending/unknown outcomes |
| Receipt Service | Generate and serve receipts for confirmed transactions |
| Audit Service | Preserve attributable payment and receipt evidence |

Customer Admin cannot change the amount of an existing payment request by modifying a browser field.

## 4. End-to-end payment lifecycle

1. User selects an authorized payable item (fee/order/invoice/plan).
2. Server resolves payable amount, currency and order details from trusted sources.
3. User reviews checkout summary and explicitly confirms.
4. EPER creates a durable, idempotent payment intent with unique reference.
5. Approved gateway adapter creates/links provider checkout.
6. User completes provider-hosted checkout.
7. Callback/webhook or provider query is authenticated and independently verified.
8. Verify merchant/account, event identity, order, amount, currency and transaction status.
9. Persist confirmed transaction durably and atomically with relevant audit/outbox state.
10. Generate receipt only after verified durable confirmation.
11. Make receipt available to authorized users and record audit.
12. Pending/unknown outcomes enter reconciliation; failures are marked accurately and never produce a paid receipt.

Important control points:
- Create payment intent before provider handoff.
- Server determines amount and currency.
- Authenticate provider response and match it to expected transaction.
- Duplicate callbacks cannot create duplicate payments or receipts.
- Uncertain outcomes must be reconciled before another charge is attempted.
- No receipt for initiated, pending or unknown transactions.

## 5. Payment transaction state model

Proposed states:
- **Created:** Intent recorded; provider order not yet confirmed.
- **Pending:** Provider payment initiated; outcome awaited.
- **Processing:** Provider/reconciliation result is being verified.
- **Paid:** Independently verified and durably recorded as successful.
- **Failed:** Verified unsuccessful outcome.
- **Cancelled / Expired:** Payment no longer valid for completion.
- **Unknown / Reconciliation Required:** Outcome uncertain; no blind retry.
- **Refunded / Partially Refunded:** Subsequent financial adjustment confirmed.

The canonical state machine, permitted transitions and terminal-state rules require engineering and product review. Map provider states explicitly. Unknown provider states must never be interpreted as paid.

## 6. Functional essentials

| ID | Essential capability | Required behaviour |
|---|---|---|
| F005-E01 | Checkout initiation | Start payment for an authorized payable item |
| F005-E02 | Trusted amount | Resolve amount and currency server-side |
| F005-E03 | Payment intent | Durable, idempotent intent |
| F005-E04 | Provider handoff | Approved payment adapter |
| F005-E05 | Payment verification | Authenticate and validate provider outcome |
| F005-E06 | Callback processing | Verify signature, event identity, amount, currency and order |
| F005-E07 | Transaction persistence | Persist state and provider references |
| F005-E08 | Reconciliation | Resolve delayed, duplicated and uncertain outcomes |
| F005-E09 | Receipt generation | Only for confirmed payment |
| F005-E10 | Receipt access | Authorized view and download |
| F005-E11 | Notifications | Notify relevant actors of verified outcomes |
| F005-E12 | Failure handling | Actionable outcomes without false success |
| F005-E13 | Audit | Record initiation, verification, reconciliation and receipt events |
| F005-E14 | Tenant/application isolation | Prevent cross-tenant transaction/receipt access |
| F005-E15 | Operational reporting | Transaction status, pending items and exceptions |
| F005-E16 | Refund linkage | Preserve original transaction and link adjustments |

## 7. API and data requirements

Logical design requirements only; they do not authorize schema changes or migrations.

| Entity | Responsibility |
|---|---|
| Payment orders | Payable business reference, tenant/application and amount snapshot |
| Payment intents | Idempotent checkout request and lifecycle |
| Payment transactions | Provider reference, amount, currency and verified status |
| Provider events | Authenticated callback/event identity and processing state |
| Reconciliation records | Attempts, observations and resolution evidence |
| Receipt records | Reference to confirmed transaction and receipt document |
| Payment audit records | Attributable actions, outcomes and correlation |
| Refund/adjustment records | Subsequent adjustments linked to original transaction |

API contract areas: create/retrieve intent; retrieve status; receive provider callbacks; verify provider status; reconcile uncertain transaction; retrieve/download confirmed receipt; retrieve authorized payment history; retrieve reconciliation exceptions.

Persistence essentials:
- Transaction ownership includes tenant/application scope.
- Money uses exact decimal/minor-unit semantics, never floating-point financial arithmetic.
- Expected amount and currency are persisted at intent creation.
- Provider event identity and transaction idempotency constraints are unique as appropriate.
- Timestamps and correlation IDs are consistent.
- Payment/receipt histories survive service restart.
- Never store provider secrets or raw payment-card data in application records.

## 8. Payment security and compliance essentials

1. Verify callbacks using provider-documented signature/authentication.
2. Validate merchant/account, order, amount, currency and transaction state.
3. Treat browser redirects as UX events, not payment proof.
4. Protect callback endpoints against replay and duplicate processing.
5. Do not log secrets, access tokens, full card numbers or sensitive authentication data.
6. Store provider credentials only as managed secret references.
7. Recheck tenant/application and actor authorization for transaction/receipt retrieval.
8. Do not expose another customer's transaction identifiers or receipt documents.
9. Reconcile uncertain provider outcomes.
10. Fail closed when signature verification, persistence or authorization is unavailable.
11. Never issue receipts while payment is pending or unknown.
12. Keep refunds/adjustments separate from original successful payment.

**Financial safety rule:** If the provider may have captured money but EPER lacks a conclusive response, reconcile the existing transaction before initiating another charge. A timeout is not proof of failure.

## 9. UI/UX specification

Required screens:
1. Payment Summary — item, order reference, amount, currency, taxes and total.
2. Checkout — approved payment methods and explicit confirmation.
3. Payment Processing — pending state and safe return navigation/status refresh.
4. Payment Result — verified success, failure, cancellation or unresolved state.
5. Transaction Detail — provider/EPER references and event history.
6. Receipt Centre — authorized receipt list, view and download.
7. Finance Reconciliation — uncertain outcomes, mismatches and controlled resolution.
8. Payment Reports — collections, failures, refunds and outstanding items.

UX state rules:
- Never show green success until payment is verified and durably recorded.
- Delayed response says “Payment status being verified”; do not encourage repeat payment.
- Provide transaction reference for support.
- Explain receipt unavailability while pending.
- Download failure must be recoverable without creating a new receipt.
- Finance users see only authorized tenant/application scope.
- Provide desktop/tablet/mobile variants and loading, empty, validation, unauthorized, pending, unknown, failed, expired, download-error and success states.
- Preserve editable design sources and reviewed SVG/PDF/high-resolution PNG exports.

## 10. Application scenarios

| ID | Application | Payment scenario |
|---|---|---|
| F005-S01 | School ERP | Admission application fee |
| F005-S02 | School ERP | Tuition or term fee |
| F005-S03 | Construction ERP | Project milestone payment |
| F005-S04 | E-commerce | Customer order payment |
| F005-S05 | Recruitment | Candidate application/assessment fee where applicable |
| F005-S06 | Professional services | Client invoice settlement |
| F005-S07 | CRM / SaaS | Subscription or service-plan payment |
| F005-S08 | Events / Webinars | Registration or attendance fee |
| F005-S09 | HR ERP | Employee service/benefit payment where applicable |
| F005-S10 | Support platform | Paid service/support-plan charge |

Shared payment infrastructure must preserve application-specific payable sources, permissions, business references and receipt descriptions.

## 11. Validation and test catalogue

Proposed acceptance tests; not newly executed.

| Test | Scenario | Expected outcome |
|---|---|---|
| F005-T01 | Authorized user initiates payment | Intent created |
| F005-T02 | Unauthenticated initiation | Denied |
| F005-T03 | Cross-tenant order reference | Denied |
| F005-T04 | Client modifies amount | Server amount prevails |
| F005-T05 | Browser currency modified | Server currency prevails |
| F005-T06 | Duplicate intent request | Same intent; no duplicate order |
| F005-T07 | Provider order succeeds | Provider reference linked |
| F005-T08 | Provider order timeout | Safely recoverable state |
| F005-T09 | Valid authenticated callback | Event accepted for verification |
| F005-T10 | Invalid callback signature | Rejected and audited |
| F005-T11 | Callback amount mismatch | Rejected/quarantined; never paid |
| F005-T12 | Callback currency mismatch | Rejected/quarantined |
| F005-T13 | Duplicate callback | No duplicate payment/receipt |
| F005-T14 | Callback before browser redirect | Correct processing |
| F005-T15 | Redirect says success without verified callback | No receipt |
| F005-T16 | Provider reports pending | No success receipt |
| F005-T17 | Provider reports verified failure | Mark failed |
| F005-T18 | Provider response uncertain | Reconciliation; no blind re-charge |
| F005-T19 | DB fails during confirmation | No false success; recoverable |
| F005-T20 | Restart after provider success | Recover without duplicate charge |
| F005-T21 | Confirmed payment | Receipt generated and linked |
| F005-T22 | Pending receipt request | Receipt unavailable |
| F005-T23 | Repeated receipt download | Same receipt content |
| F005-T24 | Unauthorized receipt download | Denied and audited |
| F005-T25 | Cross-tenant receipt access | Denied without disclosure |
| F005-T26 | Receipt generation fails after confirmation | Payment remains confirmed; generation safely recovered |
| F005-T27 | Notification fails | Payment/receipt state remains correct |
| F005-T28 | Provider event replay after recovery | Idempotent processing |
| F005-T29 | Partial/full refund | Adjustment linked to original |
| F005-T30 | Reconciliation mismatch | Exception visible to authorized finance operator |
| F005-T31 | Duplicate user attempt after timeout | Existing outcome reconciled before new charge |
| F005-T32 | Payment queried after restart | Durable transaction/receipt relationship |

## 12. Acceptance criteria

F-005 is complete only when reproducible evidence demonstrates:
- Checkout works for authorized tenant/application.
- Amount/currency come from trusted server-side records.
- Intents are durable and idempotent.
- Approved adapters support authenticated initiation and verification.
- Callback authenticity and transaction matching are enforced.
- Duplicate/out-of-order callbacks are safe.
- Status is durable and recoverable after restart.
- Unknown outcomes enter reconciliation rather than blind retries.
- Receipts are generated only for verified, recorded payments.
- Receipt retrieval/download enforce authorization.
- Receipt failures recover without charging again.
- Payment/receipt events are auditable.
- Positive and negative-path tests pass.
- End-to-end sandbox checkout, callback, persistence and download are demonstrated on canonical main.
- Monitoring and reconciliation procedures are reviewed.

## 13. Current implementation versus remaining work

**Planning estimate: 35% — partial technical foundation.** This is the historical 17-Dec-2026 baseline supplied with this check-in; unchanged and not independently remeasured.

| Area | Existing evidence described in supplied source | Remaining gap |
|---|---|---|
| Payment store | PostgreSQL payment-store integration CI passed on candidate workflow | Revalidate on canonical main |
| Payment persistence | Transaction and receipt persistence contracts exist | Full runtime and applied migration proof |
| Payment intent | Idempotent design described | Full checkout-to-provider acceptance |
| Callback verification | Required by design | Verified provider callback and replay tests |
| Reconciliation | Required by design | End-to-end uncertain outcome/restart recovery |
| Receipt generation | Contract and test surfaces exist | Confirmed-payment-to-download E2E evidence |
| Provider integration | Adapter boundary in planning/design | Sandbox provider lifecycle validation |
| Operations | Not certified | Monitoring, support and reconciliation runbooks |

The historical tracker reports seven successful workflow runs for candidate payment-store integration, but explicitly not end-to-end payment acceptance. Do not count F-006 receipt uniqueness or F-008 provider configuration as delivered by F-005.

## 14. Dependencies and open decisions

Dependencies: F-001 execution routing; F-002 tenant/application administration; F-004 roles/permissions; F-006 receipt uniqueness/immutable snapshots; F-007 localized pricing; F-008 provider configuration/adapters; F-009 audit/evidence; PostgreSQL payment persistence and reconciliation.

Product Owner decisions:
1. Initial supported payment methods?
2. Approved sandbox and eventual production providers?
3. Are partial payments supported?
4. Expired/abandoned intent policy?
5. Who may initiate refunds and which require approval?
6. Reconciliation frequency and exception escalation?
7. Receipt formats and languages?
8. Receipt numbering and retention policy?
9. Which applications require payment before activation/workflow progression?
10. Notification policy for pending/success/failure?

These are open decisions, not approved commitments.

## 15. Evidence and closure tracker

| Work item | Priority | Status | Closure evidence |
|---|---|---|---|
| F005-W01 Checkout experience | P1 | Partial | Complete customer checkout journey |
| F005-W02 Trusted amount/currency | P1 | Partial | Server amount/currency consistency tests |
| F005-W03 Payment intent | P1 | Partial | Durable idempotency/duplicate request evidence |
| F005-W04 Provider adapter | P1 | Open | Approved sandbox adapter lifecycle |
| F005-W05 Callback verification | P1 | Open | Signature, amount, currency and replay tests |
| F005-W06 Transaction persistence | P1 | Partial | Applied migrations and restart evidence |
| F005-W07 Reconciliation | P1 | Open | Timeout, delayed callback and mismatch recovery |
| F005-W08 Receipt generation | P1 | Partial | Confirmed-payment-to-receipt evidence |
| F005-W09 Receipt download | P1 | Open | Authorization and repeat-download evidence |
| F005-W10 Audit/notifications | P1 | Partial | Correlated audit and delivery evidence |
| F005-W11 Finance operations | P1 | Open | Reconciliation and exception screens |
| F005-W12 Sandbox acceptance | P1 | Open | Exact-main end-to-end evidence |

Ownership and governance:
- Product Owner/design authority remains with the user.
- Engineering/testing owners are not assigned.
- ETAs are not invented.
- No production provider calls, production credentials, migrations, code changes, merges or deployments are authorized by this specification.
- No chargeable AWS resources or second deployment.
- Business UAT: **HOLD — NOT AUTHORIZED**.

## 16. Documentation checkpoint

Specification and supplied infographic have been received. Repository integration, editable workflow/vector asset review, technical review and formal acceptance remain pending. The 35% planning baseline is not changed by this documentation work.
