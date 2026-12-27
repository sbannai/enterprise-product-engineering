# F-012 — UX/UI Design Specification

**Design status:** Initial responsive design source added; security/privacy/design review pending.  
**Evidence boundary:** Conceptual customer asset repository UX. Scanner-specific POS workflow is deferred until POS/till deployment; general file-security scanning remains in scope.

## Roles
Platform Admin governs storage/retention/quota policy. Customer Admin manages assigned tenant/application repository. Contributor uploads and organizes. Viewer previews/downloads authorized assets. Auditor inspects lifecycle evidence. Support has approved time-bound access. Background Worker validates/scans and updates lifecycle.

## Primary journeys
**Upload:** select tenant/application repository → choose file and business-record link → reserve scoped upload session → validate type/size/quota/checksum → upload to quarantine → wait for required security verdict → on clean verdict commit asset/version/digest/storage reference → show available state.
**Access/share:** search folder/tag/business record → inspect metadata/version → reauthorize preview/download → create scoped internal share or explicitly enabled expiring external link → revoke/expire as needed.
**Governance:** inspect scan result, retention class, legal hold and lifecycle history → request governed archive/deletion. Quarantined/rejected content is never downloadable.

## Screen inventory
| Screen | Purpose |
|---|---|
| Repository home | Usage, folders, recent and shared assets |
| Folder / asset browser | Search, filter, tags and business links |
| Upload workspace | Upload queue, validation and quarantine state |
| Asset detail | Metadata, versions, digest and scan verdict |
| Preview / download | Reauthorized access to clean content |
| Sharing manager | Recipients, scope, expiry and revoke |
| Retention / audit | Archive, legal hold and lifecycle history |

## States
Upload reserved, uploading, expired session, checksum mismatch, invalid type, quota exceeded, quarantined, scanning, clean, suspicious, rejected, storage unavailable, permission revoked, share expired, legal hold and deletion pending. A successful byte transfer is not proof that the asset is available.

## Responsive behavior
Desktop: folder tree, asset table and detail pane. Tablet: collapsible folder tree and stacked asset detail. Mobile: folder selector, asset cards, upload progress and full-screen preview; permission and scan states remain visible.

## Accessibility / review
Keyboard-operable upload and folder navigation, labelled progress and scan announcements, accessible file metadata, descriptive download names, focus management in preview, non-color verdict labels and contrast/touch-target review. Every access must be reauthorized server-side.

## Scope note
The general repository includes quarantine and security scanning. **POS/till scanner integration and its device-specific UX are a later deployment use case and are not designed as an immediate release requirement.**

## Assets
SVGs are editable vector sources, not native design projects. PNG/PDF exports, rendered review and owner/security approval remain outstanding.
