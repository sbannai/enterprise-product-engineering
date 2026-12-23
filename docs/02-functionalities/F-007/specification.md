F-007 — Localized Pricing, Price Book and Market Price Resolver
Partial implementation · P1 Specification in progress

Historical planning baseline: 25% — unchanged by this documentation work.

F-007 determines what price a customer should see and what amount EPER is actually authorized to charge.

It provides a common pricing engine across EPER applications, supporting market-specific currencies, platform price books, customer/application overrides, discounts, taxes and effective dates.

The most important rule is:

The amount displayed at checkout, the amount sent to the payment gateway, the amount recorded in the transaction and the amount printed on the receipt must agree.

A mismatch at any stage is a financial integrity defect.

The historical tracker identifies existing price-book/admin configuration foundations but explicitly says there is no verified end-to-end proof that displayed currency matches the actual charged amount. It calls for market resolution, overrides and display-to-gateway-to-receipt consistency tests. 
EPER_Daily_Status_Update_2026-12-02_EOD(1).xlsx

1. Purpose and business outcomes
F-007 gives EPER a reusable pricing capability rather than embedding prices independently in every application.

Expected outcomes:

Support multiple markets, countries and currencies.

Maintain centrally governed price books.

Allow controlled customer and application pricing overrides.

Resolve the correct price using market and customer context.

Apply approved discounts, taxes and fees.

Support effective dates and versioned commercial terms.

Show transparent price breakdowns before purchase.

Preserve the accepted price snapshot at checkout.

Prevent client-side manipulation of payable amounts.

Ensure payment and receipt values match the accepted commercial snapshot.

2. Scope boundaries and related functionalities
Functionality

Responsibility

F-005

Payment integration and receipt generation

F-006

Immutable receipt and transaction snapshots

F-007

Price books, localization and price resolution

F-008

Payment vendor configuration and adapters

F-001

Execution routing and capability boundaries

F-002

Tenant/application administration and configuration

F-007 resolves the commercial amount. It does not execute a payment, configure provider credentials or independently issue a receipt.

Important separation: currency conversion, commercial pricing and payment settlement are different operations.

Currency conversion determines an equivalent value using an approved exchange-rate source and policy.

Commercial pricing determines the price the customer is offered.

Payment settlement records the actual amount and currency accepted by the provider.

EPER must not silently convert a price at checkout unless an approved pricing and FX policy explicitly permits it.

3. Pricing concepts
Concept

Meaning

Market

Commercial/geographic pricing context

Price book

Governed collection of product/service prices

Base price

Default price before applicable adjustments

Market price

Price applicable to a selected market

Customer override

Approved customer-specific price

Application override

Approved price for a specific tenant/application

Currency

ISO currency code associated with a price

Discount

Authorized reduction under a defined policy

Tax

Applicable tax treatment and amount

Effective period

Start and end of price validity

Price version

Immutable version of commercial pricing rules

Price snapshot

Accepted commercial values preserved for a transaction

4. Price book hierarchy and precedence
A proposed resolution order is shown below. This hierarchy must be formally approved before implementation.

Proposed pricing resolution

Customer + application override — valid approved price for that specific customer/application.

Application-level price — approved application-specific market price.

Customer-level price — approved customer-specific price for the market.

Market price book — market-specific published price.

Platform default price book — governed default when no more specific price applies.

No valid price found?

Reject the quote or mark the item unavailable. Do not silently fall back to a different currency or arbitrary default.

Precedence rules

Only active, published and effective prices can be selected.

More specific approved overrides take precedence over broader prices.

Equal-priority conflicting overrides must be rejected rather than selected arbitrarily.

An expired override must not remain effective because of stale cache data.

The chosen price book, version, currency and rule identifiers must be recorded in the quote.

A quote already accepted by the customer must retain its original price snapshot.

