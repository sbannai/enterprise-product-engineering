# D-017 — UX/UI Design Source and Export Standard: Owner Decision Worksheet

**Functionality:** F-001 — Workflow Orchestration  
**Level 3 criteria:** L3-12 (UX/UI) and L3-13 (Design Assets)  
**Accountable roles:** UX Owner / Design Authority  
**Priority:** P1  
**Status:** PENDING — native source format, export profile and design-review ownership are not approved  
**Prepared:** 2026-12-20  
**Boundary:** Design governance and decision preparation only. This worksheet does not create, convert, approve or certify screen assets.

## 1. Decision purpose

Approve a repeatable, maintainable and reviewable design-source and export standard for all 46 EPER functionalities. The standard must preserve editable design sources, complete screen/state coverage, role-based journeys, responsive desktop/tablet/mobile variants, diagrams and workflows, and reproducible SVG/PDF/high-resolution PNG exports.

The decision must specify the authoritative source of truth, supported formats, naming/versioning, export quality, asset manifest, review/approval and change-control rules. A repository SVG or Mermaid file is useful source material but does not automatically establish a complete native screen design package or a reviewed export.

## 2. Source-reconciled baseline

The current F-001 asset inventory records 44 Mermaid sources and 9 SVG files (53 files across wireframes/diagrams/workflows). It records conceptual desktop/tablet/mobile SVG wireframes, with native Figma/equivalent source and PNG/PDF exports still pending. The inventory explicitly says file presence is not proof of review or acceptance.

The F-001 UX material contains role journeys, 14 indexed screens, responsive behavior and interaction/exception-state requirements. The traceability matrix records RT-UI-01–04 and WF-UI-01–10, all NOT REVIEWED. Exact requirement-to-screen binding remains pending. Some screens have only conceptual overview wireframes; several detailed screen-level assets are not evidenced.

The workflow UX package references desktop/tablet/mobile SVGs, an infographic SVG and a Mermaid lifecycle source. These sources are editable text/vector artifacts, but do not constitute a complete native design project, nor do they prove screen/state/breakpoint completeness or rendered visual quality.

The existing accessibility review says no rendered UI or running application was assessed. D-016's conformance target/tooling and D-018's review method remain pending. Asset creation must not be described as accessibility verification.

## 3. Decisions required

### D17.1 Authoritative editable design source

Select and approve the design-authoring tool and native source format (for example, a managed Figma project or an approved equivalent). Define the authoritative workspace/project and ownership; editable source file/component/page organization; access, permissions, collaboration and external sharing controls; source backup/export and recovery; licensing, portability and vendor-dependency expectations; whether native source must be mirrored or versioned in Git; and how source references bind to repository commits and exported artifacts.

If more than one authoring tool is allowed, define which artifact is authoritative for each asset class and how conflicts are resolved. Existing Mermaid/SVG sources remain valuable and must not be discarded merely because a native tool is selected.

**Owner disposition:** TBD.

### D17.2 Asset classes and mandatory package contents

Approve required contents for each functionality and screen: role/persona catalogue and journeys; requirement-to-journey-to-screen traceability; screen inventory and navigation; screen designs and reusable components; desktop/tablet/mobile variants; loading, empty, stale, partial, unavailable, denied, validation, conflict, success, unknown-outcome and recovery states where applicable; interaction specifications, field rules and safe-action behavior; Mermaid workflow/sequence/state sources where useful; diagrams and data visualizations; accessibility annotations; editable sources, exports and manifest; review comments, decisions, defects and approval evidence.

Define which assets are required per functionality, screen and cross-cutting component. State applicability must be explicit and traceable rather than assuming every screen needs every state.

**Owner disposition:** TBD.

### D17.3 Responsive and viewport standard

Approve supported device classes, viewport widths, orientation, browser/platform coverage and breakpoint rules. Existing conceptual examples reference desktop 1440 px, tablet 900 px and mobile 390 px; these are examples, not approved universal breakpoints.

Specify viewport/device matrix and breakpoint tokens; reflow/content-priority rules; navigation and interaction adaptations; touch, keyboard and pointer behavior; minimum supported viewport; responsive treatment of tables, timelines, diagrams, charts and complex forms; and evidence required for each variant.

**Owner disposition:** TBD.

### D17.4 Export formats and quality profile

