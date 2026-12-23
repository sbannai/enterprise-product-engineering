# D-019 — Requirement-Specific Acceptance Oracle Design and Owner Decision Worksheet

**Level 3 criterion:** L3-15 — Requirement-level acceptance criteria and scenario coverage  
**Scope:** 228 controlled requirements, Chapters 463–500 (six requirements per chapter)  
**Decision status:** PENDING — proposed method and owner inputs; not an approval.  
**Execution status:** NOT RUN — no acceptance tests or UAT were executed by this documentation activity.  
**Authority boundary:** Requirements Owner controls authoritative requirement semantics/source binding; Product Owner controls business outcome/rule interpretation; QA Owner controls test design and evidence method; Design Authority controls design disposition. No role appointment or delegation is inferred.

## 1. Purpose and current evidence

The existing pattern oracle catalogue has 228 rows but only six distinct candidate texts, repeated 38 times each across XX01–XX06. Those are reusable technical safeguards, not 228 distinct business acceptance oracles. The crosswalk currently marks requirement-specific business rules and UI journeys as not mapped for all 228 rows. The requirement-source ledger records different source-authority conditions: Chapters 463–470 are within B01 baseline approval scope only; Chapters 471–500 do not have equivalent baseline approval evidenced in the current register. Even where the source hierarchy is approved, the individual business semantics, measurable oracle, HLD/LLD and DATA/API/EVENT dispositions remain unapproved or unbound.

This worksheet creates a controlled per-requirement intake and oracle-design contract without filling missing business semantics by inference. The companion CSV contains exactly 228 rows, retaining existing requirement IDs, chapter, sequence, technical pattern, capability and service, and carrying source-authority locators where already recorded.

## 2. Required oracle record for each REQ

Every requirement must have its own complete record. A shared technical pattern may add reusable controls, but cannot supply the business outcome.

| Area | Required requirement-specific content | Acceptance rule |
|---|---|---|
| Source identity | REQ, BRD, SRS, authoritative source/version, exact section and approved statement | Exact locator and approval evidence; generic register row is not sufficient |
| Business semantics | Actor, beneficiary, business object, trigger, preconditions, postconditions and prohibited side effects | Trace to approved source or explicit owner decision |
| Positive oracle | Concrete approved input and action, expected observable outcome, durable state and response | Measurable and distinguishable from a generic success response |
| Negative oracle | Applicable invalid, unauthorized, wrong-scope, prohibited-state and policy-denial cases | Denial must not disclose protected data or cause prohibited side effects |
| Boundary oracle | Approved min/max, inclusivity, units, precision, dates/timezones, state edges and volume | Never invent thresholds or boundary values |
| Concurrency/idempotency | Stale version, competing update, duplicate command, replay and ordering | Only where applicable; semantics must be approved |
| Failure/recovery | Persistence/dependency failure, timeout, partial or unknown outcome, retry, reconciliation and compensation | Unknown outcomes remain unknown until reconciled; compensation requires authority |
| Authorization | Actor, role, entitlement, resource, tenant/application scope, approval and SoD | Deny by default where required; bind to D-004/D-006 decisions |
| Contract binding | Exact approved DATA/API/EVENT schema/version or explicit owner-approved N/A with rationale | Pattern-level contracts do not count as requirement-level binding |
| UX binding | Role journey, exact screen/state, validation/denial/loading/stale/unavailable/recovery feedback and responsive variants | Bind only after owner-backed requirement-to-screen mapping; do not assume all REQs have a UI |
| Test design | Unique scenario IDs, level, fixtures, setup, action, expected/prohibited result, evidence and cleanup | Existing wave-file presence is not proof of individual case coverage |
| Approval/execution | Named owners/reviewer, decision reference/date/source revision; separate execution SHA/environment/run ID/result | Approval and execution are independent states; NOT RUN is not PASS |

## 3. Applicability decision per requirement

