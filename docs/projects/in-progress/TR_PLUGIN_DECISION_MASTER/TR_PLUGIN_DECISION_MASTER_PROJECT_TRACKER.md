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
- [x] **M-20 Decision public boundary baseline and migration handoff.** Established the isolated candidate, preserved the staged consolidation, audited providers and call sites, and verified the source baseline on the Mac mini. [Audit evidence](TR_PLUGIN_DECISION_MASTER_AUDIT.md#15-public-boundary-pre-change-audit-2026-12-06-utc), [consumer replacements](TR_PLUGIN_DECISION_MASTER_ARCHITECTURE.md#consumer-replacements-and-acceptance).

## ⏳ Phase 1 — P1 inputs, persistence and outcomes

- [ ] **M-02 Question-set contract and validation (PIC-046).** Complete stored and inline input, write validation and version-parity acceptance.
- [ ] **M-01 Authorized native ledger (PIC-044, D-B01). Blocked** pending DEP-CORE and DEP-SSSS authorization, replay and extension registration evidence. Manifest effect declarations and native append are already present.
- [ ] **M-03 Typed outcome and safety contract (D-B02).** Complete CLI, Node, ledger and Home parity under the dependency order in the plan.
- [ ] **M-21 Additive typed evaluator and operation contract.** Implement R-10 through R-12 with M-02 and M-03. Prove the installed manifest export, versioned CLI projection, provider fixtures, configured Auth/profile order and existing compatibility.
- [ ] **M-04 Recent decision log (H-10).** Return the newest qualifying events under the limit and verify filters and Home presentation.

## ⏳ Phase 2 — Portable clients, evals and discovery

- [ ] **M-05 Portable Python client.** Generate the dependency-free implementation and prove contract parity.
- [ ] **M-06 Reference app adoption. Blocked** on M-05 and DEP-REFERENCE integration evidence.
- [ ] **M-07 Decision evaluations. Blocked** on the approved DEP-REFERENCE cases and expected results. Metered comparison requires M-14 approval.
- [ ] **M-08 Decision discovery.** Make the decision-point audit available through the owner CLI and verify it on real source.
- [ ] **M-23 Caller-supplied Creative Search evidence.** Exercise both fixture adapters with selected URL/time/excerpt state and cover degraded, unavailable and conflicting evidence. Verify the resulting hold and provenance under R-13.

## ⏳ Phase 3 — Composition

- [ ] **M-09 Catalog composition and blueprint. Blocked** on the DEP-CORE and DEP-UI catalog, export and persistence contract.
- [ ] **M-10 Deterministic composition fallback. Blocked** on the validated blueprint contract from M-09 and DEP-CORE publication semantics.

## ⏳ Phase 4 — Verification and release

- [ ] **M-11 Candidate gates.** Record full Mac mini gates and exact candidate identity.
- [ ] **M-12 Clean brain and registered destinations. Blocked** on M-11 and compatible installed host, scoped brain and consumer acceptance access. Verify real dispatch, persistence and brain-only and named publication paths.
- [ ] **M-22 Consumer-owned migrations.** After M-21, verify Git, Jobs, Metaharness routing and forecasts, Total Recall Invoke and composition, and the optional Skill Manager integration through their normal entry points. Capture the effective gates and failure behavior listed in the architecture.
- [ ] **M-14 Authorized live Decision evidence. Blocked** pending separate operator approval for bounded metered inference, a scoped test account and M-12.
- [ ] **M-15 Live composition and benchmark. Blocked** pending separate operator approval for metered Jev testing, configured Auth, host preview access and M-09, M-10 and M-12.
- [ ] **M-13 Installed Home and capability acceptance (PIC-047, H-09). Blocked** on authorized real-host walkthrough and the prerequisite composer, client, eval and installed receipts in the plan.
- [ ] **M-16 Packaging and release readiness.** Confirm manifest, package, documentation, tracked corrections, release identity and rollback after verification.
- [ ] **M-17 Operator release authorization. Blocked** by the explicit Git push and npm publication hold. Documentation commit and landing belong to the harness. Earlier releases and this consolidation do not lift the hold.
- [ ] **M-24 Public compatibility closeout.** Require M-22 consumer receipts, M-23 evidence checks and applicable installed and authorized live verification before retiring the old surfaces. Record rollback and packaging evidence.

## Verification Log

- 2026-12-05 — Mac mini baseline run `7601c22b-7159-40ce-8d57-ff3e7a605778` passed all three configured checks, 85/85 tests and zero skips, with the installed host dependency selected. The audited checkout had unrelated local edits documented in the audit.
- 2026-12-05 — Installed `decision sets validate` returned exit 0 and `ok: true` for the original Quickstart example before archive.
- 2026-12-05 — Post-archive Mac mini gate `da80483f-a35f-4b6c-b8b3-533bb8519cfa` passed all three checks with zero findings. The README command returned `ok: true` for the archived example.
- 2026-12-06 — Candidate Mac mini full gate `d9859ae7-5ed2-4f86-b019-49323f804716` exited 0 for source revision `7e48620c810d1f575b9033aab7292eb0ec3111d8` with the candidate's pinned host dependency. All three gates passed with zero findings, 85/85 Node tests and zero skips, and the SSSS smoke, engine, HTTP and subprocess counts recorded in the audit.
- 2026-12-06 — Installed offline validation of the archived Quickstart and candidate manifest compliance each returned `ok:true`. The npm dry run listed the current package entry files. Project Manager resolved the master suite in the candidate and the audit checker exited 0.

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
| 2026-12-06T05:44:12Z | Codex | Acknowledged Total Recall preflight and loaded Decision, project-management and quality guidance. Queried the installed owner command library and OpenWiki. | Preflight ready. Wiki results were stale and used for orientation. | Ready receipt and OpenWiki's 17-commit staleness diagnostic. |
| 2026-12-06T05:51:04Z | Codex | Ran the installed Creative Search query and checked the official Search API page. | Ten Bing results with degraded coverage. Recorded the DuckDuckGo CAPTCHA and the official configuration requirement. | Query receipt and [SearXNG Search API](https://docs.searxng.org/dev/search_api.html). |
| 2026-12-06T06:00:12Z | Codex | Established the candidate documentation baseline and ran the Mac mini full gate with the pinned native host. | Retried after two live lock holders released the shared gate. SSSS, manifest and test gates exited 0. | Imported a checked patch from the existing shared stage. Gate run `d9859ae7-5ed2-4f86-b019-49323f804716` and its raw report. |
| 2026-12-06T06:03:59Z | Codex | Reconciled manifest, SDK, CLI, resolver, validation, ledger, tests, both shared skill files, official provider schemas, cached integration references and the external inventory. | Read-only call-site evidence informed A-010 through A-015 and the acceptance matrix. The named external heads matched the inspected revisions. | [Audit](TR_PLUGIN_DECISION_MASTER_AUDIT.md#15-public-boundary-pre-change-audit-2026-12-06-utc) and [architecture](TR_PLUGIN_DECISION_MASTER_ARCHITECTURE.md#consumer-replacements-and-acceptance). |
| 2026-12-06T06:03:59Z | Codex | Checked the shared staged patch and working skill hashes, README and archive bytes, original master text, runtime paths, project status and audit format. | Preservation checks matched intake. The master documentation additions retained the original text. | Total Recall Git diff/hash checks, candidate audit checker and Project Manager suite readback. |
| 2026-12-06T06:04:50Z | Codex | Recorded the public boundary in Audit, PRD, Architecture, Development Plan and Tracker in that order. | Closed M-20 in the candidate. Implementation, cross-owner adoption and authorized live/release acceptance remain tracked. | R-10–R-14, M-21–M-24 and the candidate verification log. |
| 2026-12-06T06:08:05Z | Codex | Verified the candidate suite and source identity, then reconciled the older Metaharness scaffold copies against the installed revision. | Added the legacy tier and rules-mode approval handoffs. The candidate baseline passes, and the shared status, staged patch and skill file hashes match intake. | Same scaffold files in Total Recall and the release-publish checkout, cached Claude approval reference, report `d9859ae7-5ed2-4f86-b019-49323f804716` and read-only Git checks. |
