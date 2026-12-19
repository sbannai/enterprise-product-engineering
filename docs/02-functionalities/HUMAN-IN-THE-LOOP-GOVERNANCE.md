# EPER Human-in-the-Loop Governance Control

**Status:** Proposed governance standard — pending repository review and human approval  
**Applies to:** The controlled 46-functionality portfolio (F-001–F-023 and FUN-001–FUN-023), the 7 EPER components, and the 3 EPER resources  
**Control class:** Cross-cutting decision, authorization, execution and evidence control  
**Current release posture:** Business UAT remains **HOLD — NOT AUTHORIZED**. This document does not authorize implementation, deployment, external side effects, database changes or release.

## 1. Purpose

EPER must distinguish what automation can establish from what an accountable person is authorized to decide. Automation may collect facts, evaluate deterministic rules, identify missing evidence, explain consequences and prepare a bounded action. It must not silently convert a recommendation, a technical possibility, a green check, a prior approval or an inferred intent into human authorization.

Human intervention is a designed control point in the system—not an informal workaround, a manual bypass, or permission to weaken policy. The human decision must be explicit, attributable, scoped, time-bounded where appropriate, and preserved with the evidence on which it relied.

## 2. Mandatory control sequence

Every consequential decision or action governed by this standard follows this sequence:

1. **Detect — automation:** Identify the event, request, threshold, policy boundary, missing prerequisite, conflict or exception. Preserve source references and exact object/version identifiers.
2. **Explain — automation:** Present the verified facts, applicable policy, required versus observed evidence, uncertainty, risks, dependencies, impact, available choices and a reasoned recommendation. Clearly distinguish facts from assumptions and proposals.
3. **Decide — authorized human:** An identified decision owner selects an allowed option, rejects it, requests more evidence or escalates it. Silence, timeout, lack of objection, an automated score, or a default UI selection is not approval.
4. **Authorize — policy enforcement:** Validate that the decision-maker has the required authority and separation of duties; that the decision covers the exact scope, version, action and target; that prerequisites remain satisfied; and that the authorization has not expired or been revoked.
5. **Execute — automation within the authorization:** Perform only the approved action, against the approved target and version, within stated limits. Recheck relevant policy and authorization immediately before side effects. Fail closed when scope, identity, policy or evidence is ambiguous.
6. **Record — automation:** Persist the decision, evidence references, authorization, execution attempt and authoritative outcome. Record failures, partial outcomes and unresolved ambiguity; do not report success without authoritative confirmation.
7. **Review — accountable human where required:** Review exceptions, high-risk outcomes, failed controls, material changes and acceptance/release decisions. Feed approved policy changes through controlled change management.

No stage may be skipped for convenience. Where a decision is not required by policy, the applicable policy and the basis for automation must still be identifiable and auditable.

## 3. Decision packet — minimum information

Before asking a human to decide, the system must assemble a decision packet containing, as applicable:

- Decision/request ID and correlation ID.
- Exact subject, tenant, application, environment and target resource.
- Exact change or artifact identity, including immutable commit/artifact/version digest where available.
- Requester, proposed actor, decision owner and required independent reviewer/approver.
- Change classification and risk tier, with the approved policy basis.
- Requested action, scope, limits, expiry and reversibility/compensation characteristics.
- Required controls and evidence; observed results; missing, stale, conflicting or unverifiable evidence.
- Relevant test/check names, exact commit association, run identifiers, outcomes and timestamps. A missing or skipped check must not be represented as passed.
- Impact analysis, dependencies, rollback/containment plan and unresolved risks.
- Options available to the decision-maker, including reject, defer, request evidence or escalate.
- Recommendation and rationale, clearly labelled as a recommendation rather than a decision.
- Decision, rationale, approver identity, authority basis, timestamp, scope, conditions and expiry.
- Execution result, resulting artifact/version, authoritative confirmation and follow-up actions.

