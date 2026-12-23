# D-019 — Authorization and Exception Idempotency Owner-Confirmation Questionnaire

**Purpose:** Obtain requirement-specific owner confirmation for the authorization and exception-idempotency semantics behind remediation records D019-R01 and D019-R03.  
**Status:** ISSUED FOR OWNER RESPONSE — NO OWNER CONFIRMATIONS RECORDED  
**Related artifacts:** `D-019-TEST-REMEDIATION-REGISTER.csv`, `D-019-ORDERED-CLOSURE-PLAN.md`, `D-019-POSTGRES-TEST-CASE-TO-SUITE-MAPPING.md`

> This questionnaire is separate from D019-DEC-01 through D019-DEC-04. It does not create additional formal decision IDs. Its purpose is to confirm whether the source-pattern remediation applies to each requirement and, where it does, to obtain the business/security contract needed to define acceptance tests. No option is preselected.

## 1. Response and authority details

| Field | Owner response |
|---|---|
| Requirement ID(s) being answered | |
| Accountable owner name | |
| Role / authority basis | |
| Business capability / process | |
| Consulted security / product / operations roles | |
| Policy, BRD, SRS or control references | |
| Response date and timezone | |
| Approval / decision record reference | |

For each requirement ID, submit a separate response where applicability or semantics differ. Do not apply one answer across all 37 requirements merely because they share a source-test pattern.

---

## 2. Authorization semantics — D019-R01 / XX02

**Affected source-pattern inventory:** REQ-46402 through REQ-50002 (37 references). This inventory does not establish that the same authorization rule applies to every requirement.

### 2.1 Applicability

For each requirement ID listed in the response cover sheet, select one:

- [ ] Authorization policy evaluation is applicable.
- [ ] Authorization policy evaluation is not applicable (provide rationale and authoritative basis below).
- [ ] Applicability cannot yet be determined.

Requirement-specific rationale / source locator:  
______________________________________________________________________  
______________________________________________________________________

### 2.2 Authorization contract

1. What resource or action is being authorized?  
   ______________________________________________________________________
2. Which principal types are in scope (user, service, workload, administrator or other)?  
   ______________________________________________________________________
3. Which attributes determine a policy match (tenant, role, subject, action, resource, context or other)?  
   ______________________________________________________________________
4. What is the required default when no policy matches?
   - [ ] Deny by default
   - [ ] Allow by default
   - [ ] Explicit policy required; specify behavior when absent: ______________
   - [ ] Other: ________________________________________________________
5. When matching ALLOW and DENY policies both exist, what is the required precedence?
   - [ ] Explicit DENY overrides matching ALLOW
   - [ ] Explicit ALLOW overrides matching DENY
   - [ ] Priority / specificity ordering; define exact deterministic rule: ______
   - [ ] Conflict is an error / indeterminate result
   - [ ] Other: ________________________________________________________
6. Are policies tenant-scoped? Define tenant identity and isolation requirements.  
   ______________________________________________________________________
7. Can a policy in one tenant ever authorize a principal or resource in another tenant?
   - [ ] No
   - [ ] Yes, under these explicitly governed conditions: ___________________
8. Define policy lifecycle behavior: activation, expiry, revocation, precedence on duplicates and cache invalidation.  
   ______________________________________________________________________
9. What must be returned or recorded for an authorization denial (stable reason/code, audit event, correlation ID, disclosure)?  
   ______________________________________________________________________
10. Are emergency, break-glass, delegated or administrative exceptions allowed? If yes, specify approval, expiry and audit controls.  
    ______________________________________________________________________

### 2.3 Required acceptance examples

Provide expected outcomes for each applicable scenario:

| Scenario | Owner-approved expected result / reason |
|---|---|
| Matching ALLOW only | |
| Matching DENY only | |
| Matching ALLOW and DENY | |
| No matching policy | |
| Same policy identifiers / attributes across two tenants | |
| Principal attempts cross-tenant access | |
| Expired or revoked policy | |

**Acceptance criteria and authoritative references:**  
______________________________________________________________________  
______________________________________________________________________

---

## 3. Exception idempotency semantics — D019-R03 / XX05

**Affected source-pattern inventory:** REQ-46405 through REQ-50005 (37 references). This inventory does not establish that idempotency is required for every underlying exception workflow.

### 3.1 Applicability

For each requirement ID listed in the response cover sheet, select one:

- [ ] Idempotency is required for this operation.
- [ ] Idempotency is not required (provide rationale and authoritative basis).
- [ ] Idempotency applies only to specified operation(s) or lifecycle stage(s); define scope.
- [ ] Applicability cannot yet be determined.

Requirement-specific rationale / source locator:  
______________________________________________________________________  
______________________________________________________________________

### 3.2 Idempotency contract

