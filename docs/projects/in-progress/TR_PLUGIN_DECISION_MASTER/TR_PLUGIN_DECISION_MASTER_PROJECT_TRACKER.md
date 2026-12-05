---
type: project_document
title: TR_PLUGIN_DECISION_MASTER — Project Tracker
description: Master task list for the Decision plugin after consolidating DECISION_PLUGIN and DECISION_QUICKSTART.
timestamp: 2026-12-05T00:00:00Z
tags: [project-management, tracker, decision]
---

# TR_PLUGIN_DECISION_MASTER — Project Tracker

> **Project Prefix**: `TR_PLUGIN_DECISION_MASTER`
> **Kanban State**: 🚧 In progress
> **Based on**: [Audit](TR_PLUGIN_DECISION_MASTER_AUDIT.md) (Complete). The audit holds the disposition ledger for all 35 source lines.
> **Master tasks**: 20 (1 done, 17 open, 2 blocked)

## Phase 0: Audit and consolidation
- [x] M-00 Consolidate DECISION_PLUGIN and DECISION_QUICKSTART, archive both, retarget README links

## Phase 1: Ledger and contract fixes
- [ ] M-01 Declare provider usage apart from recorded writes in the manifest and host authorization (source: D-B01). Needs H-1
- [ ] M-02 Verify the decision ledger through the real host operation path (source: PIC-044, TRK:36, PLAN:35). Needs H-2
- [ ] M-03 `log` returns newest events and states ordering (source: H-10)

## Phase 2: Composer
- [ ] M-04 Record composer ownership: local `src/composer.mjs` or host proxy (source: TRK:50). Needs H-3
- [ ] M-05 `compose --from --catalog --target`, `layout_blueprint` record and event (source: TRK:51). Needs M-04
- [ ] M-06 Deterministic template fallback with no model (source: TRK:52). Needs M-05
- [ ] M-07 Composer benchmark on a real vault page under 1 s (source: TRK:53). Needs M-05, M-06, B-02

## Phase 3: Clients and evals
- [ ] M-08 Dependency-free Python client with key-resolver hook (source: TRK:41)
- [ ] M-09 Reference app tests pass against the Python client (source: TRK:42). Needs M-08, H-4
- [ ] M-10 `decision eval` over `cases.json` (source: TRK:45). Needs H-4
- [ ] M-11 `decision find` (source: TRK:46)

## Phase 4: UI acceptance
- [ ] M-12 Close abstention, fallback, validation, Home parity and composer, client, eval proofs (source: PIC-047, D-B02). Needs M-01, M-02, M-05 to M-11
- [ ] M-13 Rendered dashboard walkthrough with a real host (source: H-09, TRK:104, PLAN:44). Needs M-12, H-5

## Phase 5: Verification and closure
- [ ] M-14 Mac mini `npm test` and full gates on the exact tree (source: TRK:102, PLAN:42)
- [ ] M-15 Clean-brain install and host dispatch check (source: TRK:103, PLAN:43)
- [ ] M-16 Reconcile manifest, package, docs, rollback and packaging excludes (source: TRK:106, PLAN:46)
- [ ] M-17 Move the project to `completed/` after all tasks resolve

## Blocked (holds and approval gates in force)
- [ ] B-01 BLOCKED — operator authorization for git push and npm publication of source changes (source: TRK:70)
- [ ] B-02 BLOCKED — operator approval for metered live-provider tests, real Jev composition check and separate live evidence (source: TRK:105, TRK:123, PLAN:45). Needs H-6

## Dependencies on other repositories
H-1, H-2, H-3, H-5 total-recall · H-3 frontend-designer · H-4 moogie_crm reference app · H-6 tr-plugin-ai-models and tr-plugin-auth. Details in the development plan.

## Verified done during consolidation (no master task)
Parser and validation (`src/store.mjs:104`, `:47`, `:59`), recursive hash (`src/store.mjs:165-169`), version agreement (0.4.5), `compose --brain` (`cli.mjs:89-110`). See audit rows 1, 13, 14, 26, 28, 29.

## Action Log

| Timestamp (UTC) | Actor | Action | Outcome | Verification |
|---|---|---|---|---|
| 2026-12-05T10:30Z | Claude (Sonnet 5.5) | Ran preflight, loaded project-management, read all ten source documents and the source, tests, manifest, vault and config | 35 unchecked lines found (26 tracker, 9 plan duplicates) against 25 stated | Ledger in audit; read-only, no tests run |
| 2026-12-05T10:50Z | Claude (Sonnet 5.5) | Wrote the five master documents in order and mapped every line once | 20 master tasks; 6 lines verified done in code, 29 merged | Row count 35 equals the sum of merged and done rows |
| 2026-12-05T11:00Z | Claude (Sonnet 5.5) | Archived DECISION_PLUGIN and DECISION_QUICKSTART with `git mv`, added ARCHIVED.md, retargeted README links | No file deleted, no source changed | `git status` renames only plus new docs and README edit |
