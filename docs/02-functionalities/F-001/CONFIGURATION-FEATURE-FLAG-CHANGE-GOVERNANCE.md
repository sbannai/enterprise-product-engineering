# F-001 — Configuration Management, Feature Flags and Controlled Change Governance

**Assessment date:** 18-Dec-2026  
**Assessment type:** Read-only source review  
**Status:** Several guarded configuration mechanisms exist; enterprise-wide configuration governance remains OPEN  
**Authority:** Documentation only. This document does not authorize enabling flags, changing secrets, applying migrations, deploying, rolling back or modifying infrastructure.

## 1. Executive assessment

EPER contains meaningful configuration safeguards:
- Durable admin configuration can be opt-in and fail closed, with tenant-scoped resources, optimistic version checks and transactional audit-chain events.
- Workflow configuration validates bounded definitions, references, roles, fields and rule graphs.
- Provider storage runtime is default-off, validates explicit environment/configuration, rejects invalid flags and forbids synthetic adapters in production.
- Workflow outbox worker startup requires explicit enablement, a dedicated database login, expected role and dispatcher module; settings are bounded and validated.
- Provider and worker configurations include version/context checks and least-privilege boundaries.
- Deployment/UAT documentation separates artifact integrity from platform selection, secret readiness, protected environment approvals and deployment authorization.

These controls are component-specific. The reviewed sources do not establish one canonical configuration catalogue, complete owner/approver registry, cross-environment promotion pipeline, universal configuration schema/version policy, automated drift detector, secret-manager integration contract, global feature-flag lifecycle or tested rollback process.

**Conclusion:** configuration foundations are present, but a complete governed configuration operating model is not yet evidenced. Do not infer a safe production state from a flag, environment variable, passing unit test or local configuration.

## 2. Configuration classes and trust boundaries

Treat configuration as separate classes with different change controls:

1. **Non-secret runtime configuration:** bounded timeouts, concurrency, batch sizes, allowlists and environment identifiers. Validate type, range and cross-field constraints at startup.
2. **Feature/activation flags:** default-off gates controlling routes, workers, provider dispatch and integrations. Require owner, purpose, environment scope, prerequisites, expiry/review date and explicit activation evidence.
3. **Tenant/application business configuration:** workflow, role/access, price-book, payment-vendor and AI-integration resources. Tenant-scoped persistence and audit are required; configuration is not a substitute for authorization.
4. **Credentials and secrets:** bearer tokens, database URLs/passwords, provider credentials, webhook secrets, signing keys and encryption keys. Store only in approved secret channels; never in source, documentation, logs, metrics, screenshots or ordinary config exports.
5. **Deployment/release configuration:** platform, target, artifact digest, environment binding, migration compatibility, health checks and rollback reference. Requires separate deployment/change authorization.
6. **Security policy configuration:** role permissions, host allowlists, identity mappings, RLS and database grants. Changes require security review and independent verification.

## 3. Durable administrative configuration

Source reviewed:
- `eper/docs/admin-config-persistence.md`
- `eper/packages/workflows/postgres-admin-configuration-store.ts`
- `eper/tests/admin-config-durable-api.test.mjs`

The durable admin store supports resources `workflows`, `roles-access`, `price-book`, `payment-vendor` and `ai-integrations`. It partitions rows by tenant and resource type and records a version.

A replace operation requires `expectedVersion`. A stale version returns a conflict rather than silently overwriting a concurrent change. A related resource can also be version-checked to prevent cross-resource validation races. Writes are serialized per tenant, and the config row plus hash-chained audit event are committed in one PostgreSQL transaction. Audit failure rolls back the configuration mutation. Audit metadata records actor, resource type, prior/new version and before/after digest.

The API is opt-in. Durable mode uses server-side bearer-token-to-tenant/actor mappings and does not accept tenant/actor identity from request bodies or forwarded headers. Credentials must be unique per administrator/tenant and injected through an approved secret manager. The legacy shared token is not accepted as durable identity.

Important limitations:
- In-memory mode is not durable production storage.
- A static admin UI shell being served is not an authenticated configuration API session.
- The reviewed store exposes versioned replacement; a universal revert/rollback operation is not established. Reversion should be a new, reviewed, audited forward change unless a separately approved mechanism is implemented.
- No hosted migration or live database configuration is implied by source or CI.

## 4. Feature flags and activation controls

