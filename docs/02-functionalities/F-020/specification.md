# F-020 — Customer Asset Scanning and Synthetic Storage Runtime

**Canonical title:** Customer asset scanning and synthetic storage runtime  
**Baseline:** 55% (08-Dec comparison); **latest controlled estimate: 60%** (17-Dec-2026, +5 pp).  
**Status:** Documentation draft. No implementation, deployment, provider activation or UAT is authorized by this package.

## 1. Purpose and outcomes
Define the asynchronous customer-asset inspection lifecycle and a synthetic storage test runtime. Assets must not become available merely because upload completed. Scan work must be durably dispatched, claimed under a lease and generation fence, executed by a bounded worker/child process, and finalized only with a trusted outcome.

The synthetic provider enables deterministic, network-free contract testing. It is not real storage and does not scan customer bytes.

## 2. Scope
- Durable scan dispatch, claim, lease renewal, claim-generation fencing and finalization.
- Worker polling, batch/concurrency/timeouts, child process supervision, bounded IPC/output and cancellation.
- Child workload identity using SPIFFE/SPIRE contract, narrow PostgreSQL scan-input resolver and deployment-owned provider credential resolution.
- Provider-neutral object verification and malware scan result contract.
- Synthetic-only storage driver and secret resolver.
- Retry, dead-letter, exhausted-scan recovery, audit and asset availability gate.
- Integration contract with F-012 asset repository and F-019 customer workspace.

Out of scope: selecting/provisioning hosting platform, deploying SPIRE, CA/signer, secret broker, real storage/scanner provider, image promotion, processing customer bytes, POS deployment, production activation, Business UAT or chargeable cloud resources. POS-specific scanner behavior remains a future POS deployment use case.

## 3. Trust boundaries
**Parent worker:** owns durable claim, lease renewal, claim-generation fencing, finalization, retry/dead-letter and audit. It does not pass parent database pools or general-purpose credentials to child.

**Scanner child:** one bounded attempt. It independently validates expected workload identity, audience and expiry; resolves scoped input through approved database function using a dedicated PostgreSQL LOGIN role; obtains provider/scanner dependencies from deployment-owned composition. It must not trust tenant/application/asset authority asserted solely by parent IPC.

**Provider/scanner:** trusted service identity comes from runtime configuration. Timeout, malformed response, integration failure or unknown outcome maps to error, never clean.

**Synthetic runtime:** in-memory, network-free, metadata-only. Never accepts, reads, uploads, downloads, hashes or scans customer bytes. Synthetic resolver accepts only synthetic URI references and returns a fixed marker, not secret material. Default object verification is unknown and scan outcome is timeout. Explicit test fixtures may inject simulated outcomes, which are never production verdicts.

## 4. Scan lifecycle
1. Upload service records eligible upload/session and provider reference.
2. Durable scan dispatch is recorded.
3. Worker atomically claims bounded jobs for tenant/application and scanner service.
4. Claim includes lease and generation; worker renews lease while active.
5. Worker launches supervised child with bounded protocol envelope.
6. Child preflights runtime, obtains short-lived workload identity, validates it and resolves job input through restricted database function.
7. Child resolves provider credentials inside approved runtime and performs object verification/scan.
8. Child returns bounded schema-validated result.
9. Parent checks current claim generation before finalizing.
10. Clean may clear scan gate only if asset remains active and result trusted.
11. Infected transitions to quarantine/rejection; error follows bounded retry and then dead-letter/recovery.
12. Late, duplicate or stale child result cannot overwrite newer durable state.
13. Customer workspace sees authoritative lifecycle only; pending/error/infected assets remain unavailable.

