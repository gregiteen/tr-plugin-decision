---
type: project_document
title: TR_PLUGIN_DECISION_MASTER — Architecture
description: Current and target architecture of the Decision plugin and the boundaries to other repositories.
timestamp: 2026-12-05T00:00:00Z
tags: [project-management, architecture, decision]
---

# TR_PLUGIN_DECISION_MASTER — Architecture

> **Derived from**: [Audit](TR_PLUGIN_DECISION_MASTER_AUDIT.md) and [PRD](TR_PLUGIN_DECISION_MASTER_PRD.md)

## Current components (verified in source)

| Component | File | Role |
|---|---|---|
| CLI | `cli.mjs` | `status`, `run`, `compose`, `sets`, `log`, `test`, `help`. Exit codes 0 ok, 1 usage, 2 not configured, 3 API failure, 4 abstained or fallback |
| Client | `src/client.mjs` | Provider requests for OpenAI Decisions and OpenRouter. Reports credit failures through AI Models |
| Config | `src/config.mjs`, `core/config.schema.json` | Resolves the AI Models `decision/default` chain and Auth credential names |
| Gates | `src/gates.mjs` | Per-outcome thresholds |
| Failures | `src/failures.mjs` | Fixed failure codes |
| Result | `src/decision.mjs` | `Decision` container read by CLI, gates and ledger |
| Store | `src/store.mjs` | Question-set validation, canonical parse, ledger rows, recursive state hash |
| Native binding | `src/ssss-store.mjs` | Binds the host `PluginStateStore` and refuses other packages |
| Connections | `src/connections.mjs` | Connection report from ledger receipts only |
| UI | `ui/home.js`, `ui/chunks/*.md`, `DESIGN.md` | Native Home and one chunk per operation |
| Vault | `vault/`, `registry/extensions/decision.json` | SSSS structural documents and extension declarations |

## Target additions

1. **Effect declaration (M-01).** `plugin.json` subcommands for `run` and `test` carry a provider-usage effect once the host vocabulary supports it. Until then the audit keeps `write`.
2. **Ledger acceptance (M-02).** No new code is expected. The host registers the extension primitives and the plugin's append path is exercised through real host dispatch.
3. **Ledger ordering (M-03).** `readDecisionEvents` (`src/store.mjs:144-159`) returns the newest events. The ordering is stated in `log` output and the Home.
4. **Composer (M-04 to M-07).** M-04 chooses between a local `src/composer.mjs` and the existing host proxy (`cli.mjs:106-114`). If local: candidates from SSSS content, batched placement within 32k context, catalog validation, deterministic fallback, and a `layout_blueprint` record and event. The frontend-designer plugin supplies catalogs and renders.
5. **Python client (M-08).** A generated, dependency-free client with a key-resolver hook, mirroring `src/client.mjs` and the gate contract.
6. **Eval and find (M-10, M-11).** `decision eval` reads the reference `cases.json` and reports agreement per suite. `decision find` follows the `find-decision-points` audit.

## Boundaries

- The host owns discovery, install, dispatch, effect authorization, the dashboard and `/api/ui-chunks/compose`.
- This repository owns the capability implementation, extension declarations and Home.
- AI Models owns profiles and credit incidents. Auth owns credentials. Operator Alerts owns delivery.
- The Quickstart material is preserved under `docs/projects/archived/DECISION_QUICKSTART/` and linked from `README.md`.

## Ordering invariants

M-04 precedes M-05 to M-07. M-01 and M-02 precede M-12 and M-13. M-08 precedes M-09. All code tasks precede M-14 and M-15. B-02 needs operator approval before any metered call.
