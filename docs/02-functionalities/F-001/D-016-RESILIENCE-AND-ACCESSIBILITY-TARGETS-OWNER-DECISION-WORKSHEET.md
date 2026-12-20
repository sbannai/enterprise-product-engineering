# D-016 — Resilience and Accessibility Targets: Owner Decision Worksheet

**Functionality:** F-001 — Workflow Orchestration  
**Level 3 criteria:** L3-11 (NFR/resilience) and L3-14 (accessibility)  
**Accountable roles:** Business Owner / Operations Owner / UX Owner / Accessibility Reviewer  
**Priority:** P0  
**Status:** PENDING — no RTO/RPO class targets or accessibility conformance target are approved  
**Prepared:** 2026-12-20  
**Boundary:** Design decision preparation only. No backup, failover, restore, accessibility test, production deployment or cloud resource is authorized.

## 1. Purpose and decision split

D-016 requires two related but independently approvable decisions:

- **Resilience:** approve recovery objectives by service and data class, failure mode, consistency group and operating tier, including RTO, RPO, maximum tolerable outage, degraded service and validation requirements.
- **Accessibility:** approve the conformance target, applicable product scope, standards/version, evaluation method/tooling, manual test requirements, evidence and exception process.

The two decisions must not be treated as one blanket approval. Resilience objectives do not establish that the current architecture can meet them; accessibility target approval does not establish that any screen conforms.

## 2. Source-reconciled baseline

### 2.1 Resilience baseline

The disaster-recovery design identifies critical consistency groups: workflow transaction state; event delivery/outbox and consumer deduplication; timers and scheduler checkpoints; provider integration/callback/reconciliation state; audit/evidence and verification material; identity/security/revocation state; and rebuildable projections.

It explicitly leaves RTO/RPO values TBD and does not claim an HA topology, backup schedule, standby, promotion automation, successful restore or recovery rehearsal. It states that a zero-RPO claim requires evidence for the complete consistency group, not only the primary database.

The NFR source contains candidate database objectives (including RPO 0 for acknowledged financial/audit transactions and RTO 15 minutes for database service restoration). These are proposals only, not approved, configured or measured guarantees. They must not be copied into the decision as accepted values without explicit owner approval and proof that the chosen architecture and recovery procedures can meet them.

Recovery must preserve durable acceptance, idempotency, timers, audit evidence, authorization/revocation state, tenant/application isolation, worker fencing and external-side-effect reconciliation. Unknown provider outcomes must not be replayed blindly.

### 2.2 Accessibility baseline

The general NFR and UX sources propose WCAG 2.2 AA, but the accessibility review records that this target remains subject to Product/Design Authority approval. No conformance claim is made.

The accessibility review identifies 14 screen IDs (RT-UI-01–04 and WF-UI-01–10), all NOT REVIEWED. It records that no rendered UI or running application was assessed and no keyboard walkthrough, screen-reader test, contrast measurement, zoom/reflow, responsive viewport, touch-target or reduced-motion review was executed.

The existing UX specifications include semantic structure, keyboard operation, visible focus, accessible names/errors, status not conveyed by color alone, responsive desktop/tablet/mobile behavior, zoom/reflow, touch targets and reduced motion. These are design requirements, not evidence of conformance.

## 3. Resilience owner decisions

### R16.1 Service and data classification

Approve a versioned classification that maps each service and data class to criticality, business owner, technical owner, confidentiality/integrity/availability needs, dependency set, recovery priority and applicable failure modes.

At minimum consider:
- Identity, tenant/application membership, permissions, revocation and secrets/key references.
- Workflow definitions, versions, configuration and dependency digests.
- Workflow instances, process state, tasks, approvals and execution history.
- Command inbox, idempotency records and durable acceptance evidence.
- Event outbox, broker/transport state, consumer offsets and deduplication.
- Timers, calendars, pause state, scheduler checkpoints and SLA history.
- Provider intents, correlation IDs, callbacks and reconciliation records.
- Audit events, evidence manifests, checkpoints, signing-key references and archives.
- Attachments, object references and content digests.
- Reporting/search projections, export manifests and operational configuration.

**Owner disposition:** TBD.

### R16.2 RTO by service/data class

