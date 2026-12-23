# F-001 — Deployment, Environment Configuration and Release Management Design

**Status:** Source-mapped deployment/release design; platform decision and deployment authorization remain open.  
**Source baseline:** Main branch inspected 18-Dec-2026.  
**Purpose:** Define controlled movement of one immutable EPER build through local, CI, controlled UAT and production stages without confusing build evidence with deployment, business acceptance or release authorization.

## 1. Executive decision summary

EPER has a substantial technical release foundation:
- CI builds, typechecks, runs automated tests and applies multiple migration families to ephemeral PostgreSQL.
- A release-candidate workflow builds a container without pushing it, smoke-tests health/build identity, packages an immutable tarball and checksum, records metadata and uploads an artifact.
- The API container is multi-stage, pins Node 20 base tags, embeds a build ID and includes selected migration assets.
- The payment migration runner validates an approved checksum baseline before opening a database connection, serializes execution with a PostgreSQL advisory lock, checks the applied ledger and applies each migration with its ledger record in one transaction.
- A controlled UAT target preflight uses a protected GitHub environment, owner-provided HTTPS URL/health path/expected build ID, hostname allowlisting and retained result artifact.
- A deployment decision record and RC4 gate checklist explicitly record HOLD because no platform/target, executable deployment procedure, rollback rehearsal, live preflight, business UAT sign-off or release authorization is established.

The repository does **not** establish a selected hosting platform, executable platform deployment/promotion workflow, platform-specific rollback implementation, centrally approved secrets manager, complete configuration manifest, or production release authorization. The release-candidate workflow is packaging and smoke verification, not a deployment workflow.

## 2. Environment model and promotion boundaries

| Stage | Purpose | Permitted evidence | Promotion rule |
|---|---|---|---|
| Developer local | Build, unit/integration tests against disposable/local services | Commit, toolchain, command, output, local DB identity | No implicit promotion |
| CI | Reproducible build, tests, migration replay, integration evidence | Workflow/run ID, commit SHA, job outcomes, test logs, artifacts | Green required checks on exact commit |
| Release candidate | Immutable candidate packaging and smoke validation | Candidate artifact ID, source commit, digest, metadata, health/build check | Promote the exact artifact; do not silently rebuild |
| Controlled technical UAT | Owner-authorized target reachability, build identity and technical preflight | Protected environment approval, approved host, exact build ID, preflight artifact | Technical preflight does not imply business acceptance |
| Business UAT | Requirement-level tests by authorized business testers | Approved test cases/data, pass/fail, defects, evidence and business sign-off | Explicit business owner acceptance |
| Production | Authorized release under change control | All technical/business/security/data gates, GO decision and monitoring/rollback owners | Separate explicit production authorization |

Environment labels must be explicit and consistent. Audit environment values currently support `sandbox`, `uat` and `production`; worker configuration also uses `EPER_ENVIRONMENT` in local compose. Do not infer the entire runtime environment from `NODE_ENV` or an audit label alone.

## 3. Existing build and CI controls

### CI workflow

The root `.github/workflows/ci.yml`:
- Runs on manual dispatch, pushes to main and pull requests targeting configured branches.
- Uses Node 20 and `npm ci`.
- Runs typecheck and build.
- Runs focused regression tests and extensive PostgreSQL-backed integration checks.
- Applies payment, audit, capability, workflow, campaign scheduler, application-data and ticketing migrations to an ephemeral CI PostgreSQL database.
- Reapplies selected migration families to verify repeatability.
- Exercises tenant/RLS, audit immutability, restricted worker database roles, worker concurrency/fencing, retries, dead-letter replay and other integration behavior.

A green CI run is evidence for that commit and those jobs/environment variables only. It is not evidence of a deployment, target readiness, business acceptance or production approval. Skipped or unconfigured live tests must not be counted as passes.

### Release-candidate workflow

`.github/workflows/eper-release-candidate.yml`:
1. Checks out the source.
2. Installs dependencies with `npm ci` on Node 20.
3. Builds the release candidate.
4. Builds the UAT container locally with `EPER_BUILD_ID=$GITHUB_SHA`; it does not push the image.
5. Starts a local smoke container and verifies `/health`, exact build ID and unknown-route behavior.
6. Packages a versioned tarball and SHA-256 checksum.
7. Writes release metadata including source commit, run ID, workflow, runner OS, Node/npm versions and timestamp.
8. Uploads an immutable workflow artifact with a 90-day retention setting.

