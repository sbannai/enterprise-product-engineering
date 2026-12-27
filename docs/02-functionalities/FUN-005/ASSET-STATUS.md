# FUN-005 Asset and Evidence Status

**Historical baseline:** 20% — Partial / wireframe (27-Nov-2026 inventory; preserved).  
**Current assessment:** Partial identity foundation; full invitation lifecycle not evidenced.

| Deliverable / evidence | Status | Notes |
|---|---|---|
| Functional specification | Included | Lifecycle, security, API proposals and acceptance |
| UX/UI specification | Included | Role journeys, UI-01–UI-10, responsive and exception states |
| Editable Mermaid workflow | Included | Invitation and identity-binding boundaries |
| Architecture infographic SVG | Included | Existing identity foundation vs invitation gaps |
| Desktop wireframe SVG | Included | Directory/invitation concept |
| Tablet wireframe SVG | Included | Responsive concept |
| Mobile wireframe SVG | Included | User cards/acceptance concept |
| Detailed UI-01–UI-10 designs | Pending | Wireframes are representative concepts |
| Detailed exception-state assets | Pending | Delivery, mismatch, expiry, revoke, approval, bulk failure |
| Editable native design source | Pending | Not included |
| PDF exports | Pending | Not generated |
| High-resolution PNG exports | Pending | Not generated |
| High-fidelity prototype | Pending | Not evidenced |
| Product/security/accessibility review | Pending | No sign-off |
| OIDC browser authentication | Observed in source | Login start/callback and provider-neutral adapter |
| Durable subject binding | Observed in source | (issuer, subject) to tenant/actor |
| Durable browser sessions | Observed in source | Hashed identifier, expiry, revocation and identity events |
| Tenant/application assignment checks | Observed in source | Rechecked on protected requests |
| Logout/session revocation | Observed in source | CSRF-validated route and durable revocation |
| Invitation entity/token issuance | Not evidenced | No complete invitation entity/token lifecycle found |
| Invitation delivery/resend/revoke/expiry | Not evidenced | No complete delivery workflow found |
| Invitation acceptance and role mapping | Not evidenced | Identity/assignment primitives are not invitation acceptance |
| User directory/admin UI | Not evidenced | Customer workspace preview is not user management |
| OIDC/session test source | Observed | Files exist; not executed in this documentation task |
| Invitation-specific tests | Not evidenced | Acceptance scenarios are proposed |
| Exact-head tests/CI | Pending | No tests run for this update |
| Migration applied to target DB | Not verified | File presence is not applied-ledger evidence |
| Production IdP configuration | Pending | No live provider/deployment asserted |
| Business acceptance | Pending | Business UAT HOLD — NOT AUTHORIZED |

## Source references reviewed

- eper/docs/architecture/ADR-EPER-IDENTITY-001-CUSTOMER-OIDC-AND-SESSIONS.md
- eper/packages/identity/customer-oidc-browser-flow.ts
- eper/packages/identity/customer-oidc-callback.ts
- eper/packages/identity/customer-browser-session-authorization.ts
- eper/packages/identity/postgres-customer-identity-session-store.ts
- eper/packages/identity/postgres-tenant-application-assignment-store.ts
- eper/packages/identity/postgres-actor-application-assignment-store.ts
- eper/packages/identity/migrations/001_customer_oidc_sessions.sql
- eper/apps/api/server.ts
- eper/tests/customer-oidc-browser.e2e.mjs
- eper/tests/customer-identity-session-store.test.mjs

The ADR is design history; current code inspection supersedes its older implementation snapshot for identity foundations. Source presence is not proof of test execution, applied migrations, live provider configuration, deployment or acceptance. No invitation completion is inferred.

## Completion rule

Do not mark complete until invitation issuance, delivery, resend/token rotation, revoke/expiry, authenticated acceptance, approved role/application grant, user directory, append-only audit, tenant isolation, responsive accessible UI, invitation-specific exact-head tests, browser evidence and product/security review are all evidenced.
