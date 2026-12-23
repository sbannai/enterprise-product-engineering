# F-020 — Asset and Evidence Status

**Canonical title:** Customer asset scanning and synthetic storage runtime  
**Baseline:** 55% (08-Dec); **latest controlled estimate:** 60% (17-Dec-2026, +5 pp)

| Deliverable / evidence | Status | Qualification |
|---|---|---|
| Canonical ID/title and 60% estimate | Verified | 17-Dec controlled functionality tracker |
| Functional specification | Included | Draft; architecture/security review pending |
| UX/UI package | Included | Screen inventory and journeys; not implemented |
| Editable Mermaid workflow | Included | Source included |
| Architecture infographic | Included | Editable SVG |
| Operations wireframe | Included | Editable SVG |
| Validation catalogue | Included | 36 proposed scenarios; not executed here |
| Scan worker and fencing | Reviewed read-only | No fresh local tests run |
| Malware scan adapter | Reviewed read-only | Fail-closed outcome mapping observed |
| Synthetic driver/resolver | Reviewed read-only | Metadata-only, in-memory, network-free |
| Deployment adapter | Reviewed read-only | Platform seam exists; no concrete deployment host established |
| Runtime preflight | Mainline evidence recorded | PR #531 merged; exact Node 24.22.2 check before DB pool |
| Focused PR #531 tests | Historical exact-head evidence | 37/37 PASS on isolated PR worktree; not rerun here |
| Main push workflows | Historical exact-merge evidence | 13/13 SUCCESS on merge commit e2c3ad6e |
| Real SPIRE/attestation | OPEN | Platform/selectors not selected or evidenced |
| Production CA/signer and DB LOGIN mapping | OPEN | Deployment-owned prerequisites |
| Secret broker | OPEN | Not selected/evidenced |
| Real provider/scanner composition | OPEN | No production activation |
| Scanner image promotion | OPEN | No promotion evidence |
| Non-production integration | OPEN | No integrated deployment evidence |
| PNG/PDF exports | Pending | SVG sources included |
| Browser/accessibility validation | Pending | Not run |
| Database migration/live state | Not checked | No DB access/writes |
| Deployment/provider activation | Not performed/authorized | No production/cloud activity |
| Business acceptance/UAT | HOLD — NOT AUTHORIZED | Separate gates and explicit authority required |

## Controlled evidence
The 17-Dec tracker ties the 60% estimate to PR #531: scanner child runtime preflight before PostgreSQL pool creation, 37/37 focused tests and 13/13 post-merge main workflows. Deployment-owned prerequisites remain open. This is not production readiness or full scanner completion.

## Read-only source references
- eper/packages/assets/customer-asset-scan-worker.ts
- eper/packages/assets/storage-malware-scan-adapter.ts
- eper/packages/assets/customer-asset-scan-deployment-adapter.ts
- eper/packages/assets/customer-asset-scan-child-composition-loader.ts
- eper/packages/assets/customer-asset-scan-child-runtime-preflight.ts
- eper/packages/assets/customer-asset-scan-child-supervisor.ts
- eper/apps/worker/customer-asset-scan-main.ts
- eper/apps/worker/customer-asset-scan-child-main.ts
- eper/packages/integrations/synthetic-provider-storage-driver.ts
- eper/packages/integrations/synthetic-provider-storage-secret-resolver.ts
- eper/uat/EPER_SCANNER_CHILD_SPIFFE_WORKLOAD_IDENTITY_ADR.md
- eper/tests/synthetic-provider-storage-runtime.test.mjs
- eper/tests/customer-asset-scan-child-runtime-preflight.test.mjs
- eper/tests/customer-asset-scan-deployment-host-conformance.test.mjs
- EPER_Status_2026-12-17_Functionality_Progress_Reestimated.xlsx

No tests were run, migrations inspected/applied, or deployment performed for this documentation package.


## Responsive design source update — 18-Dec-2026

Added editable SVG wireframes for desktop, tablet and mobile under `wireframes/`. These supplement the existing conceptual UX/UI specification and original wireframe source. They are not production components or high-fidelity approved screens. Rendered visual inspection, native design project, PNG/PDF exports, browser/accessibility validation and design-owner approval remain outstanding.

Synthetic runtime remains metadata-only, in-memory and network-free. POS/till-specific scanner behavior remains deferred until POS/till deployment; no real scanner/provider activation or deployment is included.
