# D-019 — Wave 31–37 Source Review

**Review date:** 20-Dec-2026  
**Scope:** Waves 31–37, Chapters 493–499; 42 REQ-labelled test declarations.  
**Execution:** NOT RUN. Static source inspection only.  
**Disposition:** SOURCE PATTERN GAPS CONFIRMED IN INSPECTED FILES.

## 1. Inventory

Each of the seven files contains six REQ-labelled test declarations:
- Wave 31: REQ-49301–REQ-49306
- Wave 32: REQ-49401–REQ-49406
- Wave 33: REQ-49501–REQ-49506
- Wave 34: REQ-49601–REQ-49606
- Wave 35: REQ-49701–REQ-49706
- Wave 36: REQ-49801–REQ-49806
- Wave 37: REQ-49901–REQ-49906

Total inspected: 42 declarations. The source labels also carry SRS-FR-2503 through SRS-FR-2544.

## 2. Repeated pattern checks and limitations

The seven inspected wave files retain the same six technical-pattern test structure:

| Pattern | Source evidence observed | Limitation |
|---|---|---|
| XX01 | Create/update, version increment and stale-version conflict assertion. | Does not establish each requirement's approved business lifecycle, field constraints, role rules or transition semantics. |
| XX02 | ALLOW and DENY policy objects supplied in execute payload; DENY asserted; default DENY asserted. | No `addPolicy` call appears in any of Waves 31–37. The AuthorizationService implementation consumes its policy store, not `payload.policies`; the explicit deny-precedence outcome is therefore not demonstrated. |
| XX03 | Test-defined positive-amount validation rule with valid and invalid examples. | Does not establish requirement-specific approved business conditions, boundary values or error semantics. |
| XX04 | Evidence append and 64-character hexadecimal integrity-hash format assertion. | No tamper/mutation verification appears in Waves 31–37. Hash shape alone is not an integrity oracle. |
| XX05 | Exception creation, RETRYING → RESOLVED, then invalid transition rejection. | Idempotency key is present in setup, but no same-key replay or conflicting replay assertion appears. |
| XX06 | Report row published with sourceRequirementIds and generatedAt; own-tenant query and other-tenant empty query. | No freshness/lineage verification is asserted. Cross-tenant query is not a strong isolation oracle without a second-tenant row seeded in the same test. |

## 3. Assessment

These 42 declarations extend the existing six-pattern technical template to another seven chapters. They do not establish 42 independently derived business acceptance oracles. The same caution applies to the wider 228-case inventory: a requirement ID in a test title is a locator, not proof that the body tests that requirement's approved business meaning.

The XX02 issue is particularly material: the test's intended explicit DENY policy is not installed through the service API, so a default-deny response can satisfy the assertion. The XX04 and XX05 cases similarly populate fields suggestive of stronger controls without asserting tamper or idempotency behavior.

## 4. Required action

1. Correct XX02 setup by registering explicit ALLOW and DENY policies through `AuthorizationService.addPolicy`, then assert the explicit deny outcome and reason.
2. Add tamper verification for XX04 where required by the authoritative requirement and audit contract.
3. Add same-key replay and conflicting-payload replay assertions for XX05 where required by the approved idempotency contract.
4. Seed records for two tenants and assert reciprocal isolation for XX06 where tenant isolation is required.
5. Derive each REQ's actual oracle from its authoritative BRD/SRS statement and approved contracts. Do not infer business semantics from the repeated pattern template.
6. Keep execution status NOT RUN until tests are run in the authorized environment and the run evidence is retained.

## 5. Governance

D-019 remains **PENDING**; L3-15 remains **OPEN_DESIGN_GAP**. No test or application code was changed and no tests were executed. No requirement approval, test approval or UAT authorization is implied. Business UAT remains **HOLD — NOT AUTHORIZED**.
