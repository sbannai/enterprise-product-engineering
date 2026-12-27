# D-019 — PostgreSQL Owner Decision Register

**Review date:** 20-Dec-2026  
**Status:** OPEN — OWNER DECISIONS NOT RECORDED  
**Branch:** `docs/eper-functionalities-46`  
**Related artifacts:**
- `D-019-IMPLEMENTATION-RECONCILIATION.md`
- `D-019-POSTGRES-INTEGRATION-TEST-GAP-SPECIFICATION.md`
- `D-019-POSTGRES-TEST-CASE-TO-SUITE-MAPPING.md`
- `D-019-TEST-REMEDIATION-REGISTER.csv`
- `D-019-OWNER-DECISION-QUESTIONNAIRE.md` — owner response instrument for DEC-01 through DEC-04.

## 1. Purpose and authority

**Owner response instrument:** Complete `D-019-OWNER-DECISION-QUESTIONNAIRE.md` for the applicable decision(s). The questionnaire is a request for owner input; returned responses must be checked for authority and recorded here before any decision status changes.

This register isolates unresolved contract and business-policy decisions discovered during static review of the PostgreSQL capability implementation. It is a decision-request worksheet, not an approval record.

No owner is assigned by this document. No option is selected by default. A decision becomes authoritative only when the accountable owner is identified and records an explicit choice, rationale, effective date and approval reference.

Until then, dependent tests are characterization-only or blocked. No application change, migration change, production execution or Business UAT is authorized by this register.

## 2. Decision summary

| Decision ID | Area | Question | Dependent test | Current status |
|---|---|---|---|---|
| D019-DEC-01 | Audit integrity | Must audit hash verification occur at every service/API read, or is explicit store-level verification sufficient? | PG-D019-03 | OPEN — OWNER REQUIRED |
| D019-DEC-02 | Reporting source IDs | Must sourceRequirementIds be unique within a published report? | PG-D019-08 | OPEN — REPORTING OWNER REQUIRED |
| D019-DEC-03 | Reporting timestamp contract | What validation and stable API error behavior is required for invalid generatedAt? | PG-D019-09 | OPEN — API/REPORTING OWNER REQUIRED |
| D019-DEC-04 | Reporting lineage/freshness | What source resolution, lineage completeness and freshness policy governs publication? | PG-D019-10 | OPEN — REPORTING OWNER REQUIRED |

## 3. Decision records

### D019-DEC-01 — Audit verification boundary

**Observed implementation**
- PostgreSQL audit store exposes `verify(entry)` and recomputes the canonical integrity hash.
- Service facade exposes append/get/listByRequirement; get/list do not call verify and the facade does not expose a verify operation.
- Existing live integration coverage verifies a valid hash round-trip and append-only database behavior. A tampered local-copy negative test is not present in the reviewed suite.

**Decision required**
Select and document the required verification boundary:

- **Option A — Explicit verification only:** callers that require integrity assurance invoke the store verifier explicitly; ordinary get/list operations return records without automatic verification.
- **Option B — Service-boundary verification:** service get/list operations verify every returned entry and fail/flag records that do not verify.
- **Option C — API-boundary verification:** verification is performed at a defined API boundary, with explicit behavior for invalid records and a documented internal-service contract.
- **Other:** provide the exact alternative and rationale.

**Required decision details**
- Which reads are covered (single get, list, export, reporting, administrative access).
- Failure behavior (reject response, quarantine, flag, partial result, alert).
- Required error/event identifier and audit behavior for verification failure.
- Whether verification must be constant-time or otherwise constrained.
- Whether legacy records require migration/backfill or compatibility handling.

**Test impact**
- PG-D019-03 can test store-level tamper detection without waiting for this decision.
- Service/API acceptance assertions must wait for the selected boundary and failure semantics.

**Decision record**
- Accountable owner: **UNASSIGNED**
- Selected option: **NOT RECORDED**
- Rationale: **NOT RECORDED**
- Approval reference/date: **NOT RECORDED**

### D019-DEC-02 — Uniqueness of report source requirement IDs

**Observed implementation**
- PostgreSQL store checks that sourceRequirementIds is a non-empty array of non-empty strings.
- The reviewed schema requires a non-empty JSON array but does not enforce element uniqueness.

**Decision required**
Should duplicate source requirement identifiers within one report publication be:

- **Option A — Rejected:** duplicates are invalid and publication fails with a stable contract error.
- **Option B — Normalized:** duplicates are removed deterministically before persistence, with ordering behavior specified.
- **Option C — Preserved:** duplicates are valid and retained because repeated source references have defined meaning.
- **Other:** provide exact semantics and rationale.

**Required decision details**
- Whether order is significant.
- Whether comparison is case-sensitive and whitespace-sensitive.
- Whether duplicate detection applies before or after canonicalization.
- Required error code or normalization evidence.
- Whether historical publications are grandfathered.

**Test impact**
- PG-D019-08 remains characterization-only until this decision is approved.
- Do not add a rejection assertion based only on the current implementation gap.

**Decision record**
- Accountable owner: **UNASSIGNED**
- Selected option: **NOT RECORDED**
- Rationale: **NOT RECORDED**
- Approval reference/date: **NOT RECORDED**

