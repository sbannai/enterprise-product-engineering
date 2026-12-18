# FUN-020 — Registry validation and acceptance catalogue

**Status:** Proposed checks; NOT RUN in this task. Historical baseline 50% — Partial: traceability + pilot (27-Nov-2026), not remeasured.

| ID | Validation | Expected result | Evidence | Status |
|---|---|---|---|---|
| REG-001 | Count canonical bindings | Exactly 228 | Test output with commit SHA | Not run |
| REG-002 | Unique requirement IDs | 228 unique IDs | Duplicate-ID assertion | Not run |
| REG-003 | Chapter coverage | 38 consecutive chapters 463–500 | Chapter coverage assertion | Source extraction confirms; test not run |
| REG-004 | Per-chapter count | Six entries per chapter | Grouped count report | Source extraction confirms; test not run |
| REG-005 | Sequence coverage | Sequences 1–6 exactly once per chapter | Grouped sequence assertion | Source extraction confirms; test not run |
| REG-006 | Pattern coverage | XX01–XX06 exactly once per chapter | Grouped pattern assertion | Source extraction confirms; test not run |
| REG-007 | Sequence/pattern alignment | 1→XX01 ... 6→XX06 | Mapping assertion | Not run |
| REG-008 | Capability/service mapping | Each pattern maps to expected canonical family/service | Mapping assertion | Not run |
| REG-009 | Required fields | All IDs, refs, metadata and contract IDs non-empty | Schema assertion | Not run |
| REG-010 | ID lookup | Known ID returns exactly one binding | Unit test | Not run |
| REG-011 | Unknown ID lookup | Explicit unknown-requirement error | Negative unit test | Not run |
| REG-012 | Chapter lookup | Valid chapter returns six; unknown returns empty | Unit test | Not run |
| REG-013 | Catalogue parity | 228-row Markdown catalogue exactly matches source | Generated diff/checksum | Not run |
| TRACE-001 | BRD references | Every BRD reference resolves to an approved controlled artifact | Traceability report | Pending |
| TRACE-002 | SRS references | Every SRS reference resolves to an approved controlled artifact/version | Traceability report | Pending |
| TRACE-003 | Data contract refs | 228 references resolve to contract definitions/versions | Contract catalogue reconciliation | Pending |
| TRACE-004 | API contract refs | 228 references resolve to contract definitions/versions | Contract catalogue reconciliation | Pending |
| TRACE-005 | Event contract refs | 228 references resolve to contract definitions/versions | Contract catalogue reconciliation | Pending |
| ROUTE-001 | All registry entries route | Each requirement maps to one matching service | Router contract test | Not run |
| ROUTE-002 | Missing service/pattern | Reject before side effects | Negative test | Not run |
| CHANGE-001 | Change review | Before/after, rationale, affected IDs and approvals captured | Change record | Pending |
| CHANGE-002 | ID lifecycle | No identifier reuse after retirement/split/merge | Change-control audit | Pending |
| CI-001 | Catalogue regeneration | Generated catalogue has no unexplained diff | CI artifact | Pending |
| BIZ-001 | Requirement coverage review | Business owner confirms intent and acceptance criteria | Signed review record | Pending |
| BIZ-002 | Traceability acceptance | Requirements owner accepts source and contract linkage | Approval record | Pending |

## Evidence capture

For executed checks record exact commit SHA, command, environment, timestamp, result, test ID and sanitized output. Distinguish source-derived checks from executed tests and artifact/owner reconciliation. No green status from mere source presence.
