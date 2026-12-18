# FUN-022 — Production deployment readiness

**Recorded assessment:** **Controlled API hosting foundation; release blocked.**  
**Historical source baseline reviewed:** `main` commit `4697bf7a4718b1d36c211076b4185c5b590fa273`.  
**Historical percentage:** Not established by the retrieved controlled record; intentionally not inferred or remeasured.  
**Identity:** FUN-022 is the FUN-series production deployment readiness package. Do not conflate it with F-022 or alter the canonical 46-item inventory without owner-approved reconciliation.

## 1. Purpose and scope

Establish an evidence-led path from a reproducible, immutable EPER API build to a controlled non-production UAT deployment and, only after separate approvals, a production release. This functionality covers artifact identity, platform selection, target authorization, runtime configuration, health/build identity, data persistence and migrations, security, observability, rollback, operational ownership and release decision controls.

A running API, successful container build, healthy endpoint, passing synthetic smoke test or existing hosting service is not by itself production readiness or business acceptance.

## 2. Source baseline and verified foundations

The following repository sources were inspected on main at the recorded baseline:

- `eper/Dockerfile`: multi-stage Node 20 Bookworm-slim API container; build stage installs dependencies and compiles the API; runtime installs production dependencies, copies dist and selected migration sources, runs as the non-root `node` user and starts `dist/apps/api/main.js`. The image does not start a scanner worker.
- `render.yaml`: Render web service `eper-b01-uat`, Docker runtime, Free plan, Singapore region, health check `/health`; `EPER_LOCAL_CAPABILITY_API=false` and `EPER_UAT_API_ENABLED=false` by default.
- `eper/RENDER_UAT_RUNBOOK.md`: documented Render UAT health check, exact build SHA expectation, guarded public bearer-token synthetic route, six-family synthetic smoke instructions and disable/revoke rollback steps.
- `eper/UAT_DEPLOYMENT.md`: controlled container build/local health smoke instructions; requires owner-selected non-production HTTPS target and protected GitHub Environment for authorized remote preflight; payment migration is explicit and not auto-run at API startup.
- `eper/uat/EPER_DEPLOYMENT_PLATFORM_DECISION_RECORD.md`: platform decision required; no platform selected in that record; owners, target, artifact delivery, secrets, data/migrations, rollback, health, change window and operations ownership pending.
- `eper/uat/EPER_RC4_DEPLOYMENT_GATE_CHECKLIST.md`: candidate artifact integrity was recorded PASS for identified RC4 artifact; platform/target, rollback, live preflight, UAT, G9 freeze, monitoring/support and release authorization remained blocked, unverified or not executed.
- `eper/uat/RC2_DEPLOYMENT_AND_ROLLBACK_EVIDENCE_RUNBOOK_DRAFT.md`: owner-approved platform-specific deployment/rollback commands and rollback rehearsal are not evidenced; the runbook is explicitly draft.
- `eper/uat/B01_E1_E13_EXISTING_EVIDENCE_ASSESSMENT.md`: historical 2026-10-12 assessment found 0 of 13 B01 gates evidenced closed in that review. Its 63/63 technical preflight and other CI pilot results were explicitly not business UAT, acceptance or production evidence.

These findings are bounded to the named source files and baseline; they are not a fresh live-hosting inspection or a current deployment status check.

## 3. Runtime and hosting constraints

1. The checked-in Render configuration is explicitly a Free-plan UAT web service, not an approved production platform decision.
2. Render Free storage is ephemeral. The UAT runbook states current capability services use in-memory stores; state/evidence is not durable across restarts or deploys.
3. The API container is not a complete worker fleet. Scanner worker startup is excluded; scanner execution is deferred to POS/till deployment as a use case and must not be added to the API image by assumption.
4. The UAT API route is disabled by default. Public bearer-token mode is documented only for controlled synthetic technical smoke and carries explicit public-endpoint risk acknowledgement. It is not a production authentication model.
5. The six-family smoke is synthetic technical evidence only. HTTP 200 is not requirement or business acceptance.
6. The payment migration runner is explicit; migrations are not automatically applied at API startup. Every target DB change requires separate authorization, identity confirmation, backup/recovery review and migration evidence.
7. A successful `/health` response proves reachability and the exact build ID only. It does not prove durable persistence, tenant security, provider readiness, business workflows or production operations.

## 4. Functional requirements

