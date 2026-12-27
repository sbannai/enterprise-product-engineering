# FUN-024 — Audit integrity, evidence provenance and assurance controls

**Status:** Proposed control and evidence specification; audit/compliance owner approval pending.
**Business UAT:** HOLD — NOT AUTHORIZED.

## 1. Objectives

Audit evidence must establish who or what initiated an action, under which tenant/application and policy context, what exact action was proposed and approved, what was dispatched, what external evidence was observed, how uncertainty was resolved and who performed privileged recovery. Evidence must be attributable, integrity-verifiable, access-controlled and minimized.

## 2. Event classes and minimum evidence

| Event class | Minimum evidence |
|---|---|
| Ingress | Producer identity, authentication result, trusted scope, event ID/version, digest, received time, dedupe disposition |
| Workflow start/transition | Instance, definition version/digest, transition, actor/service identity, expected version, correlation/causation |
| Action intent/proposal | Intent/proposal IDs and versions, action/schema/class, target reference, canonical digest, requester, idempotency fingerprint, expiry |
| Authorization/control | Operation, actor, scope, policy/control version, allow/deny, reason code, evaluation time |
| Approval decision | Approval ID, proposal hash/version, approver, decision, policy version, timestamp, expiry, reason reference |
| Execution claim | Execution ID, worker identity, claim generation, lease metadata, attempt, authorization recheck references |
| Outbox delivery | Event ID, consumer identity, claim generation, attempt, delivery/ack result and timestamp |
| Provider interaction | Provider/adapter/mapping version, operation reference, request digest, idempotency fingerprint, send/ack timestamps, response class |
| Callback/reconciliation | Provider event identity, signature verification result, replay/dedupe decision, evidence source, observed time, disposition and reviewer |
| Operator action | Actor, permission, tenant/application, object, operation, reason/ticket, before/after state reference, second approver if required |
| Export/retention/deletion | Requester, purpose, scope, dataset manifest/digest, recipient, expiry, approval, access and disposal evidence |

## 3. Integrity and provenance requirements

- Use append-only or tamper-evident storage controls appropriate to the approved platform architecture; do not claim immutable/WORM storage until configured and verified.
- Protect audit writers and administrative paths separately from ordinary application operators.
- Chain or otherwise cryptographically bind event identity, prior reference and payload digest where the chosen design supports it; define key custody, rotation and verification.
- Record trusted timestamps and source clock context; define clock synchronization and skew handling.
- Preserve original evidence when corrections are needed. Corrections are new linked events, not silent edits.
- Verify signatures and provenance of provider callbacks and imported evidence before state transition.
- Store references/digests rather than full sensitive payloads where possible.
- Detect missing sequence links, duplicate identities, unexpected gaps, unauthorized deletes and digest mismatch.
- Ensure export manifests include exact source references, digest algorithm/version, generation time, scope, filters and recipient.

## 4. Access and separation of duties

| Capability | Required separation |
|---|---|
| Write business audit event | Application/service identity only through approved interface |
| Read scoped audit detail | Explicit auditor/operations permission and tenant/application boundary |
| Change audit configuration/retention | Separate platform/compliance administration |
| Delete or expire evidence | Retention/legal-hold policy and independently authorized process |
| Export evidence | Purpose-bound request, least-privilege scope and logged recipient |
| Verify integrity | Independent verifier identity and recorded verification result |
| Investigate suspected tampering | Security/compliance incident workflow; preserve originals |

No actor should be able to both perform a high-impact business action and silently rewrite or erase its audit evidence. Exact roles and technical enforcement remain owner decisions.

## 5. Evidence packet structure

Each acceptance or operational evidence packet should contain:

1. Manifest with packet ID, scope, purpose, generated timestamp, owner and version.
2. Exact repository commit SHA and relevant file paths/versions.
3. Workflow definition version/digest and linked transition/action/proposal/approval/execution IDs.
4. Authorization and independent-control decisions with policy versions.
5. Test report references, command/environment metadata and raw result locations.
6. Exact-head CI status and security scan results; missing checks explicitly marked unavailable.
7. Provider certification and sandbox evidence where external integration is in scope.
8. Reconciliation/incident/compensation references where applicable.
9. Data classification, minimization and retention/export approvals.
10. Reviewer/owner sign-offs, exceptions, residual risks and expiry/review date.
11. Integrity manifest/digests and verification result.

Evidence packet completeness is not itself proof that the underlying behavior passed; reviewers must inspect the referenced artifacts and verify provenance.

## 6. Audit failure and recovery

- Mandatory audit failure blocks sensitive decisions/dispatch when required evidence cannot be durably recorded.
- Preserve minimal safe diagnostics without copying secrets or full business payloads.
- Recovery must identify the gap window, affected scope, event identities and any possible side effects.
- Reconstruct only from authoritative source records; label reconstructed evidence and provenance explicitly.
- Do not backdate or fabricate missing events. Append a recovery/reconciliation record referencing the gap.
- Independent compliance/security review is required before resuming where integrity or completeness was compromised.

## 7. Proposed assurance control catalogue

| ID | Control | Expected evidence |
|---|---|---|
| AU-001 | Every state transition has actor, scope, object, time and reason | Event completeness report |
| AU-002 | Approval binds to proposal hash/version | Hash verification and negative test |
| AU-003 | Policy decisions record policy version and allow/deny | Authorization audit test |
| AU-004 | Worker claims and fencing are attributable | Claim-generation trace |
| AU-005 | Provider request/result uses immutable digest and adapter version | Provider evidence packet |
| AU-006 | Callback authenticity/replay is verified | Signature/replay test report |
| AU-007 | Ambiguous outcomes and reconciliation preserve provenance | Reconciliation evidence chain |
| AU-008 | Operator replay/compensation is separately authorized | Privileged action audit |
| AU-009 | Cross-tenant access and export are denied | Isolation and export negative tests |
| AU-010 | Audit integrity verification detects modification/gaps | Tamper/gap injection report |
| AU-011 | Retention/deletion honors approved schedule and legal holds | Lifecycle and legal-hold evidence |
| AU-012 | Export manifest and recipient access are traceable | Export verification record |
| AU-013 | Sensitive values are redacted/minimized | Secret scan and privacy review |
| AU-014 | Audit outage fails closed and recovery is traceable | Outage/recovery test |
| AU-015 | Evidence packet ties to exact commit and CI state | Signed/reviewed evidence manifest |

## 8. Owner decisions

- Audit storage architecture and tamper-evidence mechanism.
- Cryptographic algorithms, key custody, rotation and verification ownership.
- Trusted timestamp source and clock-skew tolerance.
- Audit event schema, sequence/correlation and retention.
- Independent audit read, write, export and integrity-verification roles.
- Legal hold, deletion, correction and incident preservation.
- Evidence packet approval and attestation process.

## 9. Non-claims

No immutable audit store, cryptographic chain, WORM retention, independent verifier, evidence export control or formal assurance certification is asserted as implemented. No audit tampering test was executed for this documentation increment. Business UAT remains **HOLD — NOT AUTHORIZED**.