The workflow does not deploy the image, promote it between environments, provision infrastructure or authorize a release. The artifact's retention is a workflow setting, not a long-term records-retention decision.

## 4. Container/runtime contract

The current `eper/Dockerfile`:
- Uses Node 20 Bookworm slim build and runtime stages.
- Installs dependencies with `npm ci`.
- Runs TypeScript build in the build stage.
- Sets `NODE_ENV=production`, `HOST=0.0.0.0`, `PORT=8080`.
- Accepts `EPER_BUILD_ID` as a build argument and runtime environment value.
- Installs production dependencies and copies compiled output plus payment, capability, application-data and workflow migration assets.
- Runs as the non-root `node` user and starts the API entrypoint.

The Dockerfile comment explicitly says controlled UAT hosting only and that it does not authorize release. Node base image tags are not immutable digests in this file; target release policy should require reviewed base-image pinning and vulnerability scanning before production use.

The local compose file runs PostgreSQL 16 bound to loopback and includes optional application-data executor/reconciliation profiles. It supplies a local-only fallback password if not overridden. This is a developer convenience, not a production secret pattern. Production/UAT must use unique credentials injected by an approved secret mechanism; never reuse the local fallback.

## 5. Configuration and feature activation

The API entrypoint reads a large set of `EPER_*` environment variables to select persistence modes, enable APIs/workers, configure database pools, assign audit environment and bind security/provider integrations. Startup contains fail-closed dependency checks for several enabled capabilities (for example, durable Postgres, audit, identity, role/assignment and service dependencies).

The workflow outbox worker configuration validates:
- Explicit worker enablement.
- PostgreSQL audit persistence.
- Required database URL and expected database role.
- Database URL username matches the dedicated expected role.
- Worker ID syntax.
- Dispatcher module is under the deployment-bundled worker dispatcher directory.
- Batch, polling, context, retry and lease settings fall within bounded ranges.
- Worker database role is separate from the application database role.

### Target configuration manifest

Create a version-controlled, non-secret manifest for each environment with:
- Variable name, owner, purpose, required/optional, default, allowed values/range.
- Which service consumes it (API, worker, migration job, preflight).
- Whether it is secret or non-secret.
- Dependencies and activation prerequisites.
- Safe startup validation and readiness signal.
- Change approval and version reference.

Do not copy live values into the manifest. Secret values, tokens, passwords, private keys, database URLs and webhook secrets must never be committed, embedded in image layers, printed in logs or placed in command history.

### Feature flag governance

Feature flags are not a substitute for authorization. For each `*_ENABLED` flag, record:
- Business owner and technical owner.
- Environment allowlist and default-off behavior.
- Required persistence, identity, audit, role, entitlement and provider dependencies.
- Whether enabling it exposes a route, starts a worker, or permits an external side effect.
- Rollback/disable procedure and any in-flight work implications.
- Evidence of negative behavior when disabled and authorization behavior when enabled.

A feature is not production-ready merely because its environment flag exists or its startup dependency checks pass.

## 6. Secrets and provider configuration

The API source includes provider credential-presence checks and configuration metadata. The API entrypoint's provider runtime policy explicitly notes that real provider drivers and a secret-manager adapter are not wired into that entrypoint yet. Some provider selections are planning-only and payment configuration reports production disabled.

Target requirements:
- Use the hosting platform's approved secret store or organization-approved secret manager.
- Inject secrets at runtime using least-privilege service identities.
- Separate credentials by environment, service and database role.
- Rotate credentials with an owner, expiry/rotation evidence and emergency revocation procedure.
- Keep secrets out of Git, release artifacts, Docker build arguments, logs, screenshots and evidence packs.
- Test missing/expired/invalid credentials safely in non-production.
- Never use production provider credentials in local or CI environments.

Do not claim secret-manager integration or live provider activation until an actual adapter and runtime binding are verified.

## 7. Database migration and data release strategy

