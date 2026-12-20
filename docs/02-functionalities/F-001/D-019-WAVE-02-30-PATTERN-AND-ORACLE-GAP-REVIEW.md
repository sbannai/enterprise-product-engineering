# D-019 — Wave 02–30 Pattern and Oracle Gap Review

**Review date:** 20-Dec-2026  
**Scope:** Acceptance-wave sources 02–30 (Chapters 464–492), 174 REQ-labelled test declarations.  
**Disposition:** SOURCE PATTERN REVIEW RECORDED — REQUIREMENT-LEVEL VALIDATION STILL OPEN.  
**Execution:** NOT RUN. This is a static source review only.

## 1. Review method and boundaries

Wave files 02–10 were inspected as source samples, including the complete Wave 02 body and representative later files. Waves 11–30 were retrieved and inspected for test labels, structure and assertion signatures. The review looked for whether the six recurring capability-pattern tests actually exercise their stated control setup and whether their assertions demonstrate the named outcome.

This review does not establish that a generic assertion is inappropriate for a particular REQ without first confirming that REQ's authoritative business semantics. It records source-level test-design limitations that are visible regardless of the eventual business mapping. No test execution or application-code change was performed.

## 2. Pattern observations

Across Waves 11–30, each file declares six tests, one for each pattern XX01–XX06. The test bodies retain the same broad scenario structure and vary primarily by requirement/SRS identifier, chapter-specific tenant and actor labels, and test data identifiers. This creates 120 declarations but does not by itself establish 120 independently derived business oracles.

| Pattern | Recurring source behavior | Source-level limitation |
|---|---|---|
| XX01 — authoritative record | Create, update with expected version, assert version increment/state, then assert stale-version conflict. | Useful optimistic-concurrency check. It does not establish each requirement's approved fields, lifecycle transitions, invariants, actor permissions or business-specific outcomes. |
| XX02 — authorization | Pass ALLOW and DENY policy objects in the execute payload; assert DENY; then assert default DENY for another action. | The service implementation uses its policy store and exposes `addPolicy`; it does not consume `payload.policies`. Without registering the policies, the first DENY can be default deny and does not prove deny precedence. The inspected Waves 11–30 do not call `addPolicy`. |
| XX03 — business validation | Add a generic positive-amount rule; assert amount 100 valid and amount 0 invalid. | Demonstrates a test-defined rule, not the actual requirement's approved mandatory conditions, boundary values, error codes, or rule authority. |
| XX04 — audit evidence | Append evidence and assert a 64-character lowercase hexadecimal hash; some wave samples also query tenant-scoped evidence. | Hash shape is not integrity verification. The inspected Waves 11–30 contain no tamper/mutation verification assertion. Tenant-isolation claims require a seeded competing tenant record, not merely an empty result for an unseeded tenant. |
| XX05 — exception handling | Create exception with an idempotency key; transition to RETRYING, then RESOLVED; reject transition back to RETRYING. | Tests one transition path and a terminal-state rejection. The idempotency key is supplied but no replay/duplicate/conflicting-payload assertion is present in the inspected Waves 11–30. No actor authorization or recovery/compensation oracle is established. |
| XX06 — governed reporting | Publish a row with sourceRequirementIds and generatedAt; query own tenant; query another tenant and expect no rows. | The presence of lineage/timestamp fields does not test lineage correctness, freshness or stale-data behavior. Tenant isolation is weak where no other-tenant row is seeded before the cross-tenant query. |

## 3. Specific cross-wave findings

1. **Authorization setup is systematically ineffective in Waves 11–30.** The test supplies policy definitions as payload data, while the service API requires policies to be registered separately. The intended ALLOW-versus-DENY precedence assertion therefore does not demonstrate that a matching explicit DENY overrides a matching ALLOW.
2. **Audit tamper detection is absent in Waves 11–30.** The test asserts hash formatting, not recomputation/verification after evidence mutation. This finding concerns the inspected source only; exact requirement applicability remains subject to approved semantics.
3. **Exception idempotency is not exercised in Waves 11–30.** The test includes an idempotency key in the create request but does not replay the same key or submit a conflicting request under that key.
4. **Reporting freshness and lineage are not demonstrated by field presence.** A sourceRequirementIds array and generatedAt timestamp are supplied, but the tests do not assert source lineage resolution, freshness thresholds, stale-result rejection/marking or reconciliation.
5. **Tenant isolation needs positive competing data.** A query by a different tenant that returns zero rows after only the first tenant has published data is weaker than seeding both tenants and proving both directions of isolation. The precise affected wave cases must be confirmed against the full per-wave body before any row-level defect count is assigned.
6. **The six pattern templates are reused across distinct REQ IDs.** Until each test is mapped to its authoritative BRD/SRS statement and an owner-approved oracle, the matrix should classify these as technical pattern checks, not requirement acceptance evidence.

## 4. Disposition and actions

- Retain the existing 228-row requirement-to-test-source linkage as an inventory only.
- Keep all affected test execution statuses **NOT RUN**; do not convert source presence into pass evidence.
- For XX02, register explicit ALLOW and DENY policies through the supported service API and assert the explicit decision/reason.
- For XX04, add tamper verification and seed cross-tenant evidence where those behaviors are required.
- For XX05, add same-key replay and conflicting-replay cases where idempotency is required by the source contract.
- For XX06, seed both tenants and assert reciprocal isolation; add lineage/freshness assertions only from approved reporting semantics.
- For every REQ, derive positive, negative, boundary, concurrency, authorization, failure/recovery and cleanup oracles from the authoritative requirement and approved contracts. Do not copy the generic six-pattern scenario as the requirement-specific oracle.
- Do not modify test source until the relevant source semantics and change authority are established.

## 5. Status

D-019 remains **PENDING** and L3-15 remains **OPEN_DESIGN_GAP**. This review does not approve requirements, test cases, contracts, UI journeys or UAT. No test was executed and no test/application source was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.