1. Which operations must be idempotent (create, submit, approve, reject, retry, callback, publish or other)?  
   ______________________________________________________________________
2. Who creates the idempotency key (client, API gateway, service or other)?  
   ______________________________________________________________________
3. Define key scope:
   - [ ] Per tenant
   - [ ] Per principal
   - [ ] Per operation type
   - [ ] Per resource / business transaction
   - [ ] Other combination (specify): ___________________________________
4. What is the required key format, length, entropy and validation behavior?  
   ______________________________________________________________________
5. How long must a key remain effective? Define expiry and reuse behavior.  
   ______________________________________________________________________
6. What constitutes the same request? Identify the fields included in the request fingerprint and any canonicalization rules.  
   ______________________________________________________________________
7. If the same tenant/key is replayed with the same request, what must happen?
   - [ ] Return the original result without creating another exception
   - [ ] Return a defined replay response with original resource reference
   - [ ] Other: ________________________________________________________
8. If the same tenant/key is replayed with a different request payload, what must happen?
   - [ ] Reject with a stable conflict error
   - [ ] Return the original result and ignore changed payload
   - [ ] Treat as a new operation (explain safe key semantics): ______________
   - [ ] Other: ________________________________________________________
9. If the same key string is used in two different tenants, should the operations be independent?
   - [ ] Yes, tenant-scoped independent operations
   - [ ] No, globally unique key namespace
   - [ ] Other: ________________________________________________________
10. Define concurrency behavior when identical requests arrive simultaneously.  
    ______________________________________________________________________
11. Define transaction and side-effect guarantees for replay and conflict (exception, audit, outbox, notification and downstream actions).  
    ______________________________________________________________________
12. What response status/body and stable error identifier must clients receive for replay and conflict?  
    ______________________________________________________________________
13. How are timeout, uncertain commit, retry after process restart and key expiry handled?  
    ______________________________________________________________________
14. Are there operation-specific exceptions or cases where replay must intentionally create a new event?  
    ______________________________________________________________________

### 3.3 Required acceptance examples

| Scenario | Owner-approved expected result / side effects |
|---|---|
| Same tenant, same key, same payload, sequential replay | |
| Same tenant, same key, same payload, concurrent replay | |
| Same tenant, same key, changed payload | |
| Different tenants, same key string | |
| Retry after timeout / uncertain commit | |
| Retry after key expiry | |
| Replay when downstream audit/outbox action previously failed | |

**Acceptance criteria and authoritative references:**  
______________________________________________________________________  
______________________________________________________________________

---

## 4. Requirement-by-requirement disposition

Complete one row per affected requirement. Do not use a blanket answer where requirements differ.

| Requirement ID | Pattern (XX02 / XX05) | Applicable? (Y/N/Unresolved) | Approved semantic reference | Owner approval reference | Acceptance oracle reference |
|---|---|---|---|---|---|
| | | | | | |

For the full source-pattern inventories, use the affected requirement IDs in D019-R01 and D019-R03 in the remediation register (37 IDs per pattern).

## 5. Owner attestation

“I confirm that the responses supplied for the listed requirement IDs reflect the approved business/security contract within the stated scope. Any N/A disposition is supported by an authoritative requirement or policy reference. I have authority to make these confirmations or have attached the required approval evidence.”

| Field | Owner response |
|---|---|
| Owner name and role | |
| Requirement IDs covered | |
| Scope / limitations | |
| Rationale and policy basis | |
| Effective date and timezone | |
| Compatibility / existing behavior considerations | |
| Measurable acceptance criteria | |
| Approval evidence reference | |
| Review date / reassessment trigger | |
| Signature / recorded approval | |

## 6. Governance processing — do not pre-complete

The documentation/test governance process should complete this section only after receiving and validating owner responses.

| Pattern | Response received | Authority verified | Requirement applicability mapped | Acceptance oracle updated | Status |
|---|---|---|---|---|---|
| D019-R01 / XX02 authorization | | | | | OPEN until verified |
| D019-R03 / XX05 exception idempotency | | | | | OPEN until verified |

## 7. Constraints

- This is a confirmation questionnaire, not a formal approval or policy decision.
- It does not create D019-DEC-05 or D019-DEC-06 and does not change the four formal D-019 decisions.
- Do not assume authorization or idempotency semantics from current implementation behavior.
- Do not impose idempotency where an accountable owner approves a requirement-specific N/A disposition.
- Do not infer default-deny, DENY precedence, cross-tenant isolation, key lifetime, conflict response or transaction semantics without owner-confirmed evidence.
- No application/test code change, migration, database write or test execution is authorized by this questionnaire.
- D-019 remains **PENDING**; L3-15 remains **OPEN_DESIGN_GAP**; tests remain **NOT RUN** absent separate execution evidence; Business UAT remains **HOLD — NOT AUTHORIZED**.