5. End-to-end pricing workflow
Customer selects product,service or plan
Resolve trusted tenant andapplication
Resolve customer and marketcontext
Load active published pricebooks
Evaluate approved overrideprecedence
Valid price found?
Unavailable / pricing exception
Validate currency and effectiveperiod
Apply approved discount rules
Apply tax and fee rules
Calculate exact payable total
Create versioned price quote
Display breakdown tocustomer
Customer accepts beforeexpiry?
Expire quote / request freshquote
Persist accepted commercialsnapshot
Pass trusted amount andcurrency to F-005
Verify provider amount andcurrency
Match confirmed transactionto snapshot
Pass snapshot to F-006 receipt
Audit pricing failure
No
Yes
No
Yes
Price integrity checkpoint: the quote is the authoritative commercial agreement. F-005 must consume the accepted quote and must not independently recalculate a different amount.

6. Functional essentials
ID

Essential capability

Required behavior

F007-E01

Market catalogue

Define supported pricing markets

F007-E02

Price book management

Create, edit, publish and retire price books

F007-E03

Multi-currency support

Associate prices with explicit ISO currency codes

F007-E04

Market resolution

Resolve the correct market from trusted policy/context

F007-E05

Price precedence

Apply approved platform/customer/application overrides

F007-E06

Effective dating

Enforce price start and end dates

F007-E07

Price versioning

Preserve immutable published price versions

F007-E08

Discount rules

Apply approved discounts and eligibility conditions

F007-E09

Tax calculation

Apply configured tax rules with jurisdiction and tax evidence

F007-E10

Fee calculation

Include authorized service or transaction fees

F007-E11

Price quote

Create a durable, versioned quote with expiry

F007-E12

Price snapshot

Preserve accepted price, discount, tax and currency

F007-E13

Exact arithmetic

Use decimal/minor-unit monetary semantics

F007-E14

Payment integration

Ensure F-005 receives the exact accepted amount

F007-E15

Receipt consistency

Ensure F-006 reflects the accepted and settled amounts

F007-E16

Pricing administration

Provide governed platform and customer pricing interfaces

F007-E17

Pricing audit

Record publication, override, quote and price changes

F007-E18

Pricing simulation

Preview market and override outcomes without charging

F007-E19

Cache/version control

Prevent stale or unpublished prices being used

F007-E20

Reporting

Report prices, revenue and discounts by market and application

7. Currency, rounding and calculation rules
Money calculations require exact decimal or integer minor-unit handling. Floating-point arithmetic must not be used for financial totals.

A conceptual calculation is:

Payable Total
=
Base Price
−
Discount
+
Tax
+
Authorized Fees
Payable Total=Base Price−Discount+Tax+Authorized Fees
The actual order of calculation, tax inclusion and rounding must follow the applicable jurisdiction and approved commercial policy.

Required rules

Currency must be explicit at every price and quote boundary.

Use the currency's supported minor-unit precision.

Define rounding mode and stage consistently.

Do not assume every currency has two decimal places.

Preserve calculation components, not only the final total.

Reject unsupported currency codes.

Do not convert a quote after acceptance without an explicit customer re-acceptance process.

Tax-inclusive and tax-exclusive pricing must be distinguishable.

Never allow negative or malformed monetary values unless an explicitly approved adjustment rule supports them.

Illustrative example — not an EPER configured price

Example customer checkout · INR

₹11,210.00
Base price

₹10,000.00

Discount

−₹1,000.00

Taxable value

₹9,000.00

Illustrative tax (18%)

₹1,620.00

Total payable

₹10,620.00

Calculation illustration only. The ₹11,210 heading is not the calculated total; the correct total for the line items is ₹10,620.00.
The example also highlights why the pricing engine must calculate and validate totals rather than trust manually assembled display values.

8. API and database requirements
These are logical responsibilities, not authorization to change the existing schema.

Logical entities

Entity

Responsibility

Market catalogue

Market identity and supported commercial context

Currency catalogue

Supported currency and precision metadata

Price books

Price book identity, scope and lifecycle

Price book versions

Immutable published versions

Price entries

Product/service price by market and currency

Customer overrides

Approved customer-specific prices

Application overrides

Approved application-specific prices

Discount rules

Eligibility, amount and validity conditions

Tax rules

Jurisdiction, tax type, rate and calculation policy

Fee rules

Approved additional charges

Price quotes