For each dimension, select exactly one disposition:
- **APPLICABLE** — scenario and expected result are defined from approved semantics.
- **NOT APPLICABLE — OWNER APPROVED** — named owner, rationale and decision reference recorded.
- **BLOCKED — SOURCE/DECISION MISSING** — insufficient approved semantics or dependency decision; no test is authored as an acceptance oracle yet.

Dimensions: positive; negative; boundary; concurrency/idempotency; failure/recovery; authorization; data/API/event; UX/accessibility; audit/evidence. A blank field is never interpreted as not applicable.

## 4. Owner decision gates

1. **D-002 / Requirements Owner:** confirm authoritative source/version and exact approved statement/section for each REQ. Where no approved semantics exist, provide a controlled exception or source remediation.
2. **Product Owner:** confirm actor, beneficiary, object, trigger, business rules, expected outcomes, prohibited side effects and approved thresholds.
3. **Architecture/Data/API/Event owners:** bind exact approved HLD/LLD and DATA/API/EVENT contracts, or record justified N/A dispositions.
4. **Authorization/Security owners:** bind role, entitlement, scope, approval, SoD and privacy expectations.
5. **UX owner / Design Authority:** bind each applicable requirement to role journey, screen and state; confirm when no UI applies. Review desktop/tablet/mobile designs and accessibility expectations separately.
6. **QA Owner:** author distinct positive/negative/boundary/failure/recovery scenarios, identify test level and fixtures, and define evidence capture and cleanup.
7. **Independent reviewer and acceptance owner:** review the oracle against the exact source revision and record approval. Execution results are added only after controlled test execution.

## 5. Required scenario quality

An oracle is not complete unless a reviewer can determine, without guessing: (a) which approved requirement it proves; (b) which actor and scope perform the action; (c) what exact input and precondition are used; (d) what observable business outcome must occur; (e) which state/data/audit/event evidence proves it; (f) what must not happen; (g) which boundaries and failure branches apply; and (h) how the test is isolated, repeatable and cleaned up.

A test that merely asserts HTTP 200, a shared-service return value, a database row exists, or an event was emitted is insufficient unless those are explicitly part of the approved requirement outcome and the complete business effect is also verified.

## 6. Status and exit criteria

**D-019 remains PENDING and L3-15 remains OPEN_DESIGN_GAP.** The companion 228-row matrix is an owner-intake and design-control baseline, not a completed oracle set.

D-019 can be proposed for approval only when:
- 228/228 rows have authoritative requirement statements or documented owner-approved exceptions;
- every applicable oracle dimension has an explicit applicability disposition;
- each applicable REQ has distinct positive and relevant negative/boundary/concurrency/failure/recovery scenarios, not merely a copied pattern statement;
- exact UI/role journey and DATA/API/EVENT/security bindings are present where applicable, with owner-approved N/A elsewhere;
- each scenario has expected and prohibited outcomes, fixtures, evidence and cleanup;
- QA, Requirements and Product owners have reviewed and approved their respective records; and
- the decision is tied to the exact reviewed commit and source revisions.

**Not included:** test execution, Business UAT, release approval, production evidence, implementation changes, database changes or infrastructure provisioning. Business UAT remains HOLD — NOT AUTHORIZED until all entry gates are separately evidenced and approved.

## 7. Controlled artifacts

- D-019-REQUIREMENT-SPECIFIC-ACCEPTANCE-ORACLE-OWNER-WORKSHEET.md — this decision method and approval contract.
- D-019-228-REQUIREMENT-ORACLE-INTAKE-MATRIX.csv — one row for every controlled REQ-46301 through REQ-50006; missing fields remain explicitly pending/blocked.
- REQUIREMENT-PATTERN-ACCEPTANCE-ORACLE-CATALOGUE.csv — retained as a pattern-level candidate catalogue only.
- REQUIREMENT-PATTERN-DESIGN-TRACEABILITY-CROSSWALK.csv and REQUIREMENTS-END-TO-END-TRACEABILITY-MATRIX.csv — existing cross-artifact traceability sources; not overwritten or promoted by this worksheet.