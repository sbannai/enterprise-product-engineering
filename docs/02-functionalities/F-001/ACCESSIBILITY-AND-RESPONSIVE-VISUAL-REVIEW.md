# F-001 — Accessibility and Responsive Visual Review

**Review date:** 20-Dec-2026  
**Criterion:** L3-14 — Accessibility and visual review  
**Disposition:** OPEN — DESIGN GAP  
**Review type:** Requirements and evidence-readiness review; no rendered UI or running application was assessed.  
**Authority boundary:** This document defines evidence needed to review the designs. It does not approve a WCAG target, certify conformance, accept risk, approve screens or authorize Business UAT.

## 1. Sources inspected

- `UX-UI.md`
- `WORKFLOW-ORCHESTRATION-UX-UI.md`
- `UX-UI-SCREEN-ROLE-STATE-TRACEABILITY.csv`
- `UX-UI-ROLE-JOURNEY-AND-SCREEN-COMPLETENESS-REVIEW.md`
- `ASSET-STATUS.md`
- `NON-FUNCTIONAL-REQUIREMENTS-QUALITY-ATTRIBUTES-DESIGN.md`
- `LEVEL-3-OWNER-DECISION-REGISTER.csv`
- `LEVEL-3-DESIGN-GAP-AND-EVIDENCE-TRACKER.csv`

## 2. Existing design requirements

The UX specifications describe:
- Semantic headings and landmarks, labelled controls and accessible names.
- Visible keyboard focus, logical focus order and keyboard-operable controls, tables, lists and timelines.
- Screen-reader announcements for state changes, validation summaries and ordered event/timeline content.
- Status and urgency communicated with text or symbols, not color alone.
- Contrast, zoom/reflow and responsive desktop/tablet/mobile layouts.
- Practical touch-target sizing (44 px minimum where practical).
- Reduced-motion consideration.
- Accessible error associations, redaction and privacy-safe accessible names.

The general UX specification proposes WCAG 2.2 AA, but expressly leaves that target pending Product/Design Authority approval. D-016 remains PENDING. This proposal is not an approved conformance target and must not be represented as a certification.

## 3. Screen inventory and review state

The consolidated matrix contains 14 screens: RT-UI-01–RT-UI-04 and WF-UI-01–WF-UI-10. All 14 currently have design-review status `NOT REVIEWED`. The matrix records accessibility expectations but does not contain executed review results.

| Screen IDs | Screen area | Accessibility/visual evidence still required |
|---|---|---|
| RT-UI-01 | Routing overview | Heading/landmark structure, scope/status announcements, responsive navigation, table/card alternatives, empty/stale/unavailable/denied states |
| RT-UI-02 | Capability pattern detail | Keyboard tabs/links, labelled metadata, non-color status, readable responsive detail and redaction behavior |
| RT-UI-03 | Operation/contract detail | Keyboard-readable schema/code, labelled copy controls, zoom/reflow, validation and unsupported-version errors |
| RT-UI-04 | Execution trace | Chronological timeline announcement, focus retention, status labels, redaction, unknown/partial/unavailable states |
| WF-UI-01 | Workflow catalogue | Table/list semantics, keyboard sort/filter, focus visibility, responsive filters and empty/denied states |
| WF-UI-02 | Definition editor | Keyboard alternative to drag/drop, labelled node properties, focus order, branch/path distinction without color alone |
| WF-UI-03 | Validation/publication review | Accessible diff summary, field-linked errors, keyboard decisions, approval and stale-digest announcements |
| WF-UI-04 | Process inbox | List semantics, keyboard selection, accessible due/priority text, claimed/expired/overdue states |
| WF-UI-05 | Task detail | Label/instruction/error associations, keyboard form flow, accessible upload, error focus and read-only state |
| WF-UI-06 | Approval decision | Accessible rationale validation, keyboard decisions, outcome announcement, quorum/denial/self-approval states |
| WF-UI-07 | Process timeline | Chronological screen-reader summaries, state/timestamp labels, responsive reading order |
| WF-UI-08 | SLA operations | Labelled time values, textual urgency, keyboard filters, target-not-set/stale/unavailable states |
| WF-UI-09 | Exception workbench | Safe action labels, confirmation/rationale, keyboard access, recovery/unknown/denied state announcements |
| WF-UI-10 | Policy administration | Accessible version diff, labelled controls, keyboard approval, distinct receipt/acknowledgement/training states |

The detailed matrix remains the authoritative screen inventory. The table above is a review planning index, not a substitute for the actual screen assets.

