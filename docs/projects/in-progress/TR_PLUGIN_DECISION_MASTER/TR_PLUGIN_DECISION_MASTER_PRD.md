---
type: project_document
title: TR_PLUGIN_DECISION_MASTER — PRD
description: Requirements for the remaining Decision plugin work, derived from the master audit.
timestamp: 2026-12-05T00:00:00Z
tags: [project-management, prd, decision]
---

# TR_PLUGIN_DECISION_MASTER — PRD

> **Derived from**: [Audit](TR_PLUGIN_DECISION_MASTER_AUDIT.md) (Complete)

## Goal

Finish the Decision plugin (`id: decision`, 0.4.5): typed decisions with confidence gates, fallbacks, a native SSSS ledger, a native Home, and the UI composer, then prove it through the real host. Archived source projects: DECISION_PLUGIN, DECISION_QUICKSTART.

## Requirements

| ID | Requirement | Audit finding | Master task |
|---|---|---|---|
| R-1 | The manifest distinguishes recorded writes and metered provider use from reads, and the host authorizes them accordingly | F-2 | M-01 |
| R-2 | A real decision produces one queryable, validated event through the host operation path. Denied or malformed operations write nothing, and restart and replay preserve results | F-1 | M-02 |
| R-3 | `log` returns the newest events up to the limit and states its ordering | F-3 | M-03 |
| R-4 | One owner and design for the composer is recorded: a local `src/composer.mjs` or the host endpoint | F-4 | M-04 |
| R-5 | `decision compose` accepts `--from`, `--catalog` and `--target html\|json-render\|ssss-app`, validates the blueprint against the catalog, and records `layout_blueprint` and an event | F-4 | M-05 |
| R-6 | Composition works with no model through a deterministic template | F-4 | M-06 |
| R-7 | A real vault page composes to a valid blueprint in under 1 s live | F-4 | M-07 |
| R-8 | A dependency-free Python client with a key-resolver hook exists, and the reference app tests pass against it | F-5 | M-08, M-09 |
| R-9 | `decision eval` scores suites in the reference `cases.json` format. `decision find` lists decision points | F-5 | M-10, M-11 |
| R-10 | The Home shows real responses, abstention and fallback with provenance, and unavailable stays unavailable | PIC-047 | M-12, M-13 |
| R-11 | The exact tree passes the Mac mini gates and a clean-brain install | — | M-14, M-15 |
| R-12 | Manifest, package and docs agree and a rollback plan and packaging excludes are documented | — | M-16 |
| R-13 | Live provider evidence is recorded separately from unit tests and only after operator approval | Hold | B-02 |
| R-14 | Push and npm publication happen only with operator authorization | Hold | B-01 |

## Constraints

- No product mock, stub, fixed success or simulated metric is a delivered capability. Test fixtures stay in tests.
- Provider, model and credential selection come from AI Models profiles and Auth, never hardcoded. Only `openai` and `openrouter` are supported.
- Shipped code names no app or host path (white-label scan in the push skill).
- Docs-only changes need no version bump.

## Out of scope

Anything owned by another repository (host effect vocabulary, dashboard, reference app) is a named dependency, not work in this repo.
