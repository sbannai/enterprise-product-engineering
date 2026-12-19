# FUN-001 — Overview dashboard

**Canonical title:** Overview dashboard  
**Historical baseline:** 22-Oct-2026 functionality workbook — PARTIAL / WIREFRAME; Prototype only; P1.  
**Current-main review:** 17-Dec-2026 audit classified the overview as prototype only: static clickable dashboard, no verified live KPI API, authentication or persistence.  
**Numeric completion:** Not re-estimated. Prototype evidence is not production completion.

## 1. Product outcome

Provide each authorized user with a trustworthy landing dashboard showing the state of the EPER workspace within the user's authenticated tenant and permitted application scope. It helps users identify attention items, review recent authorized activity and navigate to owning capabilities. It is an aggregation/navigation surface, not a second analytics system.

Metric definitions, authoritative values, permissions and detailed drill-downs remain owned by source capabilities and FUN-007 Application KPI dashboard.

## 2. Baseline and current evidence

The 22-Oct workbook records:
- Overview screen exists in interactive HTML wireframe; KPI values are illustrative.
- Expected criteria: real API-backed KPIs, tenant-scoped values, loading/error/empty states and tested navigation.
- Status PARTIAL — WIREFRAME; verified level Prototype only; P1.
- Blocker: no authenticated API/data integration verified.

Current main reviewed at 4697bf7a4718b1d36c211076b4185c5b590fa273:
- eper/apps/api/wireframes-ui.ts: screen-dashboard is explicitly labelled “Static wireframe POC — no API integration”; KPI values, chart and audit feed are illustrative. Adjacent reports screen contains sample metrics and placeholder requirement IDs.
- eper/product-baselines/EPER_Customer_Admin_Workspace_Wireframe_v34_Campaign_Scheduler_Agents_Ticketing_2026-10-27.html: customer overview has navigation cards for Help Center, Growth Hub, Notifications and Tickets, and explicitly says it is not connected to live tenant data, Firebase, ticketing APIs or production authentication.
- eper/docs/releases/2026-10-31/EPER_Wireframe_Specification_v2.html: overview placeholders describe trusted membership count, tenant-scoped persisted workflow runs and scope-aware support items.
- eper/docs/FUNCTIONALITY_MATURITY_GOVERNANCE.md and eper/docs/FUNCTIONALITY_CLOSURE_AND_RESPONSIVE_ACCEPTANCE.md require UI/API/database parity, trusted identity, tenant scope, persistence and evidence-based verification.

Other capability APIs do not prove integration into this overview.

## 3. Scope

- Authenticated landing view for role-appropriate customer, application, tenant-admin or platform-admin workspace.
- Show only metrics and activity the principal is authorized to see.
- Clearly display active tenant and selected application; any selector is limited to authenticated membership.
- Each metric shows value, unit, period, source/updated timestamp, freshness and authorized drill-down.
- Show attention/exception summaries and recent activity from existing capability sources.
- Navigate to owning applications, workflows, support, payments, assets, audit, reporting and governance.
- Responsive, accessible loading, empty, partial, stale, denied and error states.

## 4. Non-goals and boundaries

- Does not own KPI formulas, source tables or analytics pipelines; FUN-007 owns detailed KPI catalogue and application KPI reporting.
- Does not replace audit explorer, support queue, workflow history, payment reconciliation or UAT gate register.
- Does not infer authorization from hidden controls or caller-supplied tenant/application IDs.
- Does not expose platform-wide aggregates to tenant users absent explicit permission and approved aggregation contract.
- No fabricated values in live mode; demo data must be isolated and visibly labelled.
- No production deployment, Business UAT or chargeable cloud resources are authorized.

## 5. Personas and access

Customer User: assigned applications and own permitted workflow/support summaries.  
Application Admin: selected application metrics, pending actions and exceptions.  
Tenant Admin: authorized tenant-wide overview with permitted application drill-down.  
Platform Admin/Support: platform-level aggregates only under explicit platform permission.  
Auditor: read-only summary and evidence references within authorized scope.

Resolve principal, tenant, role, application membership and entitlements from trusted server-side identity. The server enforces every metric query and drill-down.