- Build an immutable candidate from an approved commit; record source SHA, workflow run, artifact ID, artifact digest, package version and provenance.
- Verify downloaded artifact digest and embedded package digest before promotion.
- Promote the same immutable artifact between environments; do not silently rebuild or substitute it.
- Select the exact deployment platform/service through a recorded owner decision before adding executable deployment commands.
- Maintain explicit separation of development, UAT and production configuration, identity, data and secrets.
- Require approved HTTPS host, TLS/DNS, protected deployment environment and authorized reviewers for remote UAT.
- Expose a health endpoint that returns service identity and the exact deployed 40-character build SHA; mismatch or missing build identity is a failure.
- Keep UAT execution routes disabled by default; if separately approved for a bounded synthetic test window, isolate tenant/principal, protect credentials, capture evidence and disable/revoke immediately afterward.
- Require explicit runtime persistence selection and prove durable stores, migration state, backup/restore and recovery before production readiness.
- Keep API and separately supervised worker runtimes independently specified, packaged, secured and operated.
- Apply least-privilege runtime identities, managed secrets, network restrictions, tenant isolation, audit logging and vulnerability controls.
- Define logs, metrics, traces, alerts, service-level thresholds, incident ownership and escalation.
- Require a platform-specific deployment and rollback procedure, last-known-good artifact, migration compatibility strategy and successful non-production rollback rehearsal.
- Require a change record, approved window, operator, independent witness and explicit GO/NO-GO decision.
- Preserve separate decisions for UAT authorization, UAT execution, business acceptance, production release and deployment.

## 5. Deployment lifecycle

1. Approve release candidate and exact source commit.
2. Build once; retain workflow and artifact provenance.
3. Verify artifact and embedded digest, version and release metadata.
4. Complete platform decision, service ownership and target environment definition.
5. Review runtime configuration, secrets, identity, network, database and worker requirements.
6. Approve migration/backup/recovery plan where applicable; execute only under separate authorization.
7. Complete protected-environment and target-host controls.
8. Deploy the immutable artifact to the authorized non-production target.
9. Verify health response and exact build SHA.
10. Run only authorized synthetic technical smoke; preserve per-case evidence.
11. Validate durable persistence, security, monitoring, worker operations and recovery independently.
12. Rehearse platform-specific rollback in non-production.
13. Complete B01 E1–E13 gate evidence and formal Business UAT approval/execution/acceptance as separate steps.
14. Obtain explicit production release approval and approved change window.
15. Promote the approved immutable artifact; monitor and record outcome.

## 6. Rollback requirements

Rollback must be specific to the selected platform and data architecture. The approved procedure must identify trigger thresholds, decision owner, last-known-good artifact/build, configuration restoration, data compatibility/backup/restore treatment, execution operator, health/build checks, data-integrity checks, communication and evidence capture. The current generic RC4 runbook explicitly says platform-specific deployment/rollback commands are not defined and must not be improvised.

The Render UAT runbook has a narrower synthetic-route shutdown procedure: disable the UAT API, rotate/revoke its token, remove public-risk acknowledgement, verify UAT route returns 404 and health still reports the deployed build. This is not a production rollback procedure.

## 7. Acceptance criteria

- Platform and exact service are selected and approved by the service/platform authority.
- Artifact provenance, SHA-256 integrity and immutable promotion are verified.
- Approved HTTPS target, protected environment, reviewers and deployment access are evidenced.
- Runtime config, secret ownership, identity and network controls are reviewed.
- Database durability, migration ledger, backup and restore are proven for the target.
- API and required workers have independent runtime and operational readiness evidence.
- Health/build identity matches the exact promoted artifact.
- Authorized synthetic smoke and required integration/security tests pass against the intended target.
- Monitoring, alerts, logs, on-call and escalation are operational.
- Platform-specific rollback is approved and rehearsed successfully in non-production.
- All B01 E1–E13 requirements applicable to UAT are independently evidenced and business UAT is separately authorized/accepted.
- Release authority records explicit GO for exact artifact, target and change window.

## 8. Current disposition

**Controlled API hosting foundation; release blocked.** The source includes an API container, Render Free UAT manifest, health/build identity contract, synthetic six-family smoke instructions, default-disabled UAT endpoint and limited UAT route shutdown procedure. These are controlled UAT foundations only.

The deployment platform decision record remains unselected/pending; the RC4 gate checklist records artifact integrity for one named candidate but blocks target/platform authorization, deployment method, data/rollback, live preflight, UAT, G9 freeze, operations and release approval. The RC4 rollback runbook remains draft and platform-specific rollback rehearsal is not executed. Render Free ephemeral storage and in-memory capability stores are not a production durability solution. No current production release readiness or production authorization is claimed.

No chargeable AWS resources are authorized. Do not create a second deployment to work around readiness gaps; validate the already selected/existing deployment target only after the owner decision and entry controls are evidenced. Business UAT remains **HOLD — NOT AUTHORIZED**.