For every class approve a maximum time from the explicitly defined disruption start/declaration point until the service is restored at its agreed minimum service level. Define start/stop timestamps and clock source; service tier and recovery priority; degraded-mode acceptance; dependency/provider assumptions; applicable failure modes; validation/reconciliation before declaring recovery; owner and evidence method.

Do not use one database RTO as the RTO for the complete workflow platform. Do not treat process liveness as service restoration.

**Owner disposition:** TBD for every class/failure mode.

### R16.3 RPO by data class and failure mode

For each class approve the maximum tolerable data-loss window and reference point (last acknowledged commit, source event, provider operation or other authoritative boundary). Specify acknowledged versus unacknowledged work; transaction/consistency-group boundaries; replication assumptions; backup/PITR cadence and log durability; cross-system event/timer/inbox/outbox consistency; audit evidence and signing/checkpoint material; provider-side effects; and permitted reconstruction/reconciliation.

A zero-RPO claim requires end-to-end evidence of the complete consistency group and tested failover/restore behavior. It cannot be inferred from database configuration or replication alone.

**Owner disposition:** TBD for every class/failure mode.

### R16.4 Maximum tolerable outage and degraded service

Approve maximum tolerable outage, minimum acceptable service, permitted read-only/restricted modes, disabled operations, customer/business impact and authority to enter/exit degraded mode. Define command admission behavior when durable persistence, identity, audit or critical dependencies are unavailable.

**Owner disposition:** TBD.

### R16.5 Recovery tiers and sequence

Approve recovery tier/order and dependencies for identity/security, durable command admission, workflow execution, tasks/approvals, timers, integrations, audit/evidence, reporting and administration. Identify which services can operate independently and which must remain disabled until consistency is restored.

**Owner disposition:** TBD.

### R16.6 Backup and restore assurance

Approve backup protection class, frequency, retention, encryption, key custody, immutable/offline isolation, residency constraints, verification, restore granularity, legal-hold interaction, restore authority and independent reviewer.

For each consistency group, identify snapshot/PITR or rebuild source, dependency ordering, reconciliation steps, integrity checks and evidence required. Backup existence is not proof of recoverability; only authorized restore rehearsal with recorded results establishes that evidence.

**Owner disposition:** TBD.

### R16.7 Failover, fencing and split-brain prevention

Approve failover authority, single-writer controls, fencing epoch behavior, stale worker/scheduler handling, promotion prerequisites, DNS/certificate/key/identity readiness, rollback and prevention of old-primary writes. Define when automated failover is permitted versus requiring human authorization.

**Owner disposition:** TBD.

### R16.8 Recovery completion and business validation

Approve technical and business exit criteria: state integrity, tenant/application isolation, identity revocation, audit/checkpoint continuity, inbox/outbox and consumer reconciliation, timer correctness, worker fencing, provider outcome reconciliation, backlog health, reporting rebuild/freshness and business outcome validation. Name the owner authorized to declare recovery complete.

**Owner disposition:** TBD.

### R16.9 Evidence, exercise cadence and exceptions

Approve exact evidence schema, retention/custody, independent review, exercise types/cadence, scope, safe environment, success criteria, exception authority, expiry and remediation tracking. Record exact source/build/configuration, environment, recovery point, timestamps, observed RTO/RPO, data loss, defects and reviewer disposition.

No exercise cadence, target or exception is assumed here.

**Owner disposition:** TBD.

## 4. Resilience decision matrix — owner values required

| Service/data class | Failure mode | RTO | RPO | Minimum service / recovery tier | Owner / approval |
|---|---|---|---|---|---|
| Identity and authorization | TBD | TBD | TBD | TBD | PENDING |
| Workflow definitions/configuration | TBD | TBD | TBD | TBD | PENDING |
| Workflow instances/tasks/approvals | TBD | TBD | TBD | TBD | PENDING |
| Command inbox/idempotency | TBD | TBD | TBD | TBD | PENDING |
| Event outbox/transport/consumer state | TBD | TBD | TBD | TBD | PENDING |
| Timers/calendars/SLA state | TBD | TBD | TBD | TBD | PENDING |
| Provider intent/callback/reconciliation | TBD | TBD | TBD | TBD | PENDING |
| Audit/evidence/checkpoints/keys | TBD | TBD | TBD | TBD | PENDING |
| Attachments and object references | TBD | TBD | TBD | TBD | PENDING |
| Reporting/search/export projections | TBD | TBD | TBD | TBD | PENDING |
| Operational configuration/runbooks | TBD | TBD | TBD | TBD | PENDING |

