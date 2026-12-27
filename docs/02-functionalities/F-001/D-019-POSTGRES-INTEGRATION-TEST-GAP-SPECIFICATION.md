# D-019 — PostgreSQL Integration-Test Gap Specification

**Review date:** 20-Dec-2026  
**Branch:** `docs/eper-functionalities-46`  
**Purpose:** Define the missing PostgreSQL integration evidence for D019-R01 through D019-R04.  
**Authority boundary:** This is a test-design specification only. It does not authorize application changes, migration changes, production execution, new cloud resources, or Business UAT.

## 1. Preconditions and execution boundary

The existing live test is `eper/tests/postgres-capability-live.integration.test.mjs`. It is gated by both `DATABASE_URL` and `EPER_CAPABILITY_LIVE_TESTS=1`. Do not treat the presence of that file as evidence that it has passed.

Before running any proposed live case:

1. Use only the existing approved local/integration PostgreSQL test bed. Do not provision AWS or other chargeable infrastructure.
2. Confirm the target database is the intended disposable integration database; record server/database identity without exposing credentials.
3. Confirm migrations 001 and 002 are applied and the test application role is non-owner, non-superuser and `NOBYPASSRLS`.
4. Use generated tenant and record identifiers per test run. Never reuse real tenant or customer data.
5. Record commit SHA, migration ledger, Node version, PostgreSQL version, command, environment-variable presence (not values), start/end timestamps, test output and cleanup outcome.
6. Ensure cleanup is scoped to generated test identifiers. Do not use broad table truncation or reset shared test data.
7. If a required contract decision is unresolved, run only a characterization test that records current behavior; do not convert observed behavior into an acceptance requirement.

## 2. Test-case register

| Test ID | Remediation | Priority | Test objective | Current source gap |
|---|---|---|---|---|
| PG-D019-01 | R01 | P1 | Prove PostgreSQL explicit DENY precedence over matching ALLOW. | Existing live suite does not instantiate the PostgreSQL policy store. |
| PG-D019-02 | R01 | P1 | Prove tenant-scoped policy evaluation and default deny. | No PostgreSQL policy isolation/default-deny integration assertions found. |
| PG-D019-03 | R02 | P1 | Prove altered in-memory evidence material fails store verification. | Existing live suite verifies a valid round-trip but does not mutate a retrieved copy and assert false. |
| PG-D019-04 | R02 | P1 | Prove ordinary database UPDATE/DELETE of audit evidence is rejected and the original row remains verifiable. | Existing live suite has these assertions; retain as regression coverage and ensure result evidence is captured. |
| PG-D019-05 | R03 | P1 | Prove same tenant/key with a changed request fingerprint is rejected. | Existing live suite tests concurrent identical replay only. |
| PG-D019-06 | R03 | P1 | Prove the same idempotency key can be independently used by two tenants. | No explicit cross-tenant key reuse assertion found. |
| PG-D019-07 | R04 | P1 | Prove reciprocal report query isolation between two tenants. | No PostgreSQL reporting integration test found in reviewed inventory. |
| PG-D019-08 | R04 | P1 | Characterize duplicate sourceRequirementIds behavior at publish. | PostgreSQL store checks non-empty strings but not uniqueness; acceptance behavior requires contract decision. |
| PG-D019-09 | R04 | P1 | Prove invalid generatedAt is rejected without partial publication. | Application path does not explicitly validate timestamp; PostgreSQL column is timestamptz NOT NULL. |
| PG-D019-10 | R04 | P2 | Establish report lineage and freshness behavior only after owner-approved policy exists. | No source resolution or freshness threshold is implemented or specified in reviewed evidence. |

## 3. Detailed test specifications

### PG-D019-01 — Explicit DENY precedence

**Fixture**
- One generated tenant.
- One principal, action and resource.
- Register a matching ALLOW policy and a matching DENY policy using `PostgresAuthorizationPolicyStore.addPolicy()`.

**Execution**
- Call `decide()` for the exact matching principal/action/resource.
- Repeat with only the ALLOW policy in a fresh tenant or isolated policy fixture.

**Expected**
- With both matching policies, decision effect is `DENY` and reason is `EXPLICIT_DENY_POLICY`.
- With only matching ALLOW, effect is `ALLOW` and reason is `ALLOW_POLICY_MATCH`.
- The test must not inject policy objects into a capability execute payload; the PostgreSQL facade requires explicit `addPolicy` then `decide`.

