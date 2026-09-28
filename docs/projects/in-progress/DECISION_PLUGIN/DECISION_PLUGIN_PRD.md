---
type: project_document
title: DECISION_PLUGIN — PRD
description: Requirements for a white-label Total Recall decision plugin built on System One decision models (TypeSafe Jev via OpenRouter).
timestamp: 2026-09-28T00:00:00Z
tags: [project-management, prd, total-recall, plugins, decision, jev]
---

# DECISION_PLUGIN — PRD

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress
> **Author**: Claude (Opus 5.5) with Greg Iteen
> **Date**: 2026-09-28

## Problem

Apps make many small decisions (classify, route, dedupe, gate an action). Generative models are slow, costly and return prose that has to be parsed. Dabber CRM replaced these with Jev typed decisions and it works; every other app and plugin would have to copy that code by hand.

## Goal

One plugin that gives any Total Recall project, app or plugin typed decisions with the Dabber CRM guarantees: model id from settings, keys from the secrets store, confidence gates, a fallback that behaves exactly like the old path, recorded outcomes, and tests that never call the API.

## Users

- Agents in a repo: ask a decision from the CLI, find decision points, tune gates.
- App developers: a small client library (Node, Python) generated into their app.
- Other plugins: frontend-designer (renders blueprints this plugin composes), code-quality (triage), phone/text/email (intent, urgency, opt-out), domains (routing).

## Requirements

1. **Client.** `decide(state, questions) → Decision | null` in Node and Python, same wire format as the reference app, 10 s timeout, never throws into the caller.
2. **Settings.** Model id, endpoint and per-call cost ceiling are settings (plugin config schema); unset model → `null`.
3. **Keys.** Resolved from the Total Recall secrets store by provider tag (OpenRouter), or an app-supplied resolver (per-user keys); never printed, logged or passed in argv.
4. **Question sets as SSSS documents.** `decision_questions` documents (id, questions, gates per outcome, fallback, owner) validated on write; apps and plugins ship their own.
5. **Gates in data, enforced in code.** Each outcome has a threshold; below it the result is `abstain` and the caller's fallback runs.
6. **Records.** Every decision appends an SSSS event: question set, labels, confidences, model version, cost, latency, input hash (not raw state unless the set opts in).
7. **CLI.** `total-recall decision status`, `decision run --state <json|file> --questions <json|file|set-id>`, `decision test` (live probe), `decision compose`, `decision model show|set`, `decision sets list|show|validate`, `decision log [--set] [--since]`, `decision eval <suite>`, `decision find` (audit a repo for decision points). All with `--json` and stable exit codes.
8. **Evals.** Suite format compatible with the reference app's `cases.json`; `decision eval` reports agreement per suite and flags gate changes.
9. **Composition.** `decision compose --from <SSSS doc or dir> --catalog <file> [--target html|json-render|ssss-app]` selects, orders and places catalog candidates from the documents' frontmatter and returns a validated layout blueprint (no invented content; missing content is reported). Each run is recorded as a `layout_blueprint` record. A deterministic template is the fallback when the model is unavailable.
10. **White-label.** No app, brand or person names in shipped code; publisher The Workshop Collective LLC; MIT.
11. **Adoption.** The reference app can switch to the generated client without behavior change (same tests pass).

## Non-goals

- Generating text. Copy comes from SSSS content or a generative model.
- Rendering and design tokens (frontend-designer plugin); this plugin returns the blueprint.
- A hosted service; everything runs with the user's own key.

## Success criteria

| # | Criterion |
|---|---|
| S1 | Node and Python clients pass the same contract tests (mocked HTTP): answer, low confidence, HTTP error, timeout, bad body, no model, no key. |
| S2 | `decision ask` with a real key returns typed answers and appends one SSSS event; with no key it exits non-zero with a clear message and writes nothing. |
| S3 | A question set with a malformed criteria/gate is rejected on write. |
| S4 | The reference app's decision tests pass unchanged against the generated Python client. |
| S5 | `decision eval` reproduces the reference app's suite results within one case. |
| S6 | White-label scan of shipped files finds nothing. |
| S7 | `decision compose` builds a valid blueprint for a real SSSS page in under 1 s on the live model, and the fallback builds one with no model. |