This matrix is a decision template, not an approved recovery classification.

## 5. Accessibility owner decisions

### A16.1 Conformance target and scope

Approve the standard and version, conformance level, applicable products/screens/components, supported platforms/browsers, user journeys, assistive technologies, languages and exceptions. WCAG 2.2 AA is a proposal in existing documents only; it remains unapproved until explicit disposition.

Define whether the target applies to F-001 screens, embedded/third-party components, generated documents/PDFs, diagrams, exports, administrative views and responsive variants. Define policy for content or integrations outside direct product control.

**Owner disposition:** TBD.

### A16.2 Applicable standards and interpretation

Approve the authoritative standard/version and interpretation guidance, including applicable WCAG success criteria, WAI-ARIA usage constraints, semantic HTML expectations, platform accessibility guidance and any legal/regulatory requirements the organization has determined apply. Do not infer legal applicability or certification.

**Owner disposition:** TBD.

### A16.3 Verification method and tooling

Approve automated scanner/tool names and versions and result retention; manual keyboard-only protocol; screen-reader/assistive-technology and browser/OS combinations; contrast measurement method and state coverage; zoom/reflow and responsive viewport matrix; touch target/spacing and gesture alternatives; reduced-motion checks; document/table/chart/diagram alternatives; defect severity/triage/exception/retest method; and independent reviewer competency/sign-off.

Automated scans are supplementary and cannot alone establish conformance.

**Owner disposition:** TBD.

### A16.4 Screen/state/breakpoint coverage

Require evidence for each of the 14 indexed screens, all relevant roles/journeys, desktop/tablet/mobile variants and material states: loading, empty, stale, partial, unavailable/offline, timeout, validation error, denied, conflict, success, unknown outcome and recovery where applicable.

The authoritative screen matrix must bind screen IDs to requirements, journeys, source assets and review outcomes. A checklist or design file existing is not a passed review.

**Owner disposition:** TBD.

### A16.5 Accessibility defects and exceptions

Approve defect severity definitions, release/UAT blocking rules, remediation ownership, retest evidence, exception authority, expiry and residual-risk acceptance. No severity or waiver threshold is assigned by this worksheet.

**Owner disposition:** TBD.

### A16.6 Accessibility evidence and sign-off

For each test retain screen/requirement/role, source commit and asset digest, viewport/browser/OS/assistive-technology versions, method/steps, expected and observed result, scanner report, manual observation, contrast pair/measurement, defect IDs, remediation commit, retest and reviewer disposition.

Define independent Accessibility Reviewer and UX Owner sign-off, and the Design Authority's final acceptance boundary. Do not claim certification from design review or automated scan alone.

**Owner disposition:** TBD.

## 6. Accessibility verification matrix

| Dimension | Minimum evidence required | Current disposition |
|---|---|---|
| Semantics/structure | headings, landmarks, roles, names, reading order | NOT REVIEWED |
| Keyboard | all actions operable, focus order/visibility, no traps | NOT REVIEWED |
| Screen reader | names, instructions, errors, dynamic announcements, timeline order | NOT REVIEWED |
| Contrast | measured text/non-text pairs against approved target | NOT REVIEWED |
| Zoom/reflow | content/actions preserved at approved conditions | NOT REVIEWED |
| Responsive | desktop/tablet/mobile layout and reading order | NOT REVIEWED |
| Touch | target size/spacing and gesture alternatives | NOT REVIEWED |
| Motion | reduced-motion and nonessential animation behavior | NOT REVIEWED |
| Error/exception states | loading, empty, stale, denied, conflict, unknown, recovery | NOT REVIEWED |
| Privacy/security | accessible labels/announcements preserve redaction and scope | NOT REVIEWED |
| Documents/data visualizations | accessible tables, chart summaries, diagram alternatives | NOT REVIEWED |
| Defect handling | severity, owner, fix, retest, exception and sign-off | NOT REVIEWED |

