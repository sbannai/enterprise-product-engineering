# ADR: Scanner child workload identity with SPIFFE/SPIRE

- **Status:** Accepted for the scanner-child design; implementation remains gated
- **Date:** 2026-11-11
- **Scope:** Issue #459 / PR #481 only
- **Decision owner:** EPER product owner

## Context

The scanner child must prove its own process identity independently of its parent. Job IPC, inherited general-purpose environment variables, parent database pools, and parent credentials are not identity sources. The child also needs narrowly scoped PostgreSQL access and provider credentials without exposing opaque references or secret material through IPC or logs.

The repository currently has a Node.js 20 runtime, PostgreSQL 16 integration coverage, and a minimal API Docker image. The Docker image does not package or launch the customer-asset scan worker. The local Compose file provisions PostgreSQL only. There is no SPIFFE Workload API client, SPIRE agent, Vault client, or workload-identity deployment configuration in the repository.

## Decision

Use **SPIFFE/SPIRE as the workload identity mechanism** for scanner child processes.

1. A SPIRE Agent exposes the SPIFFE Workload API to the scanner child over a local Unix Domain Socket. The agent must attest the actual child process using platform-level evidence; possession of the socket path alone is not accepted as proof.
2. The child requests a short-lived JWT-SVID for a fixed EPER scanner-child audience. The returned SPIFFE ID must match an explicitly configured scanner workload identity. The child must fail closed if the Workload API is unavailable, the identity is unexpected, or the token is expired or invalid.
3. The SPIFFE ID authenticates the scanner workload, not a tenant, application, asset, or provider connection. Those per-job scopes continue to come from the child’s restricted PostgreSQL identity and the existing scan-input resolver. Do not put per-job authorization claims in the parent IPC envelope.
4. The child uses a dedicated PostgreSQL LOGIN role provisioned and mapped by an operator. The existing eper_resolve_customer_asset_scan_child_input function remains the only route to scan input; the child role receives EXECUTE only, not direct table access.
5. Provider credentials are resolved inside the child through EPER's existing provider runtime/credential chain, after the child identity and database-derived job scope are verified. The SPIFFE identity may authenticate to an approved secret broker, but no specific secret-manager implementation is selected by this ADR.
6. No JWT-SVID, private key, database URL/password, secret reference, upload reference, or customer bytes may be sent through parent-child IPC or logs.
7. The parent remains responsible for claim, lease renewal, finalization, audit and retry policy. A child is one job attempt; timeout handling must terminate it and await process exit before retry.

## Why this choice

SPIFFE standardizes workload identity across hosting environments and avoids binding EPER to a single cloud IAM implementation. The Workload API is designed for local workload identity delivery, supports JWT-SVID and X.509-SVID profiles, and uses gRPC over a Unix Domain Socket by preference. SPIRE can make the identity decision using out-of-band process attestation rather than trusting a token or claims supplied by the parent.

## Node.js client assessment (2026-11-11)

The SPIFFE ecosystem SDK catalogue lists `jeengbe/spiffe` as its TypeScript client. Its published package is `@jeengbe/spiffe`. The exact npm registry artifact for `@jeengbe/spiffe@2.1.1` was independently retrieved and verified on 2026-11-16. Its downloaded tarball SHA-512 matches the registry integrity metadata and the SLSA v1 provenance subject digest; the attested source is `jeengbe/ts-packages`, workflow `.github/workflows/ci.yml`, ref `refs/heads/master`, revision `f97e382f909827aed0ae5f0b8550f70438dc7f86`. The isolated `npm audit signatures` run verified registry signatures and attestations for the dependency closure. A Node 24.22.2 package preflight passed clean installation, dependency-tree validation, signature/provenance checks, and npm audit with zero reported vulnerabilities; evidence is retained by PR #504. This selects 2.1.1 as the pinned candidate for isolated scanner-child integration work only; it does not approve production activation. The package documentation describes a ConnectRPC Workload API client over gRPC, including the required `workload.spiffe.io: true` metadata and Unix-domain-socket transport. It exposes `getJwtSvid(audience, { spiffeId })` for the calling workload and `validateJwt(audience, token)` for validating an incoming token.

### Published source and dependency review (2026-11-16)

The attested publish revision's package manifest was inspected directly. It declares five direct runtime dependencies: `@bufbuild/protobuf`, `@connectrpc/connect`, `@connectrpc/connect-node`, `@isaacs/ttlcache`, and `p-retry`. The manifest is ESM-only (`type: module`) and declares no `engines.node` constraint. It declares optional peer dependencies `kafkajs` and `mappersmith`; these are not direct runtime dependencies for the base client. EPER's Node 20 runtime therefore still requires explicit integration-test evidence rather than relying on a declared engine range.

The reviewed implementation exposes `getJwtSvid(audience, filter, signal)`, returning `spiffeId`, opaque `token`, `hint`, and `expiresAtMs`; it accepts an explicit `connection` socket and `retry: { enabled: false }`, and `close()` tears down its owned session manager and caches. The library caches fetched JWT-SVIDs for at most half their remaining lifetime (capped by its 60-second cache TTL). Its default retry policy includes Workload API `Unavailable`, socket `ENOENT`, and `PermissionDenied` for FetchJWTSVID; EPER must disable this retry layer so the parent supervisor remains the single retry/deadline authority. This exact retry behavior is documented in the upstream 2.1.1 change.

This is a source/API review, not a security certification. EPER must still test cache behavior against revocation/rotation expectations, Node 20 compatibility, gRPC cancellation and cleanup, multiple/ambiguous SVID responses, socket permission/attestation behavior, and real local SPIRE integration before dependency approval.

