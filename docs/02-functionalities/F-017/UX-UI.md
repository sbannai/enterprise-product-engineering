# F-017 — UX/UI Design Package

**Status:** Conceptual design specification and editable low-fidelity wireframe; not an implemented screen.  
**Primary placement:** Customer Login → My Applications → [Application] → Settings → Alerts & Notifications.

## 1. Design principles
- Application context is always visible: tenant, application, environment and signed-in role.
- Customer admins configure only applications assigned to them. Platform secret-management controls are never shown in customer UI.
- Shared Firebase project reuse does not merge application policies, audiences, templates, tokens, inboxes or delivery history.
- Secrets are never displayed. Show provider/project metadata and a masked credential-reference state only.
- Make delivery state understandable without relying on color; show status text, timestamp and safe error explanation.
- Separate in-app notification creation from FCM transport outcome.
- Destructive actions (disable, revoke, rotate reference, remove mapping) require confirmation and an audit explanation.
- Test send is visually and semantically marked SANDBOX / TEST; production send controls are absent unless separately authorized.

## 2. Personas and permissions
| Persona | Allowed journeys | Explicitly excluded |
|---|---|---|
| Tenant Admin | Manage notification policy for assigned applications; view app-scoped delivery history | Other tenants; platform secrets; unassigned applications |
| Application Admin | Manage assigned app config, subscriptions, templates, audiences and sandbox test | Tenant-wide secret access; other applications |
| Application User | View own inbox, manage own read state/preferences/device registrations | Admin config, other users' inboxes |
| Support Engineer | Authorized redacted diagnostics | Raw tokens, credentials, message body PII, arbitrary dispatch |
| Platform Operator | Privileged provider connection/secret-reference operations under separate controls | Customer tenant policy changes without explicit delegated authority |

## 3. Navigation and screen inventory
1. **Notification Overview** — health summary, in-app/push status, recent delivery outcomes, setup checklist.
2. **Firebase Connection & Topology** — shared/dedicated selection, explicit application mapping, project ID, environment, opaque credential reference status, validation.
3. **Event Rules** — registered event types, enabled state, severity, template and channel selection.
4. **Templates** — locale, title/body, allowed variables, version/review status, synthetic preview.
5. **Audience & Preferences** — eligible roles/groups, consent state, quiet hours, timezone, locale and suppression.
6. **Sandbox Test** — approved test recipient, sample event, preview, explicit test confirmation and result.
7. **Delivery History** — filters, channel/status/time/correlation, safe failure detail and retry state (retry only where authorized).
8. **Customer Inbox** — unread count, filters, read/unread, detail and safe deep link.
9. **Devices & Sessions** — current user's registered devices, last seen, platform and revoke action.
10. **Audit History** — configuration/mapping/credential-reference/test-send changes with actor and correlation.

## 4. Key layouts
### A. Notification Overview
- Header: application name, tenant, environment badge and role.
- Left navigation: Overview, Firebase, Event Rules, Templates, Audience, Sandbox Test, Delivery History, Audit.
- Health cards: Configuration status, In-app pipeline, FCM connection, recent failures.
- Delivery trend and recent event table; all metrics carry time range and data freshness.
- Setup checklist with unresolved blockers and links.

### B. Firebase Connection & Topology
- Radio selection: Shared Firebase project / Dedicated project for this application.
- Shared: select only an explicitly authorized existing connection; show mapped applications as read-only labels and warn that policies/data remain app-isolated.
- Dedicated: project ID and opaque credential reference.
- Environment selector: Development / Test / UAT / Production (production configuration remains disabled until authorized).
- Connection validation button performs non-dispatching validation only.
- Status panel: Not configured / Validation pending / Validated / Error / Rotation required / Disabled.
- Never show a private key, token, credential payload or secret value.

### C. Event Rules and Templates
- Search/filter registered event catalogue.
- Table columns: Event, Description, Severity, In-app, Push, Template, Enabled.
- Unknown event types cannot be manually invented.
- Template editor with locale, title/body, variable list and preview pane.
- Inline validation and approval state; preview uses synthetic/redacted data only.

### D. Audience, Consent & Preferences
- Audience selection from server-managed roles/groups.
- Explain recipient eligibility and membership validation.
- Display consent as explicit state with source/time where available; never imply device registration equals consent.
- Quiet hours start/end, timezone, severity policy and language.
- Show suppression count as aggregate only, with no unauthorized recipient disclosure.

### E. Sandbox Test
- Persistent “SANDBOX TEST — NO CUSTOMER DISPATCH” banner.
- Choose an authorized test recipient from a constrained allowlist.
- Select registered event and synthetic payload.
- Preview final title/body and target channel.
- Confirm test action; show correlation ID, result, timestamp and safe error.
- No arbitrary recipient entry or arbitrary message relay.

