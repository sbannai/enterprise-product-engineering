# FUN-002 — UX/UI Design Specification
## Register/manage applications

**Design status:** Proposed operational UX; not approved or browser-validated.  
**Evidence boundary:** Existing mainline UI is an actor/tenant assignment console, not a complete application registration UI. This specification designs the missing registry workflow without claiming it exists.

## 1. Roles and journeys

### Platform Administrator
1. Open Application Registry.
2. Search/filter catalogue or start “Register application”.
3. Enter stable ID, slug, display name, description and owner.
4. Validate metadata and uniqueness.
5. Review a read-only summary and create a draft.
6. Complete configuration validation and required approval.
7. Publish a version; review audit and lifecycle history.
8. Assign to an eligible tenant or revoke assignment with confirmation.

### Tenant Administrator
1. Open Applications within the authenticated tenant context.
2. Review active/revoked tenant assignments.
3. Select an assigned application.
4. Manage permitted tenant-level settings and actor memberships.
5. Grant/revoke actor membership using expected version.
6. Review the effect of tenant-level revocation on all actors.

### Application Administrator
1. View applications for which both tenant ownership and actor membership are active.
2. Review metadata and configuration version.
3. Edit only permitted application settings; submit a versioned change.
4. See access denied or stale-version states without losing entered work.

### Support Operator / Auditor
Read-only, explicitly scoped application metadata, lifecycle history and audit references. No implicit cross-tenant search or mutation.

## 2. Screen inventory

| ID | Screen | Primary elements | Key states |
|---|---|---|---|
| UI-01 | Application registry | Search, status filter, owner, version, updated date, create action, paginated rows | Loading, empty, no results, partial load, denied, error |
| UI-02 | Register application | ID, slug, display name, description, owner, metadata validation | Draft, invalid, duplicate ID/slug, save failure |
| UI-03 | Registration review | Read-only summary, policy checks, warnings, create draft | Ready, blocked, approval required |
| UI-04 | Application detail | Status, immutable ID, current version, owner, tabs | Active, draft, suspended, retired |
| UI-05 | Configuration versions | Version list, diff, author, timestamp, compare and draft successor | No history, conflict, validation failure |
| UI-06 | Tenant assignments | Tenant scope, active/revoked assignments, tariff/limit eligibility, grant/revoke | Ineligible customer, missing tariff, limit reached, stale version |
| UI-07 | Actor access | Actor search, active/revoked memberships, grant/revoke, expected version | Not tenant-owned, revoked, conflict, no members |
| UI-08 | Lifecycle control | Suspend/retire action, impact preview, approval and confirmation | Existing references, blocked transition, confirmation |
| UI-09 | Audit history | Actor, action, resource, result, correlation, timestamp | Empty, redacted, pagination, denied |

## 3. Interaction and exception rules

- Keep tenant context visible in tenant-scoped screens; derive it from the authenticated session.
- Separate “assigned to tenant” from “actor has access” in wording and layout.
- Do not allow a tenant administrator to register a global catalogue item.
- Disable actions only as a convenience; server-side authorization remains authoritative.
- Before revocation, state the precise effect: tenant revocation blocks all actors; actor revocation blocks one actor.
- Show current version and expected version for mutations; on conflict, preserve form input and offer reload/compare.
- Duplicate errors identify the conflicting field without exposing private catalogue data beyond the caller's permission.
- Do not display secrets; display only a safe secret reference label/status.
- Show timestamps with timezone and an explicit freshness/source indicator where applicable.
- Never show a success toast until the server confirms durable commit.

## 4. Responsive behavior

### Desktop (1440px target)
- Left navigation: Registry, Tenant assignments, Audit.
- Main area: searchable table with fixed identity/status columns.
- Detail: tabbed metadata, versions, tenant assignments, actor access and audit.
- Registration: two-column form with a persistent review summary.

### Tablet (768–1024px)
- Collapse navigation to a compact rail/drawer.
- Convert table to compact rows/cards; keep application ID and status visible.
- Registration fields use one or two columns according to available width.
- Detail tabs become horizontally scrollable with accessible focus.

### Mobile (320–430px)
- Single-column layout; no horizontal page scrolling.
- Search and filters stack; each registry row becomes a card.
- Actions move to a labelled overflow menu with confirmation.
- Version and audit metadata wrap without clipping.
- Forms use full-width controls, sticky bottom primary action where safe, and clear save/error status.
- Tenant and actor scope warnings remain visible above mutation controls.

## 5. Component and accessibility requirements

- Semantic page headings and landmarks.
- Explicit labels and helper text for every input.
- Accessible validation summary plus field-level errors.
- Keyboard-operable table/list, tabs, menus and confirmation dialogs.
- Focus returns to the invoking control after dialog close.
- Status uses text/icon as well as color.
- Minimum touch target 44×44 CSS px.
- Respect reduced motion and browser zoom.
- Test at 320, 375, 390, 768, 1024 and 1440 CSS px.
- Do not treat source-level assertions or SVG wireframes as browser/accessibility evidence.

## 6. Design handoff and review checklist

- [ ] Product owner confirms catalogue ownership model and lifecycle.
- [ ] Platform Admin and Tenant Admin journeys reviewed separately.
- [ ] Registry create/edit screens are distinct from assignment management.
- [ ] Tenant ownership and actor membership are visibly separate.
- [ ] Duplicate, conflict, denied, tariff-limit and revocation states designed.
- [ ] Desktop, tablet and mobile layouts reviewed.
- [ ] Interaction states, keyboard flow and accessibility reviewed.
- [ ] UI actions mapped to API contracts, persistence, authorization and audit.
- [ ] SVG source reviewed; PDF/PNG exports generated and committed.
- [ ] Browser evidence captured on exact candidate commit.

**Current evidence note:** The repository contains a same-origin admin assignment console with in-memory bearer-token handling, actor membership and tenant assignment actions. It is not the registry CRUD UI described in UI-01–UI-05. These wireframes are proposed designs only.


## 7. Asset completeness boundary

The committed desktop/tablet/mobile SVGs are low-fidelity registry overview concepts. They do not yet constitute individual screen designs for all UI-01–UI-09, nor do they exhaustively illustrate every loading, validation, duplicate, permission, tariff, conflict, revocation and lifecycle exception state. Those editable screen/state assets, reviewed exports and browser evidence remain pending and must be tracked separately; do not mark UI/UX complete from the current three wireframes alone.
