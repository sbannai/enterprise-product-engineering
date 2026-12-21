# F-001 — User Design-Input Consolidation

**Recorded:** 21-Dec-2026  
**Branch:** `docs/eper-functionalities-46`  
**Status:** User design direction captured; formal domain-owner approval and independent review remain pending where required.  
**Scope:** Application authority and roles; audit evidence and disciplinary process; Customer–Application–Client hierarchy; asset storage; meeting-provider choice; subscription exit, archival and closure.  
**Authority boundary:** This record captures the user's answers in the design discussion. It does not claim that Security, Data, Audit, Legal, Product or Architecture owners have separately approved the decisions. It does not authorize implementation, migration, cloud provisioning, data deletion, production retention changes or UAT.

## 1. How to read this record

- **User direction:** A position explicitly stated or selected by the user during the discussion.
- **Needs owner/policy confirmation:** The design direction is captured, but operational, legal, security or technical details still need the appropriate owner to approve them.
- **Not decided:** No choice was made; do not fill the gap by assumption.

This record is a consolidation of the discussion, not a claim that all Level 3 decision gates are closed.

## 2. Authority and user-role model

### 2.1 Four levels

| Level | Role | User direction |
|---|---|---|
| 1 | Super Admin | Product-level authority. Defines the master collection of limits and the powers that can be granted to Application Admins. |
| 2 | Application Admin | Highest authority within its application, within the powers granted by Super Admin. Configures the application, creates user types/roles and defines their permissions. |
| 3 | Manager | Manages day-to-day application operations and users within the permissions configured by Application Admin. |
| 4 | General User | Uses business functions and cannot create or change application rules. |

The Super Admin's master collection is a set of limits/capabilities, not a requirement for Super Admin to create every application role. If a needed permission is absent, Application Admin may add an application-specific permission. It remains limited by the maximum authority/security boundaries granted by Super Admin and does not automatically become available to other applications.

An Application Admin cannot increase their own authority. They must request additional authority from Super Admin, who decides whether to grant it.

### 2.2 Role and user administration

- Application Admin defines the application roles and each role's permissions.
- Application Admin defines Manager roles and their permissions.
- Managers cannot create Manager accounts; requests for additional Managers go to Application Admin.
- Managers can create General User accounts using existing roles and permissions already configured by Application Admin.
- Managers can assign and remove existing roles on individual General User accounts. This does not give Managers permission to create, delete or change application-level role definitions.
- Managers can deactivate General Users. They cannot deactivate the Application Admin or other Managers.
- If a Manager needs a permission that is not present in a role, the Manager requests it from Application Admin. Application Admin decides whether to update the role.
- When Application Admin changes a role's permissions, the change applies automatically to all existing and future users assigned to that role.
- When a user's role assignment changes, the old role's permissions are removed and the new role's permissions are applied.
- One user may hold multiple roles in the same application under one login. There is no primary/secondary role hierarchy and no role-switching requirement.
- The user's effective permissions are the combined permissions of the assigned roles.
- When more than one assigned role permits an action, the audit record must identify all roles and permissions that authorised that action. The purpose is to explain the basis for authorisation, not merely list the employee's roles.

**Still needs a precise policy decision:** the discussion did not settle the general conflict rule for a permission allowed by one role and explicitly denied by another. Do not infer allow-wins or deny-wins from the multiple-role decision. Record the policy as an open D-006 item.

## 3. Audit records and evidence

### 3.1 Immutability

The user's direction is that no one, including Super Admin, may edit or delete an existing audit entry. If information needs correction, create a separate correction entry linked to the original. Preserve the original entry and record who made the correction, when and why.

Deleting a user, role or application must not rewrite historical audit records. Historical records are retained under an approved retention policy.

### 3.2 Access and investigation

- Application Admin has full application audit access.
- Managers access audit records through the application menu so they can investigate activity across the application, including activity outside their own department.
- The Application Admin configures the audit-menu/access controls. The detailed permission model must preserve the user's stated need for Managers to investigate application-wide activity.
- Audit-log reads, searches, exports and verification attempts must themselves be recorded.

### 3.3 Export and external verification

- Managers may export audit records in Excel and PDF.
- Exported evidence must be protected against undetected modification. Ordinary file-format restrictions alone are not sufficient; integrity must be verifiable.
- Every export receives a unique reference and digital integrity verification information, such as a cryptographic digest and/or digital signature.
- The exported evidence must be verifiable by an external recipient without an EPER login.
- The external verifier may view the complete contents of the specific report being verified, including relevant employee details. Verification must not expose unrelated EPER records.
- The Manager shares the report and a separate verification code with the external auditor.
- EPER records every verification attempt, successful or unsuccessful, including report reference, time, identity where provided/verified, organisation where provided, result and available failure reason.
- Application Admin defines the maximum external-link validity period. The Manager selects the validity period when sharing, within that maximum.
- Early revocation normally requires Application Admin approval. If Application Admin is unavailable, a Manager may revoke access immediately as an emergency action, with a mandatory reason. EPER notifies Application Admin and requires a subsequent review.
- If Application Admin disagrees with an emergency revocation, the original access remains revoked. Any renewed access requires a new sharing request, new reference/link/code and new audit record. The old access is not silently restored.

### 3.4 Retention and evidence custody

- Super Admin defines a minimum retention baseline; Application Admin may choose a longer period.
- Audit entries may need long-term retention or individual archival because an employee action may later be scrutinised.
- Retention, legal-hold, archive custody, backup, restore and final-disposition details still require Data/Audit/Legal owner approval. The discussion does not override applicable law or an authorised legal hold.

