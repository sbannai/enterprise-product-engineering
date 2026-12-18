# FUN-022 — Deployment readiness validation catalogue

**Status:** Proposed validation; NOT RUN in this documentation task. Historical source evidence must be revalidated against the exact current candidate and target.

| ID | Validation | Expected result | Status |
|---|---|---|---|
| DEP-001 | Build from approved source SHA | Build provenance records exact commit | Proposed / NOT RUN |
| DEP-002 | Verify GitHub artifact ZIP SHA-256 | Matches published artifact digest | Proposed / NOT RUN |
| DEP-003 | Verify embedded package digest and version | Exact match to release manifest | Proposed / NOT RUN |
| DEP-004 | Promote immutable artifact | Same digest across environments; no rebuild/substitution | Proposed / NOT RUN |
| DEP-005 | Platform decision | Approved exact platform/service and owner exist | BLOCKED / pending decision |
| DEP-006 | Target authorization | Owner-approved HTTPS host, health path and environment | BLOCKED / pending |
| DEP-007 | Protected environment | Required reviewers and branch restrictions evidenced | Proposed / NOT RUN |
| DEP-008 | Container runtime | Node version, non-root user, startup and exposed port verified | Proposed / NOT RUN |
| DEP-009 | Health/build identity | HTTP 200 and exact 40-character deployed SHA | Proposed / NOT RUN |
| DEP-010 | Missing/mismatched build ID | Health fails closed; no readiness pass | Proposed / NOT RUN |
| DEP-011 | UAT endpoint default | UAT API disabled by default | Source configuration observed; exact-target test pending |
| DEP-012 | Public UAT guardrails | Synthetic tenant/principal, unique secret, explicit risk acknowledgement, bounded window | Proposed / NOT RUN |
| DEP-013 | UAT endpoint shutdown | Disable, rotate/revoke token, remove acknowledgement, verify route 404 and health | Proposed / NOT RUN |
| DEP-014 | Six-family synthetic smoke | Capture all six family outcomes against exact deployed SHA | Proposed / NOT RUN |
| DEP-015 | Business acceptance boundary | Technical HTTP 200 not misclassified as business acceptance | Review check pending |
| DEP-016 | Durable database | Approved persistent target and connection identity verified | BLOCKED / not evidenced |
| DEP-017 | Migration safety | Explicit migration, checksum, backup/recovery and target identity evidence | BLOCKED / not evidenced |
| DEP-018 | Runtime worker topology | Required workers independently packaged/supervised; scanner excluded until POS/till scope | Proposed / NOT RUN |
| DEP-019 | Secrets and identity | No secrets in repo/logs/build args; authorized injection and least privilege | Proposed / NOT RUN |
| DEP-020 | Observability | Logs, metrics, alerts, dashboards and on-call verified on target | BLOCKED / not evidenced |
| DEP-021 | Rollback procedure | Platform-specific steps, thresholds, owner and last-known-good artifact approved | BLOCKED / not evidenced |
| DEP-022 | Rollback rehearsal | Non-production rollback passes with before/after build and data checks | NOT EXECUTED in reviewed checklist |
| DEP-023 | B01 E1–E13 | Every applicable gate independently verified and authorized | Historical assessment 0/13 closed on 12-Oct-2026 |
| DEP-024 | Production release | Explicit GO tied to immutable artifact, environment and approved change window | BLOCKED / not authorized |

Evidence capture requires exact source SHA, workflow run, artifact ID/digest, environment, timestamps, operator/reviewer, commands, raw outputs and sanitized logs. Do not convert historical workflow results into current exact-target evidence.