Calculated customer-facing commercial offer

Quote line items

Itemized pricing calculation

Accepted price snapshots

Immutable accepted commercial terms

Exchange-rate observations

Source, rate, timestamp and policy, if conversion is approved

Pricing audit records

Actor, change, reason and publication evidence

API contract areas

Retrieve supported markets and currencies.

Retrieve published price books.

Create and validate a draft price book.

Publish or retire a price book.

Create and manage approved price overrides.

Simulate a price resolution.

Generate a customer quote.

Retrieve a quote and its breakdown.

Accept a quote within its validity period.

Retrieve the accepted commercial snapshot.

Audit pricing decisions and changes.

Persistence requirements

Tenant/application scope on customer-owned overrides and quotes.

Immutable published price versions.

Effective-date constraints.

Unique price entry within its approved scope/version.

Quote expiry and acceptance state.

Idempotent quote acceptance.

Exact decimal/minor-unit storage.

Foreign-key relationships between quote, price version, customer, application and payable item.

Audit evidence for all privileged pricing changes.

9. Security, governance and commercial controls
Only authorized platform actors can publish platform-wide price books.

Customer Admin can manage only permitted customer/application overrides.

A customer must not change the price used for its own payment by modifying browser fields.

Price resolution must use trusted tenant/application and market context.

Unpublished drafts must never be used for customer checkout.

Price changes must have effective dates and attributable audit records.

High-impact price changes should support maker-checker approval.

Tax rules and tax identifiers must be governed and versioned.

Quote acceptance must bind to the exact published price version.

Cache invalidation must respect price publication and expiry.

Pricing APIs must fail closed when no valid price or policy can be resolved.

Exchange-rate changes must not silently change accepted quotes.

Customer-specific commercial data must not leak across tenants.

Historical transactions and receipts must not be recalculated when prices change.

10. UI/UX specification
Dynamic Price Books for HubSpot | Optimize Quoting Strategy | Quotivity
Price Book Manager

Market, product, currency, version and publication status.

Magento 2 Pricing System Extension | B2B & Customer-Specific Pricing
Override Management

Customer/application overrides, approval and effective dates.

Multiple currencies - doesn’t seem to work for site visitors / customers
Localized Checkout

Currency, price breakdown, taxes and final payable amount.

Executive KPI Report Power BI
Pricing Analytics

Market comparisons, price versions and revenue breakdowns.

Required screens

Market Catalogue — supported markets and their commercial configuration.

Currency Catalogue — supported currencies and precision.

Price Book Manager — create, edit, compare, publish and retire.

Price Entry Editor — product/service, market, amount and currency.

Override Manager — customer/application-specific price control.

Discount and Tax Rules — conditions, validity and calculation.

Pricing Simulator — explain the selected price and precedence.

Quote Preview — transparent breakdown and expiry.

Customer Checkout — accepted quote and final payable total.

Pricing Audit — version changes, approvals and historical decisions.

UI state requirements

Show why a particular price was selected.

Distinguish list price, discount, tax, fees and final amount.

Display currency code alongside monetary values.

Clearly indicate quote expiry.

Warn when a price version has changed since quote generation.

Never silently substitute a currency.

Show unavailable pricing as an explicit exception, not as zero price.

Separate simulation results from actual customer quotes.

11. Application scenarios
ID

Application

Pricing scenario

F007-S01

School ERP

Different annual fee plans by market and school

F007-S02

Construction ERP

Project modules priced by customer contract and application

F007-S03

E-commerce

Market-specific product prices and taxes

F007-S04

SaaS / CRM

Subscription tiers with customer-specific commercial agreements

F007-S05

HR ERP

Employee-management plans priced by organization size

F007-S06

Events / Webinars

Registration pricing by market, category and early-bird period

F007-S07

Professional services

Contracted service prices and approved discounts

F007-S08

Support platform

Service plans with market-specific prices

F007-S09

Recruitment

Employer subscription and job-posting packages

F007-S10

Multi-application customer

Different approved prices for multiple assigned applications

12. Validation and test catalogue
These are proposed acceptance tests, not newly executed tests.