## 4. Investigation and disciplinary process

- During an investigation, the Application Manager decides whether the employee is notified. Confidentiality of an investigation may require no notification at that stage.
- If disciplinary action is taken, the employee must be notified. Notification may be verbal or written according to company rules, and the notification must be recorded.
- Application Admin defines which Managers are authorised to initiate disciplinary action.
- Super Admin provides a standard collection of disciplinary action types. Application Admin may add application-specific/company-specific types and controls which Managers may use them.
- An employee must be given an opportunity to respond in writing or verbally.
- A verbal response must be recorded with cross-verification: a Manager associated with the matter and a Manager from a different department. The witness to the recording must also be identified in the record.
- Application Admin selects the independent Manager from a different department; the Manager handling the matter does not select or replace that independent Manager.
- If the employee declines to respond, record the refusal, date/time and participating Manager/witness details. The employee may submit a later response. Refusal alone is not an admission of wrongdoing.
- Application Admin defines the employee response period according to company rules.
- Application Admin defines the appeal process, submission deadline and authorised reviewers.
- An appeal must be reviewed by someone who did not participate in the original investigation or decision.
- If Application Admin was involved in the original decision, the organisation must define and record an alternative independent reviewer. The discussion set a 10-day period after the appeal is raised for Application Admin to appoint the reviewer.
- If the 10-day appointment deadline is missed, EPER marks the appeal overdue, notifies Application Admin and the organisation's designated authority, and keeps the appeal pending until a reviewer is appointed. The system must not decide the appeal automatically.

**Still needs owner/policy confirmation:** disciplinary due-process requirements, permitted disclosure, response/appeal timelines beyond the 10-day reviewer-appointment rule, external legal requirements, and the exact authority of each Manager must be aligned with the organisation's policies and applicable law.

## 5. Customer–Application–Client hierarchy

The user confirmed this structure:

- One Customer can have multiple Applications.
- Each Application can have multiple Clients.
- Each Client has one central identity across applications, but separate application membership/account records, permissions and asset folders for each subscribed Application.
- A Client may subscribe to multiple Applications.
- Client data and assets must remain separated between Applications.

Conceptually:

```text
Customer
├── Application A
│   ├── Client 1 (application account + assets)
│   ├── Client 2 (application account + assets)
│   └── Client 3 (application account + assets)
└── Application B
    ├── Client 1 (separate application account + assets)
    └── Client 4 (application account + assets)
```

The shared Client identity does not mean shared application permissions, business records or asset folders.

## 6. Documents, videos and storage

The user described two storage arrangements:

1. **Customer-provided storage:** The Customer uses its own storage for its assets and provides the access needed for the application.
2. **EPER-provided/general storage:** EPER maintains a general storage arrangement, organised by Application and then by each Client's account folder. Application-specific assets remain within the relevant Application; Client-specific assets remain in that Client's folder.

The exact supported storage providers, credential-handling model, access scopes, encryption, backup, deletion propagation, provider outage behavior and cost/ownership model were not selected in this discussion. Do not assume AWS S3, Azure, Google Drive or Dropbox support has been approved merely because those providers were mentioned in the earlier issue description.

## 7. Video meeting integrations

- The Client chooses whether to use Google Meet, Zoom or Microsoft Teams.
- If no meeting platform is selected, the Client receives no product-specific meeting integration.
- If the Client wants integration, the Client supplies the selected application/account access and credentials so meetings can be conducted through that Client's account.
- The chosen provider/account is Client-controlled rather than automatically imposed by EPER.

Credential storage, OAuth versus password-based access, delegated consent, meeting creation permissions, revocation, provider-specific API capability and security review remain open technical decisions. EPER must not request or store raw credentials until the approved secure integration design is defined.

## 8. Unsubscription, archive, reactivation and purge

### 8.1 Temporary unsubscription from one Application

- Deactivate the Client's access to that Application.
- Keep other Application subscriptions active and unaffected.
- Retain the unsubscribed Application's data and assets for one year in flat-file archive form.
- During that one-year period, the Client may reactivate and have the archived account/assets restored.
- At the end of one year without reactivation, prepare a complete backup for handover to the Customer/Client as appropriate.
- Notify the recipient that the backup is ready and provide a final 15-day collection period.
- If the backup is collected, record handover and purge the EPER-held data/assets.
- If it is not collected within the final 15 days, purge and record the uncollected handover and disposition.

### 8.2 Permanent exit

Permanent closure is different from temporary unsubscription:

- Deactivate the relevant Application or Client access.
- Prepare the complete data backup.
- Hand the backup to the appropriate Customer/Client and obtain acknowledgement.
- After successful handover, immediately purge the corresponding EPER-held application/client data and assets.
- If the backup is not collected, provide the final 15-day collection period, then purge and record the outcome.

The purge scope must be exact: application-level closure affects that Application's data; client-level closure affects that Client's data within the relevant Application. Other Applications and Clients must not be affected.

## 9. Permanent closure authority and holds

- **Application-level closure:** Application Admin requests permanent closure from Super Admin.
- **Client-level closure:** Client requests permanent closure from Application Admin.
- Application Admin may place a Client closure request on hold for outstanding payments, disputes, pending business transactions or other recorded matters.
- Client is informed of the hold and reason unless confidentiality or legal restrictions prevent disclosure. Any restriction on disclosure must be recorded.
- A hold must be reviewed by Application Admin every 30 days. The review outcome and reason to continue or release the hold are recorded.
- If a 30-day review is missed, EPER marks the hold overdue, notifies Application Admin and the organisation's designated authority, and keeps the request on hold. No automatic purge occurs while the hold remains active.

