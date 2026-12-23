# F-022 — UAT governance, acceptance and release UX/UI

**Status:** Control-plane UX specification; not an implemented or authorized execution console.  
**Audience:** Business owner, requirements owner, developer, tester, service owner, security/identity, operations/support and evidence custodian.

## 1. Design principles

- One traceable view from requirement to approved source, design, case, execution evidence, business decision and release disposition.
- Separate technical readiness from business authorization and business acceptance.
- Show gate blockers explicitly; unknown, stale, conflicting or missing evidence is not PASS.
- No bulk “approve all” or “start UAT” shortcut that bypasses individual requirement and gate checks.
- Every mutation is server-authorized, versioned, attributed and auditable.
- No secrets, tokens or unnecessary personal/customer data in UI or evidence previews.
- UAT and release controls remain disabled until backend policy confirms eligibility and explicit authorization.

## 2. Personas and journeys

| Persona | Primary journey | Boundary |
|---|---|---|
| Business owner | Review scope, blockers, gate evidence; authorize a named batch/window; accept/reject outcomes | Explicit decision authority; no implied approval |
| Requirements owner | Resolve source conflicts, approve oracle and traceability | Cannot fabricate execution results |
| Developer | Submit commit/build/CI evidence and remediation links | Cannot self-accept business requirements |
| Tester | Review approved cases, verify session/scope, execute and record actual result | Cannot execute while HOLD |
| Service/release owner | Approve target, platform, artifact, health, rollback and release controls | Deployment approval separate from business acceptance |
| Security/identity owner | Verify protected environment, OAuth, role/tenant scope and access | Least privilege and independent verification |
| Operations/support | Review monitoring, support coverage, incidents and escalation | Must be ready before test window |
| Evidence custodian | Index, protect, retrieve and integrity-check evidence | Read-only custody; preserve provenance |

## 3. Screen inventory

| ID | Screen | Main content | Key controls |
|---|---|---|---|
| UX-F022-01 | Programme overview | 228 requirements, 38 chapters, six families, batches and aggregate states | Filters; no fabricated completion KPI |
| UX-F022-02 | Requirement traceability | Requirement ID, BRD/SRS source, HLD/LLD locator, DATA/API/EVENT binding, oracle, case | Open source, propose mapping, request review |
| UX-F022-03 | Case review queue | Scenario steps, preconditions, expected result, test data, reviewer decisions | Approve / return / clarification; scoped permission |
| UX-F022-04 | E1–E13 gate board | Gate owner, required proof, reference, date, verifier, decision, blocker | Attach evidence; verify; reject stale evidence |
| UX-F022-05 | Deployment readiness | Platform, host, artifact digest, build ID, health path, change window, rollback | Approve target and rehearsal evidence |
| UX-F022-06 | Tester access and test data | Tester identity, session, OAuth status, role/tenant/app scope, dataset approval | Verify access; no token display |
| UX-F022-07 | Evidence archive | Evidence ID, requirement, case, digest, version, access and retention | Index, inspect metadata, integrity check |
| UX-F022-08 | UAT execution workspace | Authorized cases, actual steps/results, PASS/FAIL/BLOCKED/N/A | Start only after authorization; save evidence refs |
| UX-F022-09 | Defect/exception triage | Severity, owner, SLA, escalation, blocker and disposition | Assign, escalate, resolve, approve waiver |
| UX-F022-10 | Business decision register | Per-requirement acceptance/rejection/waiver and batch decision | Record decision with approver/date |
| UX-F022-11 | Release go/no-go | UAT disposition, open defects, deployment, rollback, monitoring, support | Separate release approval/rejection |

## 4. Programme overview layout

Header: “EPER Release Readiness” with environment/batch context and “Business UAT: HOLD” status text.

Top summary:
- 228 requirements / 38 chapters.
- B01: 48 requirements / Chapters 463–470.
- Six capability families.
- E1–E13 gate count, with verified/pending/blocked separated.
- Test cases approved vs awaiting review.
- Executed PASS/FAIL/BLOCKED/NOT_RUN counts.
- Open P1/P2 defects and exceptions.
- Deployment/rollback readiness state.

Every count must derive from the controlled register. Do not display percentages if the denominator, source timestamp or state semantics are ambiguous. Historical figures must be labelled historical.

## 5. Responsive behavior

| Width | Layout |
|---:|---|
| 320–390px | Single-column summary cards; gate rows become stacked cards; sticky bottom action bar only for permitted actions |
| 768px | Two-column summary; traceability and gate tables become card/list or contained horizontal scroll |
| 1024px | Sidebar collapsible; detail and evidence panel can sit side by side |
| 1440px | Full programme navigation; traceability table with pinned requirement ID and bounded evidence column |

No critical decision or evidence state may be hidden behind hover. Tables must preserve requirement ID, status, owner and next action on mobile.

## 6. Interaction rules

- Evidence attach is not gate PASS. A verifier must inspect and decide.
- Expired, stale, wrong-build, wrong-host, wrong-batch or wrong-requirement evidence is flagged and cannot satisfy the gate.
- Gate status values: PENDING, EVIDENCE_SUBMITTED, VERIFIED_PASS, VERIFIED_FAIL, BLOCKED, EXPIRED. Unknown maps to PENDING/BLOCKED, never PASS.
- Case status values: DRAFT, REVIEW_REQUIRED, APPROVED, RETURNED, SUPERSEDED.
- Execution status values: NOT_RUN, PASS, FAIL, BLOCKED, NOT_APPLICABLE.
- Business decision values: PENDING, ACCEPTED, REJECTED, WAIVED.
- “Authorize UAT” control is disabled until all required gates and cases are verified. It then requires explicit confirmation showing batch, scope, environment, build ID, test window, approver and approval reference.
- Authorization is immutable, time-bounded and invalidated by relevant target/build/scope changes.
- Business acceptance requires execution evidence; a PASS without approved source/case is invalid; a FAIL cannot be accepted without authorized exception/waiver.
- Production release decision is a separate permission and screen.

## 7. Accessibility and audit

- Semantic headings, labels, table captions and row headers.
- Keyboard-operable filters, evidence actions and review decisions.
- Visible focus and logical order; dialogs trap/restore focus and support Escape.
- Announce gate transitions and execution outcomes through live regions.
- Never rely on color alone: include text and icon/label for PASS/FAIL/HOLD.
- Confirm destructive or high-impact decisions; display exact scope before authorization.
- Audit actor, role, scope, old/new state, timestamp, reason, correlation ID and evidence references for every decision.
- Do not expose secrets or tokens; mask personal/customer data in evidence previews.

## 8. UX acceptance checklist

- [ ] Programme totals reconcile to controlled registers.
- [ ] 228 requirements and 38 chapters can be traced without orphan rows.
- [ ] B01 exactly 48 rows across Chapters 463–470.
- [ ] E1–E13 gate board distinguishes submitted evidence from verified closure.
- [ ] No authorize action while any required gate/case is pending, stale or blocked.
- [ ] Role separation prevents developer self-acceptance.
- [ ] UAT authorization is explicit, scoped, time-bound and auditable.
- [ ] Execution workspace unavailable while HOLD.
- [ ] Every execution result links to approved case and immutable evidence.
- [ ] Business decisions and release approval are separate.
- [ ] Mobile/tablet/desktop and keyboard/screen-reader acceptance completed.
