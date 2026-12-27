# D-012 — Security Risk Method, Severity Thresholds and Risk Acceptance Owner Worksheet

**Decision ID:** D-012  
**Criterion:** L3-08 — Security  
**Accountable role:** Security Owner  
**Priority:** P0  
**Status:** PENDING — no risk method, thresholds or residual-risk acceptance approved by this worksheet.

## 1. Purpose and boundaries

Obtain an explicit Security Owner decision on the risk assessment method, severity thresholds, threat acceptance authority, vulnerability remediation policy and exception governance. This worksheet structures the decisions and evidence; it does not assign final severity to repository threats, accept residual risk, certify controls, or authorize release/UAT.

## 2. Source-grounded baseline

- The F-001 threat model is a proposed design baseline, not a penetration-test report, certification, risk acceptance or proof that controls exist in code.
- The threat model explicitly requires an agreed method and thresholds before final severity is assigned. P0/P1 labels in the acceptance-control catalogue are proposed prioritization, not approved risk ratings. No residual risk is accepted by that document.
- The companion SECURITY-THREAT-CONTROLS.csv contains OPEN, PARTIAL and GAP assessments, including unknown branch-protection evidence and missing/partial operational assurance. These are source-review observations, not a calibrated risk score.
- Identity source review does not prove production IdP configuration, complete route coverage or production identity certification.
- Audit source review does not prove complete runtime event coverage, applied production schema, live ACL/RLS assurance, retention/legal-hold operations, export workflow or compliance acceptance.
- NFR design records proposed targets and assurance activities, but no verified production traffic profile, measured performance targets or universal security certification.
- Security acceptance requires evidence bound to the exact commit, artifact, configuration and environment; a green build alone is not security acceptance.

Sources: WORKFLOW-ORCHESTRATION-SECURITY-THREAT-MODEL-ABUSE-CASES-AND-ASSURANCE.md; SECURITY-THREAT-CONTROLS.csv; IDENTITY-AUTHENTICATION-AUTHORIZATION-TENANT-ISOLATION.md; AUDIT-LOGGING-CHAIN-INTEGRITY-RETENTION-VERIFICATION.md; NON-FUNCTIONAL-REQUIREMENTS-QUALITY-ATTRIBUTES-DESIGN.md.

## 3. Decisions required

| ID | Decision | Owner input required |
|---|---|---|
| D12-A | Risk method | Select an approved method/version and tailoring rules; define scoring scales, aggregation and uncertainty handling |
| D12-B | Severity thresholds | Approve likelihood/impact definitions, severity bands, escalation triggers and treatment deadlines |
| D12-C | Risk ownership | Define risk owner, control owner, assessor, independent reviewer and escalation authority |
| D12-D | Residual-risk acceptance | Define who may accept, reject, transfer or defer risk; set limits, scope, duration and mandatory independent approvals |
| D12-E | Vulnerability policy | Define intake, triage, severity mapping, remediation/mitigation deadlines, disclosure, retest and exception handling |
| D12-F | Security release/UAT gates | Define non-waivable gates, waiver authority, evidence requirements and exact-head sign-off |
| D12-G | Reassessment triggers | Define when changes, incidents, new data classes, integrations, scope or threat intelligence require reassessment |
| D12-H | Risk register governance | Approve required fields, review cadence, expiry, status transitions, evidence links and closure rules |

## 4. Method selection and tailoring worksheet

| Field | Owner decision |
|---|---|
| Selected method and version | PENDING |
| Applicability (product, application, component, data, service, deployment) | PENDING |
| Threat/vulnerability/weakness assessment unit | PENDING |
| Likelihood scale and definitions | PENDING |
| Impact dimensions (confidentiality, integrity, availability, accountability, isolation, privacy, financial/operational harm) | PENDING |
| Impact scale and definitions | PENDING |
| Inherent risk calculation/decision rule | PENDING |
| Existing-control effectiveness evidence rule | PENDING |
| Residual-risk calculation/decision rule | PENDING |
| Confidence/uncertainty treatment | PENDING |
| Risk aggregation and systemic/cross-tenant treatment | PENDING |
| Risk appetite and tolerances | PENDING |
| Required independent challenge/review | PENDING |
| Method owner and change-control process | PENDING |

Do not combine ordinal scores mathematically unless the selected method explicitly supports that operation. Do not use a numeric score to override a mandatory security gate or to conceal a critical single-point failure.

## 5. Severity and treatment threshold worksheet

| Severity band | Likelihood definition | Impact definition | Required response | Maximum remediation/mitigation time | Escalation / approval authority |
|---|---|---|---|---|---|
| Critical | PENDING | PENDING | PENDING | PENDING | PENDING |
| High | PENDING | PENDING | PENDING | PENDING | PENDING |
| Medium | PENDING | PENDING | PENDING | PENDING | PENDING |
| Low | PENDING | PENDING | PENDING | PENDING | PENDING |
| Informational | PENDING | PENDING | PENDING | PENDING | PENDING |

