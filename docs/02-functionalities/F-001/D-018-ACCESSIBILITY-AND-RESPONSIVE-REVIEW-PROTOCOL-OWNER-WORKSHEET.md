# D-018 — Accessibility and Responsive Review Protocol: Owner Decision Worksheet

**Functionality:** F-001 — Workflow Orchestration  
**Level 3 criterion:** L3-14 — Accessibility and responsive visual review  
**Accountable roles:** Accessibility Reviewer / UX Owner  
**Priority:** P1  
**Status:** PENDING — owner approval of target, protocol, tooling and defect rules  
**Prepared:** 2026-12-20  
**Boundary:** Review protocol design only. No conformance or screen approval is asserted.

## 1. Purpose

Define a repeatable, evidence-based method to assess every applicable EPER screen, role journey, interaction state and responsive variant. The protocol must distinguish requirements documentation, design review, automated checks, manual assistive-technology assessment, defect remediation and formal approval.

D-018 is not a substitute for D-016's approval of conformance target/scope/tooling, D-017's editable source/export standard, D-019's requirement-specific UX oracles or D-020's independent review and sign-off.

## 2. Current baseline and constraints

The source inventory identifies 14 F-001 screens: RT-UI-01–04 and WF-UI-01–10. All 14 remain NOT REVIEWED. Requirement-to-screen bindings are pending. Six conceptual SVG wireframes exist; they do not provide complete dedicated screen/state assets. Native design sources and full export packages remain pending under D-017.

The current review document is a requirements/evidence-readiness review, not an assessment of rendered UI. No browser execution, keyboard walkthrough, screen-reader test, contrast measurement, zoom/reflow inspection, responsive viewport test, touch-target measurement or reduced-motion review has been performed.

WCAG 2.2 AA appears as a proposal in the UX/NFR material. D-016 remains pending; therefore WCAG 2.2 AA is not an approved target and no conformance claim may be made.

## 3. Owner decisions required

### D18.1 Conformance target and scope

Confirm the applicable standard/version and conformance level; product surfaces, user journeys, roles, screens, embedded content and third-party components in scope; supported browsers/platforms/assistive technologies; applicable legal or contractual requirements; and treatment of exceptions. Do not assume a WCAG level or legal compliance from existing design prose.

**Disposition:** PENDING — Accessibility Reviewer / UX Owner / Design Authority.

### D18.2 Review method and tooling

Approve the combination of automated analysis, manual inspection, keyboard-only walkthrough, screen-reader evaluation, contrast measurement, zoom/reflow checks, responsive viewport checks and touch/motion review. Name tool categories and approved versions, test environments, supported assistive technologies and required manual expertise.

Automated scanning is supplementary; it cannot establish full conformance. A tool report must not replace manual keyboard and screen-reader evidence.

**Disposition:** PENDING.

### D18.3 Screen/state/breakpoint coverage

Approve a coverage rule that links each applicable requirement and role journey to screen, interaction state, breakpoint, test method and evidence. Define treatment of states that are not applicable, unsupported or unavailable in the current implementation. An explicit N/A must include rationale and owner disposition.

**Disposition:** PENDING.

### D18.4 Pass/fail and defect severity

Approve objective pass/fail rules, defect severity definitions, blocking conditions, aggregation rules and retest requirements. Do not introduce severity labels or numerical thresholds as policy until the owner approves them. Define treatment of a blocker in a shared component that affects multiple screens.

**Disposition:** PENDING.

### D18.5 Reviewer independence and sign-off

Identify qualified reviewers, UX owner, defect owners and Design Authority. Define independence/conflict rules, exact artifact/commit binding, review date, evidence custody and who can approve exceptions. D-020 remains a separate final sign-off gate.

**Disposition:** PENDING.

### D18.6 Exceptions and risk acceptance

Define whether exceptions are permitted, who may approve them, required rationale, user impact, compensating controls, affected versions, expiry, review cadence and remediation plan. No accessibility risk or exception is accepted by this worksheet.

**Disposition:** PENDING.

### D18.7 Retest and regression

Define when a fix requires targeted retest, full screen retest, shared-component regression or cross-breakpoint regression. Record exact source and build revisions. A code/design change invalidates prior evidence where the change can affect the reviewed behavior.

**Disposition:** PENDING.

## 4. Proposed review protocol — owner approval required

For each screen, applicable state and responsive variant:

