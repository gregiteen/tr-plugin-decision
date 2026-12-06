---
type: project_document
title: DECISION_PLUGIN — PRD
description: Requirements for a white-label Total Recall decision plugin built on System One decision models (TypeSafe Jev via OpenRouter).
timestamp: 2026-09-30T00:00:00Z
tags: [project-management, prd, total-recall, plugins, decision, jev]
---

# DECISION_PLUGIN — PRD

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress — corrections and acceptance pending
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

## 2026-09-30 evidence and correction scope

This reconciliation supersedes earlier readiness claims wherever they conflict. The five canonical documents remain tracked in this repository. Source inspection covered the manifest, CLI, relevant modules and tests at HEAD `a30a25d` plus the current worktree; pre-existing concurrent implementation edits were preserved. No implementation changed and no external-repository tests ran during this documentation review. An implementation checkbox means code exists, not that live behavior has been certified.

The Total Recall host owns discovery, installation and dispatch; this repository owns the capability implementation, extension declarations and functional UI. Central static previews are currently unwired; their fabricated displays must not be attributed to a working plugin runtime. No product mock, stub, placeholder, fixed success or simulated metric is an acceptable delivered capability. Synthetic fixtures remain appropriate inside tests. Missing configuration and unavailable services must report non-success explicitly.

The September handoff and showcase work are archived in Total Recall under `docs/projects/archived/consolidated-into-tr-core-plugin-split/PLUGIN_IMPLEMENTATION_CORRECTIONS/` and `PLUGIN_SHOWCASE_UI/`. Current host coordination lives in `docs/projects/in-progress/TOTAL_RECALL_LAUNCH_PLAN/`.

### Required outcomes and acceptance

- **PIC-044:** Register owned extension primitives in the live host and persist decisions via validated SSSS operations with authorization, idempotency and audit. Acceptance: Real decision produces a queryable validated event once; denied/malformed operation writes nothing; restart and replay preserve results.
- **PIC-045:** Use canonical recursive serialization preserving all nested values and array ordering. Acceptance: Different nested values produce different hashes; equivalent objects with reordered keys produce identical hashes; arrays retain order.
- **PIC-046:** Use the canonical SSSS frontmatter parser and full schema validation; reject null maps, non-finite thresholds and invalid choice options. Reconcile package/manifest version mismatch. Acceptance: Documented nested YAML round-trips unchanged; malformed maps/options/gates return validation errors without throws or persistence; package and manifest agree.
- **PIC-047:** Build UI from real question sets, decisions, gates and recorded outcomes; finish composer/Python/eval scope before claiming overall completion. Acceptance: Actual model response confidence and abstention render with provenance; unavailable model stays unavailable; validated blueprint contains only supplied content; mocked HTTP tests remain test-only and live probe evidence is separate.

Users must be able to perform the capability through an installed plugin surface, with real loading, empty, permission, error and recovery states. Durable configuration and records use plugin-owned SSSS primitives through the host operation contract. Reports are projections and must show provenance. A catalog entry, export bundle or passing mocked contract test alone does not establish readiness.

### FR-Legacy: Legacy Code & Template Eradication
- Eradicate legacy copied template markup including metric strips, terminal deck readouts, and card layout wrappers.
- Prohibit simulated metrics or synthetic interval timers; all values must derive from authentic host execution channels.
- Enforce full design token integration declared in the design specification.

## Decision CLI and provider acceptance — 2026-11-05

**D-R1.** Enforce typed question sets, complete nested-state identity and provider eligibility before invocation. Declare the write effect of recorded decisions and enforce the external/paid-call boundary for test and run. Reject invalid input without provider or state changes.

**D-R2.** In JSON and human output, provider response, failure, fallback, confidence and abstention must remain distinguishable. Report documented outcome codes consistently and persist only validated decision events. Composer and consumer clients remain tied to the existing tracked acceptance.

**D-R3 (D-B03).** A decision requires an explicit model and an Auth-managed `DECISION_MODEL_API_KEY` on the selected host. Reject arbitrary endpoint overrides, redirects and cross-origin retries before transmitting credentials.

- Support durable provider model and credential source configuration. Reuse the host Auth key by reference and expose provider evidence for an actual page request.

## Native Home and SSSS blocks — 2026-11-08

