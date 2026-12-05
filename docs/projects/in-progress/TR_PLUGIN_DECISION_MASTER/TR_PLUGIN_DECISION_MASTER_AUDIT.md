---
type: project_document
title: TR_PLUGIN_DECISION_MASTER — Audit
description: Consolidation audit of DECISION_PLUGIN and DECISION_QUICKSTART with a disposition ledger for every open task.
timestamp: 2026-12-05T00:00:00Z
tags: [project-management, audit, consolidation, decision, total-recall]
---

# TR_PLUGIN_DECISION_MASTER — Audit

> **Project Prefix**: `TR_PLUGIN_DECISION_MASTER`
> **Kanban State**: 🚧 In progress
> **Author**: Claude (Sonnet 5.5)
> **Date**: 2026-12-05
> **Audit Status**: Complete
> **Audited commit**: `7e48620` (plugin 0.4.5)
> **Successor of**: [DECISION_PLUGIN](../../archived/DECISION_PLUGIN/) and [DECISION_QUICKSTART](../../archived/DECISION_QUICKSTART/)

Documentation-only consolidation. No source code changed. This audit read all ten source documents, then `cli.mjs`, `src/*.mjs`, `plugin.json`, `package.json`, `registry/extensions/decision.json`, `vault/decisions/`, `core/config.schema.json`, `ui/` and `test/`. It did not run the test suite. "Verified done" below means verified against code and test source; runtime and release evidence stays with the master verification tasks.

## 1. Task counts

| Measure | DECISION_PLUGIN | DECISION_QUICKSTART | Total |
|---|---|---|---|
| Tasks stated by the assignment | 68 (25 open) | 3 (0 open) | 71 |
| Unchecked `- [ ]` lines found in the tracker | 26 | 0 | 26 |
| Further unchecked lines in the development plan (duplicates of tracker items) | 9 | 0 | 9 |
| Unchecked lines mapped in the ledger below | 35 | 0 | 35 |
| Checked tasks re-verified | — | 3 | 3 |

The assignment states 25 open tasks. The tracker actually contains 26 unchecked lines: one more than stated, because the "Add and verify `decision compose --brain`" line (tracker:145) is counted separately from the Phase 5 release-gate line (tracker:70). All 26 are mapped, plus the 9 duplicates in the development plan, so no unchecked line is unmapped.

**Master tasks: 20** (M-00 to M-17 plus B-01 and B-02). 1 is done (M-00), 17 are open and 2 are blocked. Six source lines (three distinct items) were verified done in code, and 3 Quickstart tasks were re-verified done. None of these needs a master task.

## 2. How the projects intertwine

- **Shared files.** Quickstart owns only documentation. It validates `docs/projects/in-progress/DECISION_QUICKSTART/decision-example.md` through the same `sets validate` path (`cli.mjs:249-281`) that DECISION_PLUGIN's parser work (PIC-046) changed. The README quick start (`README.md:9-19`) links into the Quickstart folder, so archiving must retarget those links (done in this change).
- **Duplicate work.** The development plan repeats PIC-044 to PIC-047 and the five final-verification items that the tracker also holds. They are merged into single master tasks. D-B01 and D-B02 are umbrella items over PIC-044 to PIC-047 and are merged with them.
- **Work the code already completes.** PIC-045 (recursive hash), PIC-046 (canonical parser and validation, version agreement) and `compose --brain` are implemented and tested, but their checkboxes were left open (section 3).
- **Conflict.** The original plan puts the composer in this plugin (`src/composer.mjs`). The shipped code proxies `decision compose` into the host's `/api/ui-chunks/compose` endpoint (`cli.mjs:106-114`), and no `src/composer.mjs` exists. M-04 resolves ownership before M-05 to M-07.
- **Ordering.** Ledger and effect work (M-01, M-02) precede the UI acceptance (M-12, M-13). Composer, Python client and eval work precede M-12. Gates and install checks (M-14, M-15) follow all code work. Live-provider evidence and publication stay behind operator approval (B-01, B-02).
- **Stale claims.** Several tracker passages say "Tests not run here" or cite 27/40/46 passing tests. The latest recorded Mac mini result is 82 tests (0.4.4) with the 0.4.5 gates passing (`d6635b14…`, `04d55467…`); this audit did not re-run them.

## 3. Verification of completion claims against code