## 5. Functional requirements
| ID | Requirement | Priority |
|---|---|---|
| F020-FR-001 | Persist scan dispatch durably and correlate upload session, asset, tenant and application. | P0 |
| F020-FR-002 | Atomically claim with worker identity, lease and generation. | P0 |
| F020-FR-003 | Bound poll interval, batch, concurrency, lease and timeout. | P0 |
| F020-FR-004 | Renew lease only while claim is current; abort child on lease loss. | P0 |
| F020-FR-005 | Fence finalization and recovery by current claim generation. | P0 |
| F020-FR-006 | Supervise child with bounded IPC, output and deadline. | P0 |
| F020-FR-007 | Terminate child/descendants on timeout or cancellation and complete cleanup. | P0 |
| F020-FR-008 | Child independently validates SPIFFE ID, audience and expiry. | P0 |
| F020-FR-009 | Child DB role has EXECUTE-only access to approved scan-input resolver, not direct table access. | P0 |
| F020-FR-010 | Resolve provider credentials inside child; no secret material in IPC/logs. | P0 |
| F020-FR-011 | Normalize outcomes to clean/infected/error; uncertainty is error. | P0 |
| F020-FR-012 | Only trusted clean result plus active asset lifecycle can clear scan gate. | P0 |
| F020-FR-013 | Bound retry and auditable dead-letter/exhausted recovery. | P0 |
| F020-FR-014 | Reject stale/duplicate results and prevent state overwrite. | P0 |
| F020-FR-015 | Synthetic runtime accepts marker credentials only. | P0 |
| F020-FR-016 | Synthetic driver remains network-free and metadata-only; no customer bytes. | P0 |
| F020-FR-017 | Synthetic defaults remain inconclusive; fixtures are explicitly simulated. | P0 |
| F020-FR-018 | Synthetic operations preserve idempotency and tenant/application isolation. | P0 |
| F020-FR-019 | Audit scan transitions/retries/recovery without secrets or file contents. | P0 |
| F020-FR-020 | F-012/F-019 retrieval paths enforce current authorization and asset lifecycle. | P0 |
| F020-FR-021 | Exact child Node runtime preflight occurs before PostgreSQL pool creation. | P0 |
| F020-FR-022 | Deployment host registers cleanup for partial initialization/cancellation. | P1 |
| F020-FR-023 | Activation requires approved platform, attestation, CA/signer, DB mapping, broker, provider/scanner composition, image and non-prod evidence. | P0 |

## 6. Retry and recovery
Transient errors may retry only within explicit attempt/time bounds. Lease loss aborts child; claim-generation fencing rejects late writes. Timeout, process crash, invalid IPC, oversized output, malformed result, identity failure or provider failure is never clean. Exhausted work enters controlled dead-letter/recovery. Recovery must be fenced, auditable and must not duplicate provider operations. Distinguish transient transport, permanent content rejection, identity/configuration failure and exhausted attempts.

## 7. Synthetic storage contract
| Dimension | Contract |
|---|---|
| Credential source | synthetic:// reference only |
| Credential result | Marker only; no secret |
| Storage behavior | In-memory metadata map |
| Network/customer bytes | None; no upload/download/hash/scan |
| Idempotency | Same upload session yields same provider reference |
| Isolation | Cross-tenant/application operations denied or unknown |
| Default verification | Unknown |
| Default scan | Timeout/inconclusive |
| Test overrides | Explicit simulated fixtures only |
| Simulated clean | Never a production malware verdict |

## 8. Current-main evidence and qualifications
The controlled 17-Dec tracker records:
- PR #531 merged to main.
- Startup preflight checks the configured child Node executable/version before PostgreSQL pool creation; fails closed for missing, failed, timed-out, excessive/invalid output or version mismatch.
- Exact target in source/test evidence: /opt/eper/node24/bin/node, version v24.22.2.
- Isolated PR #531 worktree: build PASS; four focused bootstrap-guard/runtime-preflight/launcher/supervisor test files passed 37/37; diff check clean.
- Post-merge main push workflows: 13/13 success on merge commit e2c3ad6e373cc81524f6b6c2ea71bed9cee61e2d.

This validates a bounded startup-preflight slice, not a deployed scanner host or real provider/scanner execution. Node 20 remains EPER application baseline; the scanner child Node 24.22.2 preflight is a bounded runtime requirement, not a general platform migration.

Read-only source review covered:
- eper/packages/assets/customer-asset-scan-worker.ts
- eper/packages/assets/storage-malware-scan-adapter.ts
- eper/packages/assets/customer-asset-scan-deployment-adapter.ts
- eper/packages/assets/customer-asset-scan-child-composition-loader.ts
- eper/packages/assets/customer-asset-scan-child-runtime-preflight.ts
- eper/packages/assets/customer-asset-scan-child-supervisor.ts
- eper/apps/worker/customer-asset-scan-main.ts
- eper/apps/worker/customer-asset-scan-child-main.ts
- eper/packages/integrations/synthetic-provider-storage-driver.ts
- eper/packages/integrations/synthetic-provider-storage-secret-resolver.ts
- eper/uat/EPER_SCANNER_CHILD_SPIFFE_WORKLOAD_IDENTITY_ADR.md
- Focused tests for synthetic storage runtime, child runtime preflight and deployment host conformance.

Source presence and historical tests are not fresh test execution in this package. No local test bed, database ledger or deployed runtime was inspected.

