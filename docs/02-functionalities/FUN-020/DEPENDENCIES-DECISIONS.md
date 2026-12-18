# FUN-020 — Dependencies, decisions and open items

**Historical baseline:** 50% — Partial: traceability + pilot (27-Nov-2026); not remeasured.

## Dependencies

| Dependency | Purpose | Current evidence |
|---|---|---|
| Canonical registry source | Stable machine-readable requirement inventory | registry.ts inspected at 9fecedf9aef7650a91ae4d8aca34e2b9cd05a8fe |
| BRD source library | Resolve business intent, ownership and approval | Reference strings present; source documents not reconciled |
| SRS source library | Resolve functional detail and version | Reference strings present; source documents not reconciled |
| Data contract catalogue | Resolve DATA:* identifiers | IDs extracted; definitions/versions not reconciled |
| API contract catalogue | Resolve API:* identifiers | IDs extracted; definitions/versions not reconciled |
| Event contract catalogue | Resolve EVENT:* identifiers | IDs extracted; definitions/versions not reconciled |
| Capability services/router | Consumers of pattern/service mappings | Mainline source reviewed |
| CI/test harness | Invariant and catalogue parity checks | package scripts and test source inspected; exact-head run pending |
| Requirements/business owners | Validate completeness and acceptance | Approval evidence pending |
| Change-control process | Govern registry evolution | Process details need owner confirmation |

## Decisions captured

1. Preserve the canonical 228 IDs and the six-pattern XX01–XX06 mapping; no renumbering.
2. TypeScript registry remains executable source of truth; Markdown catalogue is generated/review aid.
3. Structural completeness (228 rows/38 chapters/six patterns) is measured separately from BRD/SRS and contract resolution.
4. Each requirement remains linked to its declared data, API and event contract identifiers.
5. Unknown requirement IDs must fail explicitly; chapter lookup of unknown chapter returns no bindings.
6. Registry changes require review, traceability and catalogue regeneration.
7. Requirement presence, router dispatch and test source are not proof of business acceptance.
8. No implementation, database, migration, deployment, CRM/provider write or cloud provisioning is authorized by this package.
9. Business UAT remains HOLD — NOT AUTHORIZED.

## Open decisions / questions

| ID | Question | Safe default | Owner |
|---|---|---|---|
| DEC-01 | Where are the approved BRD/SRS artifacts and version histories? | Keep reference unresolved until source artifact located | Requirements owner |
| DEC-02 | Which contract catalogue owns DATA/API/EVENT definitions? | Do not infer definitions from identifiers | Architecture/contract owners |
| DEC-03 | Are contract references versioned and backward-compatible? | Require explicit version and compatibility review | API/data/event owners |
| DEC-04 | What is the formal change process for requirement split/merge/retirement? | Preserve history; never reuse IDs | Governance owner |
| DEC-05 | Who owns each chapter and requirement acceptance? | No inferred owner or approval | Business owner |
| DEC-06 | Should registry invariant and catalogue parity checks be mandatory CI gates? | Propose mandatory checks; do not claim enabled | Engineering owner |
| DEC-07 | What is the accepted status vocabulary and evidence threshold? | Separate structurally present, traceable, tested, accepted | Product/governance |
| DEC-08 | How are approved exceptions/waivers recorded and expired? | No silent waiver; require owner, rationale and review date | Governance owner |

## Change-control minimum

Any registry change should record the issue/change request, author, reviewer, timestamp, rationale, affected requirement IDs, old/new values, source-document version, downstream consumers, compatibility impact, migration/rollout needs, test evidence and approval. Rejected changes and superseded IDs remain traceable.