Test ID

Test scenario

Expected result

F007-T01

Resolve price with one active market book

Correct published price selected

F007-T02

Customer/application override exists

Approved higher-specificity override selected

F007-T03

Application override expired

Expired override ignored

F007-T04

No applicable price exists

Explicit unavailable result; no arbitrary fallback

F007-T05

Two conflicting equal-priority overrides

Resolution rejected and audited

F007-T06

Draft price book requested for checkout

Draft cannot be used

F007-T07

Future-effective price book

Not selected before effective date

F007-T08

Price book reaches expiry

No longer selected

F007-T09

Supported currency selected

Correct currency and precision returned

F007-T10

Unsupported currency supplied

Rejected

F007-T11

Currency changed by client

Trusted resolved currency prevails

F007-T12

Amount changed in browser

Server-side amount prevails

F007-T13

Discount eligibility satisfied

Approved discount applied

F007-T14

Discount eligibility not satisfied

Discount rejected

F007-T15

Discount exceeds permitted maximum

Validation fails

F007-T16

Tax-inclusive price

Correct tax breakdown under configured rule

F007-T17

Tax-exclusive price

Tax added according to approved policy

F007-T18

Currency with zero minor units

Correct precision and rounding

F007-T19

Currency with three minor units

Correct precision and rounding

F007-T20

Fractional monetary calculation

Exact decimal/minor-unit result

F007-T21

Quote generated

Durable quote with price version and expiry

F007-T22

Quote accepted within validity

Exact quote snapshot accepted

F007-T23

Quote accepted after expiry

Rejected; new quote required

F007-T24

Price book changes after quote acceptance

Accepted snapshot remains unchanged

F007-T25

Customer override changed after payment

Existing transaction remains unchanged

F007-T26

F-005 payment intent created from accepted quote

Amount and currency match exactly

F007-T27

Gateway amount differs from accepted quote

Payment confirmation rejected or quarantined

F007-T28

Receipt generated through F-006

Receipt matches accepted and confirmed financial values

F007-T29

Tenant requests another tenant's override

Denied

F007-T30

Price cache holds an old published version

Stale version invalidated or rejected

F007-T31

Price book publication fails during persistence

No partially published version

F007-T32

Price change without required approval

Publication blocked

F007-T33

Exchange rate changes after quote acceptance

Accepted quote unchanged

F007-T34

Price resolver unavailable

Fail closed; no fabricated price

F007-T35

Repeated quote acceptance request

Idempotent result; no duplicate commercial order

Correction to the illustrative calculation above: the correct total is ₹10,620.00 (₹10,000 − ₹1,000 + ₹1,620 tax). The ₹11,210 figure in the example heading was an arithmetic error; it is not a valid total.

13. Acceptance criteria
F-007 must not be marked complete until all applicable criteria have evidence:


Supported markets and currencies are governed.

Price books can be versioned and published under authorized approval.

Price resolution follows an approved, deterministic precedence policy.

Customer and application overrides are scoped and audited.

Effective dates and expiry are enforced.

Discounts, taxes and fees are calculated using approved policies.

Monetary arithmetic and rounding are deterministic and exact.

Quotes are durable, versioned and time-bound.

Accepted price snapshots are immutable.

Checkout cannot change the amount or currency through client manipulation.

F-005 receives the exact accepted amount and currency.

F-006 receipt values match the accepted and confirmed transaction.

Cache invalidation and concurrent publication are tested.

Cross-tenant pricing data is isolated.

Pricing decisions and privileged changes are auditable.

Full positive, negative and market-specific tests pass on canonical main.
14. Current implementation versus remaining work
F-007 planning estimate

25%
partial pricing/configuration foundation

Estimate unchanged. Specification work does not increase implementation completion.

Area

Existing evidence

Remaining gap

Price configuration

Pricing APIs have been part of admin configuration scope

Reconcile canonical data model and lifecycle

Price book foundation

Existing price-book/admin configuration foundation

Full publish/version/expiry acceptance

Market resolution

Requirement defined

Verified market and precedence engine

Customer/application overrides

Scope identified