1. Identify the review target: screen ID, functionality, requirement IDs, role/journey, state, viewport, source revision, export revision and implementation/build revision if runtime testing is in scope.
2. Check asset readiness. Confirm the exact design/source and rendered artifact are available and that the state/breakpoint is represented. Missing assets are a coverage gap, not a pass.
3. Inspect semantics and structure: heading hierarchy, landmarks, control roles/names, table/list semantics, reading order and relationships.
4. Perform keyboard-only review: operate all controls without a pointer; check logical order, visible focus, no traps, dialog entry/exit, focus return, error focus and keyboard alternatives for drag/drop or other pointer-dependent actions.
5. Perform screen-reader review: verify names, roles, instructions, field errors, status changes, loading/progress, asynchronous outcomes, timeline order and safe announcements. Record the actual assistive technology and version.
6. Measure visual accessibility: measure text and non-text contrast against the approved target; inspect focus indicators, status differentiation, text scaling, clipping and overlap. Record exact color pairs and measurement results.
7. Check zoom and reflow: verify content and actions remain available at approved zoom/reflow conditions; record horizontal scrolling and any justified complex-content exception.
8. Check responsive variants: inspect agreed desktop/tablet/mobile viewports, orientation, browser and platform. Confirm content hierarchy, action reachability, focus/reading order, tables/timelines, dialogs and safe confirmation.
9. Check touch and motion: measure target size/spacing where applicable, verify alternatives to complex gestures, and inspect reduced-motion behavior for animated content.
10. Check privacy and security: confirm labels, announcements, previews and error content do not expose secrets, restricted payloads or cross-tenant existence.
11. Review material states: include loading, empty, stale, partial, unavailable/offline, timeout, validation, denied, conflict, success, pending, unknown outcome and recovery states where applicable.
12. Record findings and retest: link each defect to reproduction steps, expected/observed results, exact screen/state/breakpoint, severity under the approved scheme, owner, fix revision and retest result.

## 5. Proposed review coverage matrix for F-001

| Screen | Primary review focus | Current asset/evidence condition |
|---|---|---|
| RT-UI-01 Routing overview | Semantics, scope/status announcements, responsive navigation, empty/stale/denied states | Overview SVG set; NOT REVIEWED |
| RT-UI-02 Capability pattern detail | Keyboard tabs/links, labelled metadata, redaction and responsive detail | Dedicated screen source not evidenced; NOT REVIEWED |
| RT-UI-03 Operation/contract detail | Keyboard-readable schemas, copy controls, validation, zoom/reflow | Dedicated screen source not evidenced; NOT REVIEWED |
| RT-UI-04 Execution trace | Timeline order, focus, status, redaction, unknown/partial states | Full trace API and dedicated screen source not established; NOT REVIEWED |
| WF-UI-01 Workflow catalogue | Table/list semantics, keyboard filters, responsive summaries | Conceptual workflow SVG set; NOT REVIEWED |
| WF-UI-02 Definition editor | Keyboard alternative to drag/drop, node labels, focus order | Detailed editor source not evidenced; NOT REVIEWED |
| WF-UI-03 Validation/publication review | Accessible diffs, field errors, keyboard decisions and announcements | Dedicated screen source not evidenced; NOT REVIEWED |
| WF-UI-04 Process inbox | List semantics, due/priority text, selection and empty states | Dedicated screen source not evidenced; NOT REVIEWED |
| WF-UI-05 Task detail | Form labels/errors, keyboard flow, upload and focus behavior | Dedicated screen source not evidenced; NOT REVIEWED |
| WF-UI-06 Approval decision | Snapshot/rationale, keyboard decision, quorum and denial states | Dedicated screen source not evidenced; NOT REVIEWED |
| WF-UI-07 Process timeline | Chronological reading, timestamps and responsive order | Dedicated screen source not evidenced; NOT REVIEWED |
| WF-UI-08 SLA operations | Time labels, textual urgency, filters and target-not-set state | Dedicated screen source not evidenced; NOT REVIEWED |
| WF-UI-09 Exception workbench | Safe action names, confirmation, unknown/recovery states | Dedicated screen source not evidenced; NOT REVIEWED |
| WF-UI-10 Policy administration | Accessible version diff, keyboard approval and state distinctions | Dedicated screen source not evidenced; NOT REVIEWED |

This matrix is a planning index, not test evidence. The screen traceability CSV remains the detailed inventory. Coverage must be expanded to all 46 functionalities after their exact screen and state inventories are available.

## 6. Evidence record template

Create one record per check or finding, with at least:

