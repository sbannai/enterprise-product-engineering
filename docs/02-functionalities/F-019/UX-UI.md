# F-019 — UX/UI: Customer Workspace UI / Upload Journey

**Design status:** Draft. **Target:** responsive desktop/tablet/mobile, WCAG 2.2 AA. No production UI or browser validation is claimed.

## Principles
- Keep active tenant/application context unmistakable.
- Display only assigned applications, entitled modules and permitted assets.
- Explain that upload received is not scan cleared.
- Treat UI visibility as presentation only; server authorization remains authoritative.
- Use plain-language denied, expired, pending and failed states.
- Never expose credentials, provider internals or cross-tenant metadata.
- Support keyboard, screen reader, zoom, narrow viewports and reduced motion.

## Personas
| Persona | Primary job | UX emphasis |
|---|---|---|
| Customer User | Use assigned workspace; upload/retrieve assets | Simple task path, clear lifecycle |
| Customer Application Admin | Manage permitted app workspace | Context, membership and audit |
| Tenant Admin | Govern tenant modules | Separate tenant and app scope |
| Support Operator | Diagnose reported access/upload issue | Correlation ID; separate identity |

## Information architecture
Global shell: brand, application selector, Overview, Applications, Assets, entitled Help Center/Growth Hub, account and sign out. Asset area: Library, Upload, Activity, Detail/Preview, availability explanation. System states: loading, no assignments, not entitled, denied, expired/revoked, validation error, uploading, scan pending, available, rejected/quarantined, failed, recovery required, service unavailable.

## Screen inventory
| ID | Screen | Purpose / key elements |
|---|---|---|
| UI-01 | Sign-in/session return | Identity-provider entry, return state, safe errors |
| UI-02 | Workspace Overview | Assigned app, enabled module tiles, recent activity |
| UI-03 | Application Switcher | Searchable assigned-app list |
| UI-04 | Asset Library | Search/filter, permitted asset rows/cards, status |
| UI-05 | Upload Asset | File picker/drop zone, metadata, scope and policy |
| UI-06 | Upload Progress | Transfer progress, server acknowledgement |
| UI-07 | Scan Processing | Pending label, timestamp; no preview/download |
| UI-08 | Asset Detail | Safe metadata, lifecycle and allowed actions |
| UI-09 | Preview/Download | Eligible content or denied/unavailable state |
| UI-10 | Upload Activity/Recovery | Pending, expired and failed sessions |
| UI-11 | Access Changed/Session Expired | Refresh/sign-in guidance; clear protected data |
| UI-12 | Help/Support Handoff | Help content, correlation ID, safe diagnostics |

## Key journeys
**Sign-in:** portal → identity provider → same-origin session → session bootstrap → assigned apps; no bearer credential is pasted or stored by customer.

**Application switch:** selector lists server assignments → select app → reload entitlements and assets → on revoked membership clear protected content and show access-changed state.

**Upload:** choose file → enter metadata → client validation → server authorization and policy validation → durable session reservation → scoped grant → transfer → server confirmation → scan-pending state → F-020 authoritative result → eligible only when clean/active.

**Retrieve:** select eligible asset → server rechecks read/download permission and lifecycle → preview/download or safe denial.

**Recovery:** uncertain provider result shows “Checking upload status”; user refreshes authoritative status; no duplicate create is offered until server reconciliation permits it.

## Wireframe guidance
**Desktop library:** left rail 220–248 px; header with app selector and account; main heading and Upload action; status summary; search/filter; table columns Name, Type, Application/Scope, Uploaded, Status, Actions. Do not display storage adapter keys/provider references.

**Desktop upload:** two-column form and policy/help panel; labelled file picker/drop zone; display name and scope; policy hints only from authoritative configuration; accessible progress and scan-pending state.

**Mobile:** single-column cards, collapsible navigation, prominent app selector, native file picker, full-width status cards, labelled overflow actions. No dense table or horizontal scrolling for primary tasks.

## Interaction components and states
| Component | States | Accessibility |
|---|---|---|
| App selector | Loading, selected, no assignments, revoked | Label current app; keyboard support |
| Module tile | Available, disabled, hidden | Do not expose hidden module metadata |
| Asset list | Loading, populated, empty, filtered-empty, error | Table/list semantics |
| Search/filter | Active, cleared, no results | Labels and announced result count |
| File picker | Idle, selected, invalid, too large | Native keyboard-accessible input |
| Upload submit | Ready, validating, submitting, blocked | Announce disabled reason |
| Progress | Uploading, verifying, scan pending | Text equivalent and live status |
| Lifecycle indicator | Pending, available, rejected, expired, failed | Text + icon; never color only |
| Preview/download | Enabled, denied, unavailable, loading | Action includes filename; server rechecks |
| Alerts | Success, warning, error | Status/alert semantics and focus management |
| Session banner | Expiring, expired, revoked | Clear next step and focus order |

## Microcopy
Use “Upload received. Security checks are in progress.”; “This file is not available to preview yet.”; “We’re checking the upload status. Please wait before trying again.”; “Your access to this application has changed.”; “You don’t have permission to download this file.”

Avoid “Upload successful” before authoritative confirmation, “virus-free” without clean verdict, raw provider/SQL errors, object keys and any hint that a cross-tenant asset exists.

## Responsive behavior
| Viewport | Behavior |
|---|---|
| Desktop ≥1200 px | Sidebar, table, two-column upload |
| Tablet 768–1199 px | Compact/collapsible sidebar, condensed list, flexible form |
| Mobile <768 px | Single column, cards, native picker, accessible action menu |

## Accessibility target
WCAG 2.2 AA: visible focus, contrast, labels, keyboard operation, managed dialog focus, announced status changes, text equivalent for progress, field-linked errors, adequate target sizes, reflow at 320 CSS px, 200% zoom, reduced motion, meaningful screen-reader context.

## Risks/dependencies
Manifest currently reads legacy JSON while download can use PostgreSQL in durable mode; source parity is an open F-012/F-019/F-020 architecture issue. Workspace contract is not production deployment proof. Support-admin delegation is separate. F-020 owns scan verdict. High-fidelity designs, component tokens, prototype review, browser/device and assistive-technology validation remain pending.

## Handoff
- [x] Personas, IA, screen inventory, journeys
- [x] Desktop/tablet/mobile behavior
- [x] Component states and microcopy
- [x] Accessibility target/checklist
- [x] Editable wireframe source
- [ ] High-fidelity component designs and tokens
- [ ] Reviewed prototype and sign-off
- [ ] Browser/device and assistive-technology validation
- [ ] Implementation-to-screen traceability

No UI code, provider, browser test or UAT was changed or executed.