| Claim | Code evidence | Result |
|---|---|---|
| Recursive, key-sorted state hash (PIC-045) | `src/store.mjs:165-169` sorts keys in a replacer applied at every nested level; arrays are left in order. Test `test/phase2.test.mjs:170` | Verified by source |
| Canonical SSSS parser and validation (PIC-046) | `src/store.mjs:3` imports `parseFrontmatter`; `:104` parses with `strict: true`; `:30-32` rejects non-map questions; `:47` requires at least two distinct non-empty options; `:59` requires finite thresholds in 0–1; round-trip test `test/phase2.test.mjs:134` | Verified by source |
| Package and manifest versions agree | `package.json` `version` 0.4.5; `plugin.json:5` 0.4.5 | Verified |
| Decision events use the native host store (PIC-044, partial) | `src/store.mjs:136` appends through `PluginStateStore` with an idempotency key; `src/ssss-store.mjs:47` binds the host module and refuses non-host packages (`:34-35`) | Code done. Host registration, denial and replay acceptance not evidenced |
| Abstention, fallback, failure stay distinct | `cli.mjs:197` fallback exits 4 with `outcome: 'fallback'` and null confidence (`:177-185`); `:217-218` abstained exits 4; `:207` provider failure exits 3 | Verified by source |
| `compose --brain`, named page | `cli.mjs:89-110` accepts `--brain`, `--page`, `--title` and rejects incomplete combinations; tests `test/phase2.test.mjs:329` and `:370` | Verified by source |
| Native Home and six chunks | `plugin.json:171-183`; `ui/home.js`; `ui/chunks/` has compose, log, run, sets, status, test; test `test/ui-home-chunks.test.mjs:62` | Verified by source |
| Connection report | `src/connections.mjs`; `plugin.json:214-218`; `test/connections.test.mjs` | Verified by source |
| `run`/`test` effect distinguishes provider usage | `plugin.json:89-92` and `:143-146` still declare plain `write` | Not done |
| `log` returns newest events | `src/store.mjs:151-156` iterates oldest first and stops at the limit | Not done |
| Composer, Python client, `eval`, `find` | No `src/composer.mjs`, no Python file, no `eval` or `find` in `CMD` (`cli.mjs:86-322`) | Not done |

## 4. Disposition ledger

Every unchecked line in both source projects, mapped exactly once. TRK = `DECISION_PLUGIN_PROJECT_TRACKER.md` line, PLAN = `DECISION_PLUGIN_DEVELOPMENT_PLAN.md` line. "Merged" names the master task that carries the work.

| # | Source | Source task | Disposition |
|---|---|---|---|
| 1 | TRK:35 | `decision_questions` full SSSS parser and validation acceptance | Verified done: `src/store.mjs:104`, `:47`, `:59`; `test/phase2.test.mjs:134` |
| 2 | TRK:36 | `decision_made` event through the host operation path | Merged into M-02 (code at `src/store.mjs:136`; host proof open) |
| 3 | TRK:41 | Generated dependency-free Python client | Merged into M-08 |
| 4 | TRK:42 | Reference app decision tests pass against Python client | Merged into M-09 |
| 5 | TRK:45 | `decision eval` | Merged into M-10 |
| 6 | TRK:46 | `decision find` | Merged into M-11 |
| 7 | TRK:50 | `src/composer.mjs` | Merged into M-04 |
| 8 | TRK:51 | `compose --from --catalog --target`, `layout_blueprint` | Merged into M-05 |
| 9 | TRK:52 | Deterministic template fallback with no model | Merged into M-06 |
| 10 | TRK:53 | Benchmark on a real vault page under 1 s | Merged into M-07 |
| 11 | TRK:70 | Await operator authorization for git push and npm publication | Merged into B-01 (blocked, hold kept) |
| 12 | TRK:95 | PIC-044 host operation path | Merged into M-02 |
| 13 | TRK:96 | PIC-045 recursive serialization | Verified done: `src/store.mjs:165-169`; `test/phase2.test.mjs:170` |
| 14 | TRK:97 | PIC-046 canonical parser, validation, version | Verified done: `src/store.mjs:104`, `:47`, `:59`; `package.json` and `plugin.json:5` both 0.4.5 |
| 15 | TRK:98 | PIC-047 UI from real data; finish composer, Python, eval | Merged into M-12 |
| 16 | TRK:102 | Mac mini `npm test` and gates on exact worktree | Merged into M-14 |
| 17 | TRK:103 | Clean brain install and host dispatch | Merged into M-15 |
| 18 | TRK:104 | UI walkthrough, restart persistence, remove fake previews | Merged into M-13 |
| 19 | TRK:105 | Record live provider probe separately | Merged into B-02 (blocked, approval kept) |
| 20 | TRK:106 | Reconcile manifest, package, docs, rollback, excludes | Merged into M-16 |
| 21 | TRK:112 | D-B01 recorded writes and provider usage in manifest and host | Merged into M-01 (PIC-044 part in M-02; PIC-045 part verified done in row 13) |
| 22 | TRK:113 | D-B02 abstention, fallback, validation, Home parity, composer/client/eval proofs | Merged into M-12 (abstention and fallback verified in code at `cli.mjs:197`, `:207`, `:217-218`) |
| 23 | TRK:123 | Real Jev composition from the preview with Auth reference | Merged into B-02 |
| 24 | TRK:135 | H-09 rendered dashboard walkthrough with a real host | Merged into M-13 |
| 25 | TRK:136 | H-10 `log` returns oldest first | Merged into M-03 (`src/store.mjs:151-156` still oldest first) |
| 26 | TRK:145 | Add and verify `decision compose --brain <id>` | Verified done: `cli.mjs:89-110`; `test/phase2.test.mjs:329`, `:370` |
| 27 | PLAN:35 | PIC-044 | Merged into M-02 |
| 28 | PLAN:36 | PIC-045 | Verified done (same evidence as row 13) |
| 29 | PLAN:37 | PIC-046 | Verified done (same evidence as row 14) |
| 30 | PLAN:38 | PIC-047 | Merged into M-12 |
| 31 | PLAN:42 | Mac mini gates | Merged into M-14 |
| 32 | PLAN:43 | Clean brain install | Merged into M-15 |
| 33 | PLAN:44 | UI walkthrough | Merged into M-13 |
| 34 | PLAN:45 | Live provider probe record | Merged into B-02 |
| 35 | PLAN:46 | Reconcile manifest, package, docs | Merged into M-16 |

