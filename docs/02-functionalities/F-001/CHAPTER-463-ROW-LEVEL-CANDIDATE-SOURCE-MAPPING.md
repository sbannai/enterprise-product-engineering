# F-001 — Chapter 463 Row-Level Candidate Source Mapping

**Prepared:** 20-Dec-2026  
**Change control:** B01-CH463-CC-001  
**Canonical domain source:** `EM-BRD-001_Volume-XIII_Chapter-463_Enterprise-Procurement-and-Source-to-Pay-Strategic-Sourcing-RFQ-RFP-RFI-Supplier-Selection-Purchase-Requisitions-Purchase-Orders-Contracts-Catalogs-Approvals-and-Procurement-Compliance-Traceability-Matrix_v1.0.docx`  
**Source status:** IN DEVELOPMENT  
**Source precedence:** APPROVED — Option A, `B01-CH463-SOURCE-CORRECTION-DECISION-001`, 12-Oct-2026  
**Row-level mapping status:** PROPOSED — NOT APPROVED  
**Baseline:** preserve 228 requirements, 38 chapters and all REQ/SRS/TRC identifiers.

## 1. Purpose and decision boundary

This document links the six retained Chapter 463 requirements to candidate sections in the designated procurement source. It records the existing source mapping proposal and source-extracted chapter-level acceptance criteria in the F-001 traceability artefacts.

The mapping is **not approved requirement traceability**. The source is marked In Development; the proposal explicitly requires row-by-row Design Authority and domain-owner disposition. No candidate section is promoted to an approved requirement rule, and no candidate oracle is approved.

## 2. Six-row candidate map

| Requirement / SRS / TRC | Candidate procurement source locator | Candidate intent only | Decisions still required |
|---|---|---|---|
| REQ-46301 / SRS-FR-2323 / TRC-46301 | §§463.7–463.8; 463.16; 463.18; 463.21–463.23; §463.46 criteria 3–5; §463.47 checks 3, 6–9, 11 | Procurement records, sourcing/award evidence, commercial terms and PO/AP lineage may relate to authoritative record lifecycle. | Confirm semantic fit; select authoritative transaction types/stages; approve objects, fields, lifecycle, lineage and ownership. |
| REQ-46302 / SRS-FR-2324 / TRC-46302 | §§463.3; 463.8; 463.14; 463.16; 463.24–463.25; §463.47 checks 8, 12 | Procurement approval, security, SoD and AI human-review controls may relate to authorization. | Approve actor/role/delegation/SoD matrix, limits, expiry/substitution and AI decision boundaries. |
| REQ-46303 / SRS-FR-2325 / TRC-46303 | §§463.7–463.8; 463.15–463.16; 463.21–463.25; 463.27; §463.47 checks 1, 8–10 | Procurement policy, budget, evaluation, terms and compliance checks may relate to business validation. | Approve mandatory fields, conditional rules, thresholds, tolerances, versioned rule catalogue, transitions and error outcomes. |
| REQ-46304 / SRS-FR-2326 / TRC-46304 | §§463.3; 463.14–463.16; 463.18; 463.22; 463.24; §463.47 checks 5, 6, 12 | Evaluation evidence and award rationale may relate to audit evidence. | Approve event coverage, mandatory audit fields, integrity/protection, access, custody, retention and retrieval behavior. |
| REQ-46305 / SRS-FR-2327 / TRC-46305 | §§463.3; 463.8; 463.14–463.16; 463.22–463.25; 463.27; §463.47 checks 4, 10, 13, 14 | Bid confidentiality/deadlines, compliance exceptions, AI human review and continuity may relate to exception handling. | Approve exception taxonomy, override authority, escalation, retry/backoff, compensation, idempotency and recovery. |
| REQ-46306 / SRS-FR-2328 / TRC-46306 | §§463.12; 463.15–463.16; 463.24–463.25; §463.46 criteria 1, 3, 5; §463.47 checks 1, 5, 10, 11 | Procurement strategy, evaluation, compliance and transaction lineage may supply reporting inputs. | Approve report catalogue, KPI definitions/formulas, ownership, lineage, tenant access, freshness and reconciliation thresholds. |

## 3. Source-level acceptance criteria captured (not row-approved)

The source intake identifies six Chapter 463 criteria in §463.46:
1. Sourcing events support controlled supplier participation and auditable evaluation.
2. Requisitions and purchase orders enforce approval, budget and procurement-policy controls.
3. Supplier selection and awards retain criteria, evidence and rationale.
4. Contracts and catalog purchasing link to approved commercial terms.
5. Procurement transactions flow reliably into receiving, Accounts Payable and financial reporting.
6. AI remains advisory and cannot independently award suppliers or commit enterprise funds.

The source also lists fourteen validation checks in §463.47: category strategy; supplier qualification; sourcing event; bid security; evaluation; award; contract; requisition; PO; compliance; AP handoff; security; AI boundary; and continuity.

These are chapter-level source criteria. The source does not identify the exact requirement row for each criterion and does not supply all executable oracle values. The candidate row associations in Section 2 must not be treated as approved mappings.

## 4. Controlled disposition required per row

The authorized reviewer must record one of:
- **CONFIRM** — existing requirement semantics remain valid and the candidate source mapping is approved;
- **REVISE BY CONTROLLED CHANGE** — semantics or identifier mapping must change, with impact analysis and approved rebaseline path;
- **REJECT PROPOSAL** — provide the authoritative replacement locator or rationale for out-of-scope treatment.

For each row, approval evidence must include exact source version/status and section/page locator, approver identity/role, date/time/timezone, approval reference, measurable positive/negative/boundary oracle, and required policy/configuration values.

After row mapping approval, bind exact approved HLD and LLD locators and explicit pair; DATA/API/EVENT contract identifiers and versions or separately approved N/A; security controls; role journeys/screens; and reviewable acceptance design.

## 5. Traceability updates made

The following F-001 artefacts now carry candidate source locators and explicit non-approval dispositions for the six Chapter 463 rows:
- `REQUIREMENT-PATTERN-DESIGN-TRACEABILITY-CROSSWALK.csv`
- `REQUIREMENT-PATTERN-ACCEPTANCE-ORACLE-CATALOGUE.csv`

Other requirements remain unchanged. All 228 generated source module locators remain classified GENERATED STUB ONLY. No business-domain taxonomy assignments were made.

## 6. Current status and guardrails

- Source precedence: approved.
- Requirement-level Chapter 463 mapping: proposed, not approved.
- Chapter-level acceptance criteria: source-extracted, not row-approved.
- Exact approved HLD/LLD pairs: not evidenced.
- Approved DATA/API/EVENT bindings or N/A: not evidenced.
- Owner-approved requirement-specific acceptance oracles: not evidenced.
- Test execution and Business UAT: not authorized by this mapping exercise.
- No baseline IDs, code, database, migrations, deployment or cloud resources changed.

**Conclusion:** this update improves row-level candidate navigation for all six Chapter 463 requirements, but it does not close L3-02. Business UAT remains HOLD — NOT AUTHORIZED.