Durable, approved override lifecycle

Currency handling

Required by pricing/payment design

Prove displayed and charged currency consistency

Discount and tax engine

Requirements defined

Approved rule model and calculation tests

Quote lifecycle

Design specified here

Durable quote and acceptance implementation

F-005 integration

Payment-store foundation exists

Exact quote-to-gateway amount verification

F-006 integration

Receipt snapshot contracts exist

Exact accepted-price-to-receipt reconciliation

UI/UX

Screen requirements specified

Reviewed integrated price book and checkout journey

The historical tracker explicitly calls for proving market resolution, customer/application overrides, display currency, server amount, gateway amount and receipt currency consistency. That remains the critical end-to-end closure path. 
EPER_Daily_Status_Update_2026-12-02_EOD(1).xlsx

15. Dependencies and open decisions
Dependencies

F-001 — capability routing.

F-002 — tenant/application administration.

F-004 — pricing administration permissions.

F-005 — payment transaction and gateway amount verification.

F-006 — immutable commercial and receipt snapshots.

F-008 — provider currency and settlement compatibility.

F-009 — audit and evidence retrieval.

Decisions requiring approval

Which markets and currencies are included in the initial release?

Is the proposed price-book precedence approved?

Can Customer Admin create price overrides, or only request them for approval?

Which price changes require maker-checker approval?

Are prices tax-inclusive or tax-exclusive by default?

Which tax calculation and rounding policies apply by market?

Is FX conversion supported, and which approved source supplies exchange rates?

How long is a customer quote valid?

Can accepted quotes be cancelled or amended?

Which price-book changes require customer notification?

No pricing precedence or tax policy should be treated as formally approved until these decisions are recorded.

16. Evidence and closure tracker
Work item

Priority

Status

Closure evidence

F007-W01 — Market and currency catalogue

P1

Open

Approved market/currency registry

F007-W02 — Price book lifecycle

P1

Partial

Versioning, publication and expiry tests

F007-W03 — Override precedence

P1

Open

Approved hierarchy and conflict tests

F007-W04 — Discount and tax engine

P1

Open

Market-specific calculation evidence

F007-W05 — Exact arithmetic

P1

Open

Currency precision and rounding regression

F007-W06 — Quote lifecycle

P1

Open

Durable creation, expiry and acceptance

F007-W07 — Immutable price snapshot

P1

Open

Snapshot and mutation-negative tests

F007-W08 — Payment consistency

P1

Open

F-007 to F-005 exact amount/currency evidence

F007-W09 — Receipt consistency

P1

Open

F-007 to F-006 snapshot reconciliation

F007-W10 — Pricing administration UI

P1

Draft

Reviewed platform/customer workflows

F007-W11 — Audit and cache control

P1

Open

Publication, invalidation and audit evidence

F007-W12 — Controlled documentation

P1

Draft

Specification and approved pricing policy

Ownership and governance

Product Owner / design authority: you retain decision and approval authority.

Engineering and testing owners: not assigned in this draft.

ETAs: not invented.

No code changes, migrations, payment calls, merges or deployments performed.

No chargeable AWS resources or second deployment.

Business UAT: HOLD — NOT AUTHORIZED.

F-007 documentation checkpoint
F-007 specification

Draft prepared
16 sections
20
Functional essentials

10
Application scenarios

35
Proposed validation tests

12
Closure work items

Specification and infographic prepared. Controlled-document integration, pricing policy approval, engineering review and formal acceptance remain pending.

F-007 is drafted. Next in sequence: F-008 — Payment Vendor Configuration and Gateway Adapters.

we also need to incorporate the way they are locally taxed, don't want to have issues with local markets
Absolutely. This is an important requirement, and I recommend making local tax compliance a core EPER platform capability, not an optional tax percentage field inside the pricing configuration.

We should design EPER to operate across countries and local jurisdictions without hardcoding tax rules into individual applications. A school ERP, construction ERP, e-commerce platform or SaaS application should all use the same governed tax-resolution engine, with rules appropriate to the transaction and market.

I'll incorporate this into F-007 as a mandatory requirement.

