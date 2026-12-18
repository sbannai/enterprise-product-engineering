# F-011 — UX/UI Design Specification

**Design status:** Initial responsive design source added; compliance/security/design review pending.  
**Evidence boundary:** Conceptual campaign and communication controls. No provider activation, campaign dispatch or production messaging is authorized.

## Roles
Platform Admin governs provider/channel restrictions. Customer Admin manages entitled tenant/application settings. Campaign Manager drafts audiences, templates and schedules. Content Reviewer reviews purpose/content. Approver provides maker-checker approval. System/Worker revalidates policy and dispatches. Recipient manages preferences/opt-out. Support investigates scoped delivery issues.

## Primary journeys
**Campaign preparation:** choose application/purpose/channel → create versioned draft → select authorized audience → apply suppression and consent filters → validate approved template/locale/provider constraints → submit for review → independent approver decision → schedule durable dispatch intent.
**Dispatch:** at send time recheck authority, approval, recipient consent/opt-out, jurisdiction, provider readiness, rate limits and idempotency → persist outbox → dispatch only through approved adapter → reconcile uncertain response before replay → process signed, deduplicated callbacks.
Approval is not dispatch. AI may draft suggestions but cannot approve or send.

## Screen inventory
| Screen | Purpose |
|---|---|
| Channel/provider settings | Display approved channels and sandbox/readiness state |
| Campaign directory | Draft, review, scheduled and completed campaigns |
| Campaign composer | Purpose, channel, content and locale |
| Audience builder | Tenant-scoped filters, consent and suppression counts |
| Template library | Versioned, approved templates |
| Review/approval | Maker-checker content and audience review |
| Schedule/readiness | Dispatch intent and preflight checks |
| Delivery monitoring | Normalized delivery states, failures and callbacks |
| Preferences/opt-out | Recipient channel/purpose preferences |

## States
Draft, awaiting review, rejected, approved-not-sent, scheduled, suppressed, consent missing, provider unavailable, rate-limited, dispatch pending, uncertain outcome, delivered, failed, duplicate callback, invalid signature and opted out. Opt-out must take effect before any subsequent dispatch. Never infer read/acceptance from delivery.

## Responsive behavior
Desktop: campaign list with editor/review panes and delivery table. Tablet: stacked composer and audience summary. Mobile: step-based draft/review, concise recipient counts and accessible opt-out/preferences controls; no bulk-send action hidden behind ambiguous gestures.

## Accessibility / review
Accessible audience counts and error summaries, keyboard-operable maker-checker review, status text independent of color, clear locale/template labels, readable message preview, visible focus and contrast testing. Compliance review must validate consent evidence, purpose limitation, opt-out, jurisdictional restrictions and provider terms.

## Assets
SVGs are editable vector sources, not native design projects. PNG/PDF exports, visual review, security/compliance approval and sandbox evidence remain outstanding.