### D019-DEC-03 — generatedAt validation and API error contract

**Observed implementation**
- PostgreSQL report schema declares generated_at as timestamptz NOT NULL.
- Reviewed application store path does not explicitly validate timestamp syntax before persistence.
- Database rejection may therefore surface through a lower-level conversion or constraint error unless mapped by an upper layer.

**Decision required**
Define the contract for generatedAt:

- Accepted input representation and timezone requirements.
- Whether generatedAt is client-supplied, server-generated, or selected by a trusted reporting service.
- Whether future timestamps are permitted and, if so, within what tolerance.
- Whether invalid/missing values are rejected before database access.
- Stable error code, HTTP mapping (if applicable), and safe client-facing message.
- Transactional guarantee that invalid publication leaves no report, audit or outbox side effects.

**Decision options**
- **Option A — Strict API validation:** reject malformed/missing values at the service/API boundary with an approved stable error code.
- **Option B — Trusted server assignment:** clients do not supply generatedAt; the service assigns it from a defined clock.
- **Option C — Database-enforced validation with mapped errors:** persistence remains the validation boundary, but the externally visible error contract is explicitly normalized.
- **Other:** specify exact behavior.

**Test impact**
- PG-D019-09 can characterize database/transaction behavior.
- Acceptance assertions for the public error code and timestamp semantics must wait for this decision.

**Decision record**
- Accountable owner: **UNASSIGNED**
- Selected option: **NOT RECORDED**
- Rationale: **NOT RECORDED**
- Approval reference/date: **NOT RECORDED**

### D019-DEC-04 — Reporting lineage and freshness policy

**Observed implementation**
- Reviewed report persistence stores source requirement identifiers and generatedAt.
- Reviewed evidence does not establish source-record resolution, lineage completeness, freshness thresholds or stale-report publication behavior.

**Decision required**
Approve a report-type-aware policy covering:

1. Authoritative source system and source identity.
2. Whether every sourceRequirementId must resolve.
3. Required source version/snapshot and lineage evidence.
4. Meaning and source of generatedAt, sourceUpdatedAt and any evaluatedAt timestamp.
5. Freshness calculation and timezone/clock assumptions.
6. Maximum allowed staleness by report type or risk class.
7. Behavior for missing, inaccessible, deleted, delayed or changed source records.
8. Whether stale/incomplete reports are rejected, published with warning, or quarantined.
9. Required audit evidence and user-facing disclosure.
10. Reconciliation behavior when a source changes after publication.

**Decision options**
- **Option A — Strict lineage:** every source must resolve and meet the approved freshness threshold before publication.
- **Option B — Qualified publication:** allow incomplete/stale sources only with explicit status, reason, disclosure and audit evidence.
- **Option C — Snapshot-based publication:** validate against a defined immutable source snapshot/version and apply freshness rules to that snapshot.
- **Other:** define a complete policy.

**Test impact**
- PG-D019-10 is blocked. Do not implement source-resolution or freshness pass/fail tests until the owner approves measurable rules.
- After approval, derive positive, negative, boundary and recovery cases from the exact decision.

**Decision record**
- Accountable owner: **UNASSIGNED**
- Selected option: **NOT RECORDED**
- Rationale: **NOT RECORDED**
- Approval reference/date: **NOT RECORDED**

## 4. Approval and change-control record template

For each decision, the accountable owner must complete:

| Field | Required entry |
|---|---|
| Decision ID | D019-DEC-01 through D019-DEC-04 |
| Accountable owner | Named role/person |
| Selected option | Exact option or attached alternative |
| Rationale | Business, security, compliance and operational reasoning |
| Scope | Applicable report types, service paths, tenants and versions |
| Effective date | Approved date/time and timezone |
| Compatibility | Existing records and clients affected |
| Required changes | API, service, schema, migration, UI and documentation impact |
| Acceptance criteria | Measurable positive, negative and boundary outcomes |
| Approval evidence | Link or identifier for recorded approval |
| Review date | Date for reassessment, if policy requires |

A blank field is not an approval. Silence, implementation behavior, test output or this worksheet must not be interpreted as consent.

## 5. Downstream disposition

| Decision | What can proceed now | What remains blocked |
|---|---|---|
| DEC-01 | Direct store verifier tamper test design/implementation proposal | Service/API automatic verification acceptance contract |
| DEC-02 | Characterize current duplicate behavior without asserting correctness | Uniqueness enforcement or normalization change and acceptance assertion |
| DEC-03 | Characterize invalid timestamp persistence and rollback behavior | Stable external error contract and timestamp ownership semantics |
| DEC-04 | No lineage/freshness acceptance implementation | All source-resolution, lineage and freshness pass/fail tests |

## 6. Governance status

- All four decisions remain **OPEN**.
- Accountable owners remain **UNASSIGNED**.
- No option has been approved.
- D-019 remains **PENDING**.
- L3-15 remains **OPEN_DESIGN_GAP**.
- Business UAT remains **HOLD — NOT AUTHORIZED**.
- No application or migration change is authorized by this worksheet.
