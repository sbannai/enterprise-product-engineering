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

F-001 is the initial reference package. F-002 and F-003 have been added as draft packages. Their historical implementation estimates are retained but not independently remeasured. Mainline verification, complete UI/UX assets, test evidence and business acceptance remain pending for both. F-003's selected workflow publication/execution/outbox foundations have historical CI/test evidence for specific slices only; the full workflow capability remains open. F-004 has been added as a draft RBAC and actor-assignment package. Its 40% planning baseline is retained unchanged; Issue #459 local evidence, unexecuted migration 030 and uncommitted changes are explicitly not counted as merged/deployed completion. Full role matrix, runtime revocation, UI/UX and acceptance remain open. F-005 has been added as a draft Payment Integration & Receipt Generation package. Its 35% planning baseline is retained unchanged; candidate payment-store CI is not treated as end-to-end payment acceptance. Sandbox checkout, callback verification, reconciliation, durable confirmation, receipt generation/download and operational evidence remain open.

F-006 through F-009 are draft packages from the supplied source: receipt uniqueness/idempotency/immutable snapshots (30% historical baseline), localized pricing and market price resolution (25%), provider configuration/adapters (25%), and audit/evidence retrieval (35%). F-007 includes the local-taxation enhancement: global-ready jurisdiction/tax architecture, India-first validation and progressive market activation only after local professional review and approval. These historical baselines are retained unchanged; proposed tests are not represented as executed.

F-010 through F-014 have now been added as draft packages from the supplied source:
- F-010 — Help Center and Growth Hub in Customer Login (0% historical baseline).
- F-011 — WhatsApp and Marketing Integrations (0%).
- F-012 — Customer Asset Repository and File Sharing (35%).
- F-013 — Provider Encrypted Payload Storage and Worker Runtime (40%).
- F-014 — Video Conferencing Integrations (Google Meet / Zoom) (0%).

Each F-010–F-014 package includes a specification, a clearly named editable Mermaid process flowchart, and a separate asset/evidence status file. Historical baselines are retained, not remeasured. The Mermaid diagrams are technical process flows, not documentation infographics. Infographics and their vector/export assets, plus complete editable role-based responsive UI/UX packages, remain pending and are tracked separately. F-014 must be reconciled with the existing `eper/docs/application-scoped-video-conferencing.md`, especially its explicit cross-application connection-sharing relationship. F-012 scanner-specific POS behavior remains a future deployment use case; general file-security scanning remains in scope. F-013's historical PR #392 is not treated as current-main or release evidence.

No proposed tests in these packages are represented as executed. No application code, schema, migration, deployment, provider activation or chargeable cloud resource was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.

F-015 — Application KPI Monitoring has now been added as a draft package. Its 0% historical baseline is retained without remeasurement. The package includes a proposed KPI taxonomy, definition contract, calculation/refresh workflow, illustrative API and data concepts, 18 proposed validation cases, dependencies, open product decisions and a separate asset/evidence status. KPI definitions, formulas, source mappings, owners, refresh objectives and privacy rules remain unapproved. The technical workflow is editable Mermaid source and is not a documentation infographic. Dashboard UI/UX assets, rendered infographic exports, implementation traceability and exact-head test evidence remain pending.

No F-015 tests are represented as executed. No routes, database schema, migrations, application code, deployment, external notifications, provider activation or chargeable cloud resources were changed. Business UAT remains **HOLD — NOT AUTHORIZED**.

F-016 — Ticketing, Customer Feedback and P1 Issue Register has now been added as a draft package. Its historical 10% planning baseline (27-Nov-2026 tracker) is retained without remeasurement. The package reconciles the original `eper/docs/product-ticketing-feedback-p1-register.md` source with repository foundations observed on main: ticket domain contract, PostgreSQL store and migration sources, customer/admin API tests, store/idempotency tests and admin queue UI. Repository presence is not treated as end-to-end or deployment evidence; migration ledger state, exact-head test execution, customer/admin journey completeness and the actual distinct confirmed P1 count remain unverified. The package preserves the 100 distinct evidence-backed confirmed P1 discovery threshold as a review checkpoint only, not automatic authorization for new feature development. It includes an editable Mermaid process flow, a proposed validation catalogue and separate asset/evidence status. Documentation infographic and complete editable responsive customer/admin UI/UX assets remain pending.

No F-016 tests are represented as executed. No application code, schema, migration, deployment, notification dispatch or chargeable cloud resource was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.