### F. Delivery History
- Filters: date range, event, channel, status, severity, correlation.
- Rows: created, event, channel, recipient-safe label, status, attempts, last update.
- Detail drawer: timeline, provider message ID (safe), redacted error, retry eligibility and audit reference.
- Retry is hidden/disabled unless a policy-authorized retry operation exists.

### G. Customer Inbox
- App-scoped unread count, tabs All / Unread / Archived.
- Notification row includes severity text, title, short body, timestamp and read state.
- Detail includes full safe content and deep link; opening target reauthorizes access.
- Bulk mark-read only for the current actor/application.
- Empty state explains that no notifications are available; errors never imply the user has no notifications.

## 5. Interaction and state matrix
| Component | States | Expected UX |
|---|---|---|
| Application context | Loading / active / unavailable / unauthorized | Never silently fall back to another app |
| Firebase config | Unconfigured / draft / validating / validated / error / disabled / rotation required | Clear status and safe remediation |
| Shared mapping | Available / already mapped / unauthorized / revoked | Prevent unauthorized mapping and explain ownership |
| Event rule | Enabled / disabled / unknown / unsupported | Unknown event rejected; explicit state text |
| Template | Draft / review / approved / retired / invalid | Only approved eligible version can dispatch |
| Consent | Granted / denied / withdrawn / unknown / expired | Suppress when required consent is absent |
| Test send | Ready / submitting / accepted / failed / timed out | Preserve form; show correlation and sandbox status |
| Delivery | Queued / attempted / delivered / failed / suppressed / expired | Explain channel-specific outcome |
| Inbox | Loading / empty / populated / stale / error | Preserve app scope and announce updates |
| Device | Active / stale / revoked / invalid token | Confirm revoke; reflect status after success |
| Audit | Loading / no records / populated / unavailable | Never show secrets or unauthorized payload data |

## 6. Responsive behavior
- **Desktop (≥1200 px):** persistent application sidebar, two-column configuration forms, table plus detail drawer.
- **Tablet (768–1199 px):** collapsible navigation, single-column forms, horizontally scrollable data table only within its own region.
- **Mobile (<768 px):** compact app header, bottom/overflow navigation, stacked cards, full-screen forms and detail views, sticky primary action where appropriate.
- At 200% zoom, content reflows without page-level horizontal scrolling; data tables may use an accessible contained scroll region.
- Touch targets should be comfortably operable; no hover-only actions.

## 7. Accessibility
- WCAG 2.2 AA target, subject to formal product accessibility policy.
- Semantic landmarks, headings, table headers, fieldsets and associated labels.
- Keyboard-operable navigation, filters, dialogs and forms; visible focus and logical focus order.
- Modal focus trap and return-to-trigger behavior.
- Announce save/test/delivery state changes with appropriate live regions.
- Status is communicated by text and icon/label, never color alone.
- Errors summarized and associated with fields; preserve valid inputs after failure.
- Reduced-motion preference respected; contrast and zoom checks included.
- Screen-reader spot checks for inbox, connection form, event-rule table and sandbox test.

## 8. UX acceptance scenarios
1. Tenant admin sees only assigned applications and cannot navigate to another app's settings by URL.
2. Shared-project setup shows explicitly mapped apps while keeping policy controls app-specific.
3. Dedicated-project setup does not expose credential material.
4. Invalid connection validation preserves entered non-secret fields and gives a safe explanation.
5. Application admin enables an event and selects only an approved template.
6. User with no consent sees clear preference status; dispatch remains suppressed.
7. Sandbox test shows a persistent test banner and records a correlation reference.
8. Delivery detail explains provider failure without leaking tokens, payload secrets or another recipient.
9. User marks an inbox item read; another user's unread state remains unchanged.
10. Revoked device disappears from active devices and cannot receive future pushes.
11. Keyboard-only user completes primary configuration and inbox flows.
12. Mobile and 200% zoom layouts remain operable without page overflow.

## 9. UI/API/DB parity checklist
For every visible control, map: UI affordance → authenticated API operation → server-side permission → canonical persistence owner → audit event → positive/negative test. No control should be marked functional if the route, persistence, authorization or test evidence is missing. Proposed endpoints and entities in the F-017 specification are not treated as existing contracts.

## 10. Deliverable status
- Editable conceptual SVG wireframe: included.
- Screen inventory, personas, role journeys, responsive and accessibility criteria: included in this document.
- High-fidelity visual design system and production-ready source components: pending.
- Rendered infographic exports (SVG/PDF/PNG): pending separate export validation.
- Browser validation and screenshots from an integrated build: blocked until implementation is integrated and an approved test environment exists.
