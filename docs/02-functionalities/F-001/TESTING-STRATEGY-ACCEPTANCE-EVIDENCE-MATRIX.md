# F-001 — Testing Strategy and Acceptance Evidence Matrix

**Status:** Test strategy and source inventory; execution status is NOT RUN in this documentation activity.  
**Source baseline:** Main branch, inspected 18-Dec-2026.  
**Scope:** F-001 six capability families, registry/router/API integration, persistence, tenant boundaries, security, audit, workflow outbox and recovery.  
**Important:** A test file in Git is evidence that a test is authored, not that it passed in the current checkout or environment.

## 1. Purpose and evidence rules

This document defines how F-001 is to be verified from requirement through runtime and operational acceptance. It separates four states:

1. **Authored** — test source exists and is checked into Git.
2. **Executed** — a recorded run executed that exact test against a declared commit/environment.
3. **Passed / failed / skipped** — outcome from that run, including skip reason.
4. **Reviewed / accepted** — evidence inspected by the authorized reviewer and acceptance owner.

No item advances to Passed merely because a test exists, because a previous run was mentioned, or because a local developer says the feature works.

## 2. Test levels

| Level | Purpose | Primary evidence |
|---|---|---|
| Static / type | TypeScript compilation, static contract and source checks | Build/typecheck output with commit |
| Unit | Pure logic, validation, state transitions, error mapping | Node test report |
| Component | Service/store/API helper behavior with controlled dependencies | Test report and fixtures |
| Integration | API → router → capability, persistence, audit/outbox and worker boundaries | Integration report, config and sanitized logs |
| Database security | RLS, FORCE RLS, role restrictions, append-only audit, transaction rollback | DB identity, migration ledger, SQL assertions and logs |
| Concurrency / recovery | Competing workers, leases, fencing, retries, dead-letter and replay | Two-worker integration report and database assertions |
| Security negative | Authentication, authorization, CSRF, tenant/application isolation and fail-closed behavior | Negative test report and sanitized traces |
| UAT / business acceptance | User-visible workflows and business outcomes against approved scope | Approved script, named tester, evidence and sign-off |

## 3. Mainline test inventory — source presence verified

The following files were found in the mainline tree. Their presence was verified; they were not executed as part of this documentation task.

| Area | Test sources found | What the source covers |
|---|---|---|
| API response contract | `api-response-contract.test.mjs`, `api-response.test.mjs` | Envelopes, headers, request IDs, bounded details, status/body rules |
| Registry and API | `requirements-api.test.mjs`, `requirement-integration.test.mjs`, `requirement-acceptance-wave-01..38.test.mjs` | Registry binding, API and requirement acceptance waves |
| Six capability families | `runtime-six-capability-families.test.mjs`, `capability-services.test.mjs`, `capability.services.contract.test.mjs` | XX01–XX06 service and runtime dispatch |
| Authorization / entitlement | `capability-boundary-integration.test.mjs`, `capability-entitlement-route.test.mjs`, `uat-capability-entitlement-route.test.mjs`, `application-capability-boundary.test.mjs` | Boundary and entitlement checks |
| Audit / evidence | `audit-event-store.test.mjs`, `audit-evidence.test.mjs`, `audit-evidence-immutability.test.mjs`, `persistent-audit-reporting.test.mjs` | Append-only evidence, integrity and reporting |
| Exception lifecycle | `exception-handling.test.mjs`, `persistent-exception-store.test.mjs` | State transitions, idempotency and persistence |
| Browser security | `customer-browser-security.test.mjs`, `customer-browser-session-authorization.test.mjs`, `customer-browser-session-http.test.mjs` | Cookie, CSRF, session and authorization controls |
| PostgreSQL capability | `persistent-capability-integration.test.mjs`, `postgres-capability-live.integration.test.mjs` | Persistence, RLS, rollback and database behavior |
| Workflow outbox | `workflow-outbox-worker.test.mjs`, `workflow-outbox-store.test.mjs`, `workflow-outbox-process.test.mjs`, `workflow-outbox-host.test.mjs`, `workflow-outbox-runtime.test.mjs` | Worker, store, host, process and runtime |
| Outbox recovery / concurrency | `workflow-outbox-dead-letter-replay.test.mjs`, `workflow-outbox-retry-deadletter-replay.integration.test.mjs`, `workflow-outbox-two-worker-concurrency.integration.test.mjs`, `workflow-outbox-claim-generation.integration.test.mjs` | Retry, dead-letter, replay, fencing and competing workers |
| Hosted route security | `hosted-uat-route-security.test.mjs` | Hosted health identity and disabled-by-default execution |

The repository includes 38 requirement acceptance wave test files. Each wave must be linked to the exact registry requirement IDs and specification revision before acceptance. Presence of the 38 files does not establish that all 228 requirements are fully covered, that every branch is asserted, or that the waves passed.

