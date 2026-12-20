# D-019 — Owner Decision Questionnaire

**Purpose:** Obtain explicit, reviewable owner decisions for the four open PostgreSQL acceptance-contract questions in F-001.  
**Status:** ISSUED FOR OWNER RESPONSE — NO DECISIONS RECORDED  
**Related register:** `D-019-POSTGRES-OWNER-DECISION-REGISTER.md`  
**Dependent cases:** PG-D019-03, PG-D019-08, PG-D019-09 and PG-D019-10

> **Instructions:** The accountable owner for each domain should complete the relevant section. Select one option, or select “Other” and define the alternative precisely. Complete the required detail prompts; an option selection without its operational semantics is insufficient. Do not infer approval from silence or from current implementation behavior. Where ownership is shared, identify the accountable decision owner and the consulted roles.

## Response cover sheet

| Field | Owner response |
|---|---|
| Functionality / scope | F-001 / D-019 |
| Decision ID(s) answered | |
| Accountable owner name | |
| Role / authority basis | |
| Business area / service | |
| Date completed (with timezone) | |
| Supporting policy, standard or requirement references | |
| Consultation / concurrence references (if required) | |

---

## D019-DEC-01 — Audit integrity verification boundary

**Decision question:** At which boundary must audit-record integrity be verified, and what must happen when verification fails?

**Current technical context:** The PostgreSQL audit store exposes a verifier. The reviewed service facade's get/list paths do not automatically invoke it. Existing live coverage checks valid hash round-trip and append-only behavior; it does not establish the required service/API read contract.

### 1A. Select the required verification boundary

- [ ] **Option A — Explicit verification only:** callers that require integrity assurance invoke the store verifier; ordinary get/list calls do not automatically verify.
- [ ] **Option B — Service-boundary verification:** service get/list operations verify every returned entry and apply the approved failure behavior.
- [ ] **Option C — API-boundary verification:** verification occurs at a defined API boundary; the internal-service contract is separately specified.
- [ ] **Other** — attach or write the exact alternative: __________________________________

### 1B. Define the required behavior

1. Which read paths must verify? Select all that apply and clarify scope.
   - [ ] Single-record get
   - [ ] List / paginated list
   - [ ] Export / download
   - [ ] Reporting / aggregation
   - [ ] Administrative access
   - [ ] Other: ______________________________
2. When a record fails verification, what is required?
   - [ ] Reject the entire operation
   - [ ] Exclude/quarantine the invalid record and return a partial result
   - [ ] Return the record with an explicit integrity warning
   - [ ] Flag and alert, while allowing the read
   - [ ] Other: ______________________________
3. Required stable error/event identifier and client-visible message (if any):  
   ______________________________________________________________________
4. Required alerting, audit event, escalation and evidence retention:  
   ______________________________________________________________________
5. Are there performance or timing constraints? State measurable limits or “none”:  
   ______________________________________________________________________
6. How should legacy records, missing hashes or historical format versions be handled?  
   ______________________________________________________________________
7. Are there exceptions by caller, role, tenant, report type or access path?  
   ______________________________________________________________________

**Acceptance criteria / examples (positive, negative and boundary cases):**  
______________________________________________________________________  
______________________________________________________________________

---

## D019-DEC-02 — Uniqueness of report source requirement IDs

**Decision question:** May a single published report contain the same source requirement identifier more than once?

**Current technical context:** The reviewed store validates a non-empty array of non-empty strings. The reviewed schema does not enforce uniqueness of array elements.

### 2A. Select the required duplicate behavior

- [ ] **Option A — Reject duplicates:** publication fails with an approved stable contract error.
- [ ] **Option B — Normalize duplicates:** remove duplicates deterministically before persistence.
- [ ] **Option C — Preserve duplicates:** duplicates are valid and retained because repeated references have defined meaning.
- [ ] **Other** — attach or write the exact alternative: __________________________________

### 2B. Define canonicalization and compatibility

1. Is source order significant?
   - [ ] Yes
   - [ ] No
   - [ ] Depends on report type; specify: ______________________________
2. Are identifiers compared case-sensitively?
   - [ ] Yes
   - [ ] No
   - [ ] Other: ______________________________
3. Are leading/trailing whitespace differences significant?
   - [ ] Yes
   - [ ] No; trim before comparison
   - [ ] Other: ______________________________
4. Should duplicate detection occur before or after canonicalization?
   - [ ] Before
   - [ ] After
   - [ ] No canonicalization
   - [ ] Other: ______________________________
5. If normalization is selected, define which occurrence/order is retained and what evidence is returned:  
   ______________________________________________________________________
6. If rejection is selected, provide the stable error code and expected response:  
   ______________________________________________________________________
7. Do the rules apply to historical publications, or are existing records grandfathered?  
   ______________________________________________________________________
8. Are rules different across report types, tenants or API versions?  
   ______________________________________________________________________

**Acceptance criteria / examples:** Provide at least one duplicate example and the expected result.  
______________________________________________________________________  
______________________________________________________________________

---

## D019-DEC-03 — generatedAt validation and API error contract

**Decision question:** Who controls generatedAt, what values are valid, and how must invalid values be reported without partial publication side effects?

**Current technical context:** The database column is NOT NULL and uses timestamptz. The reviewed application store path does not explicitly validate timestamp syntax before persistence. Database errors may need normalization at an upper boundary.

### 3A. Select the timestamp contract

- [ ] **Option A — Strict API/service validation:** validate supplied values before database access and reject invalid or missing values with an approved stable error.
- [ ] **Option B — Trusted server assignment:** clients do not supply generatedAt; a trusted service assigns it using a defined clock.
- [ ] **Option C — Database validation with mapped errors:** persistence remains the validation boundary, but externally visible errors are explicitly normalized.
- [ ] **Other** — attach or write the exact alternative: __________________________________

