# F-014 — UX/UI Design Specification

**Design source:** Reconciled with the existing detailed specification at `ui-ux/F-014-UIUX-DESIGN-SPECIFICATION.md`; this canonical index preserves its role journeys and screen inventory.  
**Design status:** Existing responsive SVGs and design specification are present; rendered review, exports and approvals remain pending.  
**Historical implementation baseline:** 0%; unchanged.

## Design authority and boundaries
Conferencing settings are application-scoped. A customer-owned provider connection may serve multiple applications only through an explicit tenant-scoped sharing grant. Tokens remain behind managed secret references. Recording/transcription remain disabled until separately approved. Exact role grants must reconcile with F-004.

## Roles and journeys
- Customer Admin: application settings → provider connection → OAuth consent → least-privilege scopes → explicit sharing grant if needed → versioned save/audit → controlled disconnect.
- Meeting Organizer: choose authorized application connection → enter meeting/timezone/participants → review privacy and recording status → submit once → display confirmed or uncertain state → reconcile before retry.
- Participant: open authorized invitation → review permitted meeting details → join while access remains valid.
- Support/Auditor: scoped, time-bound diagnostics using correlation IDs only; never expose tokens.

## Screen inventory
Use the existing F014-UI-01 through F014-UI-09 inventory in the detailed design source: connection settings, OAuth return, sharing grants, meeting dashboard, create/edit, meeting details, participant access, audit/reconciliation and provider disconnect.

## Responsive variants
Existing editable desktop/tablet/mobile SVGs remain the canonical responsive sources under `ui-ux/`. Desktop uses application context rail and meeting table/detail; tablet collapsible navigation and stacked forms; mobile compact header and single-column cards/forms. Ownership, scopes, timezone, uncertain outcomes and recording status must remain visible.

## Interaction and exception coverage
OAuth popup blocked, state mismatch/expiry, denied consent, provider outage/rate limit, create timeout, connection revoked during queued work, expired/unauthorized participant link, timezone/DST ambiguity, reconciliation pending/failure and disconnect impact preview. Uncertain create outcomes must block duplicate submission until reconciled.

## UI → API → data traceability
Retain the existing illustrative mapping for settings, OAuth, meeting create/update/cancel, webhook, reconciliation and disconnect. Reconcile candidate routes against canonical router before implementation.

## Review and exports
Existing Mermaid, Graphviz, technical-flow SVG, separate infographic SVG and responsive UI SVG sources are present. Generated PDF/PNG exports are not committed. Native renderer parity, visual review, accessibility/browser/provider tests and product/architecture/security/UI sign-off remain open. SVG is editable vector source, not a native Figma/equivalent project.