## 7. Proposed acceptance scenarios — NOT EXECUTED

### Resilience
1. A declared service tier has separate RTO/RPO values for workflow state and audit evidence; the platform does not inherit one generic database target.
2. A database failure is recovered only after the complete transaction consistency group is validated.
3. A restore does not resurrect revoked access, credentials or grants.
4. Old workers are fenced and cannot mutate state after recovery.
5. Outbox, broker and consumer deduplication state are reconciled without losing or silently duplicating logical events.
6. Timers retain due instants, pinned calendars and duplicate suppression after restore.
7. Unknown provider outcomes remain frozen until authoritative reconciliation.
8. Audit checkpoints and verification keys are available and evidence continuity is checked before dependent claims resume.
9. Projection rebuild is validated against source watermark and does not block core recovery unnecessarily.
10. Recovery completion requires both technical checks and accountable business disposition.
11. A backup is not marked recoverable solely because a backup job reports success.
12. An RTO/RPO exception is explicit, approved, scoped, time-bound and retained with evidence.

### Accessibility
13. Every in-scope screen is mapped to approved requirements and user journeys before coverage is claimed.
14. A keyboard-only user can complete all supported actions, including dialogs, validation and non-pointer interactions.
15. Screen-reader announcements expose meaningful status/error changes without leaking sensitive payloads or scope.
16. Contrast and non-color status communication pass the approved target in normal, focus, hover, disabled and error states.
17. Zoom/reflow preserves content and actions at approved conditions.
18. Desktop/tablet/mobile variants preserve logical reading order and all required functions.
19. Charts, tables and diagrams provide equivalent accessible information.
20. Automated scan findings are supplemented by manual tests and independently reviewed.
21. A defect cannot be waived without authorized, scoped, expiring disposition and retest/compensating evidence.
22. A screen is not marked reviewed until exact source revision, breakpoint/state, tool versions and reviewer result are recorded.

## 8. Dependencies and decision boundaries

- D-005: calendar/timer semantics and SLA pause/resume.
- D-013: audit coverage, evidence custody, checkpoint and restore continuity.
- D-014: recovery authority, reconciliation, replay and compensation.
- D-015: service catalogue, workload profiles, SLI/SLO measurement and operational alert governance.
- D-017: editable design source and export asset standard.
- D-018: detailed accessibility review method/checklist.
- D-020: independent review and Design Authority sign-off.
- L3-02: requirement-specific acceptance oracles remain necessary.
- L3-12/L3-13: screen and design asset completeness remain prerequisites for final visual/accessibility review.

D-016 does not approve architecture, authorize failover/restore, set service-level values on behalf of owners, certify accessibility, close screen-level review, or authorize Business UAT.

## 9. Approval record

| Field | Required record |
|---|---|
| Resilience disposition | APPROVE / QUALIFIED / REJECT / DEFER — PENDING |
| Business Owner | name/role and explicit decision — PENDING |
| Operations Owner | name/role and explicit decision — PENDING |
| Approved recovery class matrix/version | PENDING |
| Approved RTO/RPO and failure-mode mapping | PENDING |
| Recovery architecture feasibility evidence | PENDING |
| Accessibility disposition | APPROVE / QUALIFIED / REJECT / DEFER — PENDING |
| UX Owner | name/role and explicit decision — PENDING |
| Accessibility Reviewer | name/role and explicit decision — PENDING |
| Approved standard/version/level/scope | PENDING |
| Approved tooling and verification protocol | PENDING |
| Effective date and review trigger | PENDING |
| Exact reviewed commit and evidence references | PENDING |

No approval is implied by creating this worksheet. All owner identities, values, standards, scope, methods, exceptions and sign-offs remain pending.

## 10. Explicit non-actions

No backup was created or verified; no restore, failover, promotion, fault injection or recovery rehearsal was run; no RTO/RPO was approved or measured; no production topology or cloud resource was provisioned. No browser, screen reader, scanner, contrast tool, viewport test or visual assessment was run. No screen was marked reviewed, no accessibility conformance claim was made, no application or design asset was changed, and Business UAT remains HOLD / NOT AUTHORIZED.
