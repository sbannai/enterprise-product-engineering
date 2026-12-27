# F-021 — Responsive UI, theme and receipt customization

**Package state:** Draft / documentation baseline  
**Priority:** P1  
**Historical implementation status:** Not fully evidenced on current `main`; recorded as Not ready / Not started. No numeric completion percentage is asserted.  
**Scope:** Shared responsive presentation, role-aware navigation, tenant theme configuration and branded receipt presentation.  
**Evidence boundary:** Read-only source inspection of canonical `main`; no application tests, browser tests, migrations or deployment were run for this documentation package.

## 1. Outcome

Provide a coherent EPER experience across customer and administration surfaces, supported viewport sizes, approved visual themes and application/tenant-branded receipts. The UI must reflect authoritative server state; theme and receipt customization must not alter payment facts, tenant boundaries, authorization or immutable issued documents.

## 2. Canonical requirement baseline

The historical tracker defines F-021 as “Responsive UI, theme and receipt customization”. It records:
- Browser viewport/interaction evidence was not provided in the refresh.
- Status: Not ready / Not started; priority P1.
- Verification scope: 320–1440px viewport matrix, menu collapse, role switching, themes, receipt customization, accessibility and real API persistence.
- Prior wireframe/functionality report and admin/customer UI scope are named as source context; the original report was not located in the repository tree during this read-only review. This package therefore preserves the tracker scope and explicitly marks detailed product decisions as proposed.

Do not renumber, split or silently broaden F-021. Preserve the 228-requirement / 38-chapter registry and six capability-family routing architecture.

## 3. In-scope capabilities

1. Responsive shell and navigation for customer and admin experiences.
2. Role- and entitlement-aware navigation/actions, backed by server authorization.
3. Theme presets, light/dark/system appearance, safe theme tokens and tenant branding overrides.
4. Theme configuration lifecycle: preview, validate, save, version/conflict handling, reset-to-approved-default and audit.
5. Receipt presentation configuration: approved logo/brand identity, business/customer-facing display fields, typography, layout and footer copy.
6. Receipt preview using a clearly marked synthetic/non-financial sample.
7. Immutable issued receipt document retrieval and rendering fidelity; changes affect future receipts only unless a separately approved legal correction process exists.
8. Responsive, keyboard, focus, contrast, screen-reader and reduced-motion acceptance.

## 4. Out of scope / prohibited without separate approval

- Replacing authentication or redefining role grants.
- Client-side authorization or trusting tenant/application/actor identifiers from form state.
- Editing payment amount, tax, concession, discount, currency, transaction line items, receipt identity, numbering or issue timestamp through branding controls.
- Mutating previously issued receipt bytes or their SHA-256 digest.
- Production theme rollout, live receipt issuance, gateway/provider activation, production credential handling, deployment or chargeable cloud resources.
- Business UAT authorization.

## 5. Actors and permissions

| Actor | Allowed presentation actions | Restrictions |
|---|---|---|
| Product/platform admin | Manage approved product-wide theme presets and platform defaults, if separately authorized | Cannot inspect tenant secrets or override tenant-owned content without grant |
| Tenant/customer admin | Preview and manage permitted tenant branding/theme and receipt presentation settings | Cannot change payment facts or access another tenant |
| Application admin | Manage application-scoped receipt presentation only where product policy grants it | Must be assigned to the application; no implicit tenant-wide or cross-app access |
| Customer/user | Consume assigned workspace and download authorized issued receipts | No theme administration or receipt mutation |
| Support/auditor | Read permitted configuration/audit and issued receipt evidence | No write action unless explicitly granted |

Exact role names and permission identifiers must be reconciled with the current RBAC registry before implementation. UI visibility is not an authorization control.

## 6. Responsive shell requirements

- Minimum viewport matrix: 320, 375, 390, 768, 1024 and 1440 CSS px.
- No unintended horizontal page overflow; wide data uses responsive cards or bounded scroll regions.
- Mobile navigation uses a keyboard-operable disclosure/drawer, exposes expanded state, supports Escape and returns focus to its trigger.
- Desktop navigation supports compact/expanded states without losing current location context.
- Forms stack on narrow widths; labels, help text and validation remain associated.
- Touch targets are at least 44×44 CSS px where practical.
- Loading, empty, success, validation, conflict, permission-denied, network and server-error states are designed and testable.
- Role switching is a trusted-session operation. It must not be a browser-only selector that changes privileges; if an authorized user can switch active context, the server must issue/validate the context and audit it.
- Respect zoom, text resizing, keyboard-only use, reduced motion and high-contrast preferences.

## 7. Theme configuration contract

### Proposed model

- `tenant_theme`: tenant_id, theme_id, display_name, appearance, primary/accent/surface/text colors, font_family, logo_url (approved HTTPS asset reference), version, updated_at.
- Optional application override: application_id plus explicitly allowed presentation tokens. Default is tenant inheritance; no implicit cross-tenant reuse.
- Theme changes use optimistic concurrency (`expectedVersion`) and durable audit events.
- Theme preset catalogue is product-controlled. Tenant customization may override only allowlisted fields and validated values.
- Never accept arbitrary CSS, HTML, JavaScript, data URLs, untrusted fonts or inline executable markup.
- Contrast must be checked for normal text, large text, controls, focus indicators and status semantics. A color value passing syntax validation is not sufficient for accessibility.

