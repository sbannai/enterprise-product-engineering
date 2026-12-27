# F-014 UI/UX Design Specification
**Status:** Design baseline for review; not approved production UI.

## Principles
- Keep provider connection ownership and application-level use explicit.
- Show connection state and OAuth scopes without exposing credentials or tokens.
- Shared connections require an explicit tenant-scoped sharing grant.
- Meeting links are visible only to authorized organizers, hosts and participants.
- Distinguish pending, confirmed, uncertain, failed and cancelled outcomes.
- Recording/transcription remain disabled unless separately approved.
- Preserve tenant/application context; support keyboard navigation, accessible labels, focus states and sufficient contrast.

## Role journeys
### Customer Admin
1. Open Application Settings → Integrations → Conferencing.
2. Review Google Meet and Zoom connection cards and ownership.
3. Connect a customer-owned account through provider OAuth consent.
4. Review least-privilege scopes and assign the connection to the application.
5. If reusing a connection, create/review an explicit sharing grant and allowed applications.
6. Save versioned settings; review audit history; disconnect through a confirmation flow.

### Meeting Organizer
1. Open Meetings → Create Meeting.
2. Select only a provider connection authorized for the active application.
3. Enter title, description, start time, time zone, duration and participants.
4. Review participant visibility and recording-disabled notice.
5. Submit once; show queued/processing state and prevent accidental duplicate submission.
6. Receive confirmed details or a clearly labelled uncertain state while reconciliation runs.
7. Update/cancel only after server-side permission revalidation.

### Participant
Open an authorized invitation; review title/time/organizer; join only while access is valid. Expired/revoked/unauthorized states must not disclose another user's meeting metadata.

### Support / Auditor
Time-bound, scoped diagnostics only. Display correlation IDs and provider status codes, never token or secret values.

## Screen inventory
| ID | Screen | Roles | Required states |
|---|---|---|---|
| F014-UI-01 | Conferencing connections | Customer Admin | no connection, connected, reconnect, revoked, error |
| F014-UI-02 | OAuth return | Customer Admin | validating, success, denied, expired state, invalid callback |
| F014-UI-03 | Sharing grants | Customer Admin | none, review, active, expired, revoked |
| F014-UI-04 | Meeting dashboard | Organizer, Admin | loading, empty, upcoming, completed, cancelled, partial error |
| F014-UI-05 | Create/edit meeting | Organizer | pristine, validation, submitting, queued, uncertain |
| F014-UI-06 | Meeting details | Organizer, Host, Participant | confirmed, link hidden, expired, cancelled, provider unavailable |
| F014-UI-07 | Participant access | Organizer, Host | invited, accepted, removed, unauthorized |
| F014-UI-08 | Audit/reconciliation | Admin, Support, Auditor | filtered, empty, pending, failed reconciliation |
| F014-UI-09 | Disconnect provider | Customer Admin | impact preview, confirm, complete, policy blocked |

## Responsive behavior
- Desktop (≥1200 px): persistent application context rail; two-column settings; meeting table and detail drawer.
- Tablet (768–1199 px): collapsible navigation; single-column forms; meeting cards; full-width details.
- Mobile (<768 px): compact application header; stacked cards/forms; sticky primary action; single-column meeting details.
- Never hide connection ownership, security warnings, time zone, uncertain outcome or recording status.

## Interaction and exception states
OAuth popup blocked; state mismatch/expired callback; provider rate limit/outage; timeout after create; connection revoked during queued work; participant link unauthorized/expired; time-zone/DST ambiguity. Each must have designed loading, retry, recovery, denial and audit states. An uncertain create outcome must block duplicate create until reconciliation completes.

## UI → API → data traceability (illustrative; reconcile canonical routes)
| UI action | Candidate API | Data concepts | Audit |
|---|---|---|---|
| Load connections | GET application conferencing settings | ApplicationConferencingSettings, ProviderConnection | settings read |
| Start OAuth | POST provider authorization | OAuthState, ProviderConnection | authorization initiated |
| OAuth callback | POST provider callback | OAuthState, ManagedSecretReference | consent result; no token |
| Create meeting | POST application meetings | Meeting, MeetingVersion, MeetingOperation | request/decision/outcome |
| Update/cancel | PATCH/POST meeting operation | MeetingVersion, MeetingOperation | actor/version/reason |
| Process webhook | POST provider webhook | ProviderEventReceipt | signature and dedupe |
| Reconcile | internal worker | ReconciliationTask | correlation/disposition |
| Disconnect | connection revoke | ProviderConnection, ConnectionShareGrant | impact and revocation |

## Component library
Provider connection card; status chip; scope summary; sharing-grant row; timezone-aware date/time picker; participant entry; lifecycle timeline; uncertain-outcome banner; audit row; confirmation dialog; responsive empty/error/loading panels.

## Review gates
Product role/lifecycle approval; architecture/API review; security approval of OAuth, secrets, webhook and link handling; UI/UX responsive/accessibility review; browser tests and exact-head evidence. No acceptance is implied by these design sources.
