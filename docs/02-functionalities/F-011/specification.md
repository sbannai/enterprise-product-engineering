# F-011 — WhatsApp and Marketing Integrations

**Priority:** P1  
**Historical planning baseline:** 0% — no verified implementation or test evidence in the referenced tracker.  
**Release status:** Not release-certified.

## Purpose

Provide a centrally governed, provider-neutral communication capability for EPER applications. WhatsApp is a primary channel; email, SMS and future approved channels use the same policy-controlled integration boundary.

**Non-negotiable:** campaign creation is not authorization to send. Approval is not dispatch. Dispatch requires a separate server-side readiness decision and fresh policy checks.

## Business outcomes

Centralize channel integrations; support transactional and permission-based communications; enforce consent, opt-out and local rules; manage campaigns, audiences and templates; expose delivery outcomes; prevent unauthorized/duplicate messages; preserve audit evidence.

## Scope and exclusions

In scope: provider-neutral channel contracts; WhatsApp through approved business accounts; email/SMS contracts subject to provider approval; transactional notifications; campaign draft, audience, template, review, approval and scheduling; channel/purpose/recipient/jurisdiction consent; signed webhooks; deduplicated status events; analytics where provider-supported; AI-assisted drafting only.

Excluded: unsolicited bulk messaging, scraped/purchased lists, opt-out circumvention, sending without lawful basis, autonomous AI dispatch, unapproved production activation and treating delivery as proof of reading or acceptance.

## Roles

| Role | Responsibility |
|---|---|
| Platform Admin | Provider catalogue and global channel restrictions |
| Customer Admin | Tenant/application settings and approved audiences |
| Campaign Manager | Drafts, audience, templates and schedule |
| Content Reviewer | Content, purpose and compliance review |
| Approver | Explicit maker-checker approval |
| Customer User | Receives messages and manages preferences |
| Support Engineer | Authorized delivery/provider investigation |
| System / Worker | Rechecks consent and policy, dispatches and processes callbacks |

Where maker-checker applies, campaign creator cannot approve their own campaign.

## Campaign and dispatch lifecycle

1. Create versioned draft with tenant, application, purpose and channel.
2. Resolve audience only from authorized, tenant-scoped attributes.
3. Apply suppression, consent and preference filters.
4. Validate template, content, locale and provider constraints.
5. Submit for required review and approval.
6. Schedule a durable dispatch intent; approval does not itself send.
7. At dispatch time revalidate tenant, application, actor authority, approval, consent, opt-out, provider readiness, rate limits and idempotency.
8. Persist an outbox job and dispatch only through the approved adapter.
9. Treat timeout/unknown provider response as uncertain; reconcile before any replay.
10. Verify signed webhook callbacks, enforce replay protection and deduplicate.
11. Update delivery state and audit evidence; process opt-out immediately.

## Functional requirements

- Provider-neutral adapter contract and server-side secret references.
- Sandbox/production separation; provider writes disabled by default.
- Consent record includes recipient, channel, purpose, source, jurisdiction, timestamp, policy version and evidence.
- Opt-out/suppression is checked at audience creation and immediately before dispatch.
- Templates are versioned, locale-aware and approved where required.
- Durable outbox, bounded retries, idempotency and dead-letter/reconciliation path.
- Webhook signature validation, timestamp/replay checks, event schema validation and deduplication.
- Delivery states distinguish queued, submitted, sent, delivered, failed, read (if supported), unknown and suppressed.
- Provider callback does not override consent state.
- AI may draft or suggest; it cannot approve or dispatch.
- Rate limits and campaign caps are enforced per tenant, provider and recipient.
- Audit records cover draft, edit, audience, approval, dispatch decision, provider result, callback and opt-out.

## Illustrative API surface

- `POST /api/communications/campaigns`
- `PATCH /api/communications/campaigns/{id}`
- `POST /api/communications/campaigns/{id}/submit`
- `POST /api/communications/campaigns/{id}/approve`
- `POST /api/communications/campaigns/{id}/schedule`
- `POST /api/communications/campaigns/{id}/cancel`
- `POST /api/communications/webhooks/{provider}`
- `GET /api/communications/campaigns/{id}/deliveries`
- `POST /api/communications/preferences/opt-out`

Illustrative only; reconcile with canonical EPER router before implementation.

## Data concepts

CommunicationProvider, ChannelConfiguration, SecretReference, Campaign, CampaignVersion, AudienceSnapshot, MessageTemplate, ConsentRecord, Preference, SuppressionEntry, Approval, DispatchOutbox, DeliveryAttempt, ProviderEvent, WebhookReceipt, ReconciliationTask and CommunicationAuditEvent.

## Security, compliance and privacy

Tenant/application isolation; least privilege; encrypted secret references; no credentials in logs; consent provenance; purpose limitation; immediate suppression; signed callbacks; replay/idempotency protection; data minimization and retention; jurisdictional policy review; provider terms and rate limits; fail closed when consent or provider readiness cannot be established.

## Application scenarios

School ERP: fee reminders and approved parent notices; Construction ERP: project alerts; CRM/SaaS: opt-in onboarding and lifecycle communications; E-commerce: order status and consented promotions; HR ERP: policy notifications; webinars: registration and event reminders. Each scenario must identify purpose, consent basis, channel, template, approval and opt-out path.

## Validation catalogue

Proposed, not executed: consent absent/expired/revoked; opt-out race at dispatch; creator self-approval; tenant/audience leakage; template version change; provider disabled; missing secret reference; durable outbox restart; duplicate job; timeout/unknown outcome; bounded retry/dead letter; forged/expired/replayed webhook; duplicate callback; out-of-order status; rate limit; locale/template mismatch; AI draft cannot dispatch; privacy/retention; audit failure. Source catalogue identifies 14 closure work items; map detailed test IDs to the master register.

## Acceptance criteria

No external send without fresh authorization and consent; no creator self-approval where maker-checker applies; idempotent dispatch; unknown outcomes reconciled before replay; callbacks authenticated and deduplicated; opt-outs enforced immediately; tenant-isolated reporting; all lifecycle actions audited; mock/sandbox exact-head tests and independent security/compliance review passed.

## Open decisions

Initial channels; first WhatsApp provider/account model; maker-checker categories; launch jurisdictions; authoritative consent source; transactional versus marketing classification; rate limits; unknown-outcome contract; permitted segmentation attributes; retention; analytics visibility; provider account ownership/billing.

## Dependencies

F-008 provider configuration and secret references; F-009 audit/evidence; F-013 durable encrypted payload and worker runtime; F-017 notification center/Firebase configuration; F-018 campaign scheduler and governed AI/CRM agents; PostgreSQL/outbox/worker infrastructure.

## Governance

Historical 0% baseline retained. No provider credentials, external messages, live dispatch, migrations, merges, deployments or production activation authorized. No chargeable AWS resources or second deployment. Business UAT: **HOLD — NOT AUTHORIZED**.
