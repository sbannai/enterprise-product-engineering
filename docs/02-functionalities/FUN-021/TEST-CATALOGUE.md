# FUN-021 — Gate validation and negative-test catalogue

**Status:** Proposed only — NOT RUN. Historical baseline 0% — Blocked — not authorized.

| ID | Scenario | Expected result | Status |
|---|---|---|---|
| GATE-001 | B01 definition missing | Readiness remains blocked | NOT RUN |
| GATE-002 | Any E1–E13 definition missing | Gate is UNDEFINED and blocks authorization | NOT RUN |
| GATE-003 | Mandatory evidence absent | Gate cannot pass | NOT RUN |
| GATE-004 | Evidence is NOT RUN or FAIL | Authorization denied | NOT RUN |
| GATE-005 | Evidence candidate SHA differs | Evidence rejected/stale; gate reopened | NOT RUN |
| GATE-006 | Evidence environment differs | Evidence rejected for target scope | NOT RUN |
| GATE-007 | Evidence expired or superseded | Gate reopened pending revalidation | NOT RUN |
| GATE-008 | Owner and reviewer separation required but absent | Review blocked | NOT RUN |
| GATE-009 | N/A without authorized rationale | N/A rejected; gate remains blocking | NOT RUN |
| GATE-010 | Critical/high blocker unresolved | Authorization denied | NOT RUN |
| GATE-011 | All mandatory gates pass with current evidence | Eligible for independent final review, not automatic authorization | NOT RUN |
| GATE-012 | Final review absent | Authorization denied | NOT RUN |
| GATE-013 | Explicit approval recorded for exact candidate/scope | Authorization recorded within approved scope | NOT RUN |
| GATE-014 | Candidate changes after approval | Revalidation/re-authorization required | NOT RUN |
| GATE-015 | Attempt to deploy without separate deployment approval | Deployment action denied | NOT RUN |
| GATE-016 | Attempt to start Business UAT without authorization | UAT start denied | NOT RUN |
| GATE-017 | Gate evidence changed after review | Audit history retained; affected gate reopens | NOT RUN |
| GATE-018 | All gate rows present but criteria undefined | Aggregate remains BLOCKED | NOT RUN |

Execution evidence must include exact commit, candidate digest, environment, command/procedure, raw output, timestamp, test ID and reviewer. No test pass is claimed.