The 2.1.1 artifact and dependency closure have passed isolated provenance/integrity review and Node 24 preflight. The exact version is approved only as a dev/integration dependency for the isolated scanner child, pending the real deployment composition and local SPIRE protocol tests. Before any production dependency activation, re-evaluate the pinned dependency tree and deployment runtime compatibility. The package documentation confirms an opt-out retry setting (`retry: { enabled: false }`), optional `AbortSignal` support on `getJwtSvid`, and client cleanup through `close()`/async disposal. The scanner child must use those controls: the parent supervisor owns retry policy, and nested SDK retries would make the hard deadline and attempt accounting harder to reason about. The explicit Workload API socket must be configured from the child deployment contract rather than inherited ambient environment.

This is a community TypeScript SDK, not one of SPIRE's officially maintained Go or Java SDKs. It is MIT-licensed, but has a single named maintainer and a comparatively small adoption footprint. Treat it as a candidate, not as a trusted security boundary by itself. Pin an exact version, review its dependency tree and source, and run protocol-level tests against a local SPIRE Agent before production composition. Keep the EPER adapter interface so the SDK can be replaced without changing scanner authorization logic.

Important API distinction: `getJwtSvid` obtains the current process's own SVID; SPIRE's Workload API attests the caller out-of-band. `validateJwt` is for validating an incoming JWT-SVID and is not required merely to prove the caller's own identity after a successful local fetch. EPER must still compare the returned SPIFFE ID exactly and must not derive tenant/application scope from the token.

## Isolated Node.js runtime decision (2026-11-16)

**Decision for the scanner-child integration path:** retain Node.js 20 for the EPER parent worker and platform. Run only the scanner child under Node.js 24.22.2. The parent must not inherit or select the child executable via an arbitrary job value or request field.

The preferred packaging shape is a dedicated scanner-worker runtime image based on the existing Node 20 Bookworm-slim parent runtime, with the Node 24.22.2 executable copied from the official Node image pinned by immutable multi-platform index digest:

- Source image: `node:24.22.2-bookworm-slim`
- Index digest observed on Docker Hub on 2026-11-16: `sha256:01d566e8d94d8c619591d78652babfccd3c6992a3dffa9ed5ab39e11cf6c70e9`
- Expected child executable path in the dedicated worker image: `/opt/eper/node24/bin/node`
- Expected runtime: `v24.22.2`

This is a packaging candidate, not a production image approval. The scanner worker now performs a bounded startup preflight against the fixed deployment-owned path `/opt/eper/node24/bin/node` and requires exact version `v24.22.2` before creating its PostgreSQL pool. Missing, failed, timed-out, or version-mismatched probes fail closed. The executable is not caller-overridable. On 2026-12-16, the repository TypeScript build completed and the focused scanner-child runtime-preflight, bootstrap-guard, launcher, and supervisor tests passed (37/37). These repository-level results establish the preflight implementation and its covered behavior only. Before image approval or production activation, CI must still build the dual-runtime image and prove: (a) parent `node --version` remains 20.x; (b) the pinned child executable reports exactly v24.22.2; (c) all shared libraries resolve in the Node 20 Bookworm runtime; (d) the exact pinned SPIFFE SDK imports and performs the adapter contract tests under the child runtime; and (e) the real local SPIRE fixture can be exercised by a Node 24 process using the Workload API socket.

Keep this runtime packaging out of the general API image. `Dockerfile.scanner-worker` is now present in the repository as the dedicated scanner-worker packaging candidate. Its presence, and the source-level preflight tests, do not establish that an image has been built, promoted, or deployed. Do not add an AWS resource or enable the worker in UAT as part of this decision.

## Implementation sequence and gates

1. Add the child-local SDK adapter using `getJwtSvid(fixedAudience, { spiffeId })`. The local Workload API performs caller attestation and audience-scoped SVID delivery. Compare the returned SPIFFE ID exactly and enforce a bounded remaining lifetime. Do not call `ValidateJWTSVID` merely to revalidate the same workload's locally fetched SVID; reserve it for incoming SVIDs from other workloads. Do not implement a home-grown JWT parser.
2. Add child bootstrap that reads only the explicitly configured Workload API socket endpoint and obtains identity from SPIRE. No fallback to environment credentials or parent-supplied claims.
3. Select and implement an approved secret broker integration. It must authorize the exact scanner SPIFFE ID and resolve only the selected tenant/application provider connection; it must not expose secret references to IPC.
4. Define operator deployment evidence for SPIRE Agent, process selectors/attestation, socket permissions/mount, dedicated DB LOGIN role, database TLS/authentication, and secret-broker policy. The current API-only Dockerfile and PostgreSQL-only local Compose are not sufficient deployment evidence.
5. Test valid identity, wrong trust domain, wrong SPIFFE ID, wrong audience, expired/revoked token, unavailable agent, socket substitution, cross-tenant scope, provider binding revocation, secret-broker denial, and child restart/rotation.
6. Only after the above passes may the child identity verifier and provider credential resolver be composed in the worker. Production startup remains fail-closed until then.

## Explicit non-goals

- No SPIRE Agent installation, cloud resource, paid service, or hosted infrastructure is provisioned by this change.
- No real provider SDK/network call or customer file is enabled.
- No scanner worker activation, production readiness, Business UAT authorization, or PR merge is implied.
- This ADR does not choose Vault or another concrete secret manager; that remains a separate security decision.

## Consequences

- The SDK adapter and verifier remain unactivated in the worker until the deployment-owned composition module, explicit socket configuration, approved issuer/secret-broker integrations, and local SPIRE integration tests are completed.
- The provider credential resolver adapter is groundwork only; it cannot establish process identity.
- The worker must not be wired to the child supervisor until the Workload API verifier and approved secret-broker adapter exist.
- Production scanner startup remains unconditionally disabled.