**Evidence**
- Test output, policy fixture identifiers, decision effect/reason, database commit SHA and cleanup result.

### PG-D019-02 — Tenant-scoped authorization and default deny

**Fixture**
- Tenant A has an ALLOW policy for a unique principal/action/resource.
- Tenant B has no matching policy.

**Execution**
- Evaluate the same request in each tenant, setting the request tenant explicitly.
- Attempt to supply a tenant-A request under tenant-B context through the capability service where that service path is under test.

**Expected**
- Tenant A receives ALLOW.
- Tenant B receives default DENY with `NO_ALLOW_POLICY`.
- Context/request tenant mismatch is rejected by the service boundary.
- No policy from tenant A is visible in tenant B's snapshot.

### PG-D019-03 — Audit hash tamper detection

**Fixture**
- Append one audit entry using `PostgresAuditEvidenceStore.append()`.
- Retrieve it using `get()`.

**Execution**
- Verify the unmodified retrieved entry.
- Create a local copy of the retrieved object and alter one integrity-covered field (for example, payload content) without changing its integrityHash.
- Call `verify()` on the altered copy.

**Expected**
- Original entry verifies true.
- Altered copy verifies false.
- Do not attempt to UPDATE the database row: migration 002 intentionally makes audit rows append-only. This case tests the verifier, not database mutation.

**Open contract question**
- The PostgreSQL capability facade currently has no verify operation and get/list do not call verify. Whether verification must occur on every read or be exposed through a service/API operation requires an authorized contract decision.

### PG-D019-04 — Audit append-only database regression

**Fixture / execution**
- Retain the existing live test's append, UPDATE and DELETE attempts using the non-owner, non-BYPASSRLS application role.
- Read the row again after the rejected mutations and verify the returned entry.

**Expected**
- UPDATE and DELETE are rejected with permission SQLSTATE `42501` from the append-only trigger.
- Original evidence remains present and hash verification succeeds.
- Record that this proves ordinary application-role mutation is blocked; do not claim protection against privileged database administrators or out-of-band storage compromise.

### PG-D019-05 — Conflicting idempotency replay

**Fixture**
- One tenant and one idempotency key.
- Create an exception using request A.

**Execution**
- Replay with same key but change a fingerprint-covered field (for example, message or code).

**Expected**
- Second create rejects with `IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_REQUEST`.
- Original exception remains unchanged.
- Exactly one exception-created audit row and one outbox event exist for the original exception.

**Note**
- Use the same tenant and key; a different key would not test the conflict branch.

### PG-D019-06 — Cross-tenant idempotency-key independence

**Fixture**
- Tenant A and tenant B.
- Same idempotency key string, but distinct exception IDs and otherwise valid tenant-specific requests.

**Execution**
- Create one exception in each tenant using the same key string.

**Expected**
- Both creations succeed independently.
- Each tenant can retrieve only its own exception under RLS and application tenant scope.
- Each tenant has exactly one corresponding audit row and outbox event.

**Rationale**
- The schema uniqueness constraint is `UNIQUE (tenant_id, idempotency_key)`; this case verifies the tenant component is part of the idempotency namespace.

### PG-D019-07 — Reciprocal reporting tenant isolation

**Fixture**
- Tenant A and tenant B each publish a report with the same reportId but distinct publication IDs and unique marker values.
- Use source requirement identifiers that are test-only and syntactically valid.

**Execution**
- Query reportId as tenant A and tenant B.
- Attempt cross-tenant request context mismatch through the PostgreSQL capability service.

**Expected**
- Tenant A sees only tenant-A rows and marker values.
- Tenant B sees only tenant-B rows and marker values.
- Tenant mismatch is rejected at service boundary.
- The test must seed both tenants; a zero-row query without a competing tenant row is not a sufficient isolation oracle.

### PG-D019-08 — Duplicate source requirement IDs (characterization)

**Fixture**
- Valid tenant/report/publication identifiers, values object, and valid generatedAt.
- sourceRequirementIds contains a repeated ID.

**Execution**
- Attempt publish and query the publication if it succeeds.