## 4. Requirement-to-evidence traceability

Every requirement row in the governed registry must have a trace record with these mandatory fields:

| Field | Required content |
|---|---|
| Requirement ID | Exact canonical registry ID |
| Functionality | F-001 |
| Capability pattern | XX01–XX06, as registered |
| Specification reference | Section and version/hash |
| Test case ID | Stable, unique ID |
| Test level | Unit/component/integration/security/UAT |
| Preconditions | Tenant, actor, role, feature flag, persistence mode, data fixture |
| Action | Exact request/command/operation |
| Expected result | Status, stable code, state transition, side effects |
| Negative assertion | What must not happen |
| Evidence reference | CI run, artifact, log, DB assertion or signed UAT record |
| Commit / environment | Exact SHA and environment identity |
| Execution result | NOT RUN / PASS / FAIL / SKIP / BLOCKED |
| Reviewer / date | Named reviewer and review timestamp |
| Acceptance | Pending / accepted / rejected with authority |

Do not collapse multiple requirement IDs into a generic “wave passed” claim without retaining per-ID traceability.

## 5. F-001 acceptance matrix

| ID | Requirement / control | Test level | Expected evidence | Current evidence state |
|---|---|---|---|---|
| TST-F001-001 | Registry contains canonical requirement and pattern mapping | Unit/integration | Registry assertion with commit | Test source present; run not verified |
| TST-F001-002 | Router dispatches XX01–XX06 to correct service | Component/API | Six positive dispatch cases | Test source present; run not verified |
| TST-F001-003 | Invalid/unknown requirement fails closed | API/security | Negative response, no service invocation | Coverage to reconcile |
| TST-F001-004 | API success/error envelope and request ID are stable | Unit/component | Contract report | Test source present; run not verified |
| TST-F001-005 | Body size, malformed JSON and error detail bounds enforced | API negative | 400/413 and bounded envelope | Test source present; run not verified |
| TST-F001-006 | Authentication and entitlement gates deny by default | Security/integration | 401/403 and no side effects | Test sources present; run not verified |
| TST-F001-007 | Tenant isolation across records, policy, evidence, exception and reports | DB security | Cross-tenant reads/writes denied | Live DB test is env-gated; execution not verified |
| TST-F001-008 | Application scope is enforced where model requires it | DB/API security | Cross-application negative tests | Coverage to reconcile |
| TST-F001-009 | Audit evidence integrity and append-only enforcement | Unit/DB | Hash verification and UPDATE/DELETE rejection | Test sources present; run not verified |
| TST-F001-010 | Business state, audit and outbox are atomic | DB integration | Failure injection and zero partial rows | Live integration source present; run not verified |
| TST-F001-011 | Exception create idempotency and fingerprint conflict | Unit/DB | Same request replay; different payload conflict | Test sources present; run not verified |
| TST-F001-012 | Exception transitions and stale versions are rejected | Unit/integration | Allowed and denied transition assertions | Test sources present; run not verified |
| TST-F001-013 | At-least-once event delivery does not duplicate consumer effects | Consumer integration | Duplicate eventId test per consumer | Consumer inventory required |
| TST-F001-014 | Retry delay is bounded and attempt budget enforced | Worker integration | Delay/attempt assertions and dead-letter state | Test source present; run not verified |
| TST-F001-015 | Claim generation prevents stale worker acknowledgement | Two-worker DB integration | Old claim denied after takeover | Test source present; run not verified |
| TST-F001-016 | Dead-letter replay is authorized, reasoned, audited and idempotent | Security/DB integration | Audit row, replay ledger and redelivery evidence | Test source present; run not verified |
| TST-F001-017 | Worker shutdown and lease expiry preserve recoverability | Worker integration | Interrupted state and safe takeover | Test source present; run not verified |
| TST-F001-018 | Browser session and CSRF checks fail closed | Security | Origin/token/cookie negative cases | Test source present; run not verified |
| TST-F001-019 | UAT execution stays disabled unless explicitly configured | Hosted security | Disabled route returns not-found; no execution | Test source present; run not verified |
| TST-F001-020 | Responsive UI, accessibility and operational exception/replay UX | UI/UX review | Desktop/tablet/mobile screenshots, keyboard and assistive review | Design/review evidence outstanding |
| TST-F001-021 | Operational dashboards and alerts reflect durable state | Operational test | Metric-to-DB reconciliation and alert drill | Not evidenced |
| TST-F001-022 | Business workflow accepted by authorized owner | UAT | Signed script, outcomes and sign-off | HOLD — NOT AUTHORIZED |

## 6. Execution prerequisites and environment controls

