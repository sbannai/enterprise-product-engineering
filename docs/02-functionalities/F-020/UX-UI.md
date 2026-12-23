# F-020 — UX/UI: Customer Asset Scanning and Synthetic Storage Runtime

**Design status:** Draft operations UX specification. No production UI or operational action is authorized.

## Principles
- Show truthful scan backlog, claim, lease, attempt, outcome and recovery state.
- Customer surfaces use plain-language lifecycle labels only.
- Synthetic runtime is visibly test-only and isolated from production controls.
- No exposure of customer bytes, secrets, provider references, raw stack traces or internal scanner identity.
- All state-changing operations require server authorization and audit.

## Personas
| Persona | Job | Boundary |
|---|---|---|
| Asset Operations Engineer | Monitor scan queue and worker health | No implicit access to customer file contents |
| Security Operator | Review quarantine and error trends | Verdict and privileged actions separately governed |
| Platform/Deployment Engineer | Configure approved host identity and dependencies | Secrets only through approved broker |
| Support Operator | Explain customer-visible pending/failed state | No scanner override |
| Customer User | See upload/scan/availability state | No internal scanner details |

## Information architecture
1. Scanner Overview
2. Queue and Backlog
3. Scan Job Detail
4. Worker/Child Runtime Health
5. Retry and Dead-letter Review
6. Quarantine/Recovery Review
7. Synthetic Runtime Test Console (non-production only)
8. Deployment Readiness and Evidence
9. Audit and Event History
10. Customer Asset Status

## Screen inventory
| ID | Screen | Purpose / key elements |
|---|---|---|
| F020-UI-01 | Scanner Overview | Queue depth, oldest pending age, active workers, success/error trend, dead-letter count |
| F020-UI-02 | Scan Queue | Safe tenant/app scope, enqueue time, state, attempts, lease age |
| F020-UI-03 | Scan Job Detail | Upload-session correlation, claim generation, transition history, sanitized error |
| F020-UI-04 | Worker Runtime | Runtime version, preflight result, child count, timeout/resource indicators |
| F020-UI-05 | Retry/Dead-letter | Attempt history, failure class, retry time, recovery eligibility |
| F020-UI-06 | Quarantine Review | Verdict category, policy, timestamps, controlled disposition workflow |
| F020-UI-07 | Synthetic Runtime | TEST-ONLY banner, fixture selection, simulated outcomes, reset |
| F020-UI-08 | Deployment Readiness | Platform, attestation, SPIRE, CA/signer, DB mapping, broker, composition, image, non-prod evidence |
| F020-UI-09 | Audit History | Correlation ID, actor/service identity, transition, decision, timestamp |
| F020-UI-10 | Customer Asset Status | Received, processing, available, unavailable/needs support; no scanner internals |

## Operational journeys
**Queue monitoring:** open overview → inspect timestamped queue/worker metrics → filter by permitted scope → open job details → view attempts/lease history without reading customer bytes.

**Failure/retry:** show sanitized error class and attempt count → display next retry eligibility → inspect policy/evidence → exhausted job enters dead-letter. No arbitrary “mark clean” action. Recovery, if approved, requires permission, reason, current generation and audit.

**Quarantine:** infected/error remains unavailable → operator sees sanitized verdict evidence → no default release/override action; any future override needs separate architecture, policy and multi-party approval.

**Synthetic testing:** enter isolated non-production mode → persistent “TEST ONLY — NO CUSTOMER BYTES — NO REAL SCAN” banner → select deterministic unknown/timeout/simulated clean/infected/error fixture → record run correlation → label every result as simulated. No production provider, secret broker or real scanner reachable from this mode.

**Deployment readiness:** platform, attestation/SPIRE, CA/signer, DB LOGIN mapping, secret broker, provider/scanner composition, image provenance and non-production integration evidence are separately recorded. Missing mandatory gate keeps activation disabled.

## Component states
| Component | States | Rule |
|---|---|---|
| Queue metric | Current, stale, unavailable | Show source freshness timestamp |
| Job row | Queued, claimed, retry, complete, dead-letter | API-derived, no optimistic mutation |
| Lease | Active, near expiry, lost, unknown | Lost/unknown cannot be manually finalized |
| Attempt timeline | Ordered, incomplete, delayed | Preserve event order |
| Runtime preflight | Pass, fail, not run, unknown | Fail/unknown blocks child startup |
| Child process | Starting, running, stopping, exited, timed out | Sanitized status only |
| Scan result | Clean, infected, error, unknown | Unknown/error never rendered clean |
| Recovery | Eligible, blocked, pending approval, completed | Permission, reason, generation and audit |
| Synthetic mode | Test-enabled, disabled, production-blocked | Hard environment boundary |
| Deployment gate | Satisfied, missing, expired, blocked | All mandatory gates required |

## Customer-facing copy
- “Upload received. Security checks are in progress.”
- “This file is not available yet.”
- “We couldn’t complete the security check. Please contact support.”
- “This file is unavailable and cannot be downloaded.”
- “Your access to this file has changed.”

Do not expose scanner service IDs, SPIFFE IDs, database roles, claim generations, provider object references, stack traces or secret references.

## Responsive and accessibility guidance
Operations console is desktop-first but read-only triage works on tablet/mobile. Queue tables collapse to cards while preserving status, age and attempts. Status is never color-only. Provide keyboard navigation, visible focus, labelled filters, accessible timelines, announced state changes and text alternatives for charts. Recovery actions require focus-managed confirmation and reason capture. WCAG 2.2 AA is target only, not validated.

## Risks and handoff
Synthetic outcomes must never enter production scan lifecycle. Metrics distinguish durable backlog from in-memory worker state. Customer filenames/content remain hidden unless separately authorized. Stale telemetry must not display fabricated zero. Deployment checklist is not proof of prerequisites.

- [x] Personas, roles, information architecture and screens
- [x] Operational journeys, recovery and customer copy
- [x] Synthetic test-only separation
- [x] Responsive/accessibility guidance
- [ ] High-fidelity operations console and design tokens
- [ ] Prototype/security review
- [ ] Browser/device/accessibility validation
- [ ] Implementation-to-screen traceability

No production UI, provider activation or operational action was performed.
