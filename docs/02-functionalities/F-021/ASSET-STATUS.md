# F-021 asset and evidence status

**Canonical title:** Responsive UI, theme and receipt customization  
**Historical status:** Not fully evidenced on current main; Not ready / Not started (P1).  
**Numeric baseline:** Not provided by the historical tracker; intentionally not fabricated.  
**Package status:** Draft documentation package.

| Asset/evidence | Path | Status | Notes |
|---|---|---|---|
| Functional specification | `specification.md` | DRAFT | Canonical tracker scope plus read-only source reconciliation |
| UX/UI package | `UX-UI.md` | DRAFT | Role journeys, screen inventory, responsive and accessibility rules |
| Editable workflow | `workflows/EPER_021_Responsive_Theme_Receipt_Customization.mmd` | SOURCE ADDED | Mermaid source; not execution evidence |
| Architecture infographic | `diagrams/F-021-responsive-theme-receipt-architecture.svg` | SOURCE ADDED | Conceptual architecture, not deployed architecture |
| Wireframe | `wireframes/F-021-responsive-theme-receipt-wireframe.svg` | SOURCE ADDED | Editable SVG conceptual layout; not production UI |
| PNG/PDF exports | — | NOT CREATED | Render/export pending |
| High-fidelity UI | — | NOT STARTED | Requires design system and product decisions |
| Browser responsive matrix | — | NOT RUN | 320/375/390/768/1024/1440px |
| Accessibility/browser review | — | NOT RUN | Keyboard, screen reader, contrast, zoom, reduced motion |
| Theme source review | `eper/packages/themes/index.ts` | OBSERVED ON MAIN | Five presets, default Teal Horizon, appearance and validation helpers |
| Theme test source | `eper/tests/theme-customization.test.mjs` | PRESENT / NOT RUN | Source presence only |
| Receipt contract | `eper/packages/payments/transaction-receipt-contract.ts` | OBSERVED ON MAIN | Trusted immutable transaction snapshot validation |
| Receipt integrity migrations | `eper/packages/payments/migrations/005_immutable_receipt_records.sql`; `006_immutable_receipt_transaction_snapshot.sql` | SOURCE PRESENT / NOT VERIFIED APPLIED | Receipt identity/document and snapshot immutability guards |
| Receipt runtime verification | — | NOT RUN | Migration ledger, PDF retrieval and digest verification not checked |
| Theme/receipt settings persistence | — | NOT VERIFIED | No dedicated persisted theme/receipt settings implementation confirmed in reviewed sources |
| API contract integration | — | NOT VERIFIED | Exact theme/receipt routes not confirmed |
| Cross-tenant security | — | NOT RUN | Must verify tenant and application authorization |
| Exact-head CI | — | NOT RUN | No test executed for this package |
| Business acceptance | — | HOLD — NOT AUTHORIZED | Separate formal gate and explicit approval required |

## Source observations and limits

- Main source `packages/themes/index.ts` defines default/preset tokens, appearance modes, tenant theme shape, input validation and CSS token generation.
- `tests/theme-customization.test.mjs` contains tests for safe inputs, CSS tokens and preset defaults. These tests were not executed for this documentation package.
- Main receipt source defines a server-trusted transaction snapshot; receipt migrations enforce immutable identity/document/snapshot fields at the database layer. Presence of migration source does not prove it is applied in the intended database.
- Existing payment deployment notes describe production guards and receipt PDF digest verification. No live payment, PDF or production state was exercised.
- Original prior wireframe/functionality report referenced by the tracker was not located in the repository tree during this review; reconcile before design sign-off.

## Open evidence actions

1. Locate and reconcile original F-021 wireframe/functionality report and exact requirement IDs.
2. Confirm role/permission matrix and tenant/application branding ownership.
3. Identify real theme/receipt settings routes, durable store, migrations and audit contract.
4. Confirm receipt identity/business profile source, legal content, locale and template rules.
5. Execute focused theme and receipt tests on exact current commit.
6. Verify migrations on disposable local PostgreSQL only after explicit test-bed selection; do not apply to shared or production DB.
7. Run browser tests at the six required widths and accessibility checks.
8. Fetch exact commit/CI/browser evidence into the tracker before status changes.

No application code, schema, migration, provider, deployment, production receipt or cloud resource was changed. Business UAT remains HOLD — NOT AUTHORIZED.


## Responsive design source update — 18-Dec-2026

Added editable SVG wireframes for desktop, tablet and mobile under `wireframes/`, supplementing the original conceptual wireframe. They are not production components or high-fidelity approved screens. Rendered visual inspection, native design project, PNG/PDF exports, browser/accessibility validation and design-owner approval remain outstanding.

The responsive variants preserve the boundary between appearance settings and server-authoritative permissions; branding cannot alter payment facts or previously issued receipt bytes. Theme/receipt persistence and exact API integration remain unverified; historical status remains Not ready / Not started, with no numeric baseline invented.
