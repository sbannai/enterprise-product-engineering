# F-001 — Canonical Taxonomy Reconciliation and Design-Authority Decision

**Decision ID:** F-001-TAXONOMY-DECISION-001  
**Status:** APPROVED WITH QUALIFICATION — TWO-AXIS MODEL; BUSINESS-DOMAIN AXIS PROVISIONAL  
**Scope:** F-001 taxonomy and 228-requirement baseline only  
**Source baseline:** `main` at `4697bf7a4718b1d36c211076b4185c5b590fa273`  
**Documentation branch:** `docs/eper-functionalities-46`

## 1. Approved decision

The Design Authority approved the two-axis model in principle, subject to the qualification that the six business domains remain provisional until their definitions, boundaries, ownership and requirement-assignment rules are reviewed and approved. The approved disposition is:

- The six working groupings describe business-domain ownership and product-area organization.
- XX01–XX06 describe reusable execution patterns / shared capability-service bindings used by the controlled requirement registry.
- A business-domain requirement may need several execution patterns; a single execution pattern may serve requirements in several business domains.
- No one-to-one mapping, domain ownership, or requirement-to-domain assignment is inferred by this proposal.

The approval applies to the separation of the two classification dimensions only. It does not ratify the six business-domain labels as a final canonical taxonomy or approve any requirement-to-domain assignment.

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

## 5. Decision record

- **Decision ID:** F-001-TAXONOMY-DECISION-001 (D-001 in the Level 3 owner decision register)
- **Disposition:** APPROVED WITH QUALIFICATION
- **Authority:** Design Authority — explicit user approval in this conversation
- **Decision date:** 20-Dec-2026
- **Approved scope:** Separate the six business-domain groupings from the controlled XX01–XX06 execution patterns. The router continues to dispatch by the controlled execution pattern; business-domain labels are descriptive/organizational metadata only.
- **Qualification:** The six business-domain labels remain provisional. Their definitions, inclusion/exclusion boundaries, accountable ownership and requirement-assignment rules require separate review and approval. No one-to-one relationship is assumed.
- **Requirement mapping:** All 228 business-domain assignments remain UNASSIGNED / PENDING until supported by authoritative requirement semantics and approved mapping rules.
- **Rationale:** The registry controls technical execution patterns and service/contract bindings; it does not establish business-domain ownership. Separating these dimensions preserves the existing architecture and avoids unsupported requirement classification.
- **Baseline impact:** None. No requirement IDs, 38 chapter boundaries, BRD/SRS references, XX01–XX06 identifiers, capability IDs, service names or contract identifiers are changed.
- **Impacted artifacts:** This decision record, F-001 specification, taxonomy diagram and crosswalk, Level 3 assessment, owner decision register, gap/evidence tracker and asset status.
- **Dissent/challenge:** No dissent or challenge disposition was supplied with the approval; none is inferred.
- **Remaining follow-up:** Ratify business-domain definitions/boundaries/ownership and approve requirement assignments from authoritative sources. These are separate decisions and do not reverse the approved two-axis separation.

## 6. Consequences for Level 3

- The two-axis relationship decision is resolved with qualification; the former taxonomy-conflict blocker is removed.
- The six business-domain labels remain provisional, not canonical.
- Requirement-to-domain mapping is not complete; all 228 rows remain explicitly unassigned.
- L3-02 and other requirement-level design work must preserve the unresolved business-domain field until approved mappings exist.
- No design sign-off, implementation approval or Business UAT authorization is implied.

## 7. Source references

- `eper/packages/requirements/registry.ts` — controlled pattern and requirement bindings.
- `eper/packages/capability-router.ts` — dispatch by requirement pattern.
- `eper/packages/capabilities/services.ts` and `eper/packages/capabilities/postgres-services.ts` — six service compositions.
- `docs/02-functionalities/F-001/IMPLEMENTATION-TRACEABILITY.md` — read-only source mapping and limitations.
- `docs/02-functionalities/F-001/REQUIREMENTS-END-TO-END-TRACEABILITY-MATRIX.csv` — 228-row requirement traceability baseline.
- `TAXONOMY-REQUIREMENT-CROSSWALK.csv` — explicit pending domain assignment for each requirement.

**Evidence boundary:** source and documentation inspection only. No tests, migrations, database operations, runtime calls, deployments or cloud resources were performed.
