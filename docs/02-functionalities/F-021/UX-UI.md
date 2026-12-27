# F-021 — UX/UI package

**Status:** Design specification / proposed interactions; not production UI  
**Effort allocation:** UI/UX 40%, documentation 25%, application scenarios 35%  
**Design principle:** shared EPER design system, distinct customer/admin workspaces, server-authoritative permissions and persisted outcomes.

## 1. Personas and journeys

| Persona | Journey | Permission boundary |
|---|---|---|
| Product admin | Review/maintain approved theme preset catalogue | Product-level grants only |
| Tenant admin | Preview brand/theme, configure permitted tenant identity and receipt presentation, save a version | Own tenant only |
| Application admin | Configure allowed application-specific receipt presentation | Assigned application only |
| Customer | Use responsive workspace and download issued receipts | Assigned apps and authorized receipts only |
| Support/auditor | Inspect configuration history and receipt evidence | Read-only, scoped grants |

### Primary journey: tenant theme
1. Open Admin workspace → Tenant profile → Appearance.
2. View current theme and version; see whether values are inherited or overridden.
3. Choose an approved preset; adjust only allowlisted tokens.
4. Preview desktop/tablet/mobile and light/dark/system.
5. Review contrast warnings and validation messages.
6. Save with explicit confirmation; server validates authorization and expected version.
7. Show success only after persisted API response; otherwise show conflict/error and preserve unsaved draft.

### Primary journey: receipt presentation
1. Admin workspace → Tenant profile → Receipts → Presentation.
2. Inspect approved business identity fields and logo status.
3. Select a reviewed template and approved typography/color options.
4. Edit permitted footer/help copy; preview synthetic sample with persistent “PREVIEW — NOT A VALID RECEIPT” watermark.
5. Compare current and draft versions.
6. Save a new version; audit actor/scope/version.
7. Future receipts may use the approved version. Previously issued receipts remain unchanged.

### Customer journey: receipt download
1. Customer workspace → assigned application → Payments/Receipts.
2. Filter by date/status and open receipt details.
3. Download authorized issued PDF.
4. If unavailable or digest verification fails, show safe error and support reference; never substitute a regenerated mutable document.

## 2. Screen inventory

| Screen ID | Screen | Primary actor | Main elements | Key states |
|---|---|---|---|---|
| UX-F021-01 | Responsive application shell | All | Header, workspace navigation, tenant/app context, profile menu | Loading, collapsed nav, denied |
| UX-F021-02 | Theme overview | Tenant admin | Current preset, appearance, version, inheritance | Empty, loaded, error |
| UX-F021-03 | Theme editor | Tenant admin | Preset picker, token controls, appearance selector, reset | Draft, invalid, conflict |
| UX-F021-04 | Theme preview | Tenant admin | Desktop/tablet/mobile preview, contrast indicators | Preview, warning |
| UX-F021-05 | Receipt presentation | Tenant/application admin | Brand identity, logo, template, typography, footer | Inherited, overridden |
| UX-F021-06 | Receipt preview | Tenant/application admin | Synthetic receipt canvas, watermark, compare versions | Loading, preview, invalid |
| UX-F021-07 | Receipt history/download | Customer | Receipt list, detail, download, support reference | Empty, available, denied, integrity error |
| UX-F021-08 | Configuration history | Tenant admin/auditor | Version timeline, actor, time, before/after digest | Read-only, empty, error |

## 3. Component inventory

- Responsive shell: skip link, header, breadcrumb, collapsible navigation, active workspace indicator.
- Scope context: tenant/app selector only when server-authorized; never treated as authorization.
- Theme controls: preset cards, appearance segmented control, constrained color input, font allowlist, logo status.
- Preview: device-width frame controls, sample data, contrast warning, reset/compare.
- Receipt controls: template picker, approved business profile fields, footer editor with length limits, locale preview.
- State components: inline field error, banner, toast, skeleton, empty state, permission-denied, conflict dialog, integrity alert.
- Audit history: version timeline and safe metadata; no secrets or private cross-tenant values.