## 9. Deployment-owned prerequisites — OPEN
1. Select approved hosting platform and operating model.
2. Implement real platform-level process attestation and SPIRE selectors.
3. Deploy/operate SPIRE Workload API and verify identity/audience/rotation/revocation.
4. Approve production CA/signer and short-lived PostgreSQL LOGIN mapping.
5. Approve secret broker and least-privilege provider credential resolution.
6. Supply concrete provider/scanner runtime composition and cleanup ownership.
7. Build, sign, validate and promote immutable scanner image/artifact.
8. Demonstrate integrated non-production platform, identity, DB, broker, provider and scanner evidence.
9. Prove alerting, recovery, image rollback, capacity and incident procedures.
10. Obtain separate deployment/release approval before activation.

No platform is selected and no cloud resource is authorized.

## 10. Proposed validation catalogue — NOT EXECUTED
| ID | Scenario | Expected result |
|---|---|---|
| T01 | Duplicate scan dispatch | Durable idempotent operation |
| T02 | Concurrent workers claim same job | Single current fenced claim |
| T03 | Lease renewal succeeds | Claim remains current |
| T04 | Lease renewal fails | Child aborted; stale result fenced |
| T05 | Child timeout | Terminate child; bounded retry/error |
| T06 | Child returns after new generation | Reject stale result |
| T07 | Worker shutdown during scan | Child cancellation and cleanup |
| T08 | Child output exceeds bound | Terminate/reject |
| T09 | Malformed IPC/result | Fail closed |
| T10 | Missing/mismatched Node executable | Preflight fails before DB pool |
| T11 | Probe timeout/nonzero/oversized output | Fail closed |
| T12 | Untrusted composition path | Reject module |
| T13 | Partial host initialization | Registered cleanup executes once |
| T14 | Workload API unavailable | Child fails closed |
| T15 | SPIFFE ID/audience mismatch | Child fails closed |
| T16 | Expired/invalid SVID | Child fails closed |
| T17 | Parent IPC scope differs from DB resolver | Use DB-derived scope only |
| T18 | Child DB role direct table read | Permission denied |
| T19 | Child DB role calls approved resolver | Only scoped input returned |
| T20 | Non-synthetic URI in synthetic resolver | Reject |
| T21 | Synthetic resolver returns credentials | Marker only |
| T22 | Synthetic driver receives non-synthetic marker | Reject |
| T23 | Repeated synthetic create by session | Same provider reference |
| T24 | Cross-tenant synthetic lookup/renew/download | Denied/unknown |
| T25 | Default synthetic object verification | Unknown |
| T26 | Default synthetic scan | Timeout/inconclusive |
| T27 | Explicit fixture outcome | Labelled simulation only |
| T28 | Real scan adapter timeout/throw | Error, never clean |
| T29 | Infected verdict | Quarantine/reject |
| T30 | Clean result after asset deleted/revoked | No availability transition |
| T31 | Attempts exhausted | Dead-letter/recovery + audit |
| T32 | Recovery races new claim | Generation fencing |
| T33 | Secret/file bytes in audit event | Sensitive values absent |
| T34 | Manifest/download source disagreement | Hold pending F-012/F-019/F-020 parity resolution |
| T35 | Real non-production host integration | All platform prerequisites evidenced |
| T36 | Image promotion/rollback | Immutable provenance and approval |

All 36 cases are proposed; none was executed for this package.

## 11. Acceptance criteria
- Durable dispatch, claim, lease and generation fencing demonstrated.
- Child process time/output/concurrency/cleanup bounded.
- Child identity and DB input authority independent of parent IPC.
- Provider/scanner uncertainty never maps to clean.
- Clean verdict requires asset still active and eligible.
- Synthetic runtime is network-free, metadata-only, marker-only and inconclusive by default.
- Retry/dead-letter/recovery is durable, bounded and audited.
- Runtime preflight occurs before DB pool creation and fails closed.
- F-012/F-019/F-020 manifest/download source parity is resolved and regression-tested.
- Real deployment prerequisites and non-production integration evidenced before activation.
- Business acceptance and UAT authorization remain separate explicit gates.

## 12. Status and governance
60% is the latest controlled planning estimate, not production readiness or full scanner completion. PR #531 startup-preflight slice is merged; 37/37 focused tests and 13/13 post-merge workflows are recorded. Synthetic provider is test-only. Real scanner/provider composition and deployment gates remain open. No tests or migrations were run for this documentation package. No deployment, provider activation, chargeable cloud resource or customer-data processing occurred. Business UAT: **HOLD — NOT AUTHORIZED**.

## 13. References
PR #531; Issue #459; EPER_SCANNER_CHILD_SPIFFE_WORKLOAD_IDENTITY_ADR.md; source and test paths listed above; EPER_Status_2026-12-17_Functionality_Progress_Reestimated.xlsx.