Approve mandatory formats by asset class: SVG for scalable vector visuals; PDF for review/archive/print; PNG for raster previews and high-resolution distribution; native source for editing; Mermaid or other text source for version-controlled workflows/diagrams.

For each export define page/artboard size, orientation, resolution/DPI or pixel dimensions, scale factors, color profile, font embedding/outline policy, transparency/background, margins, clipping, naming and whether a source file is required alongside it. Define “high-resolution PNG” in explicit pixel or scale terms. Do not flatten or replace editable sources with exports. Record justified format omissions.

**Owner disposition:** TBD.

### D17.5 Design tokens and component governance

Approve token naming, source, semantic roles, themes, typography, spacing, grid, breakpoints, color, elevation, iconography, motion and status semantics. Define component ownership, reuse, variants, responsive behavior, states, accessibility contract, versioning, deprecation and contribution/review process.

Ensure color is never the sole status carrier. Token changes must identify impacted screens and exports. Do not infer an enterprise-wide design system from isolated conceptual wireframes.

**Owner disposition:** TBD.

### D17.6 Asset identity, naming and versioning

Approve stable asset IDs and naming conventions for functionality, screen, role/journey, state, breakpoint, format and revision. Define source/export revision relationship; semantic version or equivalent change identity; immutable release snapshots; superseded/retired handling; branch/commit association and merge conflict resolution; stable links; ownership and change history.

An export must be traceable to the exact source revision and must not silently overwrite a previously reviewed artifact.

**Owner disposition:** TBD.

### D17.7 Export manifest and integrity

Approve a machine-readable manifest (for example CSV/JSON) with functionality and requirement IDs; journey/role and screen ID; asset ID/class/state/breakpoint; authoritative source URI/path and revision/digest; export path/format/dimensions/resolution/digest; generation tool/version and export profile; timestamps and owner; review status/reviewer/evidence; accessibility status/findings; and supersedes/superseded-by relation.

Define validation for missing files, duplicate IDs, stale exports, digest mismatch, invalid dimensions, orphaned assets, broken links and incomplete screen/state/breakpoint coverage. Manifest validation is inventory/integrity evidence, not visual or accessibility approval.

**Owner disposition:** TBD.

### D17.8 Repository and release integration

Approve Git repository location, directory structure, binary-file policy, source/export commit strategy, pull-request review, artifact size constraints, generated-file handling and release packaging. Decide whether native sources are stored in Git, linked through managed workspace references, or both. Define how reviewers reproduce or verify each export from its source.

Do not introduce new tooling, paid services or external storage without explicit approval. No cloud or paid design resources are authorized by this worksheet.

**Owner disposition:** TBD.

### D17.9 Visual review and approval

Approve visual review responsibilities and protocol: completeness, consistency, typography, spacing, alignment, content, responsive behavior, state coverage, redaction, readability, rendering fidelity and cross-screen navigation. Define review evidence and defect workflow.

Design-owner approval must bind to exact source/export revisions and state/breakpoint coverage. A file being present, a successful export or a screenshot is not proof of design approval. D-018 accessibility review and D-020 independent sign-off remain separate gates.

**Owner disposition:** TBD.

### D17.10 Maintenance, localization and change impact

Approve localization/long-content behavior, date/number/currency formats, text expansion, right-to-left requirements if applicable, content ownership, font licensing, icon/image licensing, dependency updates, archival, retention and source recovery. Define change-impact analysis for shared tokens/components and affected functionality packages.

**Owner disposition:** TBD.

## 4. Owner decision matrix

| Decision | Required owner input | Status |
|---|---|---|
| Authoritative design tool/native source | Tool, format, workspace and source-of-truth rule | PENDING |
| Asset package per functionality/screen | Required asset classes and applicability rules | PENDING |
| Responsive viewport/breakpoint matrix | Device classes, widths, orientations | PENDING |
| Export profile | SVG/PDF/PNG requirements, dimensions, resolution | PENDING |
| Design tokens/component system | Token authority, component ownership/versioning | PENDING |
| Asset IDs and naming/versioning | Stable identity and revision convention | PENDING |
| Export manifest | Schema, required fields and validation rules | PENDING |
| Git/repository/release integration | Storage, PR review, packaging and reproducibility | PENDING |
| Visual review method | Reviewer roles, checklist and defect handling | PENDING |
| Localization/licensing/retention | Scope and controls | PENDING |
| Effective date and review trigger | Owner decision and governance cadence | PENDING |

## 5. Proposed manifest schema

