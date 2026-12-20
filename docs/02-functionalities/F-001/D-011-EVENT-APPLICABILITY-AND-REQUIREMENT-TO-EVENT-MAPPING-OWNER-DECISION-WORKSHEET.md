# D-011 — Event Applicability and Requirement-to-Event Mapping Owner Decision Worksheet

**Decision ID:** D-011  
**Level 3 criterion:** L3-07 — Events  
**Accountable roles:** Integration Owner / Architecture Owner  
**Priority:** P0  
**Status:** PENDING — owner decision not recorded

## 1. Decision objective

Decide whether authorization decisions, business-validation outcomes, standalone audit evidence, and report-refresh lifecycle milestones require published events. For each candidate, choose REQUIRED, NOT_REQUIRED, CONDITIONAL, or UNKNOWN. Where required or conditional, define authoritative source, event meaning, payload boundary, privacy classification, identity/correlation, idempotency, consumer obligations, retention and schema/version governance.

This worksheet does not assume that a registry event-contract label is a complete schema, that an outbox row proves publication, that publication proves consumer processing, or that diagnostic telemetry is a business event or authoritative audit evidence.

## 2. Source-grounded baseline

1. The registry has six event-contract identifiers, but these are labels rather than complete schema definitions.
2. Selected governed capability mutations write business state, capability audit evidence and an outbox event in one tenant transaction.
3. The workflow outbox is a separate model with typed event names, immutable event facts and mutable delivery state. Its guarantees must not be transferred to the capability outbox without evidence.
4. For XX02 authorization, AUTHORIZATION_POLICY_CREATED is present for policy creation; the authorization decision path has no outbox event in the inspected store.
5. For XX03 business validation, a validation engine/service exists, but no capability outbox producer for validation outcomes was identified in the inspected design.
6. For XX04 audit evidence, governed mutations append evidence, but no separate event producer was identified for standalone evidence append.
7. For XX06 governed reporting, GOVERNED_REPORT_PUBLISHED is present; refresh-start and refresh-failure events are not established.
8. EventPublisher.publish(...) and typed event interfaces do not establish a configured broker, schema registry, complete producer estate or consumer registry.
9. Proposed workflow event names are not proof of existing producers.
10. Existing design scenarios defer XX03 and XX04 behavior to approved applicability decisions and distinguish report publication from refresh lifecycle.

Source artifacts: EVENT-CONTRACTS-INTEGRATION-DESIGN.md; WORKFLOW-ORCHESTRATION-RUNTIME-COMMANDS-AND-EVENT-CONTRACTS.md; API-CONTRACT-INTEGRATION-INTEROPERABILITY-DESIGN.md; WORKFLOW-ORCHESTRATION-OBSERVABILITY-DASHBOARDS-ALERTING-AND-SERVICE-LEVEL-REPORTING.md.

## 3. Required owner decisions

| Decision area | Candidate scope | Required owner disposition |
|---|---|---|
| D11-A — Authorization decision | Allow/deny/indeterminate decisions, policy evaluation failures and policy-unavailable outcomes | REQUIRED / NOT_REQUIRED / CONDITIONAL / UNKNOWN |
| D11-B — Business-validation outcome | Accepted/rejected validation, rule-set/version, stable issue codes and validation failure | REQUIRED / NOT_REQUIRED / CONDITIONAL / UNKNOWN |
| D11-C — Standalone audit evidence | Evidence appended outside a governed mutation transaction; distinguish authoritative evidence record from notification event | REQUIRED / NOT_REQUIRED / CONDITIONAL / UNKNOWN |
| D11-D — Report refresh lifecycle | Refresh requested/started, succeeded/published, failed, partial, stale or cancelled; distinguish publication event from refresh process events | REQUIRED / NOT_REQUIRED / CONDITIONAL / UNKNOWN |

### 3.1 Per-event decision record

Complete once for each REQUIRED or CONDITIONAL candidate. For NOT_REQUIRED, record rationale and the authoritative alternative. Blank fields mean no decision is evidenced.

| Field | Owner response |
|---|---|
| Candidate ID / canonical event name | PENDING |
| Applicability disposition and conditions | PENDING |
| Business purpose and triggering fact | PENDING |
| Authoritative source of truth | PENDING |
| Producer component and accountable owner | PENDING |
| Trigger boundary / transaction commit point | PENDING |
| Classification: business event, audit evidence or diagnostic telemetry | PENDING |
| Consumers, consumer owner and purpose | PENDING |
| Minimum payload fields and field-level rationale | PENDING |
| Sensitive-data classification, minimization and redaction | PENDING |
| Tenant/application scope source and enforcement | PENDING |
| Actor/service identity treatment | PENDING |
| Event ID and deduplication key | PENDING |
| Correlation and causation semantics | PENDING |
| Occurred-at / published-at / ingestion-time semantics | PENDING |
| Ordering / aggregate sequence requirement | PENDING |
| Delivery, retry, dead-letter and replay requirements | PENDING |
| Consumer acknowledgement and idempotent side-effect boundary | PENDING |
| Schema owner, version and compatibility policy | PENDING |
| Retention, deletion, legal hold and evidence linkage | PENDING |
| Failure behavior and operational alert owner | PENDING |
| Requirement IDs and authoritative source locators | PENDING |
| API/UI/worker/read-model impact | PENDING |
| Required negative, boundary and recovery scenarios | PENDING |
| Rationale, approver, date and evidence reference | PENDING |