## 10. Open details — do not infer

The discussion did not settle:
- Allow/deny conflict precedence when multiple roles are assigned.
- Exact permission conflict and sensitive-action policy.
- Exact external storage providers and provider-specific integration scope.
- Credential/OAuth and token lifecycle for storage and meeting providers.
- File formats, encryption, key custody and restore proof for the one-year flat-file archive.
- The exact backup package format, delivery channel, encryption, acknowledgement method and proof of successful handover.
- The exact purge scope across replicas, caches, backups, exports and third-party processors.
- How statutory retention, legal holds and investigation holds interact with the requested one-year purge.
- Detailed retention periods for audit evidence by category and jurisdiction.
- Whether the 10-day appeal reviewer appointment period is calendar days or business days.
- Disciplinary and appeal rules required by each organisation's policy and applicable law.

## 11. Decision-register mapping and next work

This user input informs, but does not itself close, the following existing F-001 decision gates:

| Decision | Relevance of this discussion | Status remains |
|---|---|---|
| D-004 — Approval and separation of duties | Manager authority, disciplinary initiation, independent response recording and appeal separation | PENDING |
| D-006 — Canonical RBAC and entitlement boundary | Four-level hierarchy, application-defined roles, multi-role assignments, permission changes and audit access | PENDING |
| D-007 — API contract authority and conformance | External storage and meeting-provider integration contracts | PENDING |
| D-009 — Capability data scope | Customer/Application/Client ownership, per-application Client membership and asset isolation | PENDING |
| D-013 — Audit coverage and evidence custody | Immutable audit evidence, access/export, verification, retention, archive and purge | PENDING |
| D-014 — Recovery authority and compensation | Archive restoration/reactivation and closure recovery boundaries | PENDING |
| D-010 — Reporting ownership and lineage | Audit-report exports and verification metadata, where treated as governed reports | PENDING |

No existing decision is marked approved or closed by this consolidation. The appropriate Product, Security, Data, Audit, Legal, Integration and Operations owners must review the relevant sections and record their own dispositions. No code, database, migration, cloud resource, retention operation, data purge or UAT action is authorized by this document.


## 7.1 Clarification — Customer-selected external storage provider

**User clarification recorded:** Customers choose from the storage-provider options made available by EPER and connect their selected provider using their own credentials/authorization. EPER must not silently choose a provider on the Customer's behalf.

Design implications:
- EPER maintains a governed catalogue of supported storage-provider options.
- The Customer selects from that catalogue and authorizes the connection to the Customer's own storage account.
- The integration must use a secure delegated-authorization/credential-handling design; credentials, tokens and secrets must not be exposed to ordinary application users or placed in logs.
- Provider connection, scope, ownership, revocation, rotation, expiry, failure and audit behavior must be defined.
- Storage access must preserve Customer, Application and Client boundaries and the agreed per-Application/per-Client folder separation.
- EPER-provided storage remains a distinct alternative, not an implicit fallback or migration destination.
- Provider availability and capabilities may differ; the supported catalogue and provider-specific limitations must be visible before the Customer selects a provider.

**Still pending:** the initial provider catalogue, whether a provider may be selected per Customer or per Application, delegated OAuth/API scopes, secret custody, token lifecycle, folder provisioning, provider outage behavior, backup/restore, cost allocation and data-location constraints. This clarification does not approve any particular provider or authorize credential collection or integration implementation.


### Storage-provider selection scope — user decision, 21-Dec-2026

**User-selected option C:** A Customer may choose either:
1. One storage provider connection for the Customer account, available for use by its Applications; or
2. Separate storage-provider connections for individual Applications.

This is a choice of connection scope, not permission to combine application data. Application and Client asset folders, access permissions, authorization checks and audit attribution remain separated according to their respective Customer/Application/Client boundaries. A shared provider connection must not create cross-application data visibility.

The exact mechanics for inheriting a Customer-level connection, overriding it at Application level, managing credentials and revoking a connection while other Applications still use it require technical/security owner review. No provider connection or credential operation is authorized by this design decision.

### Storage connection failure behavior — user decision, 21-Dec-2026

**User-selected option C:** If a Customer- or Application-level storage connection expires, is revoked or becomes unavailable, EPER must notify the Customer and stop the affected storage operations. EPER must not silently fail over to EPER-provided storage or another provider. Existing data remains in its current provider/location and is not moved or deleted as a result of the connection failure. Operations resume only after the connection is restored and validated. Applications with separate, unaffected connections may continue operating normally. The exact retry policy, notification channels, connection health validation, queued-operation handling and recovery audit events require technical/security owner definition.

### Interrupted upload handling — user decision, 21-Dec-2026

**User-selected option C:** When a storage connection fails during an upload, retain the upload as an incomplete operation; do not mark it successful. Resume only after the connection is restored and validated, then verify upload integrity before marking completion. Retries must be idempotent so repeated attempts do not create duplicate files. Preserve operation status and failure/recovery history for audit. The retention period for incomplete upload data, resumability protocol, checksum algorithm, idempotency-key scope, conflict handling and cleanup policy require technical/security owner definition.

### Expiry and cleanup of incomplete uploads — user decision, 21-Dec-2026