## 4. Required review protocol

For each screen, breakpoint and material interaction/exception state, retain evidence for:

1. **Structure and semantics:** heading hierarchy, landmarks, control roles/names, table/list semantics, reading order and relationships.
2. **Keyboard:** complete operation without pointer; logical tab order; visible focus; no keyboard trap; focus placement/return after dialogs, errors and state changes; keyboard alternative for non-pointer interactions.
3. **Screen reader:** accessible names/instructions; field error associations; announcements for loading, validation, status, asynchronous completion and denial; chronological reading of timelines; no redundant or misleading announcements.
4. **Visual accessibility:** measured text/non-text contrast against the approved target; status not conveyed by color alone; legibility at supported sizes; focus indicator visibility; no clipping/overlap.
5. **Zoom and reflow:** content and actions remain available at agreed zoom/reflow conditions; no unintended two-dimensional scrolling for ordinary content; complex schemas/data tables have an accessible alternative.
6. **Responsive behavior:** desktop, tablet and mobile layouts preserve content, scope, actions, hierarchy, safe confirmation and reading order; record exact viewport/device/browser.
7. **Touch and motion:** target size/spacing and gesture alternatives; reduced-motion behavior where animation is present.
8. **Privacy and security:** accessible labels and announcements do not expose secrets, sensitive payloads or cross-tenant existence; redaction remains meaningful.
9. **States:** loading, empty, stale, partial, offline/unavailable, timeout, validation error, permission denied, conflict, success, unknown outcome and recovery states are reviewed where applicable.
10. **Defects and retest:** each finding has severity assigned under an approved method, exact reproduction, affected screen/state/breakpoint, owner, disposition, fix commit and retest evidence. Do not invent severity thresholds before the governing method is approved.

## 5. Evidence record required for each check

Record:
- Screen ID, requirement IDs and journey/role context.
- Source asset path and exact source commit; exported artifact path and checksum.
- Screen/state and breakpoint/viewport; browser, operating system and assistive technology/version where relevant.
- Test method, steps, expected result and observed result.
- Automated tool name/version and raw report where used; manual keyboard and assistive-technology observations separately.
- Contrast measurement details and tested foreground/background pair.
- Finding ID, impact, disposition, owner, fix commit and retest result.
- Reviewer identity/authority, review date and explicit approval or outstanding status.

Automated scans are supplementary. They do not establish complete accessibility conformance and do not replace manual keyboard and screen-reader review. A file being present or a checklist being authored is not evidence that the check passed.

## 6. Material gaps and owner decisions

1. D-016 — approved accessibility target, scope, tooling and verification method remain PENDING. WCAG 2.2 AA is only proposed.
2. D-018 — approved screen-level keyboard, screen-reader, contrast, focus, zoom/reflow and touch-target checklist and review method remain PENDING.
3. D-017 — native editable source and export standard remain PENDING; L3-13 is still open, so complete rendered screen assets are not available for final review.
4. D-020 — independent reviewer assignments and exact-scope sign-off remain PENDING.
5. All 14 screen rows remain `NOT REVIEWED`; no screen-level executed results or defect dispositions were identified in the inspected matrix.
6. Requirement-to-screen bindings remain pending; therefore the reviewer cannot claim full requirement coverage from the screen inventory.
7. No browser execution, responsive viewport inspection, keyboard-only walkthrough, screen-reader test, contrast measurement, zoom/reflow test, touch-target measurement or reduced-motion review was performed in this increment.

## 7. Closure sequence

1. Resolve D-016 and D-018 with the authorized Product/Design/Accessibility owners.
2. Close upstream L3-12/L3-13 design-asset gaps sufficiently to provide exact screen/state/breakpoint source and export revisions.
3. Bind each screen to the approved requirement and role journey.
4. Execute the approved protocol for every screen and relevant state at desktop/tablet/mobile breakpoints.
5. Record automated and manual evidence separately; triage and fix findings; retest against exact commits.
6. Obtain independent Accessibility Reviewer and UX Owner disposition, then Design Authority sign-off under D-020.

## 8. Disposition and non-actions

L3-14 remains **OPEN — DESIGN GAP**. Requirements are documented, but approved target/method, complete reviewed assets, manual and automated assessment evidence, defect disposition and independent sign-off are absent. No accessibility conformance claim is made.

Documentation review only. No browser, design tool, assistive technology, accessibility scanner or visual test was run. No assets, application code, permissions, API, database, deployment or cloud resources were changed. Business UAT remains **HOLD — NOT AUTHORIZED**.