## 4. Requirement-to-event applicability mapping

No 228-row mapping is inferred here. Requirements may be mapped only after the Requirements Owner confirms authoritative semantics and source locators under D-002. Apply this controlled schema to each requirement when the authoritative 228-row source binding is available.

| Column | Meaning / allowed values |
|---|---|
| requirement_id | Exact controlled requirement ID; never derive or renumber |
| source_version_locator | Approved BRD/SRS version and exact section/page/paragraph |
| capability_pattern | XX01–XX06 only when supported by approved binding; otherwise UNASSIGNED |
| business_fact | Exact requirement-derived fact that may warrant publication |
| event_candidate_id | D11-A / D11-B / D11-C / D11-D or separately approved catalogue ID |
| applicability | REQUIRED / NOT_REQUIRED / CONDITIONAL / UNKNOWN |
| condition | Explicit condition for CONDITIONAL |
| authoritative_record | Record/store that remains source of truth |
| event_contract_id | Exact controlled identifier, or NOT_ASSIGNED |
| producer | Approved component/owner, or NOT_ESTABLISHED |
| consumer | Named consumer and owner, or NOT_ESTABLISHED |
| privacy_scope | Approved classification and tenant/application boundary |
| acceptance_oracle_ref | Requirement-specific approved oracle; otherwise NOT_APPROVED |
| decision_ref | D-011 decision record and exact approval evidence |
| review_status | PENDING / REVIEWED / APPROVED / REJECTED |

Mapping controls:
- Preserve all 228 controlled requirement IDs and source versions.
- Do not assign an event merely because a requirement shares a pattern label or event-contract identifier.
- Do not infer NOT_REQUIRED from a missing producer, schema or source artifact.
- Do not treat a telemetry metric/log/trace as a published business event.
- Do not duplicate authoritative audit evidence into an event payload by default.
- A single event may support multiple requirements only where each requirement's semantics and lineage justify the binding.
- A requirement may map to zero, one or multiple events; every zero-event disposition needs explicit rationale and owner approval.
- Keep applicability, schema approval, producer implementation, consumer implementation and test execution as separate evidence states.

## 5. Event-family decision prompts

### D11-A — Authorization decisions
- Are all allow/deny outcomes publishable, or only policy-sensitive/high-risk decisions?
- Are decisions authoritative audit evidence, business events, or both through separate records?
- How are indeterminate results, policy-store outages, missing identity and stale assignments represented?
- Can consumers use decision events for business action, or are they notification/analytics only?
- What prevents disclosure of protected resource existence, policy internals or sensitive attributes?

### D11-B — Business-validation outcomes
- Which validation outcomes are business facts requiring downstream action versus synchronous API response/diagnostic data?
- Is a validation result durable and addressable after the request, or ephemeral?
- Which rule-set/version and stable issue codes are required for reproducibility?
- Are rejected outcomes published, accepted outcomes published, or both?
- How are retries and revalidation distinguished from a new business attempt?

### D11-C — Standalone audit evidence
- Does a standalone evidence append require a notification event, or is the evidence store and authorized retrieval sufficient?
- If an event is required, does it carry only evidence ID, action, principal reference, integrity digest and correlation?
- Which store is authoritative, and how are integrity verification and retrieval linked?
- What prevents event delivery/replay from being mistaken for evidence creation or custody transfer?

### D11-D — Report refresh lifecycle
- Is refresh initiation a durable business operation or only an operational request?
- Are start, success/publication, failure, partial and stale states independently meaningful?
- Does GOVERNED_REPORT_PUBLISHED remain the only business event, with refresh attempts represented as telemetry/operation state?
- How are retries, overlapping refreshes, report definition versions, source watermarks and restatements correlated?
- What event data can be exposed without leaking cross-tenant report existence or contents?

## 6. Proposed acceptance scenarios — not executed