Before a run:
1. Record repository, branch, commit SHA, Node/npm versions and operating system.
2. Record exact command and test file list.
3. Record required environment variables by name and whether each is configured; never include secret values.
4. Identify persistence mode: memory, JSON-file or PostgreSQL. Do not treat memory tests as PostgreSQL evidence.
5. For live PostgreSQL tests, record database identity, server version, role identity, migration ledger and test database name. Confirm no production database is targeted.
6. For two-worker tests, prove distinct restricted login roles and separate worker connection strings.
7. Ensure external provider dispatch is stubbed or isolated unless a separately approved test explicitly authorizes it.
8. Capture raw output, exit code, skipped test count, duration and artifact hash.
9. Preserve failures and skipped tests; do not rerun in a way that overwrites the original evidence.
10. Obtain independent review before marking a gate accepted.

No chargeable cloud resources are required for this plan. Use the existing local test bed and existing deployment only where the test specifically requires it and approval is in place.

## 7. Repository test commands

The current `eper/package.json` declares:
- `npm run build` — TypeScript build.
- `npm run typecheck` — no-emit type check.
- `npm test` — build followed by `node --test tests/*.test.mjs`.
- `npm run dev:verify` — repository verification script.

Live PostgreSQL suites are explicitly gated by environment variables. For example, `postgres-capability-live.integration.test.mjs` skips unless `DATABASE_URL` is set and `EPER_CAPABILITY_LIVE_TESTS=1`. Outbox multi-worker integration suites also skip without their separate worker/admin database URLs and expected role variables.

Do not run the entire suite blindly against an unknown environment. First inspect test scripts and environment gates, confirm the intended local test bed, and agree the exact execution scope. A skipped live test is not a pass.

## 8. Evidence package structure

Recommended immutable evidence layout for each run:

```text
evidence/
  F-001/
    <YYYYMMDD>-<commit-short>/
      run-manifest.json
      build.log
      unit-component.tap
      integration.tap
      database/
        identity.txt
        migration-ledger.txt
        assertions.log
      security/
        negative-cases.tap
      screenshots/
        desktop/
        tablet/
        mobile/
      defects/
      reviewer-approval.md
```

The manifest should include commit SHA, test command, environment class, versions, test count, pass/fail/skip counts, exit code, artifact hashes and links to related issue/PR. Exclude secrets, personal data and production payloads.

## 9. Defect severity and release gates

- **Blocker:** tenant isolation breach, privilege escalation, data corruption, missing audit/outbox atomicity, duplicate irreversible side effect, unauthorized replay.
- **Critical:** core requirement unusable, unrecoverable workflow, broad authentication failure or unsafe data exposure.
- **Major:** significant function fails with bounded workaround; material operational visibility missing.
- **Minor:** non-blocking usability or documentation defect.

Entry gates:
- All in-scope requirement IDs mapped to tests and acceptance criteria.
- No open Blocker/Critical defects.
- Required unit/component/integration/security suites executed on the candidate SHA.
- Required live DB tests executed, not skipped, with database and role evidence.
- UI/UX assets reviewed across responsive variants and interaction/exception states.
- Operational monitoring and recovery procedures validated.
- Business acceptance owner and tester explicitly approve.
- Deployment and UAT authorization recorded separately.

## 10. Current evidence disposition

- **Authored test source:** Present for many F-001 areas, including 38 acceptance-wave files.
- **Executed in this activity:** None.
- **Passed in this activity:** None.
- **Live PostgreSQL evidence in this activity:** None.
- **Independent review in this activity:** None.
- **UI/UX review evidence:** Outstanding.
- **Business UAT:** HOLD — NOT AUTHORIZED.

Historical local test runs mentioned in prior work must be reattached to their exact commit, command, environment and raw output before being counted in this matrix. This document does not retroactively certify those runs.

## 11. Source files inspected

- `eper/package.json`
- `eper/tests/api-response-contract.test.mjs`
- `eper/tests/runtime-six-capability-families.test.mjs`
- `eper/tests/requirement-acceptance-wave-01.test.mjs`
- `eper/tests/requirement-acceptance-wave-38.test.mjs`
- `eper/tests/persistent-capability-integration.test.mjs`
- `eper/tests/postgres-capability-live.integration.test.mjs`
- `eper/tests/workflow-outbox-retry-deadletter-replay.integration.test.mjs`
- `eper/tests/workflow-outbox-two-worker-concurrency.integration.test.mjs`
- `eper/tests/hosted-uat-route-security.test.mjs`
- `eper/tests/customer-browser-security.test.mjs`

## 12. Explicit non-actions

No test suite was executed, no DB connection was opened, no migration was applied, no provider was called, no worker was started, no deployment was changed and no cloud resource was provisioned. Business UAT remains **HOLD — NOT AUTHORIZED**.
