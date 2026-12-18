# F-005 asset and evidence status

| Deliverable | Status | Notes |
|---|---|---|
| Functional specification | Drafted | 16 essentials, 10 scenarios, 32 proposed tests, 12 closure work items |
| Supplied infographic | Received | User-provided payment-to-receipt visual |
| Editable Mermaid workflow | Drafted | Checkout, callback verification, durable confirmation, reconciliation and receipt |
| Editable SVG infographic | Drafted | Redrawn editable vector source based on supplied visual |
| Payment state machine | Proposed | Canonical transitions and terminal rules require review |
| Screen-level UI/UX | Specified; designs pending | Checkout, processing, result, transaction, receipt, finance reconciliation, reports |
| Desktop/tablet/mobile variants | Pending | Must be produced and reviewed |
| Interaction/exception states | Specified | Pending, unknown, failed, mismatch, timeout, download failure, success |
| Payment-store CI | Historical candidate evidence | Not end-to-end payment acceptance; canonical-main revalidation required |
| Sandbox checkout/callback | Pending | No live provider activity performed |
| Receipt generation/download E2E | Pending | Verified-payment-to-authorized-download evidence required |
| Reconciliation/restart recovery | Pending | Uncertain outcomes and no-double-charge proof required |
| Business acceptance | Not authorized | HOLD |

## Baseline and controls

- Planning baseline: 35% as of 17-Dec-2026; unchanged by this documentation check-in.
- Historical seven workflow runs refer to candidate payment-store integration only; no new tests were run here.
- No production provider calls, production credentials, migrations, code changes, merges or deployments.
- No chargeable AWS resources or second deployment.
- Do not mark F-005 complete or authorize Business UAT without canonical-main sandbox, callback, persistence, receipt/download, operational and acceptance evidence.
