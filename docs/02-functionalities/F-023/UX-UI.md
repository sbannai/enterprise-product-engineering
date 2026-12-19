# F-023 — UX/UI Package

**Status:** UX/UI design specification; not a claim of implemented or browser-validated screens.  
**Hierarchy:** Customer → selected Application → Peripheral Management.

## Personas and access

| Persona | UX capability |
|---|---|
| Platform Admin | Catalogue types, schemas, adapter compatibility and vendor policy |
| Tenant Admin | Gateway inventory, certificate status, tenant/app allowlist |
| Application Admin | Add/configure/test/activate/assign/suspend/retire peripherals in selected app |
| Operator | Invoke assigned devices in authorized workflow; use manual fallback |
| Support Engineer | Sanitized health and diagnostics |
| Auditor | Read-only lifecycle, configuration, assignment and event evidence |

Every screen displays selected customer/application context. No unscoped cross-application editor is permitted. Authorization is rechecked server-side; hiding a control is not an authorization boundary.

## Screen inventory

1. **Application → Peripherals overview:** device count by state, online/degraded/offline summary, last updated, filter/search, add peripheral.
2. **Add peripheral wizard:** choose published type → choose registered gateway/approved connection mode → schema-driven settings → validate → test → review → explicit activation.
3. **Peripheral detail:** identity, type/schema, adapter version, lifecycle, health/last seen, assigned application/location/workflow, current configuration version, history and audit references.
4. **Configuration editor:** schema-driven fields, required/range/enum hints, secret-reference input (write-only), unsaved-change guard, optimistic concurrency conflict handling.
5. **Assignment panel:** choose only verified principals from trusted registries; effective-from/to, workflow/location context, revoke/transfer with reason. Until registries exist, show “assignment target registry not yet available”; do not accept free-form IDs.
6. **Gateway inventory:** registered gateways, tenant/app allowlist, certificate expiry/rotation state, software version, last heartbeat, revoke action.
7. **Health and events:** online/degraded/offline state, heartbeat age, latency/signal where available, sanitized errors, accepted/rejected event metadata, replay/sequence warnings.
8. **Vendor update center:** verified vendor notice, required minimum version, enforcement date, affected assets/apps, compatibility status, customer action, rollout status and recovery path.
9. **Catalogue admin:** type definitions, immutable schema versions, adapter compatibility, draft/publish/deprecate actions, audit trail.
10. **Operator invocation:** assigned active devices only; explicit capture/command action, progress/result, failure reason and manual fallback.

## Primary journeys

### A. Configure and activate
Select application → open Peripherals → Add → select published type → select trusted gateway/connection → enter schema-validated settings → save draft → run explicit connection test → review least-privilege scope → activate. Before activation, no connection is attempted. If test fails, retain draft and show sanitized actionable diagnostics.

### B. Assign and operate
Open peripheral → choose verified target from registry → set effective window and workflow scope → review conflict → confirm assignment → operator sees device only in authorized workflow. If unavailable, present manual fallback and preserve workflow state.

### C. Gateway lifecycle
Tenant Admin registers gateway → verify certificate identity → bind tenant/application allowlist → monitor heartbeat → rotate certificate → revoke on compromise. A supplied gateway ID alone never establishes trust.

### D. Vendor compulsory upgrade
Show verified notice and affected scope → compatibility review → customer notice → staged/canary plan → approval → controlled rollout → verify installed versions → enforce cutoff/quarantine incompatible runtime → recovery/exception review. No automatic package execution.

### E. Disable or retire
Authorized admin requests suspend/disable/retire → confirmation explains impact → stop new commands and close connection → revoke credentials/assignments as appropriate → append audit event → display terminal state. Retired devices cannot silently return to ACTIVE.

## Interaction states

- Loading, empty inventory, no compatible published type, permission denied, stale application context.
- Draft/configuration invalid, unsupported adapter version, missing secret reference, schema version conflict.
- Test pending/success/failure/timeout; no activation on failure.
- Activation blocked by mandatory vendor upgrade or unknown support state.
- Online/degraded/offline/stale heartbeat; gateway untrusted/revoked.
- Duplicate event accepted idempotently; conflicting event ID rejected.
- Assignment conflict/expired window/unverified principal.
- Concurrent update conflict; immutable history; rollback creates new version.
- Offline fallback, queued event expired, replay rejected, dead-letter review.
- Certificate nearing expiry/rotation failed/revoked.
- Vendor notice unverified/verified/expired; deadline unknown/approaching/reached.

## Responsive and accessibility requirements

Desktop: persistent application context, overview metrics and split list/detail. Tablet: collapsible filters and stacked detail panels. Mobile: single-column cards, full-screen wizard steps, sticky primary action, no dense tables requiring horizontal scrolling. All workflows keyboard-operable; visible focus; semantic labels; status not conveyed by color alone; accessible error summaries; reduced-motion support; minimum touch targets; timestamps include timezone; charts have text equivalents.

## UX security rules

Never display raw secret values, certificate private keys, raw captured document contents or unrestricted payloads. Show only masked references and sanitized diagnostics. Do not expose cross-tenant data in search, filters, counts or error messages. Destructive actions require reason and confirmation. Remote command/capture is always explicit and permissioned; no silent discovery or background capture.

## Prototype acceptance

UX is accepted only after role-based browser E2E, responsive viewport checks, keyboard/screen-reader review, cross-tenant negative tests, stale-context tests, and connection lifecycle checks on a synthetic adapter. This package itself does not execute those tests.
