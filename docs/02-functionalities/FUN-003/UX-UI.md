# FUN-003 — UX/UI Design Specification
## Flow studio and workflow editing

**Design maturity:** Existing responsive authoring UI is a prototype/initial integrated vertical slice. This specification defines the target review package and records known gaps.  
**Primary route:** `/customer/workflow-studio`.

## 1. Personas and journeys

### Customer Admin — author and publish
1. Open Workflow Studio within authenticated tenant context.
2. Select an application from the authorized application list.
3. Load existing drafts and application role definitions.
4. Create or select a workflow.
5. Edit metadata, activities, form fields, transitions and routing rules.
6. Inspect the visual flow map and generated task preview.
7. Validate the definition and resolve errors.
8. Save a new draft revision; handle stale-version conflict by refresh/compare.
9. Review a publication summary and invoke the permitted publish action.
10. Inspect immutable published version, manifest and audit history.

### Workflow actor — consume a generated task
1. Enter through an authenticated application workflow surface.
2. See only tasks authorized by role membership and permission.
3. Open a generated form and supply validated values.
4. Submit an action through the business execution API (not the design preview).
5. Receive a confirmed outcome and next authorized task.

### Approver
1. See approval activities assigned to a role of which the principal is an active member.
2. Review the required context and permitted actions.
3. Approve/reject only with `workflow:approve`.
4. See audit/correlation information and clear failure handling.

### Auditor / Support
Read-only inspection of draft/published version metadata and audit references within explicitly authorized scope.

## 2. Screen inventory

| ID | Screen | Main elements | Required states |
|---|---|---|---|
| UI-01 | Studio connection / application selector | API origin, application selector, session identity, connect/refresh | Connecting, unauthorized, no assigned applications, expired session |
| UI-02 | Workflow library | Draft list, workflow ID/name, draft version, updated by/time, new workflow | Loading, empty, no results, error |
| UI-03 | Workflow metadata editor | Stable ID, name, description, lifecycle status | Invalid ID, duplicate ID, read-only published definition |
| UI-04 | Activity designer | Activity cards, type, title, assigned role, permission, ordering | No activities, invalid role, delete confirmation, unsaved changes |
| UI-05 | Transition map | Nodes, outgoing edges, routing rule labels, graph validation | Dangling edge, unreachable node, ambiguous route, no route |
| UI-06 | Form-field designer | Field type, label, required, select options, field order | Invalid option list, unsupported type, required-field validation |
| UI-07 | Rule builder | Rule priority, typed conditions, groups, allowed target edge | Invalid path/operator, ambiguous priority, no match |
| UI-08 | Generated task preview | Role-aware preview, form rendering, permission-disabled actions | No authorized tasks, invalid preview, preview-only notice |
| UI-09 | Draft save / version conflict | Expected version, change reason, save status, compare/reload | Saved, stale version, network error, database unavailable |
| UI-10 | Publish review | Validation summary, target application, draft version, publish action | Blocked, assignment revoked, role denied, publish conflict |
| UI-11 | Published versions / audit | Immutable version, digest, manifest, publisher, timestamp, correlation | Empty, redacted, access denied, load failure |

## 3. Existing UI and target gaps

Observed source UI includes application selection, workflow list, metadata editor, activity editor, visual activity/transition map, a simple rule builder, generated task preview, role configuration tab, draft save and publish hand-off.

The following must remain explicit gaps until separately designed and validated:
- Multi-condition visual rule-group authoring.
- Rich drag-and-drop graph editing and layout persistence.
- Full actor-to-role assignment administration in the studio.
- Customer OIDC-session-backed browser experience.
- Complete publication approval/maker-checker journey.
- Full end-user business execution journey from preview to transaction result.

## 4. Interaction and exception-state requirements

- Display tenant/application context from the authenticated session; do not allow a browser field to change authorization scope.
- Mark draft versus immutable published version clearly.
- Keep stable workflow/activity IDs distinct from editable display names.
- Validate graph references as the user edits and again on server save/publish.
- Preserve form state when a stale-version conflict occurs; show the winning version and offer compare/reload.
- Clearly distinguish “Save draft”, “Validate”, “Preview” and “Publish”.
- Label generated preview as non-transactional; preview buttons must not imply a business transaction occurred.
- Display routing rule priority and target edge; never hide ambiguity or silently pick a route.
- Use confirmation for deleting activities and publishing.
- Show the exact scope and impact when application assignment or role authorization is revoked.
- Do not show success until durable persistence/publication is confirmed.
- Use shared accessible toast center and design-system components.

## 5. Responsive behavior

### Desktop (1440px)
- Three-zone authoring workspace: workflow library, central activity editor/graph, contextual properties panel.
- Graph and properties can share width; persistent validation summary and save/publish actions.
- Activity and rule editing in contextual panels; preview opens as a distinct tab/pane.

### Tablet (768–1024px)
- Two-zone layout; workflow library collapses to drawer.
- Graph becomes horizontally scrollable inside a bounded canvas; no page-level horizontal overflow.
- Properties panel opens as a drawer with accessible close and focus return.

### Mobile (320–430px)
- Single-column sequence: application context, workflow library, editor, map, validation and actions.
- Activity nodes become ordered cards with transition labels; avoid tiny graph controls.
- Properties editor uses full-width fields and a single-column form.
- Rule conditions are stacked; complex group editing should show an explicit unsupported/desktop-required state until implemented.
- Save and validation status remains visible; publish requires a deliberate confirmation step.

## 6. Accessibility and usability

- Semantic headings, landmarks, labels and live status messages.
- Keyboard-operable activity list, graph alternative/list, tabs, dialogs and menus.
- Provide a linear textual graph representation for screen-reader and keyboard users; do not rely on SVG spatial layout alone.
- Visible focus, logical tab order, error summary and field-level errors.
- Status conveyed by text/icon as well as color.
- Minimum touch target 44×44 CSS px; respect browser zoom and reduced motion.
- Validate 320, 375, 390, 768, 1024 and 1440 CSS px.
- Preview and publish controls have distinct accessible names and explanatory text.

## 7. Design review checklist

- [ ] Customer Admin authoring journey reviewed with product owner.
- [ ] Actor and approver journeys separated from designer preview.
- [ ] UI-01–UI-11 screen designs and all empty/loading/denied/conflict/error states completed.
- [ ] Graph editor has a keyboard and linear-list equivalent.
- [ ] Multi-condition rule editor scope explicitly decided.
- [ ] Draft version conflict and publish-race states reviewed.
- [ ] Tenant/application boundary and role checks represented in UI and API traceability.
- [ ] Desktop/tablet/mobile variants reviewed.
- [ ] Accessibility review and browser matrix completed.
- [ ] API → persistence → audit → publication version traceability approved.
- [ ] Editable design sources and SVG/PDF/high-resolution PNG exports committed.
- [ ] Browser evidence captured on the exact candidate commit.

**Evidence boundary:** The source UI has responsive CSS breakpoints and browser-test source, but this documentation update does not claim full screen-by-screen design coverage, a high-fidelity prototype, or successful browser execution.