**User-selected option C:** Retain incomplete uploads for a configurable period. Notify the Customer before expiry and allow retry during the retention window. After expiry, delete only the expired temporary/incomplete upload data and record the cleanup outcome. Completed files must never be deleted by this incomplete-upload cleanup process. The default/configurable retention bounds, notice timing and channels, exception/hold handling, cleanup retry behavior, and audit evidence fields require technical, security and data-retention owner definition.

### Authority for incomplete-upload retention period — user decision, 21-Dec-2026

**User-selected option C:** Super Admin defines the permitted minimum and maximum retention bounds for incomplete uploads. Application Admin selects the retention period for the Application within those bounds. Customers receive advance notice before incomplete-upload data expires. The exact global bounds, whether policy may vary by provider or data class, notice lead time/channels, and exception/hold authority require authorized policy, security and data-retention owner decisions. Application Admin cannot exceed Super Admin's permitted range.

### Customer ownership and lifecycle control of stored assets and video-call data — user clarification, 21-Dec-2026

**User clarification:** Where a Customer provides or connects its own storage/assets for EPER use, Customer-owned content must remain in the Customer's storage/assets and the Customer decides what happens to it, including retention, archival, deletion or movement. EPER must not independently delete, relocate or otherwise dispose of Customer-owned content. This rule applies to completed files and to any incomplete upload content that has already been written into Customer-controlled storage; the previously selected configurable expiry/cleanup policy must not be interpreted as permission for EPER to delete content from Customer storage. Any EPER-managed temporary staging data, transfer metadata or technical logs must be clearly distinguished from Customer-owned content, and their separate lifecycle must be defined without altering Customer assets.

For video meetings, meeting content such as recordings must remain under the Customer's chosen storage and retention controls. EPER must not assume authority to record, retain, move or delete meeting content. Recording capability, consent/notice, storage destination, provider permissions and lifecycle behavior require explicit Customer choice and applicable policy/legal/security review.

### Video-call recording ownership and EPER recording tariff — user decision, 21-Dec-2026

**User decision:** Video-call recordings are stored in the Customer's assets/storage and remain under the Customer's control. If the Customer wants EPER to provide/perform the recording capability, that capability is subject to a change to the applicable tariff plan. EPER must not assume recording is included in the standard plan or start recording without the Customer's explicit choice and applicable plan entitlement. The recording destination remains within the Customer's asset domain unless the Customer explicitly approves a different arrangement. Recording consent/participant notice, provider capability, storage authorization, access controls, tariff definition, billing effective date, retention and deletion controls require product, legal, security and commercial owner specification.

### Video-call provider subscription responsibility — user decision, 21-Dec-2026

**User-selected option A:** The Customer pays the video-call provider (for example, Google Meet, Zoom or Microsoft Teams) directly through the Customer's own provider account. The Customer is responsible for the provider subscription, charges and account relationship. EPER's integration uses the Customer-authorized provider account; EPER does not bundle or assume responsibility for the provider subscription charge under this decision. Any separate EPER tariff for EPER-provided recording capability remains distinct from the third-party provider subscription. Provider-specific plan requirements, API limitations and authorization scopes require technical/commercial validation.

### Video-meeting initiation authority — user decision, 21-Dec-2026

**User-selected option A:** Any Application user may initiate a video meeting when their assigned role permissions authorize the relevant action. Meeting initiation follows the existing Application role-based access model; it is not restricted by default to Managers or Application Admins. The specific permission granularity (schedule, start, invite, manage and end meetings), default role grants and audit events must be defined in the Application's role/permission configuration and reviewed by the authorized Application Admin.

### Video-meeting role permissions — user decision, 21-Dec-2026

**User-selected option C:** Application Admin configures which existing Application roles may schedule, initiate/start and manage video meetings. These permissions are governed by the Application's role model and must respect the authority boundaries already established for Application Admins, Managers and General Users. Meeting permissions are assigned to roles, not granted as an implicit provider-wide privilege. The exact permission actions (schedule, start, invite, admit, mute/remove participants, end, manage settings and access recordings), role defaults, delegation and audit events require detailed specification and review.

### External video-meeting invitations — user decision, 21-Dec-2026

**User-selected option C:** Application Admin configures, by existing Application role, which users may invite external participants to video meetings, including whether participants outside the Application may join. External-invitation permissions must be explicit and separate from general meeting scheduling/starting permissions. Invitation and relevant participant-join events must be auditable. Exact external-participant categories, domain restrictions, guest identity/verification, waiting-room/admission controls, invitation expiry, participant data handling and audit fields require detailed specification and security/privacy review.

### Video-meeting recording authorization and policy — user decision, 21-Dec-2026

**User-selected option C:** Application Admin defines the Application's permitted recording policy. However, EPER must not record a meeting unless the Customer has explicitly authorized EPER recording and the applicable EPER recording tariff entitlement is active. Both conditions are required in addition to any applicable meeting-level authorization and participant consent/notice requirements. Recordings remain in the Customer's asset/storage domain and under Customer control, consistent with the Customer asset lifecycle decision. Application policy or an organizer's action alone cannot substitute for Customer authorization or paid-plan entitlement. The exact authorization evidence, renewal/revocation behavior, meeting-level controls, participant consent/notice, tariff activation/deactivation and audit events require product, legal, security and commercial specification.

### Cancellation timing for EPER recording tariff — user decision, 21-Dec-2026

**User-selected option 3:** The Customer may choose immediate cancellation or cancellation at the end of the current billing period. However, the consequences and terms for immediate cancellation depend on the elapsed time since the Customer account was created. The applicable account-age thresholds, resulting cancellation terms (including any fee, refund, credit, notice or restriction), and whether account age is measured from original Customer account creation or another explicitly defined account event are not yet specified and must not be inferred. On cancellation, EPER recording entitlement ends at the applicable effective timestamp; existing recordings remain in Customer assets and under Customer control, and EPER does not delete or relocate them.