## 6. Dashboard content model

Candidate cards, subject to approved definitions/source readiness:
- Applications assigned / active.
- Workflow executions by state and period.
- Open support tickets / feedback in authorized scope.
- Pending approvals or work items.
- Payment/receipt operational status where role permits.
- Asset processing/scan status where authorized.
- Notification delivery health where authorized.
- Release/UAT gate status only for governance roles; never imply authorization from a readiness percentage.

Metric contract: key, label, typed value/unit, period, tenant/application scope, source capability, as-of timestamp, freshness classification, definition/version reference, permitted drill-down and safe explanatory text. Missing/stale values remain explicit, never coerced to zero.

## 7. API and data contract (proposed)

Use a read-only aggregation API behind the existing authenticated boundary. Conceptual response:
- scope: server-resolved tenant and optional application context.
- generatedAt: response generation timestamp.
- metrics: key, value, unit, period, source, source timestamp, freshness, definition version, drill-down capability.
- attention: severity, category, count, source reference and authorized destination.
- activity: event ID, timestamp, actor display, action, resource label, outcome and correlation reference, appropriately redacted.
- warnings: partial-source, stale-source or unavailable-source indicators.

Do not accept arbitrary tenant ID as authority. Validate application selection against authenticated actor membership and tenant ownership. Each source query is independently scoped and bounded. Use stable error envelopes, correlation IDs, bounded pagination and timeouts. Partial failure must not fabricate zero values or present stale data as current.

## 8. Freshness, caching and resilience

Define freshness objectives per metric with source owners; do not invent a global SLA. Return FRESH, STALE, UNAVAILABLE or PARTIAL with timestamps. Cache keys include full authorization scope and relevant entitlement/version context. Bound fan-out concurrency, response size, timeouts and pagination. Cached values may be shown only with a visible stale label. Refresh is read-only and must not trigger business actions or external dispatch.

## 9. UX states

Initial loading skeleton; first-use empty state; no applications assigned; permission denied; metric unavailable/timeout; stale data; partial dashboard; scope switch with previous data cleared; drill-down denied; session expired. Per-card retry is safe and read-only.

## 10. Validation and acceptance catalogue

Proposed tests — NOT RUN by this documentation package:
1. Unauthenticated requests fail closed.
2. Customer sees only assigned applications and tenant-owned metrics.
3. Cross-tenant and cross-application reads/drill-downs are denied.
4. Spoofed tenant/application/role headers and query parameters cannot widen scope.
5. Role/entitlement changes invalidate relevant cache and take effect.
6. Sample data never appears in live mode.
7. Metric contract validates key, unit, period, source, definition version and timestamp.
8. Zero differs from missing, null, stale and unavailable.
9. Partial source failure preserves healthy cards and marks unavailable source.
10. Stale cache is labelled and cannot cross authorization scope.
11. Application switch cannot briefly show previous application values.
12. Pagination/fan-out limits prevent unbounded reads.
13. Activity feed redacts secrets and restricts actor/resource details.
14. Drill-down rechecks authorization server-side.
15. Keyboard, screen reader, focus order, contrast and non-color status.
16. Responsive widths 320, 375, 390, 768, 1024 and 1440px.
17. UI/API integration uses current local PostgreSQL test bed and approved source services.
18. Exact-candidate CI and browser evidence link to commit SHA.

## 11. Dependencies and open decisions

Dependencies: trusted authentication/session; tenant/application assignment and entitlements; shared API error contract; source capability APIs and durable stores; audit/evidence; FUN-007 KPI definitions; responsive design system.

Open decisions: role-specific landing variants; approved metric catalogue/formulas; source owners/freshness targets; default tenant/application scope; partial-availability policy; activity retention/redaction; export requirement; platform aggregate permission; performance budget/cache policy.

## 12. Definition of done

Complete only when authenticated API-backed data, server-enforced tenant/application/role scope, provenance/freshness, empty/error/partial states, responsive/accessibility behavior, authorized drill-down and exact-head UI/API/integration evidence pass. A clickable prototype or unrelated green CI is insufficient.