### 3B. Define the timestamp rules

1. Who is authoritative for generatedAt?
   - [ ] Client
   - [ ] EPER service
   - [ ] Trusted reporting service
   - [ ] Other: ______________________________
2. Accepted input representation / precision (e.g., RFC 3339 profile):  
   ______________________________________________________________________
3. Is an explicit timezone/UTC offset mandatory?
   - [ ] Yes
   - [ ] No
   - [ ] Other: ______________________________
4. Are future timestamps allowed? If yes, state the maximum tolerance and clock basis:  
   ______________________________________________________________________
5. Are missing, null, malformed and out-of-range values treated identically?  
   ______________________________________________________________________
6. Must validation happen before any database write?
   - [ ] Yes
   - [ ] No; specify the permitted boundary: __________________________
7. Stable error code, HTTP status mapping (if applicable), and safe client message:  
   ______________________________________________________________________
8. On invalid publication, confirm the required side-effect guarantee:
   - [ ] No report, audit or outbox side effects may remain
   - [ ] Other explicitly defined behavior: ___________________________
9. Define clock source, synchronization assumptions and any tolerated clock skew:  
   ______________________________________________________________________

**Acceptance criteria / boundary examples:** Include missing, malformed, timezone, future-time and transaction rollback cases.  
______________________________________________________________________  
______________________________________________________________________

---

## D019-DEC-04 — Reporting lineage and freshness policy

**Decision question:** What source lineage and freshness conditions must be satisfied before a report may be published, and how should incomplete or stale sources be represented?

**Current technical context:** The reviewed persistence stores source requirement identifiers and generatedAt. The reviewed evidence does not establish source-record resolution, lineage completeness, freshness thresholds or stale-publication behavior.

### 4A. Select the policy model

- [ ] **Option A — Strict lineage:** every source must resolve and meet the approved freshness threshold before publication.
- [ ] **Option B — Qualified publication:** incomplete or stale sources may be included only with explicit status, reason, disclosure and audit evidence.
- [ ] **Option C — Snapshot-based publication:** validate against a defined immutable source snapshot/version and apply freshness rules to that snapshot.
- [ ] **Other** — attach or write the exact alternative: __________________________________

### 4B. Define measurable policy requirements

1. Authoritative source system(s) and source identity key(s):  
   ______________________________________________________________________
2. Must every sourceRequirementId resolve to an authoritative source record?
   - [ ] Yes
   - [ ] No
   - [ ] Depends on report type; specify: ______________________________
3. Required lineage evidence (source version, snapshot ID, hash, retrieval reference, etc.):  
   ______________________________________________________________________
4. Define the meaning and authority of each timestamp:
   - generatedAt: ______________________________________________________
   - sourceUpdatedAt: __________________________________________________
   - evaluatedAt / snapshot time (if applicable): ______________________
5. Define freshness calculation, timezone and clock assumptions:  
   ______________________________________________________________________
6. Maximum allowed staleness by report type / risk class (include units):  
   ______________________________________________________________________
7. Required behavior for each condition:

| Source condition | Reject / qualify / quarantine / other — specify |
|---|---|
| Missing source | |
| Inaccessible source | |
| Deleted source | |
| Delayed source | |
| Changed source after evaluation | |
| Stale source | |
| Source version cannot be established | |

8. If qualified publication is allowed, what status, reason, user disclosure and audit evidence are mandatory?  
   ______________________________________________________________________
9. If a source changes after publication, is reconciliation, re-publication, invalidation or notification required? Define the trigger and timing:  
   ______________________________________________________________________
10. Are thresholds or behaviors different by report type, tenant, risk class or consumer?  
    ______________________________________________________________________

**Acceptance criteria:** State measurable pass/fail thresholds and at least one boundary case for each applicable report class.  
______________________________________________________________________  
______________________________________________________________________

---

## Final owner attestation — complete for each decision answered

| Field | Owner response |
|---|---|
| Decision ID | |
| Accountable owner name and role | |
| Selected option / attached alternative | |
| Rationale and policy basis | |
| Applicable scope (report types, services, tenants, versions) | |
| Effective date and timezone | |
| Compatibility / treatment of existing records and clients | |
| Required implementation changes | |
| Measurable acceptance criteria | |
| Approval reference / record link | |
| Review date / reassessment trigger | |
| Owner confirmation | |

**Owner confirmation statement:**  
“I confirm that the response for the decision ID above represents the approved contract/policy within the scope stated. I have authority to make this decision or have attached the required approval evidence.”

Name: ______________________________  
Role: _______________________________  
Signature / approval reference: ______________________________  
Date and timezone: ______________________________

---

## Consolidated disposition after owner response

To be completed by the documentation/test governance process after receiving and validating the owner response. Do not mark a decision approved merely because this questionnaire has been circulated or returned.

| Decision ID | Owner response received | Authority verified | Decision recorded in register | Test design updated | Status |
|---|---|---|---|---|---|
| D019-DEC-01 | | | | | OPEN until verified |
| D019-DEC-02 | | | | | OPEN until verified |
| D019-DEC-03 | | | | | OPEN until verified |
| D019-DEC-04 | | | | | OPEN until verified |

## Governance constraints

- This questionnaire requests decisions; it does not make or approve them.
- No owner, option, rationale, effective date or approval reference is preselected.
- No application code, API contract, schema or migration change is authorized by completing this questionnaire alone.
- Dependent tests remain characterization-only or blocked until the relevant decision is authoritative and translated into measurable acceptance criteria.
- D-019 remains **PENDING**; L3-15 remains **OPEN_DESIGN_GAP**; tests remain **NOT RUN** unless separately evidenced; Business UAT remains **HOLD — NOT AUTHORIZED**.