### Immediate cancellation refund basis for EPER recording tariff — user clarification, 21-Dec-2026

**User clarification:** For immediate cancellation, any eligible refund is to be determined based on the value of work EPER has already performed/delivered for the Customer. The Customer's account age may be relevant context, but must not by itself create an arbitrary penalty or determine the refund. The refund assessment must recognize the value of work completed and the amount paid, then initiate the refund of the remaining eligible amount under the agreed policy. The valuation method, work/evidence categories, treatment of partially completed work, third-party/non-recoverable costs, taxes, applicable consumer/contract requirements, approval authority and refund-processing timeline remain to be defined by authorized product, finance, legal and commercial owners. Do not invent a percentage, fee, tenure bracket or automatic pro-rata formula. Existing recordings remain in Customer assets and under Customer control after cancellation.

### Customer account-tenure bands for immediate cancellation assessment — user direction, 21-Dec-2026

The immediate-cancellation assessment will classify Customer account tenure from the original Customer account-creation timestamp using these bands:
1. **Under 3 months:** from account creation until before the 3-calendar-month anniversary.
2. **3 months to under 12 months:** from the 3-calendar-month anniversary until before the 12-calendar-month anniversary.
3. **12 months or more:** from the 12-calendar-month anniversary onward.

Calculate the bands using calendar-month anniversaries in the Customer account's authoritative creation timestamp/time zone policy; do not approximate months as fixed 30-day periods. These bands are assessment context only. They do not establish automatic refund percentages, fees, forfeitures or penalties, and do not replace the approved principle that the refund assessment recognizes the value of work EPER has actually performed/delivered and the amount paid. The evidence-based valuation method and any distinct treatment justified for each band require authorized product, finance, legal and commercial approval before operational use.

### Customer-tenure refund percentages for immediate recording-tariff cancellation — user direction, 21-Dec-2026

The user supplied the following tenure-linked refund percentages for immediate cancellation of the EPER recording tariff:
- **3 months: 75% refund**
- **6 months: 50% refund**
- **9 months: 25% refund**

These are recorded as the user's stated milestone percentages. The calculation base is not yet confirmed (for example, total tariff amount paid versus amount remaining after valuation of work performed/delivered). The treatment before the 3-month point, after the 9-month point, at exact boundary dates, for partial billing periods, and whether the percentages are fixed milestone bands or interpolated values also remains unresolved. Do not infer missing rates or calculation rules. Reconcile this schedule with the previously stated principle that EPER values work performed/delivered before determining an eligible refund; the interaction between the percentage schedule and work valuation requires explicit user confirmation and authorized finance/legal/commercial review before operational use.

### Immediate recording-tariff cancellation refund schedule — user clarification, 21-Dec-2026

**Superseding the earlier milestone-only percentages, the user specified these refund bands for immediate cancellation:**
- **0 to 3 months:** 25%
- **Over 3 to 6 months:** 50%
- **Over 6 to 9 months:** 75%
- **Over 9 to 12 months:** 0%

**Upper-bound rule:** Always apply the band corresponding to the nearest upper tenure limit. Determine the Customer's elapsed account tenure from the original account-creation timestamp and map it to the next upper boundary (3, 6, 9 or 12 months); do not round down to the previous completed bracket. The exact treatment at boundary instants and the calendar-month/time-zone calculation must be defined consistently in the implementation specification.

This schedule supersedes the earlier standalone entries of 3 months = 75%, 6 months = 50% and 9 months = 25%. The percentage base remains unconfirmed (total eligible tariff amount paid versus an amount adjusted for the value of work delivered). The earlier principle that EPER's delivered work is valued must be reconciled with this explicit percentage schedule; do not invent an additional deduction or combine the two methods without user confirmation. This policy is for immediate cancellation; end-of-billing-period cancellation remains a separate choice.

### Scope of immediate-cancellation refund schedule — user clarification, 21-Dec-2026

**User clarification:** The tenure-based refund schedule (0–3 months: 25%; over 3–6 months: 50%; over 6–9 months: 75%; over 9–12 months: 0%, using the nearest upper tenure limit) applies **only to the EPER video-recording tariff/capability**. It does not apply to the Customer's base EPER subscription, other EPER modules/services, or third-party video-meeting provider subscriptions (which the Customer pays directly). Do not calculate a refund against the total EPER account invoice or unrelated services. The amount base and how the separately stated value-of-work assessment applies within the video-recording tariff refund remain to be explicitly specified; do not assume a deduction or double-count work value.


### Separate charges for video-recording-related work — 21-Dec-2026

The user clarified that the work activities identified during the immediate-cancellation discussion are **chargeable invariably**. They are not to be treated as complimentary work or automatically absorbed into the video-recording tariff refund. The tenure-based refund schedule remains scoped only to the EPER Video Recording Tariff; charges for the applicable work activities must be treated separately, and cancellation does not by itself waive those charges.

The activity categories discussed were initial setup, provider integration and validation, Application recording-permission configuration, recording operations, storage integration and validation, technical support, and agreed recording-related deliverables. The exact service catalogue, prices/rates, when each charge is triggered, whether any activity is bundled or recurring, evidence of work, invoicing/tax treatment, and how charges already paid are reconciled with a refund remain to be specified by the authorized Product/Finance/Commercial/Legal owners. Do not invent amounts or deduct the same work value twice. This clarification does not approve a price list or billing implementation.