Owner must define whether an exploited vulnerability, active compromise, cross-tenant exposure, integrity compromise, key/secret disclosure or loss of authoritative audit evidence triggers an automatic incident/release stop regardless of aggregate score.

## 6. Risk acceptance and exception authority

| Risk/action | Requester | Risk owner | Required independent approver | Authority boundary | Evidence / expiry |
|---|---|---|---|---|---|
| Accept residual risk | PENDING | PENDING | PENDING | PENDING | PENDING |
| Defer remediation | PENDING | PENDING | PENDING | PENDING | PENDING |
| Apply compensating control | PENDING | PENDING | PENDING | PENDING | PENDING |
| Accept false positive / disputed finding | PENDING | PENDING | PENDING | PENDING | PENDING |
| Extend remediation deadline | PENDING | PENDING | PENDING | PENDING | PENDING |
| Reopen closed risk | PENDING | PENDING | PENDING | PENDING | PENDING |
| Security release/UAT exception | PENDING | PENDING | PENDING | PENDING | PENDING |

Minimum exception record: unique ID; affected asset/component/requirement and exact version; threat/finding; inherent and residual risk with rationale; affected tenant/application/data/environment; business justification; alternatives considered; compensating controls and evidence; accountable risk owner; independent approvals; effective/expiry dates; monitoring; rollback/exit criteria; customer/regulatory impact; review cadence; exact commit/artifact/configuration; and audit reference.

Risk acceptance must not be used to waive legal obligations, mandatory controls or an explicitly non-waivable release gate. Expired exceptions revert to the defined fail-safe state and require re-approval; silence is not renewal.

## 7. Vulnerability lifecycle policy

Owner must decide:
- Intake sources and required metadata for advisories, dependency alerts, scanners, penetration tests, code review, incident reports and external disclosures.
- Asset exposure and exploitability context, including reachable attack surface, privileges required, exploit maturity, compensating controls and affected versions.
- Mapping between CVSS or other source scores and the approved EPER risk method; external scores must not be treated as EPER severity without context.
- Triage acknowledgement, remediation/mitigation deadlines, escalation and breach handling for each approved severity.
- Patch, upgrade, configuration mitigation, isolation, feature disablement and other treatment options.
- Exception approvals, expiry, customer notification and coordinated disclosure responsibilities.
- Retest evidence, affected-version inventory, regression scope and closure authority.
- Dependency/SBOM provenance, transitive dependencies, build artifact exposure and release-blocking policy.

| Lifecycle state | Entry criteria | Required evidence | Exit authority |
|---|---|---|---|
| REPORTED | Finding received | Source, timestamp, affected asset/version, evidence | PENDING |
| TRIAGED | Initial validation and scope | Reproducibility, exposure, severity-method inputs | PENDING |
| CONFIRMED | Finding validated | Exact affected version and proof | PENDING |
| TREATMENT_PLANNED | Owner and action assigned | Fix/mitigation, deadline, rollback, validation plan | PENDING |
| MITIGATED / FIXED | Treatment applied | Exact commit/config/artifact and deployment scope | PENDING |
| RETESTED | Independent or defined verification complete | Reproducible retest output and reviewer | PENDING |
| CLOSED | Residual risk within approved threshold or accepted | Closure rationale and approval | PENDING |
| EXCEPTION / DEFERRED | Authorized time-bound exception | Full exception record and expiry | PENDING |
| REOPENED | New evidence, regression or scope change | Reassessment record | PENDING |

## 8. Risk register minimum schema

| Field | Required content |
|---|---|
| risk_id | Stable unique ID |
| asset / trust boundary | Component, data, identity, integration, environment and boundary |
| threat / weakness / vulnerability | Specific threat statement and source reference |
| affected requirements | Exact requirement IDs and source locators; no inferred mapping |
| attack path / preconditions | Evidence-backed path, access and assumptions |
| likelihood and impact | Method-specific values with rationale |
| inherent risk | Method-derived result and confidence |
| controls | Preventive, detective, responsive and recovery controls |
| control effectiveness | Evidence, exact scope and reviewer |
| residual risk | Method-derived result and rationale |
| treatment | Avoid / mitigate / transfer / accept / defer, per approved method |
| owner / approver | Named accountable roles and approval evidence |
| due date / expiry | Controlled date and escalation state |
| verification | Test/review/scanner evidence tied to exact version |
| status / review date | Governed lifecycle state and next review |

## 9. Required risk domains to assess