**Expected / disposition**
- Current PostgreSQL store source checks that the array is non-empty and every member is a non-empty string, but does not enforce uniqueness.
- Until the reporting owner approves uniqueness semantics, record whether publish succeeds as a characterization result. Do not mark acceptance pass/fail based on an assumed uniqueness rule.
- If uniqueness is approved, create a separate authorized code-change and negative-test proposal before changing implementation.

### PG-D019-09 — Invalid generatedAt (negative persistence case)

**Fixture**
- Valid report fields except generatedAt is a deliberately invalid timestamp string.

**Execution**
- Attempt publish and inspect publication, audit and outbox state using the same tenant scope.

**Expected**
- The operation must not leave a partial report, audit row or outbox event.
- Record the actual PostgreSQL error code/message class without relying on brittle full-message matching.
- This case characterizes the database cast/transaction behavior. If the approved API contract requires a stable application error code, that mapping needs a separate authorized change.

### PG-D019-10 — Reporting lineage and freshness (blocked pending owner decision)

Do not implement or assert source resolution, lineage completeness, acceptable staleness, freshness calculation, timezone rules, or late-arriving-data behavior until the reporting owner approves:
- authoritative source and source identity model;
- whether every sourceRequirementId must resolve and at what point;
- freshness timestamp meaning and source of truth;
- allowed staleness threshold by report type;
- behavior for missing, inaccessible, deleted or delayed source records;
- whether stale reports are rejected, flagged, or published with warning;
- required audit and UI disclosure.

After approval, derive positive, negative, boundary and failure-recovery cases from the signed decision. Until then status is **BLOCKED — OWNER DECISION REQUIRED**.

## 4. Shared fixture, isolation and cleanup requirements

- Use random UUID-derived tenant, record, policy, exception, report, publication and evidence IDs.
- Seed both tenants for every cross-tenant isolation assertion.
- Use a dedicated non-owner/non-superuser/non-BYPASSRLS role for RLS tests.
- Use a separate owner/admin connection only for narrowly scoped test setup and cleanup; never use it to assert application visibility.
- Assert tenant-scoped row counts for domain, audit and outbox effects where a mutation creates all three.
- On injected failure, assert all transactional side effects are absent.
- Cleanup only generated tenant-scoped test rows after app connections are closed. Drop only uniquely named test triggers/functions created by that test.
- If cleanup fails, record the residue and stop; do not broaden cleanup.

## 5. Required evidence record per test

| Evidence field | Required value |
|---|---|
| Test ID | PG-D019-01 through PG-D019-10 |
| Source commit | Exact tested repository SHA |
| Migration state | Exact migration versions and checksums |
| Database | Local/integration target identifier, PostgreSQL version; no credentials |
| Runtime | Node version and package manager version |
| Command | Exact command and required flags |
| Environment | Presence/absence of required variable names; never secret values |
| Fixture | Generated tenant and object IDs |
| Result | PASS / FAIL / BLOCKED / NOT RUN |
| Output | Retained raw test output or immutable evidence reference |
| Cleanup | PASS / FAIL with residue details |
| Reviewer | Named reviewer and review timestamp |
| Approval | Explicit owner approval reference where business semantics are involved |

## 6. Authority and closure rules

- This document is a proposed test design, not an approved business acceptance oracle.
- Test implementation and execution require the appropriate engineering authorization and a designated integration database.
- No new cloud resource, paid service, production data, or Business UAT target is authorized.
- Do not change application code or migrations solely to make these proposed tests pass.
- D-019 cannot close until requirement-level applicability and expected outcomes are owner-approved, required tests are implemented and executed against the intended persistence path, evidence is retained, and review/approval is recorded.
- L3-15 remains **OPEN_DESIGN_GAP**; Business UAT remains **HOLD — NOT AUTHORIZED**.

## 7. Source references reviewed

- `eper/packages/capabilities/postgres-services.ts`
- `eper/packages/capabilities/postgres-stores.ts`
- `eper/packages/capabilities/migrations/001_capability_persistence.sql`
- `eper/packages/capabilities/migrations/002_rls_force_audit_append_only.sql`
- `eper/tests/postgres-capability-live.integration.test.mjs`
- `eper/tests/persistent-authorization-policy.test.mjs`

**Review limitation:** Source inspection only. No tests were run as part of preparing this specification.
