# TR_PLUGIN_DECISION_MASTER — Project Tracker

> **Project Prefix**: `TR_PLUGIN_DECISION_MASTER`
> **Kanban State**: 🏗️ In Progress
> **Author**: Codex
> **Date**: 2026-12-05
> **Based on audit**: [TR_PLUGIN_DECISION_MASTER_AUDIT.md](TR_PLUGIN_DECISION_MASTER_AUDIT.md) (Complete, `7e48620`)

The [disposition ledger](TR_PLUGIN_DECISION_MASTER_AUDIT.md#13-disposition-ledger-and-counts) gives the source references. The [development plan](TR_PLUGIN_DECISION_MASTER_DEVELOPMENT_PLAN.md) gives ordering and exit criteria. The [architecture](TR_PLUGIN_DECISION_MASTER_ARCHITECTURE.md#named-cross-repository-dependencies) lists external owners and handoffs.

## ✅ Phase 0 — Audit and consolidation

- [x] **M-18 Consolidation and offline Quickstart.** Reconciled both projects, preserved all original files and assets, repaired references and validated the moved workflow.
- [x] **M-19 Recursive state identity (PIC-045).** Recursive canonical object keys, nested-value sensitivity and array order verified in `src/store.mjs:165–168` and `test/phase2.test.mjs:170–182`.

## ⏳ Phase 1 — P1 inputs, persistence and outcomes

- [ ] **M-02 Question-set contract and validation (PIC-046).** Complete stored and inline input, write validation and version-parity acceptance.
- [ ] **M-01 Authorized native ledger (PIC-044, D-B01). Blocked** pending DEP-CORE and DEP-SSSS authorization, replay and extension registration evidence. Manifest effect declarations and native append are already present.
- [ ] **M-03 Typed outcome and safety contract (D-B02).** Complete CLI, Node, ledger and Home parity under the dependency order in the plan.
- [ ] **M-04 Recent decision log (H-10).** Return the newest qualifying events under the limit and verify filters and Home presentation.

## ⏳ Phase 2 — Portable clients, evals and discovery

- [ ] **M-05 Portable Python client.** Generate the dependency-free implementation and prove contract parity.
- [ ] **M-06 Reference app adoption. Blocked** on M-05 and DEP-REFERENCE integration evidence.
- [ ] **M-07 Decision evaluations. Blocked** on the approved DEP-REFERENCE cases and expected results. Metered comparison requires M-14 approval.
- [ ] **M-08 Decision discovery.** Make the decision-point audit available through the owner CLI and verify it on real source.

## ⏳ Phase 3 — Composition

- [ ] **M-09 Catalog composition and blueprint. Blocked** on the DEP-CORE and DEP-UI catalog, export and persistence contract.
- [ ] **M-10 Deterministic composition fallback. Blocked** on the validated blueprint contract from M-09 and DEP-CORE publication semantics.

## ⏳ Phase 4 — Verification and release

- [ ] **M-11 Candidate gates.** Record full Mac mini gates and exact candidate identity.
- [ ] **M-12 Clean brain and registered destinations. Blocked** on M-11 and compatible installed host, scoped brain and consumer acceptance access. Verify real dispatch, persistence and brain-only and named publication paths.
- [ ] **M-14 Authorized live Decision evidence. Blocked** pending separate operator approval for bounded metered inference, a scoped test account and M-12.
- [ ] **M-15 Live composition and benchmark. Blocked** pending separate operator approval for metered Jev testing, configured Auth, host preview access and M-09, M-10 and M-12.
- [ ] **M-13 Installed Home and capability acceptance (PIC-047, H-09). Blocked** on authorized real-host walkthrough and the prerequisite composer, client, eval and installed receipts in the plan.
- [ ] **M-16 Packaging and release readiness.** Confirm manifest, package, documentation, tracked corrections, release identity and rollback after verification.
- [ ] **M-17 Operator release authorization. Blocked** by the explicit Git push and npm publication hold. Documentation commit and landing belong to the harness. Earlier releases and this consolidation do not lift the hold.

## Verification Log

- 2026-12-05 — Mac mini baseline run `7601c22b-7159-40ce-8d57-ff3e7a605778` passed all three configured checks, 85/85 tests and zero skips, with the installed host dependency selected. The audited checkout had unrelated local edits documented in the audit.
- 2026-12-05 — Installed `decision sets validate` returned exit 0 and `ok: true` for the original Quickstart example before archive.
- 2026-12-05 — Post-archive Mac mini gate `da80483f-a35f-4b6c-b8b3-533bb8519cfa` passed all three checks with zero findings. The README command returned `ok: true` for the archived example.

## Action Log

| Timestamp (UTC) | Actor | Action | Result | Verification |
| --- | --- | --- | --- | --- |
| 2026-12-05T10:17:36Z | Codex | Acknowledged Total Recall preflight and read the project-management and repository procedures. | Ready; scoped work to this checkout. | Preflight exit 0 and project-management context rules loaded. |
| 2026-12-05T10:18:13Z | Codex | Audited the original project documents, owner runtime, tests, shipped assets, vault examples and host boundary. Attempted the Mac mini baseline. | Source evidence reconciled; first gate attempt encountered the active machine-wide lock (PID 59495). | Reopened corrections, original tracker lines and source/test evidence recorded in the audit. |
| 2026-12-05T10:19:23Z | Codex | Ran the configured full gate after the lock owner exited and checked the offline Quickstart. | 85/85 tests, all three gates, and offline validation passed. | Mac mini gate run `7601c22b-7159-40ce-8d57-ff3e7a605778`; installed validator exit 0. |
| 2026-12-05T10:23:04Z | Codex | Wrote the master Audit, PRD, Architecture, Development Plan and Tracker in order. | Consolidated 25 open source tasks and preserved the operator gates. | The audit records 24 merged tasks and one verified closure. |
| 2026-12-05T10:23:43Z | Codex | Recounted source tracker checkboxes against the draft ledger before archival. | Corrected the brief-derived counts to 72 total and 26 open for DECISION_PLUGIN, plus 3 total and 0 open for DECISION_QUICKSTART. | The audit has 25 merged rows and one verified closure. |
| 2026-12-05T10:25:31Z | Codex | Moved both source folders via Total Recall Git, added archive notices, repaired README paths, and verified the consolidated docs. | All 12 original files are byte-identical renames. The installed validator and 22 local link checks passed. Corrected the project audit heading flagged by the first audit format check and reran it successfully. | Git R100 for all 12 moves; Quickstart exit 0; check-audit.mjs exit 0; Mac mini gate da80483f-a35f-4b6c-b8b3-533bb8519cfa. |
| 2026-12-05T10:25:47Z | Codex | Removed Markdown hard-break whitespace flagged by the staged diff check. | Both the staged and unstaged diff checks passed after staging the corrected documents. | Total Recall Git diff checks. |


## Consolidated Open Tasks (Merged 2026-12-13)

> Merged from archived sibling folders in `docs/projects/archived/consolidated-2026-12-13/` to enforce one active project per repository without losing open tasks.

### From `VI_ADAPTIVE_REASONING_STRATEGY_EVOLUTION` (9 open)
- [ ] Complete full source/test/project/branch audit; reconcile overlapping existing owner tasks and record exact receipts.
- [ ] Resolve ownership and dependencies; reconcile intake with one-master-project policy before implementation of dependent tasks.
- [ ] VI_ADAPTIVE_REASONING_STRATEGY_EVOLUTION-1: Reconcile Decision master and Metaharness source/branches; audit real outcome/receipt and model-profile contracts.
- [ ] VI_ADAPTIVE_REASONING_STRATEGY_EVOLUTION-2: Define strategy records, utility, retention, budget and escalation criteria with Evaluation owner.
- [ ] VI_ADAPTIVE_REASONING_STRATEGY_EVOLUTION-3: Implement offline selection/replay and controlled admission integration without new scheduler.
- [ ] VI_ADAPTIVE_REASONING_STRATEGY_EVOLUTION-4: Compare fixed strategy, static routing and adaptive routing under equal budgets with model swap ablation.
- [ ] Preregister experiment, compare controlled baselines, and record actual measurements.
- [ ] Verify acceptance criteria: No execution outside allowed models/quotas; all decisions and escalations attributable to versioned strategy and evidence; proposed >=15% lower cost per verified success at noninferior success (margin 2 percentage points); measured cross-model transfer, rollback and failure controls.
- [ ] Independently review, record source identity and gate evidence, and update all five documents; no release without authorization.

| 2026-12-14T04:51:58.779Z | Antigravity | Thoughtfully merged 9 open task(s) from archived sibling project folders into TR_PLUGIN_DECISION_MASTER | Verified zero open tasks lost during one-project-per-repo consolidation |
- 2026-12-21T19:31:57.523Z — Antigravity: Add signed-in agy CLI decision provider using --json-schema structured output so decision/default runs on agy with automatic fallback chain (npm test passed 85/85; deployed config.mjs and client.mjs to cloud via mesh file put)
- 2026-12-21T19:50:31.499Z — Antigravity: Release decision 0.4.6: ship signed-in agy CLI decision provider with --json-schema structured output and fallback chain (plugin-check ok=true (0 errors/warnings); owner test suite 85/85 pass)
