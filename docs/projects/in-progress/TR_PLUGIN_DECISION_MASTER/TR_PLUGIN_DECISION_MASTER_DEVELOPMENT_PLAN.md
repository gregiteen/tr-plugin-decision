---
type: project_document
title: TR_PLUGIN_DECISION_MASTER — Development Plan
description: Dependency-ordered phases for the remaining Decision plugin work.
timestamp: 2026-12-05T00:00:00Z
tags: [project-management, development-plan, decision]
---

# TR_PLUGIN_DECISION_MASTER — Development Plan

> **Derived from**: [Architecture](TR_PLUGIN_DECISION_MASTER_ARCHITECTURE.md)

Each phase starts only when what it needs is done. Tests and gates run on the Mac mini, in the background, never on the laptop.

## Phase 0 — Consolidation (done)
M-00: merge DECISION_PLUGIN and DECISION_QUICKSTART, archive the originals, retarget README links.

## Phase 1 — Ledger and contract fixes (needs the host effect vocabulary)
1. **M-01** Declare provider usage apart from recorded writes. *Needs host dependency H-1.*
2. **M-02** Verify the ledger through the real host: one validated event per decision, denial writes nothing, restart and replay preserve results. *Needs H-2.*
3. **M-03** Make `log` return the newest events and state its ordering. Source change in `src/store.mjs` and `cli.mjs`, with a test.

## Phase 2 — Composer (needs Phase 1 contract settled)
4. **M-04** Record composer ownership: local `src/composer.mjs` or the host proxy. Update architecture. *Needs H-3.*
5. **M-05** `compose --from --catalog --target`, catalog validation, `layout_blueprint` record and event. *Needs M-04.*
6. **M-06** Deterministic template fallback with no model. *Needs M-05.*
7. **M-07** Benchmark on a real vault page, valid blueprint under 1 s live. *Needs M-05, M-06 and B-02 approval for the live part.*

## Phase 3 — Clients and evals (independent of Phase 2)
8. **M-08** Dependency-free Python client with key-resolver hook.
9. **M-09** Reference app tests pass against it. *Needs M-08 and H-4.*
10. **M-10** `decision eval` over `cases.json`. *Needs H-4 for the case format.*
11. **M-11** `decision find` from the `find-decision-points` audit.

## Phase 4 — UI acceptance (needs Phases 1 to 3)
12. **M-12** Close abstention, fallback, validation and native Home parity, plus composer, client and eval proofs. *Needs M-01, M-02, M-05 to M-11.*
13. **M-13** Rendered dashboard walkthrough with a real host: actions, failure and recovery, restart persistence, no fake previews. *Needs M-12 and H-5.*

## Phase 5 — Verification and closure
14. **M-14** Export the exact tree to the Mac mini; `npm test` and `total-recall code-quality run --tier full` in the background; keep command, revision, counts and logs.
15. **M-15** Clean-brain install; verify commands, UI and extension registration through real dispatch.
16. **M-16** Reconcile manifest, package and docs; document rollback and packaging excludes. Bump versions together if shipped behavior changed.
17. **M-17** Move this project to `completed/` after M-01 to M-16 and both blocked tasks are resolved.

## Blocked tasks (kept in force)
- **B-01** Operator authorization for git push and npm publication of source changes. Nothing ships without it.
- **B-02** Operator approval for metered live-provider tests and the real Jev composition check, then a separate live evidence record.

## Named dependencies (other repositories)
| ID | Repository | Needed |
|---|---|---|
| H-1 | total-recall | Effect vocabulary for provider usage and host authorization |
| H-2 | total-recall | Extension primitive registration and `PluginStateStore` operation path |
| H-3 | total-recall, frontend-designer | `/api/ui-chunks/compose` contract and component catalogs |
| H-4 | moogie_crm (reference app) | Python tests and `tests/jev_eval/cases.json` |
| H-5 | total-recall | Dashboard and real host for the walkthrough |
| H-6 | tr-plugin-ai-models, tr-plugin-auth | `decision/default` profile and credential names for live checks |
