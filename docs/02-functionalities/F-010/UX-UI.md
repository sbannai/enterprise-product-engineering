# F-010 — UX/UI Design Specification

**Design status:** Initial responsive design source added; product/content/accessibility review pending.  
**Evidence boundary:** Conceptual customer self-service experience. Historical implementation baseline remains 0%; this design does not change it.

## Roles and access
Platform Admin governs taxonomy and publishing policy. Content Manager drafts/reviews/publishes resources. Customer Admin accesses and shares entitled guidance within assigned tenant/application. Customer User searches and consumes eligible content. Support Engineer maintains approved troubleshooting guidance. Trainer/Instructor contributes governed learning content.

## Primary journeys
**Get help:** authenticate → resolve tenant/application/membership → open Help Center → search/filter localized content → recheck authorization on result and direct open → read guide → submit feedback or entitled support escalation.
**Discover learning:** open Growth Hub → browse eligible courses/events/webinars/features → verify authoritative LMS enrollment/membership → open resource → record privacy-minimized engagement.
Help Center remains task/problem resolution; Growth Hub remains adoption and learning discovery. Shared catalogue does not merge their navigation or success metrics.

## Screen inventory
| Screen | Purpose |
|---|---|
| Customer workspace home | Entry points to Help Center and Growth Hub |
| Help Center landing | Search, FAQs, categories and contextual guides |
| Search results | Authorized, localized and application-filtered content |
| Article / guide detail | Versioned help content, feedback and related guidance |
| Growth Hub landing | Courses, events, webinars, feature discovery |
| Learning resource detail | Eligibility/enrollment and authoritative LMS handoff |
| Feedback / escalation | Correction request or entitled support ticket entry |

## States
Loading, no results, restricted content, unavailable locale, withdrawn article, stale link, LMS unavailable, enrollment required, support not entitled, feedback submitted and escalation failed. Search snippets/titles must not leak restricted metadata. Direct URLs must enforce the same scope as search.

## Responsive behavior
Desktop: two distinct Help/Growth destinations, left category navigation and content pane. Tablet: collapsible category navigation and stacked content cards. Mobile: single-column search-first layout, compact category selector, readable article typography and clear return navigation.

## Accessibility / review
Semantic headings and landmarks, labelled search/filter controls, keyboard-operable cards/menus, skip navigation, readable line length, zoom/reflow, accessible media captions/transcripts, non-color status and contrast validation. Validate locale fallback and screen-reader announcement of result counts.

## Assets
SVGs are editable vector sources, not native Figma/equivalent projects. PNG/PDF exports, rendered review and owner sign-off remain outstanding.
