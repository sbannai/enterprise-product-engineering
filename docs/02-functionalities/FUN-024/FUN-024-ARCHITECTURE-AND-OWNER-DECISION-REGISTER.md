# FUN-024 — Consolidated architecture and owner decision register

**Status:** Decision log opened; no decisions in this register have been approved by this increment.  
**Package classification:** Supplemental to the controlled 46-item portfolio pending D-001.  
**Decision inventory:** 36 decision records (D-001–D-036).  
**Business UAT:** **HOLD — NOT AUTHORIZED**.

## 1. Purpose

This register consolidates decisions that were previously distributed across the end-to-end contracts, authorization/maker-checker, business-action catalogue, provider integration, operational recovery, privacy/retention and audit-assurance documents. It is the single working index for owner assignment, decision evidence and implementation dependencies.

The register does not make policy decisions on behalf of Product, Business, Security, Finance, Privacy, Legal, Platform, Operations or the portfolio owner. Every row remains OPEN, NOT_ESTABLISHED or NOT_AUTHORIZED as applicable. No role, threshold, provider, credential, endpoint, retention period, risk tier, retry limit, lease duration, SLO or release authority is inferred.

## 2. Priority interpretation

- **P0:** Blocking a safe contract/implementation baseline or a mandatory certification/release control. P0 does not mean the decision has been made.
- **P1:** Required before the affected operational, provider, UX or assurance capability is accepted; may be sequenced after foundational decisions where dependency permits.

## 3. Decision domains and counts

| Domain | Decision IDs | Count |
|---|---|---:|
| Governance and product/domain | D-001–D-004 | 4 |
| Architecture and identity/security | D-005–D-011 | 7 |
| Risk and business controls | D-012–D-014 | 3 |
| Provider and integration | D-015–D-020, D-035 | 7 |
| Workflow/platform/operations | D-021–D-025, D-036 | 6 |
| Privacy and data | D-026–D-029 | 4 |
| Audit and evidence | D-030–D-032 | 3 |
| UX, release and business acceptance | D-033–D-034 | 2 |
| **Total** | **D-001–D-036** | **36** |

The authoritative row-level details, required evidence and status are in `FUN-024-DECISION-REGISTER.csv`.

## 4. Critical decision sequence

1. **D-001–D-004:** Confirm portfolio scope, action inventory, target semantics and trusted ingress.
2. **D-005–D-009 and D-012:** Resolve contract governance, digest compatibility, maker-checker semantics, identity authority, action approval policy and risk classification.
3. **D-021–D-023 and D-036:** Approve persisted-state mapping, transaction boundaries, lease/fencing and retry/recovery policy before implementation.
4. **D-026–D-032:** Approve privacy, retention, provider processing and audit integrity boundaries before sensitive data or external actions are enabled.
5. **D-015–D-020 and D-035:** Only after a provider is separately selected, resolve account mapping, credentials, idempotency, outcome, callbacks, limits and support ownership.
6. **D-033:** Complete full UX assets and accessibility review.
7. **D-034:** Verify all exact-head release/UAT gates and obtain explicit business authorization.

This is a dependency guide, not a permission to implement or activate external side effects.

## 5. Architecture hold points

- Maker-checker: resolve the source-level unconditional requester/approver inequality before changing approval behavior.
- Hash compatibility: approve canonicalization and versioning before changing proposal digest behavior.
- Transaction boundaries: explicitly document what is atomic and what requires outbox/reconciliation.
- At-least-once delivery: provider/consumer dedupe and receiver retention must cover approved retry/replay horizons.
- Unknown outcomes: retain reconciliation-required state; do not retry blindly or rotate idempotency keys.
- Persisted state: proposed state names require mapping to actual migrations/enums and exact target DB verification.
- Privacy/audit: classification, legal basis, retention, legal hold, key custody and independent verification require accountable owner decisions.
- Provider boundary: provider registration or capability discovery must never automatically activate dispatch.

## 6. Decision workflow and required record

For each decision, the accountable owner must record:
- named decision-maker and authority;
- decision ID and exact question;
- selected option and rejected alternatives, with rationale;
- applicable scope, affected action types and tenant/application boundaries;
- effective date, policy/schema version and review/expiry trigger where relevant;
- dependencies, implementation consequences and residual risks;
- supporting evidence and reviewer/sign-off references.

Only after the owner decision is recorded should the decision status change. Any implementation must reference the approved decision IDs and remain separately reviewed and tested. Changes to a decision require versioned supersession, not silent edits.

## 7. Current disposition and non-actions

- This increment creates an index and decision records only; it does not select any option or approve any policy.
- All 36 records remain OPEN, NOT_ESTABLISHED or NOT_AUTHORIZED as appropriate.
- No code, schema, migration, database, worker, queue, provider, credential, endpoint, network, deployment or cloud resource changed.
- No tests, scans, provider sandbox checks, privacy impact assessments, audit integrity tests or UX reviews were run.
- FUN-024 remains supplemental pending portfolio-owner decision.
- Business UAT remains **HOLD — NOT AUTHORIZED**.