The packet must not fabricate owners, approvals, test evidence, risk acceptance, timestamps, or outcomes. If required information is unavailable, state that it is unavailable and block or escalate according to policy.

## 4. Human decision and authorization rules

- **Explicitness:** Approval must be a deliberate affirmative action. A comment such as “looks good” is not authorization unless the governing workflow explicitly defines it as such.
- **Identity and authority:** Authenticate the decision-maker and verify role, delegation, scope and current authority at decision time and again before execution where material.
- **Separation of duties:** Enforce maker-checker or independent approval where policy requires it. A requester must not self-approve a prohibited action.
- **Exact scope:** Bind approval to the specific object, version/digest, action, target, environment, limits and conditions. Material changes invalidate or require revalidation of approval.
- **Expiry and revocation:** Apply defined validity windows; support revocation; reject expired, revoked, superseded or ambiguous authorization.
- **No implied consent:** No response, timeout, preselected option, previous approval, successful test or automated recommendation constitutes consent.
- **No policy bypass:** Human approval cannot waive a security, legal, privacy, tenant-isolation, branch-protection or other mandatory control unless an approved policy explicitly provides a governed exception path. Where no such path exists, the action remains blocked.
- **Bounded execution:** Authorization permits only the action stated. It does not imply permission for adjacent changes, broader access, production use, provider activation, spend or deployment.
- **Revalidation:** Recheck authorization and relevant policy immediately before consequential side effects; stop if the target or conditions have changed.
- **Auditability:** Decision and execution records must be tamper-evident under the applicable EPER audit policy and retrievable by authorized reviewers.

## 5. Decision classes and minimum human checkpoints

The approved EPER policy catalogue must define the precise risk tiers, thresholds, roles and quorum. Until those definitions are approved, the following conservative checkpoints apply:

| Decision class | Automation may do | Human checkpoint |
|---|---|---|
| Documentation and traceability | Draft, lint, compare, identify gaps and prepare a change | Review/approval under repository and documentation governance; merge remains with an authorized maintainer |
| Code or configuration change | Prepare patch, run permitted checks, report exact results | Review and approval under branch protection and code ownership |
| Identity, access, tenant boundary or security policy | Detect and explain proposed changes and risks | Authorized independent approval where required; no self-grant or implicit privilege elevation |
| Database, schema or migration | Validate and prepare migration evidence | Explicit authorization before applying to any shared, persistent or non-test database |
| Provider, notification, payment, CRM or other external side effect | Prepare a bounded request and validate preconditions | Explicit authorization under provider, consent, financial and operational policy |
| Deployment, release, production operation or chargeable resource | Prepare readiness and impact evidence | Explicit authorized release/resource decision; no deployment or spend by implication |
| Business acceptance and UAT | Assemble requirement-level evidence and identify unmet gates | Named business acceptance owner decides; technical checks do not substitute for acceptance |

This table is a control baseline, not a substitute for approved domain-specific policies. The stricter applicable control governs.

## 6. Required behavior at a blocked or missing-check boundary

A blocked action is a governance signal, not an invitation to bypass controls.

When a required check is absent, skipped, pending or not applicable:

1. Identify the exact required context and the source of the requirement.
2. Identify why it is absent (for example, path filters, workflow trigger conditions, permissions, configuration, or an actual execution failure). Do not conflate “not run” with “failed” or “passed”.
3. Determine whether the change classification and branch/release policy require that check for this change type.
4. Present safe policy options, such as a dedicated documentation-integrity gate, an explicitly approved check applicability policy, or a controlled workflow update that preserves all runtime gates for runtime changes.
5. Obtain the required human policy decision and review before changing workflow or branch-protection configuration.
6. Implement only the approved policy change through a reviewed, traceable change. Re-run the applicable checks on the exact resulting commit.
7. Keep merge authority and branch protection intact. Never forge a status, manually mark a check as passed, weaken a required control ad hoc, use an unauthorized bypass, or treat an approval as permission to bypass a repository rule.

### Application to PR #534

