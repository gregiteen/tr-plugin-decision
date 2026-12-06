---
type: project_document
title: DECISION_PLUGIN — Development Plan
description: Phased plan for the Total Recall decision plugin.
timestamp: 2026-09-30T00:00:00Z
tags: [project-management, development-plan, total-recall, plugins, decision, jev]
---

# DECISION_PLUGIN — Development Plan

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress — corrections and acceptance pending
> **Author**: Claude (Opus 5.5) with Greg Iteen
> **Date**: 2026-09-28

All tests and gates run on the Mac mini. Tests mock HTTP; one live probe per phase with a real key from the secrets store.

1. **Phase 1 — Core client (Node).** Port the reference client: request/response, typed accessors, timeout, `null` on failure, gates, settings schema, key resolution from the secrets store. Contract tests for every failure path. **Done when:** S1 (Node half) passes and `decision probe` answers live.
2. **Phase 2 — Question sets and records.** `decision_questions` type + validation, `decision_made` events, `decision ask`, `decision sets`, `decision log`. **Done when:** S2 and S3 pass.
3. **Phase 3 — Python client and adoption.** Generated Python client with a key-resolver hook; run the reference app's decision tests against it. **Done when:** S1 (Python half) and S4 pass. Switching the reference app over is its own change in that repo.
4. **Phase 4 — Evals and discovery.** `decision eval` on the reference suite format; `decision find` packaging the `find-decision-points` audit. **Done when:** S5 passes.
5. **Phase 5 — Composer.** `src/composer.mjs` and `decision compose`: candidates from real SSSS content, batched placement decisions within the 32k context, catalog validation, `html`/`json-render`/`ssss-app` export, deterministic fallback, `layout_blueprint` records. **Done when:** S7 passes on a real vault page and the frontend-designer plugin renders the blueprint.
6. **Phase 6 — Release.** White-label scan, manifest install check, version bump, tag, push per the repo push skill. **Done when:** S6 passes and `plugin install <git url>` works in a clean brain.

## 2026-09-30 evidence and correction scope

This reconciliation supersedes earlier readiness claims wherever they conflict. The five canonical documents remain tracked in this repository. Source inspection covered the manifest, CLI, relevant modules and tests at HEAD `a30a25d` plus the current worktree; pre-existing concurrent implementation edits were preserved. No implementation changed and no external-repository tests ran during this documentation review. An implementation checkbox means code exists, not that live behavior has been certified.

The Total Recall host owns discovery, installation and dispatch; this repository owns the capability implementation, extension declarations and functional UI. Central static previews are currently unwired; their fabricated displays must not be attributed to a working plugin runtime. No product mock, stub, placeholder, fixed success or simulated metric is an acceptable delivered capability. Synthetic fixtures remain appropriate inside tests. Missing configuration and unavailable services must report non-success explicitly.

The September handoff and showcase work are archived in Total Recall under `docs/projects/archived/consolidated-into-tr-core-plugin-split/PLUGIN_IMPLEMENTATION_CORRECTIONS/` and `PLUGIN_SHOWCASE_UI/`. Current host coordination lives in `docs/projects/in-progress/TOTAL_RECALL_LAUNCH_PLAN/`.

### Active correction work

- [ ] **PIC-044 (P1)** Register owned extension primitives in the live host and persist decisions via validated SSSS operations with authorization, idempotency and audit. Verify: Real decision produces a queryable validated event once; denied/malformed operation writes nothing; restart and replay preserve results.
- [ ] **PIC-045 (P1)** Use canonical recursive serialization preserving all nested values and array ordering. Verify: Different nested values produce different hashes; equivalent objects with reordered keys produce identical hashes; arrays retain order.
- [ ] **PIC-046 (P1)** Use the canonical SSSS frontmatter parser and full schema validation; reject null maps, non-finite thresholds and invalid choice options. Reconcile package/manifest version mismatch. Verify: Documented nested YAML round-trips unchanged; malformed maps/options/gates return validation errors without throws or persistence; package and manifest agree.
- [ ] **PIC-047 (P1)** Build UI from real question sets, decisions, gates and recorded outcomes; finish composer/Python/eval scope before claiming overall completion. Verify: Actual model response confidence and abstention render with provenance; unavailable model stays unavailable; validated blueprint contains only supplied content; mocked HTTP tests remain test-only and live probe evidence is separate.

### Final verification and release closure

- [ ] Export this exact worktree to the Mac mini and run `npm test` plus configured conformance/quality gates as bounded background jobs; retain command, revision, counts and failure evidence.
- [ ] Install in a clean brain and verify declared commands/UI and extension registration against real host dispatch and persistence.
- [ ] Walk through actual UI actions, failure/recovery, state persistence after restart and real output provenance; eliminate central fake preview dependencies.
- [ ] Record any live provider probe separately from synthetic unit tests; verify durable records and remove synthetic runtime artifacts.
- [ ] Reconcile manifest/package/docs, document rollback and packaging excludes, and check each correction only after its acceptance evidence exists.