### Refundability boundary between the two recording-related components — 21-Dec-2026

The user clarified that, of the two components discussed for the EPER video-recording service, **only the Video Recording Tariff is refundable** under the applicable cancellation/refund policy. Charges for the separately chargeable work activities are **non-refundable**. Cancellation does not make setup, integration, configuration, recording operations, storage integration, support or other agreed work-activity charges refundable.

Accordingly, keep the two financial components distinct:
1. **Video Recording Tariff:** the only refundable component; the previously recorded immediate-cancellation tenure schedule applies only to this tariff, subject to the remaining calculation/billing details and authorized policy review.
2. **Work-activity charges:** separately chargeable and non-refundable.

Do not apply the refund percentages to work-activity charges, the overall EPER subscription, other modules/services or third-party provider subscriptions. The exact tariff refund base, treatment of taxes/credits/partial billing periods and invoicing/reconciliation remain to be specified by authorized Product/Finance/Commercial/Legal owners. This clarification does not approve prices or authorize billing implementation.


### Refund eligibility for cancellation at the end of the billing period — 21-Dec-2026

The user clarified that cancellation at the end of the current billing period **is also eligible for a refund of the Video Recording Tariff**. This is distinct from immediate cancellation. The refundability boundary remains unchanged: only the Video Recording Tariff is refundable; separately chargeable work-activity charges remain non-refundable.

The amount/formula for an end-of-billing-period cancellation has not yet been specified. Do not automatically reuse the immediate-cancellation tenure percentages or infer a pro-rata refund. The applicable refund base, effective date, unused-period treatment, tenure relevance and calculation method require explicit user direction and authorized commercial/finance/legal review. No refund amount can be calculated from this clarification alone.


### Same refund schedule for end-of-billing-period cancellation — 21-Dec-2026

The user confirmed that the **same tenure-based refund schedule** applies to cancellation effective at the end of the current billing period as applies to immediate cancellation. For both cancellation choices, the Video Recording Tariff refund bands are:
- 0–3 months: 25%;
- over 3–6 months: 50%;
- over 6–9 months: 75%;
- over 9–12 months: 0%.

Apply the nearest upper tenure limit, measured from original Customer account creation using calendar-month anniversaries under the authoritative timestamp/time-zone policy. Only the Video Recording Tariff is refundable; separately chargeable work-activity charges remain non-refundable. This confirmation establishes that the same schedule applies to both cancellation timings, but does not by itself settle the precise monetary calculation base, taxes/credits, partial billing-period treatment, or refund processing details. Do not invent those rules.


### Refund after 12 months of Customer account tenure — 21-Dec-2026

The user confirmed that once the Customer account has reached **12 months of tenure or more**, the refund percentage for the Video Recording Tariff is **0%**, for both immediate and end-of-billing-period cancellation. The same tenure schedule therefore has no refundable tariff percentage beyond the 12-month boundary. Separately chargeable work-activity charges remain non-refundable at all tenures.


### Tenure reference date for Video Recording Tariff refunds — 21-Dec-2026

The user confirmed that Customer tenure for the Video Recording Tariff refund schedule is measured from the **original Customer account creation date**, not from the date the Video Recording Tariff was first activated. This reference applies to both immediate and end-of-billing-period cancellation. Use calendar-month anniversaries from the original account-creation date; exact timestamp and timezone handling must be consistently specified.


### Tenure treatment despite Video Recording Tariff activation/deactivation — 21-Dec-2026

The user clarified that for cancellation at the end of a billing cycle, Video Recording Tariff activation and deactivation dates do **not** change the Customer-tenure calculation. Apply the refund schedule using the original Customer account creation date, irrespective of when the Video Recording Tariff was activated, deactivated, or reactivated. Temporary account/tariff inactivity does not reset or restart the original Customer-tenure clock. The same tenure reference remains the basis for the schedule; do not substitute tariff-active duration or aggregate active days. This does not independently define whether a charge is refundable for a period in which the tariff was not purchased or paid; refund is limited to eligible Video Recording Tariff amounts actually paid, subject to the approved policy and billing reconciliation.


### Refund eligibility for a newly purchased Video Recording Tariff — 21-Dec-2026

The user confirmed that if a Customer purchases the Video Recording Tariff again after a prior cancellation/refund, the new purchase carries its **own refund eligibility schedule** as part of the tariff. The prior tariff purchase's refund history does not consume or prevent the new purchase's tariff refund eligibility. Each purchase/term must therefore be separately identifiable for billing and refund accounting, while the tenure bands continue to use the original Customer account creation date as previously confirmed. Activation/deactivation dates do not reset Customer tenure; the new purchase has its own eligible tariff charges and refund record. Work-activity charges remain non-refundable. Detailed treatment of overlapping purchases, partial periods, credits and duplicate claims must be specified in the tariff/billing rules without allowing the same payment to be refunded twice.


### Automatic renewal of the Video Recording Tariff — 21-Dec-2026

The user clarified that the **Video Recording Tariff automatically renews at the end of each billing cycle**, unlike the Customer's account tariff. This is a distinct renewal rule for the Video Recording Tariff and must not be inferred from or coupled to the account-tariff renewal behavior.

Cancellation remains available under the previously agreed choices: immediate cancellation or cancellation effective at the end of the current billing cycle. The renewal design must therefore define how a Customer's cancellation instruction prevents the next automatic renewal, the cut-off for stopping a renewal, payment failure/retry behavior, notices and audit evidence. Those operational details are not yet specified. No assumption is made about automatic renewal of the account tariff.


