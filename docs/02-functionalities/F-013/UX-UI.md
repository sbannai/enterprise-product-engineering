# F-013 — UX/UI Design Specification

**Design status:** Initial responsive source added; security/architecture/operations review pending.  
**Evidence boundary:** Conceptual encrypted-payload and durable-worker operations UX. Does not authorize production key access, payload inspection or deployment changes.

## Roles
Platform/Security Admin governs key policy and worker controls. Tenant/Application Admin configures permitted processing policy. Integration Service submits authorized payload/job references. Worker Service Identity executes scoped jobs. Support Engineer investigates with approved time-bound access. Auditor reviews lifecycle evidence. No role automatically receives plaintext payload or key material.

## Primary journeys
**Submit:** validate caller/tenant/application/provider/operation → validate payload schema/classification → resolve approved key reference/version → encrypt with authenticated scope metadata → atomically persist ciphertext and durable job/outbox → publish wake hint after commit.
**Execute:** worker claims durable job with lease/fencing token → revalidates scope, policy, configuration and key status → decrypts only in authorized context → verifies integrity → executes bounded task → persists outcome.
**Recover:** poll durable store if wake signal lost → reclaim expired lease safely → reconcile uncertain external outcome before retry → dead-letter and controlled operator replay with audit.
Queue notifications are wake-up hints only; durable job state is authoritative.

## Screen inventory
| Screen | Purpose |
|---|---|
| Worker overview | Queue depth, lag, age, worker health and failures |
| Job directory | Filter by type/state/age/correlation without payload data |
| Job detail | Lease, attempt, fencing and sanitized outcome |
| Encrypted payload metadata | Scope, key reference/version, digest and retention |
| Key readiness | Key status/rotation metadata without key material |
| Recovery console | Retry eligibility, reconciliation and dead-letter workflow |
| Audit/retention view | Lifecycle, legal hold and governed deletion |

## States
Queued, claimed, lease renewed, executing, succeeded, retryable failure, uncertain external outcome, reconciliation required, dead-lettered, cancelled, expired lease, stale worker fenced, key unavailable, authentication/integrity failure and retention hold. Never expose plaintext, raw keys or sensitive payload in logs, tables or diagnostics.

## Responsive behavior
Desktop: operational dashboard with queue metrics, job table and detail inspector. Tablet: collapsible metrics and stacked job detail. Mobile: read-only health cards and job summaries; sensitive recovery actions require explicit review and confirmation and must not be enabled solely for convenience.

## Accessibility / review
Announce queue/health changes without excessive live-region noise, label metrics with units/time windows, provide keyboard-operable filters, clear UTC timestamps, accessible status text, visible focus and contrast validation. Review redaction, authorization, key lifecycle and safe recovery with security/operations owners.

## Assets
SVGs are editable vector sources, not native design projects. PNG/PDF exports, rendered review, threat-model review and owner approval remain outstanding.