## 4. Interaction and state rules

| State | UI behavior |
|---|---|
| Loading | Skeleton with stable layout; prevent duplicate mutation |
| Empty/unconfigured | Explain inherited product default; no fake saved values |
| Draft changed | Unsaved marker; preview is synthetic and watermarked |
| Validation failure | Field-level safe message; focus first invalid field |
| Permission denied | Hide unavailable actions and show non-disclosing explanation; API remains authoritative |
| Version conflict | Preserve local draft; show latest server version and explicit reload/compare path |
| Save pending | Disable duplicate submit; show progress |
| Save success | Show new persisted version and audit timestamp only after API confirmation |
| Network/server error | Preserve draft; show retry guidance and request ID if safe |
| Receipt integrity failure | Block download; show support reference; never regenerate silently |
| Reduced motion | Remove nonessential transitions |
| High contrast/zoom | Preserve focus and content; do not rely on color alone |

## 5. Responsive behavior

| Width | Shell | Theme/receipt forms | Receipt list |
|---:|---|---|---|
| 320px | Drawer/disclosure; compact header | Single column; stacked actions | Cards; essential fields first |
| 375px | Drawer; sticky page title if space permits | Single column | Cards |
| 390px | Same as 375px | Single column | Cards |
| 768px | Compact side navigation or tablet drawer | Two-column groups where legible | Table only if no clipping; otherwise cards |
| 1024px | Expanded navigation where space allows | Two-column editor + preview | Responsive table |
| 1440px | Full shell with bounded content width | Editor and preview side-by-side | Full table with contained long values |

All widths require no unintended page overflow. Preview canvas may scroll inside its own bounded frame. Critical actions must not require hover.

## 6. Accessibility and visual system

- Use semantic landmarks, headings, buttons and form labels.
- Maintain visible keyboard focus and logical tab order.
- Drawer/dialog traps focus only while open, supports Escape, restores focus to opener.
- Announce async save, validation and download outcomes through accessible live regions.
- Contrast validation includes text, controls, focus and status indicators; use icon/text in addition to color.
- Respect system appearance, reduced motion, text zoom and high contrast.
- Use approved typography and spacing tokens; no arbitrary CSS injection.
- Provide descriptive logo alternative text where the logo conveys information; otherwise mark decorative.

## 7. UI/API/DB contract map

| UI action | API responsibility | Persistence/audit requirement |
|---|---|---|
| Load theme | Authorized tenant/application read | Return authoritative version and inheritance |
| Save theme | Validate allowlist, trusted scope, expected version | Durable versioned config + audit |
| Preview theme | Client-side preview from validated draft | No persistence or external effect |
| Load receipt presentation | Authorized settings read | Durable versioned settings |
| Save receipt presentation | Validate permitted brand fields and source provenance | Durable version + audit |
| Preview receipt | Render synthetic snapshot only | No receipt ID/number or payment side effect |
| Download issued receipt | Tenant-scoped authorization and digest check | Immutable receipt record/document |
| View history | Scoped audit/config history | Read-only evidence |

A mock preview is not proof of an API integration. A hidden control is not proof of server authorization. A successful save toast is not valid until persistence confirms it.

## 8. UX acceptance checklist

- [ ] Customer/admin workspace separation preserved.
- [ ] Role and application scope sourced from trusted session.
- [ ] 320, 375, 390, 768, 1024 and 1440px browser evidence.
- [ ] Keyboard-only, focus, Escape, screen-reader and zoom checks.
- [ ] Contrast and non-color status semantics.
- [ ] Loading, empty, validation, conflict, denied, success and failure states.
- [ ] Theme inheritance and override behavior confirmed.
- [ ] Receipt preview watermark and synthetic sample clearly visible.
- [ ] Existing issued receipt remains immutable after settings update.
- [ ] Server-confirmed save/reload and audit history.
- [ ] No browser-side tenant/actor/role authority or financial-field mutation.
- [ ] No production receipt issue, provider call or deployment during design validation.