### Renewal notice, conditional activation and collection with the account tariff — 21-Dec-2026

The user clarified the following for the Video Recording Tariff:
- EPER must notify the Customer before each automatic renewal, showing the applicable tariff amount and renewal/billing date.
- The Video Recording Tariff charge is collected together with the Customer's account-tariff payment. It remains a distinct Video Recording Tariff charge for entitlement, refund, invoice/accounting and reporting purposes; combined collection does not merge the two tariffs or extend the recording refund policy to the account tariff.
- The Video Recording Tariff is activated/charged only when the Customer requests the conferencing and recording capability. It is not a default charge for every Customer account.
- Once requested and activated, the Video Recording Tariff follows its own automatic billing-cycle renewal rule, unless cancelled under the agreed cancellation policy.

The precise meaning of the requested capability bundle (conferencing alone, recording alone, or conferencing plus recording), opt-in evidence, renewal-notice lead time/channel, amount disclosure, payment failure/retry and cancellation cut-off remain to be specified. Do not activate or charge the capability without the Customer's explicit request. The Customer's direct subscription charges to third-party meeting providers remain separate and are paid by the Customer to those providers.


### Cancellation stops Video Recording Tariff renewal without affecting account tariff — 21-Dec-2026

The user confirmed that when the Customer cancels the conferencing and recording capability, EPER must stop the next Video Recording Tariff automatic renewal. The Customer's main account tariff remains active and is not cancelled or changed by this action. The cancellation applies to the conferencing/recording capability and its distinct tariff only. The effective time follows the Customer's selected cancellation option (immediate or end of current billing cycle), with the previously agreed refund policy applied to eligible Video Recording Tariff payments. Other account services and subscriptions remain unaffected.


### Paid reactivation of conferencing and recording — 21-Dec-2026

The user clarified that after cancelling conferencing and recording, the Customer may activate the capability again by **paying the applicable Video Recording Tariff**. Reactivation is therefore not free and does not happen automatically. The main Customer account remains active throughout; the Customer does not need to create a new Customer account solely to reactivate the capability.

A reactivation creates a new paid Video Recording Tariff purchase/term with its own refund eligibility schedule, as previously confirmed. The refund tenure band continues to be determined from the original Customer account creation date. The applicable tariff amount, billing-cycle alignment, activation effective time and payment confirmation requirements must be defined in the tariff/billing contract. Work-activity charges remain separately chargeable and non-refundable.


### Conferencing and recording are one combined paid capability — 21-Dec-2026

The user confirmed that conferencing and recording are offered as **one combined capability** under the Video Recording Tariff. The Customer cannot purchase, activate, renew, cancel or reactivate conferencing separately from recording, or recording separately from conferencing. A Customer request and payment activate the combined capability; cancellation stops the combined capability's next tariff renewal (or takes effect immediately when that option is selected), without cancelling the main Customer account tariff. The combined capability's refund schedule and non-refundable work-activity charges remain as separately recorded.


### Conferencing-provider change requires Customer-provided assets and authorization — 21-Dec-2026

The user clarified that the Customer may change the single selected conferencing provider only after sharing/providing the required assets for the replacement provider. The provider change is therefore conditional on the Customer supplying the correct provider-specific assets and access/authorization required for the integration. EPER must validate that the required assets and authorization are present and usable before switching the active provider. Do not assume that sharing a provider name alone is sufficient, or that EPER may obtain or fabricate missing assets. The exact asset checklist, secure transfer/authorization method, validation criteria, transition timing, treatment of existing meetings/recordings and audit evidence remain to be specified. Existing Customer-owned recordings/assets must remain under Customer control and must not be moved or deleted as part of provider switching without explicit Customer authorization.


### Provider replacement sequence — old provider stops before new-provider validation — 21-Dec-2026

The user selected **Option B** for conferencing-provider changes: EPER stops the currently selected provider first; the replacement provider is activated only after its required Customer-provided assets and access/authorization have been validated. The old provider is not required to remain active while the replacement is being validated. This means a service interruption may occur between stopping the old provider and successful validation/activation of the replacement; do not promise uninterrupted service or automatic rollback. The Customer-owned recordings/assets remain under Customer control and must not be moved or deleted as part of this change without explicit Customer authorization. The precise stop/switch/activation states, failure handling if replacement validation fails, Customer notifications, treatment of in-flight meetings and audit evidence remain to be specified.


### Customer responsibility for replacement-provider validation failures — 21-Dec-2026

The user confirmed that troubleshooting a failed replacement-provider validation is the Customer's responsibility. EPER must display the validation failure and relevant technical error details and notify the Customer. EPER must not automatically reactivate the old provider, switch to another provider, or make further provider changes without Customer instruction. The replacement remains unavailable until the Customer resolves the issue and requests another validation attempt. EPER should provide actionable diagnostic information rather than leaving the Customer without an explanation. The exact error taxonomy, safe disclosure limits, notification channel and retry workflow remain to be specified.


### Scheduled meetings during conferencing-provider replacement — 21-Dec-2026

The user selected **Option B**. When the old conferencing provider is stopped, existing scheduled meeting records are retained; they are not automatically cancelled or deleted. Meetings that still depend on the old provider are marked unavailable until the Customer updates them for the replacement provider. EPER must not silently rewrite meeting links or migrate provider-specific meeting configuration. The Customer is responsible for updating the affected meetings. Define the exact unavailable status, Customer notification, update workflow, treatment of invitations already sent and audit events during detailed specification.