PR #534 is a documentation-only change under `docs/02-functionalities/`. Its required-check gap was caused by required workflows whose pull-request path filters do not include this documentation path. The missing checks were **expected/not produced**, not eight observed test failures and not eight passes. Two triggered workflows do not establish the missing eight contexts or prove functionality acceptance.

The safe resolution is a reviewed repository-governance change that defines an appropriate documentation-integrity check path while retaining runtime, database, provider and deployment checks for changes that affect those surfaces. The current branch-protection rule must not be bypassed or weakened as an ad hoc way to merge this PR. A human maintainer must review and merge the documentation when the repository's approved controls are satisfied.

## 7. Portfolio application and traceability

Apply this control consistently across all 46 controlled functionality packages, all 7 EPER components and all 3 EPER resources. Each package or component/resource record should identify:

- Decision points and the policy/control that requires each one.
- Automation boundary: what may be detected, recommended, prepared or executed.
- Human role(s) and authority required for each decision.
- Required evidence and evidence freshness/identity rules.
- Authorization scope, expiry, revocation and separation-of-duties requirements.
- Execution boundary and fail-closed behavior.
- Audit event and evidence locator.
- Acceptance criteria and test scenarios for allowed, denied, expired, revoked, stale-evidence, changed-scope, conflicting-decision and ambiguous-outcome cases.

Do not mark a functionality, component or resource complete merely because this governance document exists. Each package must demonstrate its own applicable control design, implementation, tests, review and acceptance with exact evidence. Track documentation, implementation, test execution, CI, deployment and business acceptance as separate states.

## 8. Required negative and assurance scenarios

At minimum, the control design and validation catalogue must address:

- No decision / timeout / abandoned approval request.
- Unauthorized or wrong-scope decision-maker.
- Requester attempts prohibited self-approval.
- Approval bound to a different commit, digest, target, tenant, application or environment.
- Artifact or scope changes after approval.
- Expired, revoked, superseded or replayed authorization.
- Required evidence missing, stale, conflicting or unverifiable.
- Required check skipped, absent, pending or failed.
- Policy changes between decision and execution.
- Duplicate request or replayed execution attempt.
- Partial execution, timeout and ambiguous external outcome.
- Audit write failure or inability to retrieve decision evidence.
- Human rejects, defers, requests more evidence or escalates.
- Emergency exception requested where no approved exception path exists.

Expected behavior must be explicit: deny, hold, request evidence or escalate; never silently proceed.

## 9. Evidence and completion rules

A governance control is evidenced only when the relevant artifacts exist and have been reviewed:

1. Approved policy and decision-rights matrix.
2. Decision-packet schema and versioning rules.
3. Identity, authorization, separation-of-duties and revocation enforcement.
4. Execution-time revalidation and bounded action enforcement.
5. Durable, tamper-evident decision and outcome records.
6. Positive and negative test results on an identified commit.
7. Operational exception, recovery and audit-retrieval evidence.
8. Human review/sign-off by the designated authority.

This document is a proposed control specification. It is not evidence that any of the above mechanisms are implemented or tested across the portfolio.

## 10. Current status and constraints

- Governance principle documented here: **proposed; human review/approval pending**.
- Coverage target: all 46 controlled functionalities, 7 components and 3 resources.
- Per-package mapping and implementation evidence: **not established by this document**.
- Branch-protection/workflow policy changes: **not authorized by this document**.
- Runtime, schema, migration, provider, credential, network, deployment or cloud changes: **not authorized**.
- Chargeable AWS resources: **not authorized**.
- Business UAT: **HOLD — NOT AUTHORIZED**.
- Production release: **NO-GO until separately evidenced and authorized**.

## 11. Change control

Any change to this standard, decision rights, approval thresholds, exception paths, required checks or enforcement behavior must be proposed with impact analysis, reviewed by the designated authority, versioned and tested. A human approval recorded under this standard authorizes only the explicitly stated change; it does not grant blanket authority for future actions.
