# F-012 — Customer Asset Repository and File Sharing

**Priority:** P1  
**Historical planning baseline:** 35% — partial technical foundation described in historical tracker; not release-certified.

## Purpose

Provide a secure common repository for customer application files: upload, organize, manage, share, preview, download, version, retain and audit business-critical assets. Files may include contracts, student records, project documents, invoices, customer evidence and identity documents.

## Business outcomes

- Common repository across EPER capability families.
- Tenant/application-bound storage and business-record association.
- Folders, categories, tags, metadata, search and version history.
- Quarantine and security scanning before availability.
- Reauthorization for preview/download and controlled sharing.
- Integrity digests and lifecycle audit.
- Responsive desktop/tablet/mobile experience.

## Scope and boundaries

Upload reservations, validation, expiry, idempotency, storage references, organization, scanning/quarantine/verdict, preview, download, internal sharing, optional expiring external links, versioning, retention, archive, revoke, governed deletion and audit.

F-012 owns asset lifecycle and file-access governance; it does not replace business records or make every uploaded file trusted. **Scanner-specific POS behavior is a future deployment use case, not a general EPER requirement at this stage.** General file-security scanning remains in scope.

## Roles

Platform Admin (global policies/quotas); Customer Admin (tenant/application repository); Contributor (upload/organize/update); Viewer (authorized preview/download); Auditor (history/evidence); Support Engineer (approved time-bound access); Background Worker (validation/scanning/lifecycle).

Customer Admin must not inherit Platform Admin privileges.

## End-to-end lifecycle

1. Resolve actor, tenant, application, role and requested operation.
2. Authorize and audit the decision.
3. Reserve scoped upload session with expiry, idempotency key and expected metadata.
4. Validate type, size, quota, checksum and policy.
5. Upload bytes into isolated quarantine.
6. Verify integrity and run required security scan.
7. Clean verdict proceeds; suspicious remains quarantined; rejected remains inaccessible.
8. Commit metadata, version, digest, storage reference and lifecycle state.
9. Search, preview, download or share only after fresh authorization.
10. Revoke grants, expire links, enforce retention/legal hold and govern deletion.
11. Audit every lifecycle transition.

## Functional requirements

- Single/multiple uploads; resumable/multipart where adapter supports.
- Reservation expiry and idempotency for create, complete and retries.
- SHA-256 integrity verification; no duplicate logical asset creation.
- MIME/type, size, quota and content validation; reject incomplete/expired sessions.
- New uploads remain inaccessible until required checks complete.
- Folders, categories, tags, custom metadata, search/filter, favorites and shared-with-me.
- Business-record links and immutable version history.
- Reauthorize every preview/download; stale permissions cannot retain access.
- Internal user/group/role sharing; external links only if explicitly enabled, scoped, expiring and revocable.
- Prevent access to quarantined/rejected content; defend path traversal, MIME spoofing and malicious archives.
- Retention classes, archive, legal hold and governed purge.
- Audit upload, scan, preview, download, share, revoke, version and deletion.

## Illustrative API surface

`POST /api/assets/upload-sessions`; `PUT /api/assets/upload-sessions/{id}/content`; `POST /api/assets/upload-sessions/{id}/complete`; `GET /api/assets`; `GET /api/assets/{assetId}`; `GET /api/assets/{assetId}/versions`; `POST /api/assets/{assetId}/preview`; `POST /api/assets/{assetId}/download`; `POST /api/assets/{assetId}/shares`; `DELETE /api/assets/{assetId}/shares/{shareId}`.

Illustrative only; reconcile with canonical router.

## Data concepts

Asset, AssetVersion, UploadSession, StorageObjectReference, AssetFolder, AssetTag, AssetMetadata, ScanJob, ScanVerdict, AssetGrant, ShareLink, RetentionPolicy, LegalHold, AssetAuditEvent and BusinessRecordAssetLink. Tenant/application scope and integrity digest must be explicit.

## Security and failure handling

Quarantine by default; fail closed on scanner outage or unknown verdict; isolate storage by tenant/application policy; use short-lived scoped delivery; reauthorize at access time; verify object digest; prevent path traversal and content-type spoofing; audit denied access; preserve legal holds; prevent storage keys/URLs from leaking.

## Application scenarios

School ERP: admission forms, student records, certificates and fee evidence. Construction ERP: drawings, contracts, BOQs, site photos and inspections. E-commerce: product media, supplier documents and invoices. CRM/SaaS: proposals and onboarding. HR ERP: restricted employee records. Events: speaker and attendee submissions. Professional services: deliverables and approvals. Platform operations: controlled support evidence.

## Validation catalogue

38 proposed tests, not executed: authorization/tenant isolation; reservation expiry/idempotency/checksum; MIME spoofing/type/size/quota; malware/scanner outage/quarantine; download revocation/signed URL expiry/object tampering/path traversal; preview/version/digest; share scope/expiry/revocation/external-link policy; legal hold/retention/audit failure; concurrent completion/worker recovery/storage outage; mobile/accessibility/backup restoration.

## Acceptance criteria

Prove tenant/application isolation at API and storage boundaries; reservation expiry/idempotency; checksums; inaccessible quarantine/rejected files; clean verdict release; fresh authorization for preview/download; least-privilege revocable sharing; verifiable versions/digests; retention/legal-hold protection; lifecycle audit; responsive/browser evidence; exact-head CI and independent review.

## Historical engineering references

Historical tracker associated PRs #386, #393, #394, #399 and #452 with asset-repository work, with PR #386 as a consolidation target. This is historical context only, not current GitHub status or proof of merge. Verify current-main integration and migrations independently.

## Open decisions

Initial object-storage adapter; max file size/quota/types; preview types; scanner and release authority; external sharing launch policy; reservation/share expiry; retention by category; versioning/storage-cost policy; mandatory business-record references; backup and recovery objectives.

## Dependencies

F-001 routing; F-002 tenant/application administration; F-004 RBAC; F-009 audit/evidence; F-013 encrypted payload/worker runtime; PostgreSQL and object-storage abstraction.

## Governance

35% historical baseline retained. No code changes, migrations, merges, deployments or chargeable cloud resources authorized. Business UAT: **HOLD — NOT AUTHORIZED**.
