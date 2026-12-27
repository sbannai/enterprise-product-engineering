# FUN-020 — 228 requirement registry

**Historical implementation baseline:** 50% — Partial: traceability + pilot (27-Nov-2026 controlled inventory). Retained as historical status; not remeasured.  
**Mainline source reviewed:** eper/packages/requirements/registry.ts at 9fecedf9aef7650a91ae4d8aca34e2b9cd05a8fe.  
**Scope:** the canonical 228 requirement bindings covering Chapters 463–500. FUN-020 is distinct from F-020 (Customer asset scanning and synthetic storage runtime).

## 1. Purpose

Maintain one canonical, machine-readable requirement registry that connects each requirement identifier to its BRD and SRS references, chapter and sequence, capability pattern, service, and data/API/event contract identifiers. The registry supports deterministic capability routing and cross-layer traceability. It is not a substitute for the approved BRD/SRS source documents or evidence that every downstream implementation conforms.

## 2. Source-backed inventory facts

A deterministic extraction of the checked-in TypeScript object literals at the source commit above parsed **228 entries**, spanning **38 consecutive chapters (463–500)**. Each chapter contains six sequences, one for each pattern:

| Pattern | Capability | Service | Count |
|---|---|---|---:|
| XX01 | authoritative-records | AuthoritativeRecordService | 38 |
| XX02 | authorization | AuthorizationService | 38 |
| XX03 | business-validation | BusinessValidationService | 38 |
| XX04 | audit-evidence | AuditEvidenceService | 38 |
| XX05 | exception-handling | ExceptionHandlingService | 38 |
| XX06 | governed-reporting | GovernedReportingService | 38 |
| **Total** | | | **228** |

- First entry: REQ-46301 / BRD-001-REQ-46301 / SRS-FR-2323.
- Last entry: REQ-50006 / BRD-001-REQ-50006 / SRS-FR-2550.
- Each binding declares `dataContract`, `apiContract` and `eventContract`.
- Full 228-row extraction is included in `requirement-catalogue.md`; executable TypeScript remains authoritative.

## 3. Canonical data model

Each RequirementBinding currently contains:
- `id`: stable requirement identifier.
- `brd`, `srs`: source reference strings.
- `chapter`, `sequence`: chapter location and per-chapter ordinal.
- `pattern`: one of XX01–XX06.
- `capability`, `service`: routed capability family and service.
- `dataContract`, `apiContract`, `eventContract`: declared downstream contract identifiers.

The source exports `requirementBindings`, `requirementCount`, `getRequirementBinding(id)` and `getChapterBindings(chapter)`. The array is typed readonly. Unknown IDs cause `getRequirementBinding` to throw an explicit unknown-requirement error.

## 4. Source paths and relationship

- `eper/packages/requirements/registry.ts`: canonical source and exported lookup helpers.
- `eper/packages/capability-router.ts`: routes a supplied binding to `services[requirement.pattern]`; the router assumes a valid binding and service map and does not independently validate registry completeness.
- `eper/packages/capabilities/index.ts`, `services.ts`, `postgres-services.ts`: capability contracts and implementations consuming requirement bindings.
- `eper/tests/capability-services.test.mjs`: test source iterates the imported registry and exercises one representative operation per requirement through the six in-memory services.
- `eper/scripts/dev-verify.mjs`: guarded local PostgreSQL verification orchestration; runs typecheck, build, migrations and full tests with capability live tests enabled.
- `eper/package.json`: `test`, `build`, `typecheck` and `dev:verify` commands.

The test file establishes an available test approach, not a current test pass. No exact-head test command was run for this documentation package.

## 5. Functional requirements

1. Maintain exactly 228 active registry bindings for the controlled scope unless a formally approved change revises that scope.
2. Requirement IDs are unique and immutable; changes require explicit traceability and change history.
3. Every entry has non-empty BRD/SRS references, chapter, sequence, pattern, capability, service and all three contract identifiers.
4. The chapter range is contiguous from 463 through 500, with six sequences per chapter.
5. Each chapter has exactly one entry for each sequence 1–6 and each pattern XX01–XX06.
6. Sequence and pattern mappings remain consistent: 1→XX01, 2→XX02, 3→XX03, 4→XX04, 5→XX05, 6→XX06.
7. Capability and service values match the canonical pattern-to-family mapping.
8. Contract identifiers resolve to governed data/API/event contract definitions; unresolved references are reported as traceability gaps, not silently accepted.
9. BRD/SRS reference strings resolve to source artifacts and approved versions before requirements are marked fully traceable.
10. Lookup by ID returns exactly one binding; unknown IDs fail explicitly.
11. Chapter lookup returns exactly the six canonical bindings for a valid chapter and an empty result for an unknown chapter.
12. Router consumers must reject unknown patterns, absent service implementations and invalid bindings before side effects.
13. Registry changes are reviewed, version-controlled and accompanied by catalogue regeneration and invariant tests.
14. Requirement retirement, replacement or split/merge must preserve historical lineage and must not reuse an ID.
15. Registry coverage and business acceptance are measured independently from service implementation or automated smoke.

## 6. Validation and quality controls

- Count and uniqueness: exactly 228 entries and 228 distinct IDs.
- Chapter coverage: 38 chapters, 463–500, no gaps.
- Per-chapter shape: exactly six entries with sequences 1–6.
- Pattern distribution: 38 entries for each of XX01–XX06.
- Sequence/pattern consistency and capability/service mapping.
- Required field non-emptiness and contract-reference resolution.
- BRD/SRS artifact existence, version and approval checks.
- Diff review: no accidental ID, SRS, contract or pattern remapping.
- Catalogue/source parity: generated 228-row catalogue must match TypeScript source.
- Router negative tests for unknown pattern and missing service.
- Consumer contract tests for capability-specific operations and traceability propagation.

## 7. Acceptance criteria

- Registry invariant test confirms count, uniqueness, chapter continuity, six-per-chapter, sequence/pattern and mapping rules.
- All 228 BRD/SRS references resolve to controlled, approved source artifacts and versions.
- All 684 data/API/event contract references (three per entry) resolve to controlled contract definitions, or are explicitly dispositioned as approved gaps.
- Requirement-to-capability routing is validated for all 228 entries.
- Change control captures author, reviewer, rationale, affected IDs, before/after mappings and effective version.
- Generated catalogue parity is checked in CI.
- Requirements/business owner approves coverage and traceability; technical test success alone does not equal business acceptance.

## 8. Current disposition and limits

The 27-Nov-2026 historical baseline remains **50% — Partial: traceability + pilot**. Current mainline source extraction confirms the shape and completeness of the TypeScript registry itself: 228 entries, 38 chapters, six patterns at 38 each, and no chapter gaps. It does **not** establish that all BRD/SRS source artifacts exist and are approved, that all 684 contract references resolve, or that every business requirement is fully specified, implemented, tested or accepted.

The checked-in router dispatches on `requirement.pattern` and does not itself validate registry completeness. A capability test source iterates all 228 bindings, but exact-head execution is not evidenced here. Requirement-owner review, source-document resolution, contract catalogue reconciliation, invariant/parity CI evidence and business acceptance remain open. No application code, database, migration, deployment, CRM or provider action, or cloud resource was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.
