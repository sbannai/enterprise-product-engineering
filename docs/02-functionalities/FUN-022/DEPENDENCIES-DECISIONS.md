# FUN-022 — Dependencies, decisions and open items

**Recorded assessment:** Controlled API hosting foundation; release blocked.

## Source-backed decisions and constraints

1. The checked-in Docker image is a minimal API runtime; scanner worker is not included.
2. Render configuration describes a Free-plan UAT service, not a selected production platform.
3. Health response must include exact deployed build SHA; reachability alone is insufficient.
4. UAT API remains disabled by default. Public bearer-token mode is restricted to synthetic technical smoke and must be disabled/revoked after the window.
5. Render Free ephemeral storage and in-memory capability services are not durable production persistence.
6. Payment migrations are not auto-applied on API startup; explicit target identity and authorization are required.
7. Artifact integrity verification is separate from deployment approval.
8. RC4 deployment/rollback runbook is draft; platform-specific commands and rollback rehearsal remain open.
9. B01 E1–E13 technical readiness and business UAT authorization remain separate gates.
10. Scanner-specific POS/till behavior remains deferred until that deployment use case; do not add scanner workers to this API deployment package.
11. No chargeable AWS resources are to be provisioned.
12. Do not create a second deployment to bypass issues in the existing deployment; use the existing authorized target once its readiness is established.

## Dependencies

| Dependency | Required evidence | Current state |
|---|---|---|
| Platform/service owner | Approved platform decision and exact service | Decision record says no platform selected |
| Immutable release artifact | Source SHA, workflow, artifact ID and digest | Historical RC4 candidate integrity recorded for one artifact |
| UAT target | Approved HTTPS host, health path and allowed host | Not supplied in platform decision record |
| Protected GitHub Environment | Required reviewers, restrictions and approval evidence | Not verified in B01 E1 assessment |
| Runtime configuration/secrets | Owner, injection mechanism, validation | Pending |
| Persistent database | Approved target, durable store selection, connectivity and migration ledger | Not evidenced for production target |
| Backup/restore | Recovery point, restore test and owner | Pending |
| Worker topology | API/worker split, runtime config and supervision | API Dockerfile only; scanner worker intentionally excluded |
| Security | Identity, secrets, network, tenant isolation and audit | Target evidence pending |
| Observability | Logs, metrics, alerts, thresholds, on-call | Not verified |
| Rollback | Platform-specific procedure, last-known-good release, rehearsal | Draft only; rehearsal not executed |
| B01 UAT gates | E1–E13 evidence and business approvals | Historical review 0/13 closed |
| Change/release authority | Approved change, window and explicit GO | Pending |

## Open owner decisions

- Select the authoritative deployment platform and exact service; confirm whether an existing Render UAT service is only a temporary synthetic target or the chosen non-production host.
- Identify the single existing deployment target to continue using; no second deployment is to be provisioned as a workaround.
- Approve UAT and production environment boundaries, hostnames, network and access policy.
- Define production persistence and migration/backup/restore ownership.
- Approve API and worker deployment topology and operational support.
- Define monitoring, SLO/error thresholds, incident response and escalation.
- Approve platform-specific deployment and rollback steps and conduct non-production rollback rehearsal.
- Reconcile all E1–E13 gate evidence and obtain separate business UAT authorization.
- Record production GO/NO-GO and approved maintenance window.

No open decision is assumed approved by this documentation package.