**H-R1.** The plugin ships a native Home (`ui.home`) that answers, from its own JSON operations: is a model selected and is the decision key listed in Auth; which question sets exist, with their questions, gates and fallback; what decisions were recorded, with outcome and provenance.

**H-R2.** On open the Home runs only reads: `status`, `sets list` and `log`. `run`, `test`, `sets validate` and `compose` run only when the operator clicks. Provider and Jev calls never start on load.

**H-R3.** Every result keeps provider answer, abstention, set fallback and failure distinct. A non-zero exit that carries JSON is shown as that outcome, not as unavailable. Missing values render as a dash. With no host, the Home says so and offers no action.

**H-R4.** Model ids, endpoint hosts and credential values never appear in the Home.

**H-R5.** One portable SSSS block per declared operation under `ui/chunks/<operation>.md`, in the exact `ui-chunk:chunk` format: scriptless raw HTML, no inert controls or fake bindings, styled from named `DESIGN.md` tokens, with `data` paths limited to verified output.

**H-R6.** `plugin.json` points to the native Home and root `DESIGN.md`. The package ships these files and all six chunks. Remove legacy card declarations, aliases and assets. Declare the existing Auth CLI reuse and preserve the credential source, all Decision operations and the composition path.

## Registered brain targets

An agent can pass `--brain <id>` to publish into one registered workspace. The dashboard returns a link to that target.

## Named workspace pages

Agents can supply `--page <id>` and `--title <title>` together with an explicit `--brain <id>` to save a Jev composition as a named page. The command returns the host's saved-page link. Existing plugin Home callers retain their current destination and response.

PW-30. Prove an agent can author an additional relevant SSSS block, make it eligible to Jev through the brain pool, and verify a published named page with it.

## Default typed decisions

- D-DEFAULT-1. Resolve the AI Models `decision/default` primary model and provider only when a caller, saved configuration and `DECISION_MODEL` supplied no model. An absent profile must exit 2 for inference and print its creation command.
- D-DEFAULT-2. Use the selected explicit Auth reference or a configured dedicated source, preserve existing dedicated OpenRouter keys and use the shared `OPENROUTER_API_KEY` by default. Keep explicit client callers working.
- D-DEFAULT-3. Prove one live smoke and one paired yes/no and choice decision, recording the actual endpoint, returned model, latency, confidence and reported cost. Verify the Git consumer separately.

## Exported Decision defaults and safe failure follow-up

D-DEFAULT-4. An exported `requestDecision` call that omits the model resolves the same configuration, AI Models primary, and Auth credential as the CLI. Explicit model, provider, API key, and transport options retain their behavior. D-DEFAULT-5. Every recognized failure reachable through `decision run` gets a safe code and diagnostic. Unexpected run errors get a fixed message.

## Decision profile fallback chain

D-DEFAULT-6. Default SDK and CLI inference try supported `decision/default` targets in profile order and return the first typed answer. Status lists the chain. Explicit targeting, setup diagnostics, and CLI exit codes retain their existing behavior.

D-DEFAULT-7. Release a matching manifest and package version, then install, configure, and verify the release on the Mac mini and cloud node.

## AI Models integration AIM-13

Report live OpenRouter HTTP 402 and OpenAI `credit_balance_exhausted` responses with the selected Auth key name. Retain typed decision results, fallback behavior and existing public signatures.

## Partial Responses and Action Eligibility — 2026-12-06

**D-B04 (P1).** A partial provider response remains available as evidence, but it cannot authorize an action when a requested mutation-critical answer is absent or lacks real confidence. Choice and score adapters must preserve missing confidence as null rather than manufacture confidence 1. An unanswered requested key must be explicit and ineligible; the aggregate CLI `act` signal must be false unless every requested key has an answer with finite confidence that meets its configured gate.

Acceptance:

- A public `decision run --json` response with one answered key and one unanswered key preserves the answered value, reports the missing key as unanswered and ineligible, and returns aggregate `act: false`.
- A choice or score answer without provider confidence remains inspectable with `confidence: null` and `act: false`; it cannot raise the aggregate action signal.
- A complete response with real confidence meeting all gates retains the existing positive result.
- OpenRouter and OpenAI adapter tests cover absent confidence. The public CLI boundary tests use offline fixtures and make no live provider call.
- The shipped Decision skill documents partial answers, missing confidence and the requirement to verify every mutation-critical answer before acting.
