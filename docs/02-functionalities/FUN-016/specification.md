# FUN-016 — Tenant isolation

**Series:** FUN-001–FUN-023; distinct from the F-series.  
**Historical baseline:** **40% — Partial — automated component tests** (27-Nov-2026 inventory; retained without remeasurement).  
**Source provenance:** The canonical inventory records the title, scope and historical status. No specific originating requirement citation was recorded with that inventory entry. This package therefore defines a target capability and validation contract; it does not claim a fresh implementation audit or infer source-level completion.

## 1. Purpose and boundary

Ensure that every tenant-owned record, operation, background task, file/evidence reference, report and administrative view is constrained to the authenticated tenant context. A tenant identifier supplied by a browser, API payload, URL, queue message or file reference is untrusted input and must never independently establish authority.

FUN-016 owns the cross-cutting tenant-isolation control objective and its evidence model. It complements, but does not replace:
- FUN-006 — application-scoped permissions and role grants.
- FUN-008 — audit trail and evidence retrieval.
- FUN-015 — payment persistence and tenant-scoped payment records.
- F-019/F-020 — customer workspace and asset scanning/storage paths.

This package does not authorize a new identity store, parallel RBAC system, schema migration, database change, provider activation or deployment. Existing EPER identity, assignment, authorization, audit and persistence services remain the intended shared control points, subject to engineering verification.

## 2. Security invariants

1. **Trusted context:** derive tenant context from a validated authenticated principal and current membership/assignment state, never from a client-supplied tenant ID alone.
2. **Deny by default:** absent, malformed, expired, revoked or ambiguous tenant context fails closed.
3. **Object-level scope:** every read, write, update, delete, export and download is constrained by tenant ownership at the authoritative data boundary.
4. **No cross-tenant fallback:** missing tenant predicates, empty context, lookup fallback or global search must not broaden access.
5. **Relationship integrity:** child records must be proven to belong to the same tenant as their parent; do not trust independently supplied parent and child IDs.
6. **Background propagation:** jobs carry a validated tenant/application correlation context and revalidate authority at execution time; queue metadata is not itself authorization.
7. **Storage isolation:** object keys, manifests, upload sessions, scan results and downloads are tenant-bound; opaque identifiers do not replace authorization.
8. **Cache isolation:** cache keys and invalidation include tenant and applicable application scope; no cross-tenant cache reuse.
9. **Auditability:** record actor, tenant, application, action, resource type/identifier, decision, correlation ID and timestamp without secrets or sensitive payloads.
10. **Safe errors:** deny responses do not disclose whether another tenant's resource exists.
11. **Least privilege:** service and database roles receive only the access needed for their function; tenant isolation is not a substitute for role authorization.
12. **No bypass:** privileged support or platform access is explicit, time-bounded, approved, reason-coded and audited; ordinary tenant routes cannot invoke it.

## 3. Threat and control model

| Threat / failure | Required control | Evidence to retain |
|---|---|---|
| Client changes tenant ID | Ignore as authority; derive trusted context | API negative test |
| Guessed foreign resource ID | Tenant predicate and authorization at read/write boundary | Cross-tenant object test |
| Parent/child tenant mismatch | Enforce relationship ownership transactionally | Integrity test |
| Missing tenant context | Fail closed before data access | Missing-context test |
| Revoked membership or assignment | Revalidate on request and sensitive job execution | Revocation test |
| Background job context spoofing | Validate signed/authoritative job envelope and recheck grant | Worker isolation test |
| Cache key collision | Include tenant/application scope in key | Cache isolation test |
| File URL/key disclosure | Authorize download and verify tenant-bound manifest/session | Download isolation test |
| Report/export leakage | Scope query and generated artifact to tenant | Export isolation test |
| Support/admin overreach | Explicit elevation workflow and immutable audit | Privileged-access review |
| Error/timing enumeration | Uniform denial semantics and bounded response detail | Information-disclosure test |
| Concurrent reassignment | Transactional/consistent authority check at operation boundary | Race/revocation test |

## 4. Enforcement layers