At minimum, ensure the method can assess identity/session compromise; authorization and privilege escalation; tenant/application isolation; workflow definition and execution tampering; approval/SoD bypass; API abuse and rate exhaustion; event injection/replay and consumer compromise; provider/webhook/SSRF and credential exposure; data/file/privacy leakage; audit/evidence integrity and custody; report/export disclosure; secrets/keys and cryptographic lifecycle; supply-chain/dependency and CI/CD compromise; worker/queue/timer abuse; backup/restore and recovery; administrative/support/break-glass misuse; and operational monitoring/incident response.

These are assessment domains, not confirmed vulnerabilities or assigned risk levels.

## 10. Proposed acceptance scenarios — not executed

| ID | Scenario | Expected outcome |
|---|---|---|
| D12-AC-01 | Two assessors score the same threat using the approved method | Inputs, rationale and material disagreements are traceable and reviewable |
| D12-AC-02 | A threat affects multiple tenants/applications | Systemic scope and correlated impact are not hidden by per-tenant aggregation |
| D12-AC-03 | Evidence for a claimed control is missing | Control effectiveness is not assumed; uncertainty is recorded |
| D12-AC-04 | A high-impact threat has low estimated likelihood | Approved matrix and mandatory-gate rules determine treatment; no informal downgrade |
| D12-AC-05 | A critical finding is actively exploited | Incident and release-stop triggers apply regardless of aggregate score where approved |
| D12-AC-06 | A risk owner requests residual-risk acceptance | Request is routed to authorized independent approver and scope/expiry are explicit |
| D12-AC-07 | Exception reaches expiry without renewal | Exception expires into its defined safe state; no silent renewal |
| D12-AC-08 | Compensating control is proposed | Effectiveness evidence and residual-risk reassessment are required |
| D12-AC-09 | Vulnerability is disputed as false positive | Evidence and authorized disposition are recorded; finding is not silently deleted |
| D12-AC-10 | Dependency alert has no confirmed reachable path | Approved context analysis is recorded; external score alone does not determine disposition |
| D12-AC-11 | Vulnerability affects a released artifact and current branch | Affected-version inventory and exposure window are preserved |
| D12-AC-12 | Fix is committed but deployed artifact is unchanged | Finding remains open for affected deployed scope |
| D12-AC-13 | Retest passes on a different commit than the release candidate | Evidence is not accepted as exact-head proof without an approved equivalence rule |
| D12-AC-14 | Security scan is unavailable or incomplete | Coverage gap is disclosed; absence of findings is not treated as a clean result |
| D12-AC-15 | New connector introduces an external trust boundary | Threat assessment and owner review are triggered before activation |
| D12-AC-16 | Data classification or tenant scope changes | Risk and privacy assessment are repeated for affected data paths |
| D12-AC-17 | Incident reveals a previously unmodeled abuse path | Threat model and risk register are updated with linked corrective actions |
| D12-AC-18 | Security gate exception is requested for UAT | Only explicitly waivable gates can proceed through approved authority; UAT remains blocked otherwise |
| D12-AC-19 | Risk owner and control owner are the same person | Required independent challenge is preserved where policy requires it |
| D12-AC-20 | Risk is marked closed | Treatment and retest evidence, residual disposition and authorized closure are present |

Scenarios are design proposals, not executed tests or requirement-specific acceptance oracles.

## 11. Dependencies and separation

| Dependency | Boundary |
|---|---|
| D-006 — RBAC and entitlement | Supplies authorization and privilege boundaries to assess |
| D-008 — Event transport/schema | Supplies producer/consumer, replay and transport boundaries |
| D-009 — Data scope | Supplies tenant/application and data-boundary decisions |
| D-011 — Event applicability | Defines candidate business/audit event applicability |
| D-013 — Audit custody | Defines authoritative evidence, integrity, retention and retrieval requirements |
| D-014 — Recovery authority | Defines privileged recovery/replay/compensation actions |
| D-016 — Resilience/accessibility targets | Supplies recovery and related quality objectives |
| D-020 — Independent review/sign-off | Records independent review and exact-scope approval |

D-012 defines how risks are assessed and accepted. It does not itself close any threat/control, prove implementation, replace domain decisions, or authorize UAT.

## 12. Owner approval record

| Field | Required entry |
|---|---|
| Security Owner / appointment evidence | PENDING |
| Approved method and version | PENDING |
| Approved severity thresholds | PENDING |
| Risk acceptance authority matrix | PENDING |
| Vulnerability remediation policy | PENDING |
| Non-waivable security gates | PENDING |
| Independent reviewer and review evidence | PENDING |
| Decision date and exact commit SHA | PENDING |
| Exceptions / deferred items | PENDING |

## 13. Explicit non-actions

Documentation-only work. No threat severity was assigned, no residual risk accepted, no vulnerability scan or penetration test run, no credential or live database accessed, no code/configuration/CI/deployment/cloud resource changed, and no UAT authorized. Business UAT remains **HOLD — NOT AUTHORIZED**.