The provider storage runtime demonstrates a safer flag pattern:
- `EPER_PROVIDER_STORAGE_RUNTIME_ENABLED` defaults to false.
- Only literal `true` or `false` values are accepted.
- Invalid environment declarations fail closed.
- Production declaration takes precedence over a mis-set `NODE_ENV`.
- The configuration JSON is validated for scanner identity, host allowlist, adapter identity/version, capabilities and duplicate declarations.
- Synthetic adapters are forbidden when effective environment is production.

The workflow outbox worker similarly requires `EPER_WORKFLOW_OUTBOX_WORKER_ENABLED=true`, PostgreSQL audit persistence, a dedicated DB login/expected role and an explicitly packaged dispatcher module. It has no default/no-op dispatcher. Numeric settings are bounded.

These are good local patterns, not a complete central feature-flag service. The repository review did not establish a universal registry of all flags, their owners, purpose, expiry, risk classification, environment states, dependencies, activation approvals and removal dates.

### Required flag lifecycle

1. Register flag and owner before implementation.
2. Define default state (normally OFF), scope, dependencies and failure mode.
3. Validate type, allowed values and production restrictions.
4. Review security, tenant isolation, audit and data compatibility.
5. Enable in development/test using synthetic data and evidence.
6. Promote to UAT only with environment-owner approval and protected controls.
7. Production activation requires release/change approval, operational readiness and a rollback plan.
8. Monitor activation and record decision/evidence.
9. Review at expiry; remove obsolete flags after migration and compatibility window.
10. Never use a feature flag to bypass authorization, audit, RLS, approval or data-integrity controls.

## 5. Environment separation and promotion

Recognized runtime environment values vary by component. The provider storage runtime accepts development, test, UAT and production; other services have their own accepted values. A canonical cross-service environment taxonomy and mapping has not been established.

Required environment boundaries:
- **Development:** local data, developer credentials, no production secrets.
- **Test/CI:** ephemeral resources, synthetic identities/providers, deterministic fixtures; no production access.
- **UAT:** separately authorized target, approved test data and identities, protected environment approvals, no unapproved production side effects.
- **Production:** only approved real integrations and credentials; synthetic adapters and test identities prohibited.

Promotion must move an immutable artifact and reviewed non-secret configuration through controlled environment bindings. Do not copy secret values between environments. Bind environment-specific secrets independently. Record source commit, artifact digest, config version/digest, migration baseline, approvals and target identity.

The protected UAT setup runbook is guidance, not proof the environment/reviewers/allowlist/target are configured. The deployment platform decision record remains **DECISION REQUIRED — NO PLATFORM SELECTED**. RC4 deployment gates still show configuration/secrets not verified and deployment/rollback rehearsal not executed.

## 6. Secrets and credential governance

The durable admin guide requires individual long random credentials and an approved deployment secret manager. The workflow outbox worker requires a separate restricted database login and secret injection through an approved channel. A local/test-only synthetic provider secret resolver accepts only `synthetic://` references and returns a marker, not secret material.

Required secret controls:
- Secret owner, purpose, scope, environment, consumers and rotation policy.
- Central approved storage and runtime injection; no plaintext source control or config exports.
- Least-privilege access, tenant/environment separation and workload identity where supported.
- Rotation with overlap/dual-key window where required; revoke old credential after verified cutover.
- No secret values in errors, logs, traces, metrics, CI output, tickets or screenshots.
- Detect accidental commits and rotate/revoke immediately; scanning alone does not remediate exposure.
- Audit access, rotation, revocation and emergency use.
- Separate secret values from non-secret configuration and avoid storing credentials in versioned JSON blobs.

The reviewed sources do not establish a production secret manager/provider, automated rotation, centralized secret inventory or proof of credential hygiene in a live deployment.

## 7. Validation, versioning and configuration integrity

Apply these rules to every configuration resource:
- Schema version and explicit compatibility policy.
- Strict parser; reject unknown/unsupported fields where security-sensitive.
- Bounded collection sizes, numeric limits and safe enumerations.
- Cross-field validation and dependency validation.
- Stable canonical serialization/digest for review and drift comparison.
- Monotonic version and optimistic concurrency for durable updates.
- Actor, tenant, application, environment, reason/change reference and correlation ID.
- Transactional audit event for sensitive or business-impacting changes.
- Read-after-write verification and immutable evidence of approved version.
- No silent fallback to memory/default values when durable configuration is required.