The payment migration runner provides strong controls:
- Checks an approved SQL-aware SHA-256 baseline and exact migration file set before opening the database connection.
- Uses an advisory lock to serialize migration execution.
- Checks each applied migration against the migration ledger.
- Accepts defined line-ending checksum compatibility for historical entries.
- Runs each migration and ledger insertion in one transaction.
- Refuses checksum mismatches.

CI applies and replays several migration families against ephemeral PostgreSQL. However, do not assume every family has identical checksum-baseline, transaction, lock or rollback guarantees without inspecting its runner.

### Required release migration sequence

1. Identify exact source commit, artifact ID/digest and migration file inventory.
2. Verify the migration baseline and expected schema version on the target.
3. Confirm backup/recovery point and restore owner.
4. Review expand/contract compatibility with the currently running application version.
5. Run migrations as a separate, explicitly authorized operation using the least-privilege migration identity.
6. Capture migration command, exit code, applied ledger, schema verification and timestamp.
7. Deploy/promote the same immutable application artifact.
8. Verify application health, subsystem readiness and compatibility.
9. Retain evidence and monitor within an approved observation window.

Do not automatically execute migrations on API startup. The UAT deployment guide explicitly states payment schema migrations are not automatically applied when the API container starts.

### Rollback and forward-fix

Application rollback and database rollback are separate decisions. Never assume a down migration exists or is safe. Prefer backward-compatible expand/contract migrations and a forward-fix strategy where destructive reversal could lose data. A rollback plan must state:
- Last-known-good artifact and configuration version.
- Whether schema remains compatible with the prior app version.
- Backup/snapshot and point-in-time recovery evidence.
- Data compensation/reconciliation plan.
- Decision owner, abort criteria and restore operator.
- Rehearsal evidence and post-restore integrity checks.

## 8. Artifact provenance and promotion

For each candidate, bind these immutable identifiers:
- Git commit SHA.
- CI workflow name, run ID and run attempt.
- Build toolchain versions.
- Container image digest (when an image is published).
- Release tarball name, SHA-256 and artifact ID.
- Migration inventory/baseline identity.
- Configuration manifest revision (never secret values).
- SBOM and vulnerability scan result (target release gate).
- Approvals, deployment change reference and target environment.

Promotion must transfer the same digest from candidate to UAT and production. A rebuild, re-tag without digest verification, or substituted artifact invalidates the prior candidate evidence. Current release-candidate workflow builds locally and uploads a tarball; a complete image registry/promotion chain is not established by that workflow.

## 9. Deployment and UAT target authorization

The authorized UAT target preflight workflow:
- Is manually dispatched.
- Uses protected GitHub environment `eper-business-uat`.
- Accepts owner-approved HTTPS base URL, health path and expected build ID.
- Reads `UAT_ALLOWED_HOST` from environment variables.
- Executes the authorized preflight script.
- Uploads result metadata as an artifact.

This is a target verification workflow, not a deployment workflow. A successful result proves only the approved endpoint is reachable and reports the expected build ID. It does not prove business functionality, tenant isolation, database correctness or formal UAT acceptance.

The deployment platform decision record currently states **DECISION REQUIRED — NO PLATFORM SELECTED**. The RC4 deployment gate checklist records platform/target authorization, deployment procedure, secret configuration, backup/rollback and rehearsal as blocked or unverified. Do not create or execute a new deployment workflow until the decision authority supplies the exact platform, service, approved UAT host, artifact delivery method, data strategy and named owners.

## 10. Release gates and authority

| Gate | Required evidence | Current disposition from repository records |
|---|---|---|
| Source and CI | Reviewed commit, required checks, build/test evidence | CI workflow exists; each release must be tied to exact run |
| Artifact integrity | Candidate ID, source SHA, digest and package verification | RC4 evidence recorded historically; reverify any candidate before use |
| Platform selection | Approved exact platform/service and owner | BLOCKED — no platform selected |
| Target authorization | Approved HTTPS host, environment and protected reviewers | BLOCKED / NOT VERIFIED |
| Configuration/secrets | Manifest, named owner, secret injection and validation | NOT VERIFIED |
| Migration/data safety | Inventory, backup, compatibility, owner and migration evidence | BLOCKED |
| Deployment execution | Reviewed platform procedure, operator, change and logs | NOT EXECUTED |
| Rollback | Executable platform-specific procedure and rehearsal | NOT EXECUTED |
| Technical target preflight | Approved target and exact build ID evidence | NOT EXECUTED for authorized target |
| Business UAT | Requirement-level test results, defects and authorized sign-off | NOT EXECUTED / NOT APPROVED |
| G9 traceability freeze | Approved baseline and explicit freeze decision | NOT FROZEN |
| Production release | Explicit release GO after all prerequisites | NOT AUTHORIZED |