Verification log, 2026-09-30: source/doc inventory only; no fresh external HEAD suite or live certification.

## Decision CLI and provider acceptance — 2026-11-05

1. Fix the existing PIC-044–PIC-046 persistence, hash and parser items together with effects and exit contracts. Reproduce with distinct nested state, invalid YAML, missing auth and provider errors.
2. Verify genuine outcomes and valid fallback/abstention through the installed CLI and scoped SSSS host. Obtain a separately authorized bounded test-account receipt for live model behavior.
3. Verify native Home and the existing composer/client/eval scope against those same results.

4. Remove multi-store credential probing, require a configured model and reject unsafe endpoints. Verify using captured Auth and HTTP fixtures. Verify canonical frontmatter, recursive state hash and abstention through the owner CLI before any live inference.

- Add model and credential source settings, read through the installed Auth owner and verify the configuration, scope and typed choice response.

## Native Home and SSSS blocks — 2026-11-08

1. Root `DESIGN.md` with YAML token frontmatter (`colors`, `typography`, `rounded`, `spacing`, `components`) in the plugin's violet palette, and the recipes the Home and chunks name.
2. `ui/home.js` `<tr-decision-home>`: setup, question sets, decision log, smoke test and compose sections. Reads on open, mutations on click, rejection bodies parsed.
3. `ui/chunks/{status,run,sets,compose,log,test}.md`, hand-written, `panel: home`, `data` limited to the audited paths.
4. `plugin.json` `ui.home`, `ui.design_tokens`, `home` panel element. `package.json` `files` adds `DESIGN.md`.
5. Remove the legacy card declaration, face metadata, module and duplicate palette. Update the README and retain Auth, native Home, all operation names and the six chunks. Declare the Auth CLI use verified in `auth-client.mjs`.
6. Update `test/ui-home-chunks.test.mjs` to assert that the card is absent and retain coverage of the manifest, design, chunks and Home behavior.
7. Run the owner suite, pinned creator recorder, installed chunk coverage and local package dry run on the Mac mini. The host track owns live Jev verification.

## Registered brain targets

Declare and forward the optional argument. Keep the omitted argument behavior and rerun the owner CLI suite against the updated host.

## Named workspace pages

1. Add the named destination flags to the compose parser, command help and manifest. Keep the previous request shape when both flags are omitted.
2. Update the compose SSSS block with both destinations and keep its existing output bindings.
3. Verify the request contract for Home and saved-page calls and reject incomplete named destinations before contacting the host. Run the owner suite and installed chunk coverage on the Mac mini.

4. PW-30. Author a targeted workflow audit block, verify its installed owner contract, add it to Global Brain, and verify live Decision publication and exact revision readback.

## Default typed decisions

1. Implement the AI Models profile lookup and Auth credential selection at the Decision CLI entry point. Keep explicit model and provider handling and cover the missing-profile message and exit code.
2. Align manifest, schema, README and owner skill. Inspect the actual OpenRouter response and prove both live call shapes using the shared Auth key.
3. Run the full owner gate and white-label and manifest checks, verify the Git proposal together with the Git owner, then bump, tag, push and refresh the shared install.

Run the staged source in an isolated directory with `npm ci` so test imports prove they can bind the pinned host without a neighboring checkout.

## Exported Decision defaults and safe failure follow-up

Move CLI configuration and Auth resolution into a shared module. Have a model-less exported client use it, retaining the existing null-on-unavailable client contract. Give the run path a closed list of safe failure codes. Cover shared defaults, explicit caller behavior, and coded errors, then run the full Mac mini gate and verify the installed runtime module and CLI.

## Decision profile fallback chain

1. Read the ordered supported AI Models targets and use one executor for default CLI and SDK inference.
2. Exercise primary success, missing credentials, rejected configuration, HTTP failure, exhausted chains, and explicit targeting with the offline CLI fixture. Update the status, help, README, and shipped skill.
3. Run the Mac mini gates, release the plugin, and verify the installed versions, ordered profiles, and live smoke results on both nodes.

## AI Models integration AIM-13

Preserve the resolved credential label, add the in-process reporter to both response paths, test filtering and fallback, and run the Decision gates and release verification on the Mac mini.

## Lesson Review — D-B04 (2026-12-06)

1. Update OpenRouter and OpenAI response adapters so absent or invalid choice/score confidence stays null; update `Decision.confidence()` to return no confidence instead of 1.
2. Extend gate evaluation with requested keys. A missing answer or non-finite/out-of-range confidence is explicitly ineligible, and the aggregate action signal fails closed. Keep returned partial values inspectable in the CLI JSON response.
3. Add offline adapter coverage for choice and score confidence omissions on both providers, plus a public `decision run --json` boundary test for partial answers and missing confidence. Update the shipped Decision skill to document the contract. Preserve the complete, confident answer success case.
4. Run the focused regression and `npm test` in place on the Mac mini; record actual output and exit status in the tracker. No live provider call is required.