The following is a proposed minimum schema for owner review, not an approved contract:

| Field | Purpose |
|---|---|
| functionality_id | F-001 through F-046 |
| requirement_ids | Exact requirement bindings; no inferred mapping |
| journey_id / role_ids | User journey and relevant roles |
| screen_id / asset_id | Stable screen and asset identity |
| asset_class | Screen, component, workflow, diagram, infographic, token or other |
| state / breakpoint | Exact state and responsive variant |
| source_location / source_revision | Authoritative editable source and revision |
| source_digest | Integrity of source revision |
| export_location / format | SVG, PDF, PNG or other approved output |
| dimensions / resolution | Actual export geometry and quality |
| export_tool_version / profile_version | Reproducibility |
| export_digest | Integrity of exported file |
| owner / timestamps | Accountability and change history |
| design_review_status | Not reviewed / in review / approved / rejected |
| accessibility_status | Separate pending/reviewed disposition |
| evidence_refs | Review, defect and approval references |
| supersedes | Prior asset revision relation |

## 6. Proposed acceptance scenarios — NOT EXECUTED

1. Every asset has a stable ID and owner and is linked to a functionality.
2. Every screen asset links to the relevant role journey and approved requirement IDs or an explicit pending binding.
3. Every applicable screen has desktop/tablet/mobile variants or a documented approved exception.
4. Every material interaction/exception state is represented or marked not applicable with rationale.
5. Native source remains editable after export and can be reopened by an authorized reviewer.
6. SVG exports render without missing fonts, clipping, broken links or unintended rasterization.
7. PDF exports preserve page size, orientation, readable content and expected vector quality.
8. PNG exports meet the approved pixel dimensions/resolution and are not blurry or clipped.
9. Each export digest matches the manifest and is traceable to an exact source revision.
10. A source change marks prior exports stale until regenerated and reviewed.
11. Manifest validation detects missing exports, duplicate IDs, orphan assets and digest mismatches.
12. Shared component/token changes identify all impacted functionality/screen assets.
13. Repository pull requests contain the expected source, export and manifest changes.
14. Reviewers can distinguish conceptual design from implemented UI and from tested runtime behavior.
15. Visual approval is bound to exact screen, state, breakpoint and asset revision.
16. Accessibility review status is independent from visual design approval.
17. Superseded assets remain traceable and cannot be mistaken for current approved assets.
18. Localization or long content does not silently break approved responsive layouts.
19. Font/icon/image licensing and external dependencies are recorded.
20. An asset package can be archived and restored with source/export integrity intact.

## 7. Dependencies and boundaries

- D-016: accessibility target/scope and resilience/accessibility approval boundaries.
- D-018: screen-level accessibility review method and checklist.
- D-019: requirement-specific UX acceptance oracles.
- D-020: independent review and Design Authority sign-off.
- D-004/D-006: role and authorization decisions that shape role-based journeys.
- L3-02: exact requirement semantics and traceability.
- L3-12: role journeys, screen/state completeness and responsive UX.
- L3-14: accessibility assessment and evidence.

D-017 governs source/export standards. It does not by itself create the complete 46-functionality design package, approve individual screens, certify accessibility, prove application implementation or authorize UAT.

## 8. Approval record

| Field | Required record |
|---|---|
| UX Owner | Name/role and explicit disposition — PENDING |
| Design Authority | Name/role and explicit disposition — PENDING |
| Authoritative tool/native format | PENDING |
| Approved asset package standard/version | PENDING |
| Approved viewport/breakpoint matrix | PENDING |
| Approved export profile/version | PENDING |
| Manifest schema/version | PENDING |
| Repository/release integration | PENDING |
| Visual review protocol | PENDING |
| Decision outcome | APPROVE / QUALIFIED / REJECT / DEFER — PENDING |
| Effective date and review trigger | PENDING |
| Exact reviewed commit/evidence | PENDING |

No approval is implied by creating this worksheet. No tool, paid subscription, workspace, breakpoint, export resolution or design standard has been selected on behalf of the owners.

## 9. Explicit non-actions

No Figma/equivalent project was created; no external design tool or paid service was provisioned; no existing SVG/Mermaid source was modified; no PDF/PNG export was generated; no manifest was implemented; no rendering or visual review was run; no screen was approved; no accessibility assessment was performed; no application code, deployment or cloud resource was changed. Business UAT remains HOLD / NOT AUTHORIZED.
