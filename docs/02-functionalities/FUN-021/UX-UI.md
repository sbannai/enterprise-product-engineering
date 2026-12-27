# FUN-021 — Release readiness and gate review UX/UI

**Historical baseline:** 0% — Blocked — not authorized (27-Nov-2026), not remeasured.

## Roles and journeys

- Release owner: selects the exact release candidate and opens a readiness review.
- Gate owner: supplies evidence against the controlled criterion.
- Independent reviewer: verifies evidence, scope and candidate alignment.
- Business acceptance owner: reviews B01 case outcomes.
- Security/operations/deployment owners: provide their authorized gate evidence.
- Design authority / designated approver: records explicit Business UAT authorization only after mandatory prerequisites pass.
- Tester: sees authorization scope and approved candidate; cannot self-authorize.

## Proposed screens

| Screen | Purpose |
|---|---|
| REL-UI-01 Readiness overview | Candidate identity, B01 status, E1–E13 summary, blockers and authorization state |
| REL-UI-02 Gate matrix | Gate definitions, applicability, owner, evidence, reviewer and status |
| REL-UI-03 B01 case register | Case-level criteria, execution outcomes and business acceptance |
| REL-UI-04 Evidence detail | Source, hash, timestamp, version, candidate/environment match and review |
| REL-UI-05 Blocker workbench | Severity, owner, dependency, due date and closure evidence |
| REL-UI-06 Candidate comparison | Identify evidence invalidated by commit/artifact/config/environment change |
| REL-UI-07 Exception/N-A review | Rationale, policy basis, approver and expiry |
| REL-UI-08 Authorization decision | Mandatory-gate summary, approver, scope, timestamp and explicit decision |
| REL-UI-09 Audit timeline | Immutable sequence of evidence, status changes and decisions |

## Interaction and safety rules

- Default state is BLOCKED / NOT AUTHORIZED.
- Unknown gate definition, absent evidence, stale candidate, failed test or missing reviewer cannot be shown as PASS.
- Gate status is textual as well as color-coded.
- N/A requires a policy-backed rationale and authorized approver.
- The authorize action is disabled while any mandatory gate is unresolved.
- Confirmation shows candidate commit, artifact digest, target environment, gate snapshot and exact authorization scope.
- Authorization is a recorded decision; it does not itself deploy software or start tests.
- A changed candidate invalidates affected evidence and reopens impacted gates.
- No bulk action can mark all gates passed.

## Responsive behavior

**Desktop:** full 13-row gate matrix, B01 case panel, blocker sidebar and candidate metadata.

**Tablet:** grouped gate cards, expandable evidence and reviewer details, persistent readiness summary.

**Mobile:** summary-first layout, one gate per card, evidence and decision details as separate views, prominent blocked/not-authorized state.

## States and exceptions

Undefined gate; missing owner; missing evidence; NOT RUN; FAIL; BLOCKED dependency; stale evidence; candidate mismatch; environment mismatch; reviewer conflict; expired evidence; pending N/A approval; rejected N/A; blocker reopened; all gates passed pending final review; authorization denied; authorization approved for a bounded scope; authorization revoked/superseded after candidate change.

## Accessibility and audit

Keyboard-operable gate matrix; status labels not color-only; accessible evidence links; clear focus order; readable mobile reflow; auditable approval metadata; exports include candidate and evidence snapshot. These are proposed screens, not evidence that UI is implemented.