### Existing source observations

`packages/themes/index.ts` on main defines Teal Horizon as the EPER default, five presets, `AppearanceMode` light/dark/system, `TenantTheme`, color/font/logo/timestamp validation and CSS token generation. The source test `tests/theme-customization.test.mjs` covers safe color/font/logo input, CSS token output and the default/preset count. This proves source/test presence only; the test was not run for this package. The visible type contract includes tenant identity and update time but no durable version field or persistence adapter in the inspected theme module. Do not assume persistence or a complete admin UI.

## 8. Receipt customization contract

### Safe presentation fields (proposed allowlist)

- Approved tenant/application display name and logo reference.
- Approved address/contact/tax-registration display fields sourced from verified business profile.
- Optional brand colors and typography within a constrained receipt-safe theme.
- Approved footer/help text and locale/date formatting.
- Optional layout choice from versioned, reviewed templates.

### Immutable financial/document fields

Receipt number, public receipt ID, payment order reference, tenant/application ownership, issue timestamp, currency, amounts, tax/discount/concession adjustments, transaction line items, source/version provenance, payment status, PDF bytes and SHA-256 digest are not editable through customization.

The existing `transaction-receipt-contract.ts` models a server-trusted transaction snapshot and rejects invalid tenant/reference, payability, amount, currency, provenance, line-item, adjustment and total conditions. Payment documentation describes tenant-scoped PDF retrieval with digest verification. Migrations 005–006 enforce receipt identity/document immutability and transaction-snapshot immutability at PostgreSQL level. These are source observations; actual migration application/runtime state is not verified here.

### Change semantics

- A draft configuration is previewed with synthetic data and a visible “Preview — not a valid receipt” watermark.
- Saving creates a new version with actor, tenant, optional application, timestamp, correlation ID and before/after digests in durable audit.
- Future issuance may consume the approved version only after server-side validation.
- Previously issued receipts continue to return their original immutable document. A correction/reissue requires a separately governed workflow and must preserve the original record.
- Preview output must never be confused with a paid/issued receipt, must not allocate a receipt number and must not trigger a payment or external provider call.

## 9. API and persistence responsibilities

The exact production route contract is not confirmed. Proposed route shapes for contract review:
- `GET /admin/tenants/:tenantId/theme` or authenticated tenant-scoped equivalent.
- `PUT /admin/tenants/:tenantId/theme` with expected version.
- `GET /admin/tenants/:tenantId/receipt-presentation`.
- `PUT /admin/tenants/:tenantId/receipt-presentation` with expected version.
- Application-scoped variants only where explicitly authorized.

Requirements:
- Derive tenant, actor, role and application assignment from trusted identity.
- Enforce authorization and tenant/application ownership server-side.
- Validate allowlisted fields, URI schemes, sizes, color syntax, font names and locale.
- Use optimistic concurrency; return a conflict rather than silently overwrite.
- Persist configuration and version durably; audit attempted and successful mutations.
- Never persist raw credentials or secret values in theme/receipt configuration.
- UI must render server-confirmed saved state; no optimistic “saved” message before API confirmation.
- Maintain the existing versioned API response compatibility contract; route-specific contract evidence is required.

## 10. UI/API/database maturity parity

| Slice | UI | API | Database/persistence | Current evidence status |
|---|---|---|---|---|
| Responsive shell | Existing product UI surfaces; completeness not browser-verified | Existing route families vary | Not applicable for layout alone | Browser evidence NOT RUN |
| Theme presets and tokens | Theme source exists; admin journey not proven | No complete theme route contract confirmed in this review | No theme persistence verified in inspected module | Imbalanced / verify |
| Tenant branding | Proposed settings journey | Must be confirmed | Existing customer/application settings architecture is generic, not proof of theme persistence | NOT VERIFIED |
| Receipt presentation | Proposed preview/configuration journey | Must be confirmed | No dedicated receipt-presentation store verified | NOT VERIFIED |
| Issued receipt integrity | Download journey required | Payment receipt endpoint described in source docs | Immutable identity/document/snapshot migrations exist in source | Migration ledger and runtime evidence NOT VERIFIED |

Keep UI, API and DB maturity aligned. Do not expand UI-only controls or mark a feature complete while persistence or authorization is absent.

## 11. Acceptance criteria

