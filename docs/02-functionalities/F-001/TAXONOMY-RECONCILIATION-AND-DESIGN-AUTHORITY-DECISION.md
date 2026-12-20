# F-001 — Canonical Taxonomy Reconciliation and Design-Authority Decision

**Decision ID:** F-001-TAXONOMY-DECISION-001  
**Status:** PROPOSED — DESIGN AUTHORITY DECISION REQUIRED  
**Scope:** F-001 taxonomy and 228-requirement baseline only  
**Source baseline:** `main` at `4697bf7a4718b1d36c211076b4185c5b590fa273`  
**Documentation branch:** `docs/eper-functionalities-46`

## 1. Decision required

Confirm whether the six working business-domain groupings and the six controlled XX01–XX06 execution patterns are separate, orthogonal classification dimensions. The recommended disposition is **yes**:

- The six working groupings describe business-domain ownership and product-area organization.
- XX01–XX06 describe reusable execution patterns / shared capability-service bindings used by the controlled requirement registry.
- A business-domain requirement may need several execution patterns; a single execution pattern may serve requirements in several business domains.
- No one-to-one mapping, domain ownership, or requirement-to-domain assignment is inferred by this proposal.

This recommendation is not approved until the Design Authority records an explicit decision.

## 2. Evidence reviewed

The controlled registry `eper/packages/requirements/registry.ts` at the source baseline declares `RequirementPattern = XX01 | XX02 | XX03 | XX04 | XX05 | XX06`. Each registry binding carries requirement ID, BRD ID, SRS ID, chapter, sequence, pattern, capability, service, and data/API/event contract identifiers.

The six observed execution bindings are:

| Pattern | Capability | Service | Data contract | API contract | Event contract |
|---|---|---|---|---|---|
| XX01 | authoritative-records | AuthoritativeRecordService | DATA:authoritative-domain | API:capability-resource | EVENT:material-lifecycle |
| XX02 | authorization | AuthorizationService | DATA:identity-policy | API:secured-capability | EVENT:authorization-audit |
| XX03 | business-validation | BusinessValidationService | DATA:domain-rules | API:validated-command | EVENT:validation-outcome |
| XX04 | audit-evidence | AuditEvidenceService | DATA:audit-record | API:audit-retrieval | EVENT:audit-material-event |
| XX05 | exception-handling | ExceptionHandlingService | DATA:workflow-exception | API:recovery-command | EVENT:exception-lifecycle |
| XX06 | governed-reporting | GovernedReportingService | DATA:derived-reporting | API:report-query | EVENT:report-refresh |

The 228-row controlled requirement reconciliation contains six pattern rows per chapter across chapters 463–500. It maps each requirement to a registry pattern and shared service, but does not assign a working business-domain grouping. The absence of a domain assignment is retained explicitly in the companion crosswalk.

The six working domain labels currently in the F-001 specification are:
1. Tenant & Application Administration
2. Workflow & Execution
3. Commercial & Payments
4. Identity, Policy & Audit
5. Engagement, CRM & AI
6. Integrations, Assets, Support & Analytics

These labels are draft working taxonomy, not confirmed canonical registry classifications.

## 3. Recommended conceptual model

Use a two-axis model:

- **Axis A — Business domain:** organizes business capability ownership, product navigation, domain-specific requirements and user journeys.
- **Axis B — Execution pattern:** identifies the reusable service/contract pattern through which a requirement is executed, validated, authorized, audited, recovered or reported.

The execution router dispatches by the controlled XX pattern. Business-domain classification is descriptive/organizational metadata and must not be used as a substitute for execution dispatch or authorization.

The conceptual relationship is many-to-many. A requirement can be associated with one or more business domains only when its approved source establishes that relationship; it is independently bound to the controlled execution pattern in the registry.

## 4. Constraints and non-decisions

This proposal does not:
- Rename or change XX01–XX06, capability IDs, service names or contract identifiers.
- Rename or canonize the six working business-domain labels.
- Assign any of the 228 requirements to a business domain.
- Change requirement IDs, chapter boundaries, BRD/SRS references or the 228-requirement / 38-chapter baseline.
- Assert that every registry binding is implemented, enabled, tested or accepted.
- Approve business ownership, service ownership, deployment topology or permission semantics.

The companion `TAXONOMY-REQUIREMENT-CROSSWALK.csv` preserves all 228 registry bindings and marks business-domain assignment as pending rather than inventing a mapping.

## 5. Required Design Authority disposition

The Design Authority must record one of these outcomes in the governance decision register:

- **APPROVE:** adopt the two-axis model as proposed; retain the six business-domain labels as working until separately ratified; keep requirement-to-domain assignment pending where source evidence is absent.
- **APPROVE WITH CHANGES:** specify the exact changed terminology, ownership and mapping rules; identify affected artifacts and baseline impact.
- **REJECT:** state the authoritative alternative taxonomy and provide the source/decision that supersedes this proposal.
- **DEFER:** identify the dependency, accountable decision role and review trigger; L3-01 remains blocked.

Required evidence: decision ID, exact scope, authority identity/role, decision date, rationale, dissent/challenge disposition if any, impacted artifacts, baseline impact and review/approval record. No approver name or date is pre-populated.

## 6. Consequences for Level 3

Until the decision is recorded:
- L3-01 remains **BLOCKED — OWNER DECISION**.
- Requirement-to-domain mapping must not be represented as complete.
- The 228 requirement rows remain unchanged in identity and count.
- L3-02 may proceed with the known pattern/service/contract mappings, while business-domain mapping remains an explicit unresolved column.
- No design sign-off or Business UAT authorization is implied.

## 7. Source references

- `eper/packages/requirements/registry.ts` — controlled pattern and requirement bindings.
- `eper/packages/capability-router.ts` — dispatch by requirement pattern.
- `eper/packages/capabilities/services.ts` and `eper/packages/capabilities/postgres-services.ts` — six service compositions.
- `docs/02-functionalities/F-001/IMPLEMENTATION-TRACEABILITY.md` — read-only source mapping and limitations.
- `docs/02-functionalities/F-001/REQUIREMENTS-END-TO-END-TRACEABILITY-MATRIX.csv` — 228-row requirement traceability baseline.
- `TAXONOMY-REQUIREMENT-CROSSWALK.csv` — explicit pending domain assignment for each requirement.

**Evidence boundary:** source and documentation inspection only. No tests, migrations, database operations, runtime calls, deployments or cloud resources were performed.
