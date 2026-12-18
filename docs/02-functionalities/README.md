# EPER Functionality Documentation

This directory is the repository source of truth for the 46 EPER functionality packages.

## Structure
- `F-001/` through `F-023/`: F-series functionality packages.
- `FUN-001/` through `FUN-023/`: FUN-series functionality packages.

Each package should preserve its specification, workflow sources, architecture diagrams, editable UI/UX sources and exports, scenarios, validation, acceptance criteria, dependencies, and evidence references.

## Governance
- Preserve original identifiers and titles from the controlled functionality inventory.
- Do not infer or silently rename functionality IDs.
- Separate planned, implemented, tested, reviewed, and accepted states.
- Never claim completion without traceable evidence.
- Keep all source and export assets in this repository.
- Do not include secrets, personal data, production credentials, or unapproved production evidence.

F-001 is the initial reference package. F-002 and F-003 have now been added as draft packages. Their historical implementation estimates are retained but not independently remeasured. Mainline verification, complete UI/UX assets, test evidence and business acceptance remain pending for both. F-003's selected workflow publication/execution/outbox foundations have historical CI/test evidence for specific slices only; the full workflow capability remains open. F-004 has now been added as a draft RBAC and actor-assignment package. Its 40% planning baseline is retained unchanged; Issue #459 local evidence, unexecuted migration 030 and uncommitted changes are explicitly not counted as merged/deployed completion. Full role matrix, runtime revocation, UI/UX and acceptance remain open. F-005 has now been added as a draft Payment Integration & Receipt Generation package. Its 35% planning baseline is retained unchanged; candidate payment-store CI is not treated as end-to-end payment acceptance. Sandbox checkout, callback verification, reconciliation, durable confirmation, receipt generation/download and operational evidence remain open. Remaining packages are added after reconciling against the controlled inventory.
