# FUN-023 — Navigation validation catalogue

**Status:** Proposed checks. The existing test source was inspected but NOT RUN in this documentation task.

| ID | Test | Expected result | Status |
|---|---|---|---|
| NAV-001 | Serve `/wireframes` route | HTTP 200 and HTML content type | Existing test definition; not run here |
| NAV-002 | Verify eight canonical labels | All eight expected labels present | Existing test definition; not run here |
| NAV-003 | Verify screen/nav mapping | Each key resolves to one screen and one nav item | Proposed / NOT RUN |
| NAV-004 | Navigate across all eight screens | Correct screen, active nav, title and breadcrumb | Proposed / NOT RUN |
| NAV-005 | Use in-screen shortcuts | Destination opens through shared handler | Proposed / NOT RUN |
| NAV-006 | Unknown screen key | Current state remains stable; no runtime exception | Proposed / NOT RUN |
| NAV-007 | Missing/duplicate screen target | Build/test validation fails safely | Proposed / NOT RUN |
| NAV-008 | Keyboard-only navigation | All destinations reachable and operable | Proposed / NOT RUN |
| NAV-009 | Screen-reader active state | Current destination announced semantically | Proposed / NOT RUN |
| NAV-010 | Desktop sidebar collapse | State and accessible label remain synchronized | Existing test markers; behavior not run here |
| NAV-011 | Tablet breakpoint | Compact nav and content reflow at supported width | Existing source assertion; browser test pending |
| NAV-012 | Mobile breakpoint | Single-column shell and contained horizontal nav | Existing source assertion; browser test pending |
| NAV-013 | Resize while on non-default screen | Current screen remains selected | Proposed / NOT RUN |
| NAV-014 | Refresh/deep link/browser history | Behavior matches approved navigation contract | Open design decision; NOT RUN |
| NAV-015 | Extra Feedback & Ticketing route | Additive route remains distinct pending owner disposition | Source observed; scope decision pending |
| NAV-016 | API unavailable | Core local navigation continues; support API failure isolated | Proposed / NOT RUN |
| NAV-017 | Prototype safety labels | Payment/receipt/workflow/sample-data disclaimers remain visible | Existing source/test markers; not run here |
| NAV-018 | Browser/device matrix | Desktop/tablet/mobile behavior and screenshots captured | NOT RUN |
| NAV-019 | Accessibility review | Contrast, focus, labels, semantics and reduced motion pass | NOT RUN |
| NAV-020 | Design sign-off | Reviewer approves final editable/exported package | Pending |

For each executed test capture commit SHA, command, environment, browser/device, viewport, timestamp, result, logs/screenshots and reviewer. Do not report source assertions as test passes without execution.
