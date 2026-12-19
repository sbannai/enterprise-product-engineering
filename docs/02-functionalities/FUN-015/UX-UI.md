# FUN-015 — UX/UI Design Specification
## Transactional payment persistence

**Historical baseline:** 30% — Partial — draft PR. This is primarily a backend capability; operational and finance-facing interfaces are required to make persistence readiness, reconciliation and exceptions supportable. No production payment UI completion is claimed.

## 1. Role journeys

- **Payer/Customer:** sees only safe payment/order/receipt status; never database or provider secrets.
- **Finance/Accounts:** reconciles order, capture, receipt number, transaction snapshot and commercial acceptance record.
- **Payment Operations:** investigates order-creation leases, ambiguous provider outcomes, duplicate/conflicting webhook events and failed persistence.
- **Tenant Administrator:** reviews tenant-scoped payment and receipt records.
- **Security/Audit Reviewer:** reviews event digest, source provenance, immutable snapshot and audit history.
- **Platform/DB Operations:** monitors connectivity, schema readiness, migration checksums, triggers and constraints.
- **Business Owner:** reviews readiness evidence and explicitly approves activation gates.

## 2. Proposed screen inventory

| ID | Screen | Purpose | Key states |
|---|---|---|---|
| UI-01 | Payment persistence readiness | Show connectivity/schema/authority gates | Ready, blocked, degraded |
| UI-02 | Payment order ledger | Search tenant-scoped orders and status | Creating, created, authorized, captured, failed, refunded |
| UI-03 | Order detail | Inspect idempotency binding and source provenance | Bound, conflict, missing evidence |
| UI-04 | Creation reconciliation queue | Resolve ambiguous provider order creation | Lease active, expired, reconciliation required |
| UI-05 | Webhook event ledger | Inspect provider event ID/type/digest/processing state | Processed, duplicate, conflict, failed |
| UI-06 | Capture and receipt reconciliation | Compare order, capture and receipt | Matched, mismatch, duplicate |
| UI-07 | Receipt persistence detail | Inspect receipt ID/number/snapshot/PDF digest | Persisted, missing document, digest mismatch |
| UI-08 | Migration/schema evidence | Review migration names/checksums/schema probes | Applied, missing, checksum mismatch |
| UI-09 | Immutable snapshot viewer | Read transaction/commercial snapshots | Verified, legacy null, integrity failure |
| UI-10 | Readiness decision and audit | Record owners, evidence and activation decision | Hold, evidence pending, approved |

## 3. Interaction rules

- Readiness must be computed from actual environment checks, not static labels or manually selected green indicators.
- Show each gate separately: connectivity, schema, migrations/checksums, immutability triggers/constraints, invoice source, transaction authority, receipt numbering, commercial eligibility and provider configuration.
- Distinguish source-code availability from candidate database verification.
- Display timestamps, environment identity, commit/migration baseline and evidence reference for every readiness result.
- Show order states and creation lease expiry; never offer a blind retry for ambiguous remote creation.
- Event detail must distinguish duplicate from conflicting event ID/payload digest.
- Snapshot and issued receipt views are read-only.
- Tenant-scoped filters and authorization must be enforced server-side.
- Do not expose secrets, raw bearer tokens or full sensitive payloads.
- Production guard state must be explicit; no UI action can bypass it.

## 4. Exception states

- Database unreachable: show blocked readiness, last verified probe and safe operator escalation.
- Schema incomplete: list exact missing table/column/constraint/trigger.
- Migration checksum mismatch: block activation and link migration evidence; no automatic repair.
- Order creation in progress: show lease status and prevent duplicate submit.
- Ambiguous/expired lease: create reconciliation task; no automatic provider retry.
- Duplicate event: show original event identity and idempotent disposition.
- Event conflict: quarantine/escalate; do not overwrite prior event.
- Capture mismatch: preserve rollback state and show safe reason code.
- Receipt missing after capture: surface integrity incident; do not fabricate receipt.
- PDF digest mismatch: block download and escalate.
- Immutable snapshot mismatch: show integrity alert; do not permit edit.
- Production guard: show “Not production ready” and HTTP 503 behavior; never suggest bypass.

## 5. Responsive behavior

**Desktop:** multi-column readiness scorecard, order/event tables, detail side panels and reconciliation queues.

**Tablet:** readiness gates as stacked cards; ledger tables retain essential columns with horizontal scrolling only where necessary; detail panels become collapsible.

**Mobile:** priority status, transaction ID, tenant-safe reference and action-required reason at top; event/order details as stacked cards; read-only snapshots in expandable sections. Never make an operator rely on color alone.

## 6. Accessibility, privacy and security

Use semantic table headers, keyboard-accessible filters and drill-downs, visible focus, live announcements for status changes, text labels in addition to color, sufficient contrast, reduced motion and screen-reader descriptions for event/receipt state. Mask sensitive identifiers where appropriate. Authorization and tenant isolation are enforced on server-side APIs, not by hiding UI elements.

## 7. Design review checklist

- [ ] UI-01–UI-10 detailed screen designs and states complete.
- [ ] Finance, Payment Operations, Platform Operations, Security and Business Owner journeys reviewed.
- [ ] Readiness gate status distinguishes code, migration, live DB and provider evidence.
- [ ] Ambiguous provider creation has a reconciliation-first workflow.
- [ ] Duplicate and conflicting webhook events are visually distinct.
- [ ] Receipt and snapshot integrity states are clear and read-only.
- [ ] Desktop/tablet/mobile variants reviewed.
- [ ] Native editable design source plus SVG/PDF/high-resolution PNG exports committed.
- [ ] Accessibility, privacy, security and finance review evidence attached.
- [ ] Exact-head browser and candidate DB evidence attached.

**Evidence boundary:** proposed operational screens; no complete production readiness dashboard or reconciliation UI was established by this source audit.
