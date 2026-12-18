# FUN-018 — Acceptance and test catalogue

**Status:** Proposed catalogue; tests NOT RUN as part of this documentation task.  
**Historical baseline:** 40% — Partial; not remeasured.

| ID | Area | Test / acceptance scenario | Expected evidence | Status |
|---|---|---|---|---|
| SCH-01 | API/auth | Cross-tenant caller cannot create/list/change schedules | API negative test | Not run |
| SCH-02 | API/auth | Trusted actor, tenant and application context is passed to persistence | API test | Not run |
| SCH-03 | Validation | Invalid trigger, timezone, interval and schedule definition are rejected | Unit/API tests | Not run |
| SCH-04 | Lifecycle | Pending/rejected schedule cannot dispatch | Store/worker test | Not run |
| SCH-05 | Lifecycle | Approve, schedule, pause and cancel transitions are audited | DB/API test | Not run |
| SCH-06 | Idempotency | Duplicate enqueue identity does not create duplicate execution | PostgreSQL test | Not run |
| SCH-07 | Due work | Future execution is not claimed early | Worker/store test | Not run |
| SCH-08 | Trigger | Event routing is idempotent and does not execute inline | Router integration test | Not run |
| SCH-09 | Trigger | Condition trigger is rejected until formally implemented | API contract test | Not run |
| WRK-01 | Worker | Worker disabled by default and requires explicit readiness | Startup/config test | Not run |
| WRK-02 | Worker | API and worker lifecycles are independent | Process integration test | Not run |
| WRK-03 | Queue | Claim generation and stale lease recovery prevent duplicate active claims | PostgreSQL worker test | Not run |
| WRK-04 | Race | Pause racing dispatch prevents fence crossing when pause wins | Real PostgreSQL lock-race test | Not run |
| WRK-05 | Fence | Fence is single-use; cancellation after fence is rejected | PostgreSQL/API test | Not run |
| WRK-06 | Policy | Assignment, approval, consent, quiet-hours and channel policy rechecked immediately before dispatch | Adapter contract test | Not run |
| WRK-07 | Policy | Missing/unavailable policy denies dispatch | Adapter negative test | Not run |
| WRK-08 | Provider | Provider receives stable execution idempotency key | Adapter integration test | Not run |
| WRK-09 | Recovery | Timeout/lease loss after fence dead-letters unknown outcome; no automatic replay | Worker recovery test | Not run |
| WRK-10 | Wake | Lost notification/reconnect still reconciles durable queue | Listener integration test | Not run |
| WRK-11 | Shutdown | SIGINT/SIGTERM stops loop and closes pools | Worker lifecycle test | Not run |
| WRK-12 | DB role | Worker role cannot create schedules, alter definitions, delete history or rewrite audit chain | PostgreSQL privilege test | Not run |
| AGT-01 | Draft | CRM, sales and marketing supported intents create draft-only outputs | API test | Not run |
| AGT-02 | Validation | Unsupported intent rejected | API negative test | Not run |
| AGT-03 | Persistence | Drafts durably persist and list by tenant/application in configured PostgreSQL mode | PostgreSQL integration test | Not run |
| AGT-04 | Maker-checker | Creator cannot approve/reject own draft | API/store test | Not run |
| AGT-05 | Authorization | Non-reviewer and spoofed principal cannot approve | API security test | Not run |
| AGT-06 | Concurrency | Concurrent reviews cannot produce conflicting terminal states | PostgreSQL race test | Not run |
| AGT-07 | Side effects | Approval returns NOT_EXECUTED; no send/publish/CRM write occurs | Side-effect spy/integration test | Not run |
| AGT-08 | Audit | Create/list/review events are tenant-scoped and auditable | Audit integration test | Not run |
| UX-01 | Responsive | Desktop/tablet/mobile layouts and all key states reviewed | Design review evidence | Pending |
| OPS-01 | Readiness | Migrations and required columns verified on intended disposable DB | DB identity + migration ledger | Pending |
| OPS-02 | Integration | PostgreSQL dispatch-race test passes, not skipped | Run output + DB identity + SHA | Pending |
| OPS-03 | Release | Adapter contract, security review and business acceptance are separately approved | Signed evidence records | Pending |

## Evidence capture requirements

For each executed test retain exact commit SHA, command, environment/database identity (never credentials), timestamp, result, test/run identifier and relevant sanitized output. A skipped PostgreSQL integration test is not a pass. Build/test source presence is not execution evidence. Provider/UAT activity must not be performed as part of this documentation-only work.