Only the designated release authority can issue GO after all applicable gates are evidenced. A green CI, successful container smoke test, artifact checksum or health probe is never sufficient on its own.

## 11. Deployment and rollback execution record

Do not pre-fill execution outcomes. For each authorized change capture:
- Change/ticket, environment, platform/service and target identifier.
- Candidate artifact ID, source SHA, image/tarball digest.
- Configuration manifest version and secret rotation reference (never secret values).
- Migration inventory, backup reference and compatibility decision.
- Deployment operator, independent witness, approver and decision owner.
- Start/end timestamps, exact procedure revision and command/evidence references.
- Pre/post build identity, health/readiness, smoke tests and monitoring window.
- Incidents/deviations, rollback decision and restored artifact/build ID.
- Data integrity checks and business/service-owner acknowledgement.

## 12. Proposed acceptance scenarios — not executed in this documentation task

1. CI builds and tests the exact reviewed commit and records immutable run metadata.
2. Release candidate packaging embeds the exact source commit and rejects missing/invalid build identity.
3. Container runtime is non-root and contains only required production assets/dependencies.
4. Image base digests and vulnerability scan meet approved policy.
5. Feature flags default to safe states and fail closed when dependencies are missing.
6. Every enabled API/worker has its required persistence, audit, identity, role and entitlement dependencies.
7. Configuration validation reports variable names/codes but never secret values.
8. Secret values are injected at runtime and do not appear in image layers, logs or artifacts.
9. Candidate tarball/image digest is verified before every environment promotion.
10. UAT and production use separate credentials, data stores and protected approvals.
11. Migration baseline/file-set/checksum mismatch stops before database mutation.
12. Concurrent migration invocations serialize and produce one consistent ledger.
13. Migration and ledger update commit atomically; failure leaves no partial migration record.
14. Application rollback is proven compatible with the current schema or invokes the approved recovery strategy.
15. UAT preflight rejects an unapproved host and mismatched build ID.
16. A successful technical preflight does not mark business UAT accepted.
17. Deployment cannot proceed while any mandatory gate is blocked, unverified or not executed.
18. Release authority records explicit GO/NO-GO with linked evidence and named owners.

## 13. Source inventory reviewed

- `.github/workflows/ci.yml`
- `.github/workflows/eper-release-candidate.yml`
- `.github/workflows/eper-authorized-uat-target-preflight.yml`
- `.github/workflows/eper-reexec-uat.yml`
- `eper/package.json`
- `eper/Dockerfile`
- `eper/docker-compose.local.yml`
- `eper/apps/api/main.ts`
- `eper/apps/api/server.ts`
- `eper/packages/workflows/workflow-outbox-worker-config.ts`
- `eper/scripts/migrate-payments.mjs`
- `eper/scripts/migration-checksums.baseline.json`
- `eper/UAT_DEPLOYMENT.md`
- `eper/uat/EPER_DEPLOYMENT_PLATFORM_DECISION_RECORD.md`
- `eper/uat/EPER_RC4_DEPLOYMENT_GATE_CHECKLIST.md`
- `eper/uat/RC2_DEPLOYMENT_AND_ROLLBACK_EVIDENCE_RUNBOOK_DRAFT.md`

## 14. Explicit non-actions and release status

No deployment was initiated. No image was pushed, no hosting platform selected, no chargeable cloud resource provisioned, no production secret handled, no migration run, no database changed, no release promoted, and no rollback attempted. No business UAT or production approval is inferred.

**Current decision: HOLD — NOT AUTHORIZED FOR DEPLOYMENT. Business UAT remains HOLD — NOT AUTHORIZED.**