| ID | Scenario | Expected design outcome |
|---|---|---|
| D11-AC-01 | Authorization allows an operation | Behavior follows explicit allow-event applicability; no event is inferred from a decision log |
| D11-AC-02 | Authorization denies an operation | Denial event/audit/telemetry classification follows approved policy and does not leak resource existence |
| D11-AC-03 | Authorization is indeterminate or policy store unavailable | Stable outcome and publication disposition are explicit; fail-closed behavior is not weakened |
| D11-AC-04 | Policy definition is created | Existing policy-created event is not conflated with a policy evaluation decision |
| D11-AC-05 | Validation accepts a business input | Behavior follows D11-B; rule-set version is traceable if published |
| D11-AC-06 | Validation rejects an input with multiple issues | Payload contains only approved stable issue codes and no raw sensitive input |
| D11-AC-07 | Validation is retried under a changed rule-set version | Attempt identity and rule-set version prevent ambiguous deduplication |
| D11-AC-08 | Standalone audit evidence is appended | Authoritative evidence persists independently of any optional notification event |
| D11-AC-09 | Audit notification is delivered twice | Consumer deduplication does not create duplicate evidence or custody transitions |
| D11-AC-10 | Evidence append succeeds but notification publication fails | Evidence remains authoritative; failure follows approved retry/reconciliation policy |
| D11-AC-11 | Report refresh is requested but never starts | Refresh lifecycle disposition is explicit; no false publication is shown |
| D11-AC-12 | Report refresh succeeds and is published | Publication event references exact report/publication lineage |
| D11-AC-13 | Report refresh fails before publication | Failure treatment follows D11-D; no publication event is fabricated |
| D11-AC-14 | Refresh yields partial or stale data | Published status and data-quality state are not conflated; freshness/coverage are disclosed |
| D11-AC-15 | A requirement has no applicable event | Explicit NOT_REQUIRED rationale and authoritative alternative are recorded |
| D11-AC-16 | Requirement source semantics are unavailable | Applicability remains UNKNOWN; no pattern-level event is assigned |
| D11-AC-17 | One event is proposed for multiple requirements | Each requirement has independently justified source locator and mapping |
| D11-AC-18 | Event is replayed after consumer failure | Original event identity is retained; replay is separately authorized/audited |
| D11-AC-19 | Tenant/application scope is missing or forged | Consumer does not trust caller-provided scope and fails safely |
| D11-AC-20 | Event schema is incompatible or unknown | Quarantine/rejection follows approved D-008 governance |
| D11-AC-21 | Event is published but no consumer acknowledges | Publication is not represented as consumer completion |
| D11-AC-22 | Diagnostic telemetry reports validation/authorization outcome | Telemetry is not promoted to authoritative business event or audit evidence |
| D11-AC-23 | Event contains prohibited personal/secret/provider payload | Schema/payload validation or redaction prevents publication |
| D11-AC-24 | Correlation differs across request, evidence and event | Traceability defect is visible; correlation is not used as authorization |

These are proposed design acceptance scenarios only. They have not been executed and are not approved requirement-specific oracles.

## 7. Dependencies and decision boundaries

| Dependency | Boundary |
|---|---|
| D-002 — Requirement semantics/source authority | Required for any 228-row requirement-to-event binding |
| D-007 — API contract authority/conformance | Governs API-facing event references and operation status semantics |
| D-008 — Event transport/schema governance | Governs transport, schema registry, producer/consumer ownership, compatibility and delivery |
| D-010 — Reporting ownership/lineage | Governs report identity, publication lineage, freshness and restatement semantics |
| D-012 — Security risk method | Governs classification, risk acceptance and security review |
| D-013 — Audit coverage/evidence custody | Governs authoritative audit records, custody, retention and retrieval |
| D-019 — Requirement-specific acceptance oracles | Converts approved requirement semantics and event applicability into requirement-specific acceptance evidence |

D-011 decides applicability and minimum event semantics. It does not select or deploy a broker, create schemas/producers/consumers, approve retention values, implement event transport, authorize cross-tenant aggregation, or replace D-008/D-013/D-019.

## 8. Owner disposition and approval record

| Field | Required entry |
|---|---|
| Integration Owner | PENDING — name/appointment not evidenced |
| Architecture Owner | PENDING — name/appointment not evidenced |
| Decision per D11-A through D11-D | PENDING |
| Approved event catalogue/schema references | PENDING |
| Requirement mapping artefact and version | PENDING |
| Security/privacy review reference | PENDING |
| Consumer owner acceptance | PENDING |
| Decision date and exact commit SHA | PENDING |
| Exceptions / deferred items | PENDING |

No approval is implied by creation of this worksheet. D-011 remains PENDING until authorized owners complete and approve dispositions with evidence.

## 9. Explicit non-actions

Documentation-only work. No application code, event producer, consumer, broker, schema registry, database, migration, worker, API, UI, credential, provider integration, test, CI workflow, deployment or cloud resource was changed or executed. No requirement-to-event mapping was fabricated. Business UAT remains **HOLD — NOT AUTHORIZED**.