F-017 — Tenant Notification Center and Firebase Configuration has now been added as a draft package. Its 20% historical planning estimate is retained without remeasurement. Based on `eper/docs/tenant-notification-center-firebase.md`, the package includes specification, UX/UI screen/interaction package, asset/evidence status, editable Mermaid workflow, conceptual architecture infographic SVG and editable desktop/mobile wireframe SVG. Shared, dedicated and mixed Firebase topology are covered while application policies, recipients, templates, device registrations, consent, inbox and delivery history remain app-isolated. A campaign-scheduler PostgreSQL wake-notification migration was observed but is not treated as F-017 Notification Center/FCM implementation. Targeted indexed searches did not identify FCM delivery/device-registration runtime; full repository/runtime audit remains open. Proposed tests are not executed; exports, high-fidelity UI, browser validation and exact-head evidence remain pending.

No F-017 code, schema, migration, secret, Firebase project, provider activation, test send, external notification, deployment or chargeable cloud resource was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.


F-018 — Campaign Scheduler and Governed AI/CRM Agents has now been added as a draft package. Its 40% historical planning estimate (27-Nov-2026 tracker) is retained without remeasurement. The package reconciles campaign scheduler store/worker/API/UI and migrations 001–006 with the CRM/Sales/Marketing agent plan, contracts, PostgreSQL store, worker, routes and UI observed on main. It includes specification, UX/UI package, asset/evidence status, editable Mermaid workflow, conceptual architecture infographic SVG and desktop/mobile wireframe SVG. It preserves the dispatch fence, durable idempotency, ambiguous provider-outcome dead-letter/reconciliation, execution-time policy checks, maker-checker and the rule that approval alone never performs a side effect. Repository presence is not treated as exact-head CI, applied migration, live DB, provider integration, browser validation or Business UAT evidence. Proposed validation scenarios are not claimed as run.

No F-018 application code, schema, migration, provider secret, campaign/worker activation, external send, CRM write, publication, audience export, budget spend, deployment or chargeable cloud resource was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.


F-019 — Customer workspace UI / upload journey has now been added as a draft package. Its 30% historical implementation baseline (27-Nov-2026 tracker) is retained without remeasurement. The package includes a functional specification, UX/UI screen inventory and journeys, asset/evidence status, editable Mermaid workflow, conceptual architecture infographic SVG and editable desktop/mobile wireframe SVG. It reconciles the customer workspace API contract, durable session and tenant/application assignment rules, upload reservation/idempotency, PostgreSQL asset metadata and permission checks observed on main. The 16-Dec tracker’s Issue #459 local 125/125 targeted-test/build result is recorded only as uncommitted local evidence, not merged/mainline/deployed completion. The manifest-versus-download legacy JSON/PostgreSQL source-parity issue remains OPEN and is a blocking architecture dependency across F-012/F-019/F-020. Thirty validation scenarios are proposed, not executed. High-fidelity UI, PNG/PDF exports, browser/accessibility validation and acceptance evidence remain pending.

No F-019 application code, schema, migration, provider activation, external transfer, deployment or chargeable cloud resource was changed. Business UAT remains **HOLD — NOT AUTHORIZED**.


F-020 — Customer asset scanning and synthetic storage runtime has been added as a draft package. The controlled 17-Dec-2026 tracker records a 60% implementation estimate, re-estimated from 55% (+5 pp) based on PR #531's merged scanner-child runtime preflight slice. The package includes specification, UX/UI operational console journeys, asset/evidence status, 36 proposed validation scenarios, editable Mermaid workflow, architecture infographic SVG and scanner operations wireframe SVG. Current-main source review covers durable scan worker/claim fencing, fail-closed malware adapter, supervised child/deployment seams, SPIFFE identity ADR and the metadata-only network-free synthetic provider. The synthetic driver defaults to unknown object verification and timeout scan outcome; it does not process customer bytes or provide a real malware verdict. PR #531 evidence recorded in the controlled tracker: 37/37 focused tests PASS and 13/13 post-merge main workflows SUCCESS. Hosting platform, real attestation/SPIRE selectors, CA/signer and DB LOGIN mapping, secret broker, provider/scanner composition, image promotion and non-production integration remain OPEN. No fresh tests or migrations were run for this documentation package. Business UAT remains **HOLD — NOT AUTHORIZED**; no provider activation, deployment or chargeable cloud resources.