| Field | Required value |
|---|---|
| review_id | Stable unique review identifier |
| functionality_id / requirement_ids | Exact scope; unresolved bindings explicitly marked |
| screen_id / journey_id / role | Screen and user context |
| state / breakpoint / viewport | Exact state and dimensions |
| source_commit / export_digest | Exact reviewed design artifact |
| build_commit / environment | Required for runtime review |
| browser / OS / assistive_technology | Exact versions where relevant |
| method / tool_version | Manual or automated method |
| steps / expected / observed | Reproducible test record |
| measurement | Contrast, target size, zoom or other measured value |
| result | Pass / Fail / Blocked / Not Applicable — only under approved rules |
| defect_id / severity / owner | Finding and approved severity |
| fix_commit / retest_result | Remediation evidence |
| reviewer / date / disposition | Named reviewer and explicit outcome |

Keep automated and manual evidence distinct. Preserve raw reports, screenshots or recordings where appropriate, with privacy-safe content and controlled access. A screenshot alone does not prove keyboard or screen-reader operation.

## 7. Defect and retest lifecycle proposal

OPEN → TRIAGED → ASSIGNED → FIXED_PENDING_RETEST → RETESTED_PASS or REOPENED. An exception path may be used only if an approved exception policy exists; it must not silently convert a failure into a pass.

Each finding should identify observable user impact and affected roles; exact screen, state, breakpoint and source/build revision; reproducible steps and expected/actual behavior; evidence and relevant standard criterion; approved severity and blocking disposition; owner, target milestone and fix commit; retest scope, reviewer and result; and related shared component/screens requiring regression.

The lifecycle above is proposed for approval; it is not an existing configured workflow.

## 8. Proposed acceptance scenarios — NOT EXECUTED

1. Every in-scope screen and requirement has a traceable review record or explicit approved N/A.
2. Every applicable role journey and material interaction/exception state is covered.
3. Every approved responsive viewport/breakpoint is inspected and recorded.
4. All interactive functionality is operable using the approved keyboard method.
5. Focus order, visibility, entry, return and error focus meet the approved criteria.
6. Screen-reader names, roles, instructions, errors and asynchronous status announcements are understandable and ordered.
7. Contrast measurements are recorded against the approved target and pass the approved criteria.
8. Zoom/reflow preserves content and functionality under the approved conditions.
9. Status, urgency and errors are not communicated by color alone.
10. Tables, timelines, diagrams and complex editors provide approved accessible alternatives.
11. Touch targets and gesture alternatives meet the approved criteria.
12. Reduced-motion behavior is checked wherever motion is present.
13. Sensitive values are not exposed through labels, announcements, screenshots or error states.
14. Automated findings are triaged and supplemented by manual review.
15. Every failure has a defect record, approved severity, owner and disposition.
16. Fixes are retested against exact revisions and relevant regression scope.
17. Shared component changes trigger affected-screen review.
18. Final reviewer disposition is bound to exact screen, state, breakpoint and artifact/build revisions.
19. Exceptions are time-bound, explicitly approved and traceable, if the owner approves an exception process.
20. A second reviewer can reproduce the result from retained evidence.

## 9. Dependencies and closure sequence

- D-016: approve conformance target, scope, tooling and verification method.
- D-017: provide authoritative editable source, exports and manifest.
- L3-12: complete role journeys, screen/state inventory and requirement bindings.
- L3-13: provide complete screen assets and responsive variants.
- D-019: define requirement-specific UX acceptance oracles.
- D-020: independent review and Design Authority sign-off.
- D-004/D-006: approved role and authorization decisions for role-based checks.

Proposed sequence: resolve D-016/D-018 owner decisions; complete the relevant D-017/L3-12/L3-13 assets and bindings; run the approved protocol for each applicable screen/state/breakpoint; remediate and retest; then obtain independent review and D-020 sign-off.

## 10. Approval record and explicit non-actions

**Accessibility Reviewer:** PENDING.  
**UX Owner:** PENDING.  
**Design Authority:** PENDING.  
**Approved standard/version and scope:** PENDING.  
**Approved method/tooling and versions:** PENDING.  
**Approved defect severity/blocking rules:** PENDING.  
**Exception authority and expiry rules:** PENDING.  
**Exact reviewed artifacts/builds:** PENDING.

No accessibility target, severity threshold, reviewer identity, exception or conformance status is invented or approved here. No browser, scanner, design application or assistive technology was run; no rendered screen was tested; no defects were marked passed; no assets or code were changed; no cloud resources were provisioned. Business UAT remains HOLD / NOT AUTHORIZED.