### Invitations already sent during conferencing-provider replacement — 21-Dec-2026

The user selected **Option A**. Invitations already sent to participants with the old provider's meeting link remain unchanged. EPER does not automatically amend, recall or resend those invitations. The Customer is responsible for communicating updated meeting details and sending replacement invitations where needed. Existing meeting records remain retained and marked unavailable until the Customer updates them for the replacement provider, as separately decided.


### Historical meeting records after conferencing-provider replacement — 21-Dec-2026

The user selected **Option A**. Retain historical meeting records associated with the old conferencing provider when the Customer switches providers. Provider replacement must not delete historical meeting records. This is distinct from the Customer-owned recordings and other meeting assets, which remain under Customer control and must not be moved or deleted without explicit Customer authorization. Retention duration, access permissions, export and audit requirements remain to be specified.


### Access to recording links — dual EPER and Customer-storage authorization — 21-Dec-2026

The user selected **Option C**. EPER and Customer storage permissions both govern access to recording links. The Application Admin controls which Application roles/users are permitted to access recordings through EPER. The Customer's storage permissions provide the final access check at the recording location. Access is permitted only when both controls allow it; an EPER permission must not bypass Customer storage authorization, and a storage link alone does not grant an EPER user permission. The recording remains in Customer-controlled storage; EPER retains the meeting record and link/reference rather than duplicating or moving the recording. Define permission synchronization/revocation behaviour, link security and expiry, access auditing, and handling of permission changes in detailed specification.


### Immediate denial when EPER recording permission is revoked — 21-Dec-2026

The user selected **Option A**. If the Application Admin removes or revokes a user's permission to access a recording through EPER, EPER must immediately block that user's access, even if Customer storage permissions would otherwise allow access. Recording access requires both EPER authorization and Customer storage authorization to remain valid. Neither permission can override a denial by the other. Define the enforcement point, cache/session invalidation, revocation propagation and audit evidence in detailed specification.


### Sharing recording links — recipient must pass both authorization checks — 21-Dec-2026

The user selected **Option B**. A user who can access a recording may copy and share its link with another person. Sharing the link does not grant access by itself. The recipient must independently be authorized through EPER for the relevant Application and pass the Customer storage permission check. Both checks must allow access; revocation or denial by either control blocks access. A forwarded link must not bypass authentication or authorization. Define recipient identity handling, link format and expiry, external-user eligibility, sharing audit events and abuse protections in detailed specification.


### Customer-authorized external recording recipients — 21-Dec-2026

The user selected **Option B**. A Customer may explicitly authorize an external person who is not a registered EPER Application user to access a recording. External access is not granted merely by sharing the link: the recipient must complete secure identity verification, be explicitly authorized by the Customer for the relevant recording or permitted scope, and pass the Customer storage permission check. EPER must enforce and record the Customer's external-recipient authorization and must not allow a forwarded link to bypass it. This is a defined exception to the ordinary registered-Application-user access path; it does not remove the dual-control principle. Specify who within the Customer may authorize external recipients, authorization scope and expiry, identity-verification method, revocation, access auditing and storage-provider constraints.


### Automatic expiry of external recording access — 21-Dec-2026

The user selected **Option A**. External-recipient access to a recording must expire automatically after a duration specified by the Customer when granting access. The authorization must not remain open-ended. The Customer may revoke access before expiry; expiry and revocation both terminate the external recipient's access. Define permitted minimum/maximum duration, whether reauthorization is possible, expiry-time semantics, notification behaviour and audit evidence in detailed specification.


### No advance reminder to external recipient before recording-access expiry — 21-Dec-2026

The user selected **Option B**. EPER does not send an advance reminder to the external recipient before their recording access expires. Access ends automatically at the Customer-defined expiry time. This does not prevent EPER from notifying the Customer or recording the expiry event where required by the agreed workflow; Customer-facing notification requirements remain separate and are not decided by this choice.


### External recording authorization limited to one recording — 21-Dec-2026

The user selected **Option A**. Each external-recipient authorization applies to one specific recording only. It does not automatically grant access to other recordings from the same meeting, other meetings or future recordings. Separate authorization is required for each additional recording. Existing requirements for secure identity verification, Customer storage authorization, Customer-defined automatic expiry and revocation continue to apply.


### External recipient may download an authorized recording — 21-Dec-2026

The user selected **Option A**. An external recipient who has been explicitly authorized for a specific recording may download that recording while the authorization remains valid. Download permission does not extend to any other recording and does not bypass secure identity verification, EPER authorization, Customer storage permissions, Customer-defined expiry or early revocation. Define download delivery method, protection of downloaded copies, watermarking or other controls, and whether Customer policy can disable download in detailed specification. Access expiry/revocation governs future access through EPER; it cannot by itself guarantee deletion or retrieval of a copy already downloaded by the recipient.


### Download is included whenever external recording access is granted — 21-Dec-2026

The user selected **Option B**. If the Customer grants an external recipient access to a specific recording, download is included; the Customer cannot separately disable download while allowing that external access. The external recipient must still satisfy the existing identity-verification, EPER authorization and Customer storage permission checks, and access remains subject to Customer-defined expiry and early revocation. This decision applies to external-recipient access and does not establish download rights for other user categories.


### No separate download-event tracking for external recording downloads — 21-Dec-2026

The user confirmed that separate download-event tracking is not required. EPER does not need to record each external recipient download as a distinct event with recipient, recording, date and time. The external access authorization record and its existing lifecycle controls remain in place. This decision does not remove any general security, storage-provider or legally required audit logging that may apply independently.
