# F-002 — UX/UI Design Specification

**Design status:** Initial responsive design source added; design-owner review pending.  
**Evidence boundary:** Conceptual control-plane/customer-plane UX; not proof of deployed functionality.

## Roles and access
- **Platform Admin:** create/manage tenant records, register applications, assign applications and approved entitlements.
- **Customer Admin:** manage only assigned applications and permitted tenant settings.
- **Auditor / Support:** scoped read-only inspection with justified access.

## Primary journeys
**Platform onboarding:** authenticate → create/select tenant → register/select application → assign application → assign approved plan/entitlements → review effective access → confirm and audit.
**Customer operations:** authenticate → My Applications (assigned only) → select application → view permitted settings → validate scope/entitlement → save → receive sanitized result.
Tenant creation, application registration and actor registration remain separate operations; one must not imply another.

## Screen inventory
| Screen | Purpose | Key controls |
|---|---|---|
| Tenant directory | Search and inspect customer tenants | Search, status filter, create tenant |
| Tenant workspace | View profile, assigned applications and lifecycle | Edit permitted profile, inspect assignments |
| Application catalogue | Register and govern application definitions | Register, view version/status |
| Tenant application assignment | Assign an existing application and entitlement | Select app, plan, scope, effective date, confirm |
| My Applications | Customer-facing assigned application list | Open assigned application only |

## Interaction and exception states
Loading, empty directory, no assigned applications, duplicate tenant, invalid profile, unavailable application, entitlement mismatch, expired/revoked assignment, insufficient privilege, save conflict and audit-write failure must each have explicit messages. Do not optimistically show an assignment as active before durable confirmation. Unauthorized cross-tenant access returns a non-disclosing denial.

## Responsive behavior
- Desktop: directory table with detail side panel; assignment wizard with review step.
- Tablet: collapsible filters and stacked detail panel; wizard steps vertically.
- Mobile: cards replace tables; one-column wizard; sticky action footer must not obscure fields.

## Accessibility / review
Semantic table/card alternatives, labelled form fields, error summaries linked to invalid fields, keyboard-operable assignment flow, visible focus, status text independent of color, 44px touch targets and contrast validation required. Verify scope enforcement server-side; hiding unavailable applications in UI is not authorization.

## Assets
Desktop/tablet/mobile SVGs are editable vector sources, not a native Figma project. PNG/PDF exports and design-owner review remain outstanding.