F-007 enhancement — Local Taxation and Jurisdiction Compliance
Mandatory architecture requirement
1. Tax must be resolved by jurisdiction, not just country
For every transaction, EPER should determine the applicable tax using several factors:

Tax determination inputs

Country

India, USA, UK, UAE, Australia, etc.

Local jurisdiction

State, province, region, city or locality where relevant.

Seller registration

Registered business locations and tax registrations.

Customer classification

Individual, business, registered entity, exempt entity.

Product or service classification

Tax category, service type, digital goods, physical goods.

Transaction date

Applicable tax rules and rates on the transaction date.

Output: applicable tax jurisdiction, tax treatment, tax components, rates, taxable base, exemptions and final payable amount.

A country-level tax rate alone is insufficient. The same product or service can have different treatment depending on where the seller and customer are located, the nature of the supply and the customer's tax status.

2. Local taxation models EPER must support
Tax model

Examples

Required capability

GST

India, Australia, Singapore

Configurable GST treatment and jurisdictional rules

VAT

UK, UAE, EU countries

Standard, reduced, zero-rated and exempt treatment

Sales tax

United States

State/local jurisdiction and applicable sourcing rules

Consumption tax

Japan and other markets

Configurable consumption-tax treatment

Withholding tax

Multiple markets

Separate payer/payee withholding calculation and reporting

Reverse charge

Applicable VAT/GST markets

Customer-accounted tax treatment

Import duties

Cross-border goods

Separate customs/duty calculation boundary

Digital services taxes

Applicable jurisdictions

Market-specific digital-service treatment

These are tax-model categories, not a claim that every tax applies to every EPER transaction.

3. India example — GST localization
For India, EPER should be capable of distinguishing applicable GST treatments, including:

CGST and SGST for qualifying intra-state supplies.

IGST for qualifying inter-state and applicable cross-border supplies.

UTGST where applicable.

Exempt, nil-rated and zero-rated supplies.

Reverse-charge treatment where applicable.

GST registration and customer tax identifiers.

HSN/SAC classification where required.

Applicable invoice and e-invoicing requirements.

For example, the engine must not simply apply an arbitrary 18% GST rate. It must resolve the correct treatment using the relevant supply classification, place-of-supply rules, registration details, transaction date and applicable law.

The actual rate and treatment must be validated for each product/service and transaction. The example below is illustrative, not a tax determination.

4. New architecture: Tax Determination Engine
EPER Tax Engine
Transaction / Checkout Request

Product · Customer · Seller · Market · Date · Accepted quote

Jurisdiction Resolver

Country · State · Locality · Place of supply · Tax nexus/registration

Tax Rule Registry

Tax categories · Effective dates · Exemptions · Thresholds · Rule versions

Tax Calculation and Validation

Taxable base · Rates · Components · Rounding · Special treatments

Versioned Tax Determination Snapshot

Auditable calculation and legal-rule references

F-005

Payment amount

F-006

Receipt evidence

F-009

Audit evidence

5. Additional functional essentials to add to F-007
These extend the existing F007-E01 to E20 catalogue.

ID

New essential

Required capability

F007-E21

Tax jurisdiction registry

Maintain country and local jurisdiction structures

F007-E22

Tax registration management

Maintain seller registrations and applicable customer tax identifiers

F007-E23

Product/service tax classification

Assign approved tax categories to payable items

F007-E24

Place-of-supply determination

Resolve the legally relevant supply location

F007-E25

Tax rule registry

Maintain versioned, effective-dated jurisdiction rules

F007-E26

Multiple tax components

Support compound, component-based and jurisdiction-specific taxes

F007-E27

Exemption management

Support valid exemptions and supporting evidence

F007-E28

Reverse-charge management

Apply eligible reverse-charge treatment

F007-E29

Withholding tax

Separately calculate and record withholding obligations

F007-E30

Tax invoice requirements

Generate jurisdiction-specific invoice data and document requirements

F007-E31

Tax reporting

Provide tax breakdowns and jurisdiction-level reporting

F007-E32

Regulatory change management

Activate reviewed rule changes on their legally effective dates