1. All six viewport widths pass with no unintended overflow.
2. Customer and admin navigation remain distinct and role/entitlement-aware.
3. Keyboard navigation, visible focus, Escape handling, focus restoration, labels, status announcements and contrast checks pass.
4. Theme preset selection and appearance mode render consistently across supported shell surfaces.
5. Invalid CSS/color/font/logo input is rejected before persistence; unsafe URL schemes and arbitrary markup are rejected.
6. Tenant A cannot read or modify Tenant B theme/receipt settings; unassigned applications are denied.
7. Concurrent edits return a clear conflict and preserve the winning persisted version.
8. Theme/receipt updates produce durable audit evidence with actor, scope, version and correlation.
9. Receipt preview uses synthetic data, is watermarked, does not allocate receipt identity or trigger payment/provider side effects.
10. Issued receipt number, identity, financial snapshot, bytes and digest remain unchanged after configuration updates.
11. Authorized receipt download verifies persisted bytes against SHA-256 and denies cross-tenant access.
12. Reload/restart returns the persisted version and the UI displays authoritative server state.
13. Tests cover happy path, validation, authorization, cross-tenant denial, concurrency, persistence/restart, failure handling and responsive browser interaction.
14. Exact commit SHA, test output, CI run and browser evidence are linked before changing status to PASS.

## 12. Proposed validation catalogue

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| F021-T01 | 320px mobile shell | No page overflow; usable navigation/actions | NOT RUN |
| F021-T02 | 375/390px narrow mobile | Forms stack; labels and errors remain visible | NOT RUN |
| F021-T03 | 768px tablet | Navigation/layout adapts without clipping | NOT RUN |
| F021-T04 | 1024px compact desktop | Content and navigation remain usable | NOT RUN |
| F021-T05 | 1440px desktop | Layout uses available width without excessive line lengths | NOT RUN |
| F021-T06 | Keyboard navigation | Logical order, visible focus, Escape and focus restore | NOT RUN |
| F021-T07 | Screen reader/status | Labels, errors and save states are announced | NOT RUN |
| F021-T08 | Contrast and zoom | Text/control/focus contrast and 200% zoom remain usable | NOT RUN |
| F021-T09 | Theme preset selection | Approved preset tokens render consistently | NOT RUN |
| F021-T10 | Light/dark/system | Appearance mode behaves as specified | NOT RUN |
| F021-T11 | Unsafe theme values | Arbitrary CSS/markup/unsafe URL rejected | NOT RUN |
| F021-T12 | Tenant isolation | Cross-tenant read/write denied | NOT RUN |
| F021-T13 | Application assignment | Unassigned application denied | NOT RUN |
| F021-T14 | Concurrent theme edits | Stale expectedVersion returns conflict | NOT RUN |
| F021-T15 | Theme persistence | Reload/restart returns saved version | NOT RUN |
| F021-T16 | Receipt preview | Watermarked synthetic preview; no issuance side effect | NOT RUN |
| F021-T17 | Receipt branding | Approved fields appear; financial values unchanged | NOT RUN |
| F021-T18 | Receipt version change | New settings affect future issuance only | NOT RUN |
| F021-T19 | Issued receipt immutability | Number, identity, timestamp, snapshot, bytes and digest unchanged | NOT RUN |
| F021-T20 | Receipt download | Tenant-authorized PDF and SHA-256 verification | NOT RUN |
| F021-T21 | Audit trail | Actor/scope/version/correlation captured | NOT RUN |
| F021-T22 | API failure/conflict | No false success; safe error and retry guidance | NOT RUN |
| F021-T23 | Reduced motion/high contrast | User preference respected | NOT RUN |
| F021-T24 | Role/context switch | Trusted server context and audit; no client privilege escalation | NOT RUN |

## 13. Dependencies and open decisions

- Canonical role/permission names and tenant/application context contract.
- Existing theme source to be reconciled with an authorized durable configuration store and route contract.
- Approved tenant vs application branding ownership and inheritance/override policy.
- Verified source of business identity/address/tax registration fields on receipts.
- Receipt template catalogue, legal content requirements, supported locales and formatting policy.
- Logo asset storage/allowlist, upload/scan dependency and retention policy.
- Audit event schema and optimistic concurrency/version contract.
- Browser automation baseline and supported browser matrix.
- Original prior wireframe/functionality report not located in repository tree; obtain/reconcile before final design sign-off.

## 14. Delivery plan and ownership

| Workstream | Weight | Deliverable | Suggested owner | Status |
|---|---:|---|---|---|
| UI/UX | 40% | Role journeys, screen map, responsive wireframes, theme/receipt states, accessibility review | UX + frontend | Package defined; implementation/browser review pending |
| Documentation | 25% | Specification, workflow, architecture infographic source, asset/evidence ledger | Product/architecture | Draft package |
| Application scenarios | 35% | Validation catalogue, acceptance criteria, traceability and evidence plan | QA + engineering | Proposed; NOT RUN |

**Next actions:** locate and reconcile original wireframe report; freeze permission and branding scope; confirm theme/receipt API and persistence contracts; implement only as a bounded UI/API/DB slice after dependencies; execute exact-head tests and browser matrix. No implementation is authorized by this document.

## 15. Governance

No application code, schema, migration, deployment, production receipt issuance, external provider action or chargeable cloud resource was changed for this package. Business UAT remains **HOLD — NOT AUTHORIZED**.