Totals: 35 rows. Merged 29, verified done 6 (rows 1, 13, 14, 26, 28, 29), obsolete 0. The six rows cover three distinct code-verified items: the parser (rows 1, 14, 29), the hash (rows 13, 28) and `compose --brain` (row 26).

### DECISION_QUICKSTART (0 open, 3 tasks)

| Source task | Disposition |
|---|---|
| Phase 0: record owner scope, CLI baseline and limits | Verified done: Quickstart audit and `README.md:9-19` |
| Phase 1: A-001 README quick start and link local evidence | Verified done: `README.md:9-19` exists; retargeted to the archived folder in this change |
| Phase 2: verify CLI evidence, README link and diff | Verified done: `sets validate` is implemented (`cli.mjs:249-281`); `decision-example.md` and `quickstart.png` are preserved in the archive |

The Quickstart verification-log entry "blocked: local @gregiteen/ssss-cli module missing" is historical. `package.json` now pins `@gregiteen/ssss-cli` 0.14.8 and `src/store.mjs:3` imports it.

## 5. Holds, approval gates and external dependencies

| Item | Source | Kept as |
|---|---|---|
| Operator authorization for git push and npm publication | TRK:70 | B-01 (blocked) |
| Separate approval before any metered live provider test; live evidence kept apart from unit tests | Audit 2026-11-05 (Decisions row), TRK:105, PLAN:45 | B-02 (blocked) |
| Pushing `main` is a release; docs-only changes need no version bump | `.agent/skills/push/SKILL.md` §2 | Applied to this consolidation |

External repositories (named dependencies): **total-recall** (host effect vocabulary, `PluginStateStore`, `/api/ui-chunks/compose`, dashboard), **tr-plugin-ai-models** (`decision/default` profile), **tr-plugin-auth** (credential names), **moogie_crm** reference app (Python client acceptance and `cases.json` eval suites), **frontend-designer plugin** (composer catalogs and rendering). See the master PRD.

## 6. Findings

| ID | Priority | Finding | Master task |
|---|---|---|---|
| F-1 | P1 | Host and ledger acceptance (restart, denial, replay) has no recorded evidence | M-02 |
| F-2 | P1 | `run`/`test` effect is plain `write` although they call a metered provider | M-01 |
| F-3 | P2 | `log` returns the oldest events first | M-03 |
| F-4 | P1 | Composer ownership conflicts between plan and code | M-04 |
| F-5 | P2 | Python client, eval and find are unbuilt | M-08 to M-11 |
| F-6 | Info | Three items (parser, hash, `compose --brain`) were complete in code but unchecked | Rows 1, 13, 14, 26, 28, 29 |