Existing admin configuration provides per-resource versions and audit. Provider dispatch policy includes selected connection and tenant-default versions and validates scope. The reviewed repository does not prove a universal schema registry, canonical digest convention or full cross-service configuration version model.

## 8. Drift detection and reconciliation

A governed drift check should compare:
- Approved configuration catalogue/version/digest.
- Actual durable database configuration versions.
- Effective process environment and non-secret runtime settings.
- Feature-flag states and activation approvals.
- Secret reference metadata/version (never secret values).
- Deployed artifact SHA and environment identity.
- Database migration baseline and required grants/policies.

Classify drift as:
- **Expected:** approved environment-specific value or time-bounded exception.
- **Unauthorized:** unapproved flag, config mutation, privilege, host or integration change.
- **Stale:** expired flag, credential or configuration no longer used.
- **Inconsistent:** nodes/processes run different versions or environment bindings.
- **Unverifiable:** source of truth, actual state or evidence unavailable.

Do not auto-correct security-sensitive or business configuration drift without an approved reconciliation policy. First alert, preserve actual state and identify owner. Automated remediation must be scoped, idempotent, audited and independently verifiable.

No universal scheduled configuration-drift detector or reconciler was evidenced in the reviewed sources.

## 9. Change approval and rollback

Every material configuration change should carry:
- Change/request ID, purpose and risk classification.
- Requester, accountable owner, approver and implementer (separation where feasible).
- Affected environment, tenant/application/resource and dependency list.
- Current version/digest and proposed version/digest.
- Validation results, security review and impact assessment.
- Deployment/activation window, monitoring and stop conditions.
- Rollback/recovery method and last-known-good reference.
- Post-change verification and audit evidence.

Rollback rules:
- For versioned business configuration, prefer a new audited forward change restoring a previously approved value; do not erase history.
- For feature flags, return to the last approved safe state only under the change plan; never bypass authorization/audit.
- For secrets, rotate/revoke using the credential provider's documented procedure; do not restore an exposed secret.
- For schema/data changes, application rollback may be insufficient. Require expand/contract compatibility, backup/restore plan and data reconciliation.
- For deployment, use platform-specific last-known-good artifact and tested rollback procedure. Platform is currently unselected, so executable deployment rollback is not defined.

No universal configuration rollback command or rollback rehearsal is evidenced. A rollback plan is not a rollback test.

## 10. Minimum configuration dashboard

The F-001 configuration workspace should show:
- Configuration catalogue by resource, owner, environment, tenant/application scope and sensitivity.
- Current approved version/digest and actual effective version/digest.
- Flag state, default, prerequisites, expiry/review date and activation approval.
- Secret reference/rotation metadata without revealing secret values.
- Validation status and schema version.
- Change history, requester/approver/implementer, reason and audit reference.
- Drift status, severity, first-seen time and remediation owner.
- Promotion status, artifact SHA, migration baseline and environment target.
- Rollback reference, preconditions and verification state.

Access must be role-based and server-enforced. Tenant/application filters must be enforced by the service, not just the UI. Sensitive values must never be returned to the browser after write or displayed in logs.

## 11. Acceptance gates

1. Approve a canonical configuration taxonomy and source-of-truth catalogue.
2. Inventory all feature flags, owners, defaults, dependencies, risk, environment scope and expiry.
3. Define the environment taxonomy and promotion contract.
4. Define secret ownership, storage, injection, rotation and revocation evidence.
5. Standardize schema validation, versioning, canonical digest and concurrency rules.
6. Verify transactional audit coverage for sensitive configuration changes.
7. Build scheduled drift detection with safe alerting and no unauthorized auto-correction.
8. Define change approval and rollback policy per configuration class.
9. Test default-off, invalid values, production override, stale-version conflict, audit-write failure, secret redaction, cross-tenant isolation and rollback scenarios.
10. Review responsive UI/UX package, role journeys and editable/exported assets.
11. Obtain security, operations, product and design authority review before operational acceptance.

## 12. Explicit non-actions

This increment is documentation-only. No flags were enabled or disabled; no secrets were read, generated, rotated or changed; no environment variables, database configuration, migrations, feature configuration, deployment target, infrastructure or CI settings were modified. No tests or deployment/rollback exercises were executed. Platform selection, production activation and Business UAT remain unauthorized.
