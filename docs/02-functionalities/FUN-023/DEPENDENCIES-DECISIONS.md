# FUN-023 — Dependencies, scope reconciliation and decisions

**Historical baseline:** 20% — prototype representation.

## Source-backed facts

- Mainline `eper/apps/api/wireframes-ui.ts` includes eight canonical destinations plus a ninth Feedback & Ticketing screen.
- Existing `eper/tests/wireframes-ui.test.mjs` enumerates the eight canonical screen labels: Product overview, Capability families, Payment desk, Receipt preview, Workflow studio, Roles & access, Reports & audit, Business UAT readiness.
- Shared `go(name)` function switches visible screen, active nav state, page title and breadcrumb.
- Desktop sidebar collapse, theme/role preview controls and tablet/mobile CSS breakpoints are present.
- Prototype content is sample/preview data; payment processing, legal receipt issuance, workflow execution and server persistence are not implied.
- Support view includes a separate optional authenticated API interaction after explicit bearer-token entry. This does not establish authentication or API integration for the other screens.
- The v34 requirements reconciliation preserves the approved 228 requirements / 38 chapters and classifies 45 wireframe-derived candidates as additive draft requirements pending owner approval. Do not create or infer REQ IDs from wireframe labels.

## Open decisions

1. Confirm whether Feedback & Ticketing is an additive ninth navigation destination or outside FUN-023 scope; preserve the canonical eight and FUN-023 ID while awaiting owner disposition.
2. Decide whether selected screen should synchronize with URL hash/history and survive refresh/deep link.
3. Approve the accessibility semantics for active screen announcements and responsive icon-only navigation.
4. Confirm supported browser/device and viewport matrix.
5. Confirm high-fidelity design owner, editable design tool/source and review/sign-off process.
6. Reconcile wireframe-defined features to the controlled requirements register only through owner-approved additive requirement changes; do not modify the approved 228/38 baseline.

## Dependencies

- Shared design system and typography/color tokens.
- Canonical screen-key and label registry.
- Mainline wireframe UI and test harness.
- Navigation accessibility and responsive behavior review.
- Browser/device validation environment.
- Editable design source and export pipeline.
- Owner decision on additional Feedback & Ticketing route.

No scope expansion, requirement renumbering, app-code change, test execution, deployment or cloud provisioning is authorized by this documentation update.