- **Authentication/context layer:** validate session/token, actor, tenant membership and application assignment using existing identity services.
- **API/service layer:** accept a trusted context object, not a naked tenant ID; enforce resource/action permissions before invoking repositories.
- **Repository/query layer:** require tenant scope in every tenant-owned query and mutation; avoid unscoped convenience methods in tenant-facing paths.
- **Database layer:** where supported and approved, use constraints and row-level security as defense in depth. RLS must use a safely established transaction-local context, be tested under the actual application role, and must not be treated as proven merely because migration source exists.
- **Async/worker layer:** persist tenant/application/correlation metadata, validate provenance and recheck current authority before side effects.
- **Storage/cache/report layer:** namespace and authorize by tenant; generated artifacts retain tenant provenance and are not shared across scopes.
- **Audit/operations layer:** emit allow/deny and privileged-access events with safe metadata; monitor repeated cross-tenant denial patterns.

## 5. Target request flow

1. Receive request or job.
2. Authenticate actor/service identity.
3. Resolve tenant and application context from trusted identity/assignment state.
4. Validate membership, status, scope and required permission.
5. Bind immutable trusted context to the operation.
6. Apply tenant predicate and parent-child ownership checks at repository/data boundary.
7. For async work, persist context provenance and revalidate before execution.
8. Return only scoped data; emit audit event for sensitive operations and denials.
9. On any uncertainty or mismatch, deny without revealing foreign-resource existence.

## 6. Proposed acceptance scenarios — NOT RUN

1. Missing tenant context is denied before repository access.
2. Malformed tenant context is denied.
3. Client-supplied tenant ID cannot override authenticated context.
4. Actor with membership in tenant A cannot read tenant B's record by guessed ID.
5. Actor cannot update or delete tenant B's record by guessed ID.
6. List, search, pagination and aggregate endpoints remain tenant-scoped.
7. Parent and child records with different tenant ownership are rejected.
8. Foreign resource identifiers do not reveal existence through response body/status distinctions.
9. Revoked or expired membership is denied on the next protected request.
10. Application assignment from another tenant cannot be reused.
11. Cross-tenant role/permission grants do not authorize access.
12. Worker job with missing or malformed tenant provenance is rejected.
13. Worker rechecks current authorization before performing a sensitive side effect.
14. Tampered queue tenant metadata cannot redirect work into another tenant.
15. Retry and dead-letter handling preserve original tenant provenance.
16. Cache entries for identical resource keys in different tenants never collide.
17. Cache invalidation in one tenant does not expose or mutate another tenant's data.
18. File upload session is bound to tenant and applicable application.
19. Manifest, scan result and download authorization reject cross-tenant references.
20. Signed/opaque download token cannot be replayed across tenants.
21. Reports, exports and scheduled extracts contain only the authorized tenant's records.
22. Search indexes and analytics aggregations preserve tenant scope.
23. Audit events include trusted tenant context and do not log credentials or raw secrets.
24. Privileged support access requires explicit elevation, expiry, reason and audit.
25. Concurrent membership revocation and write operations follow a defined authorization consistency boundary.
26. Database RLS, if adopted, is verified using the actual non-owner application role and connection-pool reuse.
27. Database owner/bypass roles are not used by ordinary tenant-facing runtime paths.
28. Tenant-scoped uniqueness and foreign-key rules prevent invalid cross-tenant relationships where applicable.
29. Exact-head automated component and integration tests pass.
30. Security review accepts the tenant-boundary threat model and retained evidence.

These are proposed scenarios, not executed test results. The historical “automated component tests” status is retained as an inventory baseline only; exact test names, commit, run IDs and results have not been reconciled in this package.

## 7. Readiness and definition of done

FUN-016 is ready for acceptance only when:
- canonical requirements and data ownership boundaries are mapped;
- all tenant-facing API, repository, worker, storage, cache, search and export paths are inventoried;
- trusted context propagation and current-membership revalidation are evidenced;
- cross-tenant negative tests cover read/write/list/export/download and async execution;
- database defense-in-depth controls, if applicable, are verified against the intended PostgreSQL role and pool behavior;
- privileged support paths are explicit and audited;
- security review, exact-head test evidence and owner acceptance are recorded;
- unresolved gaps have named owners and tracked remediation.

**Disposition:** Historical baseline remains **40% — Partial — automated component tests** without remeasurement. No current implementation percentage, test pass, migration application, deployment or acceptance is asserted by this documentation package. Business UAT remains **HOLD — NOT AUTHORIZED**.
