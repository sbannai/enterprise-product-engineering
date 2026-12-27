# FUN-018 — Dependencies, decisions and open questions

**Status:** Working register; owner confirmation required.  
**Historical baseline:** 40% — Partial; not remeasured.

## Dependencies

| Dependency | Why it matters | Current evidence / status |
|---|---|---|
| Identity and tenant/application assignments | Establish trusted actor and scope for schedules, executions and agent drafts | API/source integration exists; exact-head end-to-end verification open |
| Permission and approval services | Enforce schedule approval, reviewer role and maker-checker | Source controls exist; complete runtime verification open |
| Audit persistence | Record lifecycle, event routing, agent draft/review and dispatch outcomes | Transactional audit source present; target DB and end-to-end evidence open |
| PostgreSQL schema and migration runner | Durable schedules, executions, dispatch fence, agent drafts | Migration sources present; applied target ledger not verified |
| Worker runtime and supervision | Execute due queue work independently of API | Dedicated worker source and operations runbook present; deployment enablement not approved |
| Deployment-owned adapter | Revalidate current policy and perform authorized provider dispatch | Required adapter contract documented; no active provider adapter/readiness claimed |
| Consent, quiet-hours and channel policy | Prevent unauthorized campaign contact | Must be re-read by adapter immediately before dispatch; evidence open |
| Provider idempotency/reconciliation | Handle ambiguous external outcomes safely | Contract required; provider-specific proof open |
| UI/API integration | Author, approve, monitor, reconcile and review drafts | Source-level UI/API wiring exists; browser/device acceptance open |
| Security/operations owners | Approve worker DB role, secret handling, retention and incident process | Review pending |

## Decisions already reflected in this package

1. Campaign schedule and execution records are durable PostgreSQL-backed records.
2. Worker is separately supervised from the API process.
3. Worker and provider dispatch are disabled by default and require explicit gates.
4. Approval is separate from dispatch and external execution.
5. Agent drafts require independent maker-checker review.
6. Agent approval is NOT EXECUTED; no send, publish or CRM write is implied.
7. Dispatch fence is single-use; ambiguous post-fence outcome goes to dead-letter/manual reconciliation, not automatic replay.
8. PostgreSQL wake notifications are hints only; durable queue reconciliation remains authoritative.
9. No chargeable cloud resources or external provider actions are authorized by this documentation package.
10. Business UAT remains HOLD — NOT AUTHORIZED.

## Open decisions / questions

| ID | Decision required | Proposed safe default | Owner |
|---|---|---|---|
| DEC-01 | Which trigger types are in first accepted release? | Once, recurring and event only; condition disabled until implemented | Product owner |
| DEC-02 | What are recurrence, timezone and DST semantics? | Explicit timezone; define skipped/repeated local-time handling before acceptance | Product owner |
| DEC-03 | Which campaign channels and providers are in scope? | None enabled until provider, consent and idempotency review | Product/security |
| DEC-04 | What is the approved consent and quiet-hours source of truth? | Fail closed if missing/unavailable | Product/security |
| DEC-05 | What exact actor/role may approve campaign schedules? | Separate approver role and audit event | Security/product |
| DEC-06 | Which agent intents are approved for each tenant/application? | Draft-only allowlist; unsupported intents denied | Product owner |
| DEC-07 | What source data may agent drafts use? | User-supplied or explicitly authorized data only; disclose provenance | Data/security |
| DEC-08 | What retention applies to schedules, executions, drafts and audit evidence? | Existing approved enterprise retention policy; do not invent durations | Compliance |
| DEC-09 | How are provider timeouts and manual reconciliation authorized? | No auto-replay after fence; reason-coded operator action | Operations/security |
| DEC-10 | Which runtime configuration selects PostgreSQL agent draft store? | Verify explicit production-like config and readiness before enabling | Engineering |
| DEC-11 | What UI surfaces and responsive breakpoints are approved? | Current SVGs remain conceptual pending design review | Design owner |
| DEC-12 | What is the approved release/UAT evidence bundle? | Separate build, tests, DB, adapter, deployment and business acceptance evidence | Release owner |

No unresolved decision is silently assumed approved by this documentation.