F007-E33

Tax determination evidence

Preserve the rule version and inputs used for each calculation

F007-E34

Tax validation

Detect missing registrations, invalid identifiers and incomplete tax classifications

F007-E35

Tax compliance exception handling

Block or escalate transactions when required tax determination is uncertain

6. Important additional controls
I would make these non-negotiable:

No invented tax rates: an unavailable or unverified rate must never default to zero.

No country-only assumptions: resolve the required local jurisdiction.

No silent tax-rule changes: previously accepted transactions retain their original tax snapshot.

Effective-date management: tax changes take effect according to the applicable legal effective date.

Exemption evidence: an exemption must have a valid basis, scope and applicable period.

Tax registration validation: verify required seller/customer registration information using approved sources or reviewed records.

Auditability: preserve inputs, tax rules, calculation components and the determination outcome.

Legal review: every market's tax configuration requires review by an appropriately qualified local tax professional before activation.

Fail closed: if the required tax treatment cannot be determined, block the affected transaction or route it for authorized resolution.

Historical preservation: never recalculate an issued receipt using today's tax rules.

7. New validation tests
Add these to the F-007 test catalogue:

Test ID

Scenario

Expected result

F007-T36

Same product sold in two jurisdictions

Correct jurisdiction-specific tax treatment

F007-T37

Intra-state vs inter-state transaction

Correct configured tax components

F007-T38

Seller lacks required registration

Transaction blocked or reviewed

F007-T39

Customer claims tax exemption

Evidence and eligibility validated

F007-T40

Exemption expires

Exemption no longer applied

F007-T41

Tax rate changes on a future date

Correct effective-dated rule selected

F007-T42

Historical receipt retrieved

Original tax snapshot unchanged

F007-T43

Product tax classification missing

Transaction blocked or reviewed

F007-T44

Place of supply cannot be resolved

No arbitrary tax calculation

F007-T45

Reverse-charge transaction

Correct treatment and disclosure

F007-T46

Withholding tax applies

Separate withholding calculation and accounting

F007-T47

Tax-inclusive price

Correct extraction of tax component

F007-T48

Tax-exclusive price

Correct addition of applicable taxes

F007-T49

Local tax components require rounding

Approved jurisdictional rounding applied

F007-T50

Tax rule source unavailable

Safe failure; no fabricated rate

F007-T51

New tax rules published

Approval and effective-date controls enforced

F007-T52

Tax invoice requirement applies

Required invoice fields and references present

F007-T53

Cross-border digital service

Applicable market-specific treatment evaluated

F007-T54

Tax determination audit retrieved

Complete calculation and rule-version evidence

8. Additional UI/UX
Get tax right, everywhere | Vertex, Inc.
Tax Jurisdiction Manager

Streamline Distribution with Botree's DMS Software
Tax Rule Manager

India GST - Thomson Reuters ONESOURCE | India | Thomson Reuters
Tax Invoice & Reporting

Lead with AI | Best AI Accounting Tools for Improved Accuracy and Efficiency in 2024
Compliance Exceptions

9. Updated closure work
Add four dedicated work items:

Work item

Priority

Closure evidence

F007-W13 — Jurisdiction and tax registry

P1

Approved jurisdiction model and registration rules

F007-W14 — Tax determination engine

P1

Country/locality, supply and classification tests

F007-W15 — Tax compliance and invoicing

P1

Local professional review and invoice acceptance

F007-W16 — Regulatory change management

P1

Versioned rules, effective dates and audit evidence

F-007's existing 25% planning estimate remains unchanged. This is a scope enhancement, not evidence of implementation.

One important product decision
I recommend that EPER use a global tax architecture with independently governed country/jurisdiction rule packs. This gives us one engine, rather than building separate tax logic into every application or market.

Which rollout approach should we use?

India first, then other countries.

Global-ready architecture from day one, with markets activated progressively.

My recommendation is the second: build the architecture globally, validate India as the first market, and activate each additional market only after its local tax rules, invoicing and compliance requirements are reviewed and approved. I'm happy to incorporate that as the proposed direction, pending your approval.

f-008
