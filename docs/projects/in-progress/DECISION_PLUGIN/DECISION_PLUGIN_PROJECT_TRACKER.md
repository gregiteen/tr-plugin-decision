---
type: project_document
title: DECISION_PLUGIN — Project Tracker
description: Task checklist for the Total Recall decision plugin.
timestamp: 2026-09-30T00:00:00Z
tags: [project-management, tracker, total-recall, plugins, decision, jev]
---

# DECISION_PLUGIN — Project Tracker

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress — corrections and acceptance pending
> **Author**: Claude (Opus 5.5) with Greg Iteen
> **Date**: 2026-09-28

---

## ✅ Phase D: Discovery
- [x] [Audit](DECISION_PLUGIN_AUDIT.md) — reference app client, 15 call sites, tests, eval suite, global skill, core gaps (S)
- [x] [PRD](DECISION_PLUGIN_PRD.md) (S)
- [x] [Architecture](DECISION_PLUGIN_ARCHITECTURE.md) (S)
- [x] [Development plan](DECISION_PLUGIN_DEVELOPMENT_PLAN.md) (S)
- [x] Repo scaffold: SSSS vault + conformance test, `plugin.json`, honest CLI stub, skill, push skill, project brain (S)

## ✅ Phase 1: Core client (Node)
- [x] `core/client.mjs`: request, 10 s timeout, answers validation, `Decision` accessors, `null` on any failure (M)
- [x] Gate evaluator (`act`/abstain per outcome, `*` default) (S)
- [x] `config.schema.json`: model, endpoint, timeout_ms, cost_ceiling_usd, key_ref (S)
- [x] Default endpoint Decisions API; one retry on System One API when the default is gone (404/405/410) or malformed; record which answered (S)
- [x] Key resolution from the Total Recall secrets store (provider tag `openrouter`); never printed (S)
- [x] Contract tests: answer, low confidence, HTTP error, timeout, bad body, no model, no key (M)
- [x] `decision test` live smoke test (S)

## ⏳ Phase 2: Question sets and records — acceptance reopened 2026-09-30
- [ ] `decision_questions` full SSSS parser and validation acceptance; code exists but PIC-046 remains open (M)
- [ ] `decision_made` event through the host operation path; current direct JSONL writer and shallow state hash require PIC-044/PIC-045 corrections (M)
- [x] `registry/extensions/decision.json` declaring `decision_questions`, `decision_made`, `layout_blueprint`, `decision_eval` (S)
- [x] `decision status|run|sets list|show|validate|log`, `--json`, exit codes 0–4 (M)

## ⏳ Phase 3: Python client and adoption
- [ ] Generated dependency-free Python client with key-resolver hook (M)
- [ ] Reference app decision tests pass against it (S4) (M)

## ⏳ Phase 4: Evals and discovery
- [ ] `decision eval` over the reference `cases.json` format; agreement per suite (M)
- [ ] `decision find` from the `find-decision-points` audit (S)
- [x] Endpoint check: both `/api/alpha/decisions` and `/api/v1/systemone` answer identically (live, 2026-09-28); no drift to fix (S)

## ⏳ Phase 5: Composer
- [ ] `src/composer.mjs`: candidates from real SSSS content, batched placement decisions within 32k context, catalog validation (M)
- [ ] `decision compose --from --catalog --target html|json-render|ssss-app`, `layout_blueprint` record + event (M)
- [ ] Deterministic template fallback with no model (S)
- [ ] Benchmark on a real vault page: valid blueprint, under 1 s live (S7) (S)

## ✅ Phase 6: Release & Card Overhaul
- [x] White-label scan, manifest install check, version, tag, push (S)
- [x] Rebuild card face: eradicate "Arbiter" branding, replace `#card-out` with structured question sets view and smoke test
- [x] Enforce model name privacy invariant ("Field Copilot Engine")
- [x] All 40 unit and contract tests passing

---

## ✅ Phase 5: Live Visual Inspection & Release Gate
Goal: Verify live visual rendering on dark dashboard and obtain release approval.

- [x] Inspect card rendering on dark dashboard at 360px mobile viewport
- [x] Inspect card rendering on dark dashboard at 768px tablet viewport
- [x] Inspect card rendering on dark dashboard at 1280px desktop viewport
- [x] Confirm complete eradication of legacy template code and simulated state
- [ ] Await operator authorization for git push and npm package publication

---

## Action Log

| Timestamp | Actor | Action | Outcome | Evidence |
|---|---|---|---|---|
| 2026-09-28T00:00:00Z | Claude Opus | Project inception and tracker authoring | Complete audit, PRD, architecture, plan | `docs/projects/in-progress/DECISION_PLUGIN/` |
| 2026-11-05T13:22:00Z | Antigravity | Rebuild card face and eradicate Arbiter cutesy branding | Canonical Decisions title, live question set cards, smoke test | `ui/card.js`, 40/40 tests pass |

## Verification Log
- 2026-09-28: Scaffolded (project id `79c7d5a5-3a7a-4d9d-918e-98a95aa5fbd9`). Two sessions wrote the discovery docs in parallel; merged into this set, composer kept in this plugin.
- 2026-09-30: Earlier Phase 2 implementation report (acceptance reopened by the reconciliation below). Enhanced `validateQuestionSet` with full criteria shapes, gate threshold validation, id format and question type enforcement. `recordDecisionEvent` now validates required fields and throws on missing. `readDecisionEvents` supports `set`, `since`, `limit` filters. `hashState()` for deterministic SHA-256 of state. Registry extension updated with `decision_eval`, `decision_eval_run`, `layout_composed`, `config_properties`, `optional_fields`. CLI implemented: `status`, `run` (--state, --questions, --set), `sets list|show|validate`, `log` (--set, --since, --limit), `test`. All 27 tests pass.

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

- [ ] D-B01. Complete PIC-044/PIC-045 and distinguish recorded writes and provider usage from reads in the manifest and host authorization.
- [ ] D-B02. Complete PIC-046/PIC-047. Verify abstention exits, fallback provenance, question validation, native Home parity and the remaining composer/client/eval proofs.
- [x] D-B03. Verify one Auth store and declared key, explicit model selection, endpoint boundaries, and native ledger writes using isolated credentials and transport.
- [x] D-B04 (P1). Preserve partial answers as inspectable evidence, make unanswered or unconfident items ineligible, and require all requested mutation-critical answers to pass before the CLI can signal `act: true`. Cover OpenRouter/OpenAI choice and score adapters, the public CLI boundary, and the shipped Decision skill.

## Action Log

| Timestamp (UTC) | Agent | Action | Outcome | Evidence |
| --- | --- | --- | --- | --- |
| 2026-11-05T22:29:09Z | Codex | Audited the current plugin backend and CLI, ran the owner suite on the Mac mini, and updated the five project documents in order | 40 Node tests passed, exit 0. Runtime acceptance remains open. | [Audit](DECISION_PLUGIN_AUDIT.md) |
| 2026-11-05T23:48:21Z | Codex | Selected one declared Auth credential and an explicit model, constrained endpoints, fixed fallback and abstention exits, and verified canonical question parsing, recursive hashing and native SSSS decision events. | Disposable Mac mini `npm test` exit 0. 41 tests passed. Provider calls, deployed ledger and consumer acceptance remain open. | `cli.mjs`, `src/client.mjs`, `src/store.mjs` |

- [ ] Verify real Jev composition from the preview with its configured Auth reference.

## Native Home and SSSS blocks — 2026-11-08

- [x] H-01 audit of host frame contract and verified `--json` paths (S)
- [x] H-02 root `DESIGN.md` tokens (S)
- [x] H-03 `ui/home.js` native Home (M)
- [x] H-04 six `ui/chunks/*.md` blocks (M)
- [x] H-05 manifest `ui.home`, `ui.design_tokens`; package ships `DESIGN.md` (S)
- [x] H-06 retire the legacy card and declare Auth CLI reuse (S)
- [x] H-07 `test/ui-home-chunks.test.mjs` (S)
- [x] H-08 owner suite, pinned creator checks, installed chunk coverage and package listing on the Mac mini
- [ ] H-09 rendered walkthrough in the dashboard with a real host
- [ ] H-10 follow-up: `log` returns oldest events first (audit H-03), CLI change

| Timestamp (UTC) | Agent | Action | Outcome | Evidence |
| --- | --- | --- | --- | --- |
| 2026-11-08T08:12:00Z | Claude (Opus 5.5) | Audited the host frame contract and CLI output, wrote native Home, DESIGN.md, six chunks, manifest UI fields, card corrections and tests | Files written in the owner worktree. Tests not run here; no shell. No provider, Jev or network call made. | `ui/home.js`, `ui/chunks/`, `DESIGN.md`, `test/ui-home-chunks.test.mjs` |
| 2026-11-08T21:47Z | Codex | Retired the card and verified the linked Decisions Home | Mac mini tests passed 46/46. Candidate inventory exposed all six operations and six page blocks. Pinned recorder passed 19 checks with one standalone-scaffold advisory. Offline pack listed 23 files, including native Home, root design and all six blocks. Live Jev verification belongs to the host track. | `plugin.json`, `test/ui-home-chunks.test.mjs` |

## Registered brain targets

- [ ] Add and verify `decision compose --brain <id>`.

## Named workspace pages

- [x] Extend the Decision compose CLI and SSSS block for a named page in an explicit brain.
- [x] Verify the named and legacy CLI requests plus owner test and chunk coverage.

### Action Log

| Timestamp (UTC) | Agent | Action | Outcome | Evidence |
| --- | --- | --- | --- | --- |
| 2026-11-08T22:42Z | Codex | Audited the compose request, parser and owner suite before the named destination work | Confirmed the existing brain selector and all 46 owner tests passed on the Mac mini | `cli.mjs`, `plugin.json`, `npm test`, installed chunk coverage |
| 2026-11-08T22:44Z | Codex | Added the named destination flags, manifest help, SSSS compose guidance and CLI request coverage | All 48 owner tests passed on the Mac mini. Installed Decision retains six covered operations and no chunk diagnostics. The offline package includes all updated runtime files and the README. | `cli.mjs`, `plugin.json`, `ui/chunks/compose.md`, `test/phase2.test.mjs`, `README.md` |

- [x] PW-30. Verify real Jev publication with an agent-authored block, plus exact placement and revision readback in the preview.

2026-11-08. The authenticated browser runner confirmed configured Decision and the Auth credential. The workspace accepted `decision:installed-workflow-audit`. Live Jev selected that exact new block and published `installed-plugin-audit` with confidence 0.99. The Creator's exact placement command added `auth:access-overview` and read back both ordered keys at revision `9dab35d93369869964f009e36c99fb4f6050abebdd94ba973d0bb5974f428099`.

## Owner connection report (PW-03 / G6)

- [x] Declare a `connections` runtime module that reports status, authentication method and last checked time from the decision ledger only.
- [x] Verify real ledger receipts through the host validator, with no network, credential read or write.

### Action Log

| Timestamp (UTC) | Agent | Action | Outcome | Evidence |
| --- | --- | --- | --- | --- |
| 2026-11-15T23:40Z | Claude | Audited the decision ledger and host contract, then added `src/connections.mjs` and the `runtime.modules.connections` declaration (0.4.0) | Answered decisions report connected, recorded fallbacks report failed, an empty ledger reports unknown with method api-key. Owner suite passes 60 tests, including real ledger receipts through the host validator | `src/connections.mjs`, `test/connections.test.mjs`, `npm test` |
| 2026-11-15T23:58Z | Claude | Required the producer receipt shape in `readConnection` (model plus HTTPS endpoint for a provider answer; model, endpoint and fallback marker for the fallback row; string decision id, boolean act) and moved the CLI's two ledger rows into `providerDecisionEvent` and `fallbackDecisionEvent` | Incomplete, malformed and mixed rows are ignored and never read as connected. Stubbed OpenRouter and OpenAI successes yield connected, a stubbed 500 plus the fallback row yields failed. No live calls. Owner suite passes 64 tests | `src/connections.mjs`, `src/store.mjs`, `cli.mjs`, `test/connections.test.mjs`, `npm test` |

## Default typed decisions

- [x] D-DEFAULT-1. Reproduce the failure and confirm the host configuration path.
- [x] D-DEFAULT-2. Implement AI Models and Auth resolution with explicit caller coverage.
- [x] D-DEFAULT-3. Verify live Jev, the full tests and gates, and the released install.
- [x] D-DEFAULT-4. Share default configuration with the exported client and verify explicit callers.
- [x] D-DEFAULT-5. Provide safe Decision run diagnostics and verify Decision 0.4.2 after installation.

- [x] D-DEFAULT-6. Implement and test the ordered Decision profile chain.
- [x] D-DEFAULT-7. Release and verify on the Mac mini and cloud node.

### Action Log

| Timestamp (UTC) | Agent | Action | Outcome | Evidence |
| --- | --- | --- | --- | --- |
| 2026-12-01T08:37Z | Codex | Audited Decision, AI Models, Auth and the installed host | Decision showed no model or key, the AI Models default was absent, Auth listed the shared OpenRouter key only, and 64 tests passed. The host injects its persisted plugin record into `TR_PLUGIN_CONFIG`. The supported writer is `total-recall api plugins configuration-put decision --data '{"values":{...}}'`, backed by the authenticated dashboard configuration API and host record store. | `src/core/plugin-runner.mjs`, `src/server/routes/plugins.mjs`, `total-recall api list plugins`, `npm test` |
| 2026-12-01T08:44Z | Codex | Implemented default resolution and ran the Mac mini gate | 71/71 tests, SSSS validation, plugin-check, package dry run and isolated install all passed. Generalized one pre-existing repository name in a registry description and reran the white-label scan with zero matches. The configuration API read returned HTTP 403 with this shell’s dashboard connection. The default is stored directly by AI Models. | `total-recall code-quality run --tier full`, `total-recall plugin install`, `total-recall ai-models profile get` |
| 2026-12-01T08:44Z | Codex | Tested live OpenRouter Decisions | The chat router did not give a typed response. Saved `openrouter:typesafe/jev-1.14` as the profile primary. The live smoke answered with probability-derived confidence 0.99 at 310 ms and cost USD 0.000012558. A paired run returned yes (probability 0.83, no raw confidence) and billing (confidence 1, raw confidence present) at 305 ms and cost USD 0.00001491. Both reported `typesafe/jev-1.14-20261014` and `https://openrouter.ai/api/alpha/decisions`. | `decision test --json` and `decision run --json` with the staged runtime |
| 2026-12-01T08:46Z | Codex | Tested a clean copy of the staged source with its committed host pin | 10 test failures exposed an unexported host package path, previously covered by the sibling checkout fallback. The installed dependency separately advanced during the workspace sync. The release index retains its original pin and will resolve the exported native module. | `npm ci`, `npm test`, `require.resolve`, `src/ssss-store.mjs` |
| 2026-12-01T08:48Z | Codex | Re-ran the exact staged release against its pinned host | All 71 tests passed with no skips, including the host receipt validator. Plugin-check and SSSS engine conformance passed, with 17/17 CLI smoke checks and both 24/24 transport checks. The installed CLI’s paired live run also passed at 323 ms, with yes at 0.83, billing at 1.00 and cost USD 0.00001491. | `npm ci`, `npm test`, `npm run validate`, `total-recall decision run --json` |
| 2026-12-01T08:50Z | Codex | Verified Decision 0.4.1 from GitHub in the Mac mini shared plugin folder | Origin’s `main` and annotated `v0.4.1` tag resolve to `2b23b2efac997259c99c2da30b662847c76c00a1`. Installed code hashes match. Status listed the `decision/default` model and Auth key. OpenRouter served `typesafe/jev-1.14-20261014` through the alpha Decisions endpoint. Smoke confidence 0.98, 318 ms, USD 0.000012558. Paired call yes probability 0.82, billing confidence 1.00, 356 ms, USD 0.00001491. An isolated absent-profile run exited 2 and named the setup command. | `total-recall git ls-remote`, `total-recall plugin info decision`, `decision status`, `decision test --json`, `decision run --json` |
| 2026-12-01T08:56Z | Codex | Audited the exported client and CLI failure paths | D-DEFAULT-4 and D-DEFAULT-5 started. The installed model-less client returned null with no fetch. Invalid timeout exited 2 without an owner code. Shared configuration, fixed failure codes, explicit caller tests and installed proof are planned in the five project files. | `src/client.mjs`, `cli.mjs`, installed client and CLI |
| 2026-12-01T09:02Z | Codex | Validated the staged Decision 0.4.2 release | The clean source passed all 75 tests, its configured full gate, plugin-check, SSSS conformance, the white-label scan, package contents, and an isolated manifest install. OpenRouter answered a direct exported call with no model or key options using `typesafe/jev-1.14-20261014` at 0.99 confidence in 469 ms. Both owners agree on all 23 fixed failure codes. | `npm test`, `total-recall code-quality run --tier full`, `total-recall plugin install`, direct client probe |
| 2026-12-01T09:05Z | Codex | Verified shared Decision 0.4.2 after release | Origin main and v0.4.2 both resolve to `6ccccb5a9ae0b740e2f8b80b9b7b6ed8bea0a6a9`. The shared Git install matches the commit. Status showed `decision/default` and the Auth key. The CLI smoke returned confidence 0.98 in 296 ms at USD 0.000012558. The host-loaded exported client used no model or key arguments and returned yes at 0.79 probability and billing at 1.00 confidence in 304 ms at USD 0.00001449, on `typesafe/jev-1.14-20261014` via the OpenRouter alpha Decisions endpoint. A controlled explicit OpenAI call used the supplied model, provider and fixture key. | `total-recall decision status`, `decision test --json`, installed runtime client, `total-recall git ls-remote` |
| 2026-12-01T18:51Z | Codex | Audited and planned ordered Decision targets | The default resolver reads only the primary model. Recorded the SDK and CLI contract, cross-provider Auth handling, and two-node release checks. Reviewed the existing tracker update and matched Total Recall Brain 3.52.14 pin. | Five-file project, `src/config.mjs`, provider docs |
| 2026-12-01T18:55Z | Codex | Verified Decision 0.4.3 on the Mac mini | The full gate passed all three checks with zero findings. All 82 tests passed, including CLI and SDK profile fallback, target-specific Auth and endpoints, chain exhaustion, and status. SSSS passed 17/17 CLI smoke checks and both 24/24 transports. A temporary isolated plugin install reported a valid 0.4.3 manifest. | Mac mini code-quality report and isolated plugin info |
| 2026-12-01T19:05Z | Codex | Verified the Decision 0.4.3 release on the Mac mini and cloud node | Origin main and the annotated v0.4.3 tag resolved to `4b96fa2a4a57f842e51ed5d33cdb8bee59e775aa` at release. Both nodes reported the same installed plugin hash and version. Both profiles listed Jev primary and OpenAI fallback in order and status found Auth for both. The two live smokes returned `typesafe/jev-1.14-20261014` with 0.99 confidence, in 321 ms on the Mac mini and 455 ms on cloud. | `git ls-remote`, `plugin info decision`, `decision status --json`, `decision test --json` on both nodes |

- 2026-12-01T20:59:34Z — Codex verified the owner dependency update to SSSS 0.14.8. The configured gate commands passed on the Mac mini. Project scaffold repair separately reported a current 0.14.8 receipt.

## Action Log

| Timestamp (UTC) | Agent | Action | Outcome | Evidence |
| --- | --- | --- | --- | --- |
| 2026-12-03T07:32Z | Codex | Audited the shipped provider guidance against the resolver, client and manifest | The supported IDs are `openai` and `openrouter`. With an explicit model and no provider setting, the plugin uses `openrouter`. Without a model override, `decision/default` supplies both values. This checkout resolved `openrouter:typesafe/jev-1.14` first and `openai:gpt-6-luna` second. The Mac mini baseline passed 81 tests and skipped the host-validator test because the host root was unset. | `src/config.mjs`, `src/client.mjs`, `plugin.json`, `decision status --json`, `npm test` |
| 2026-12-03T07:32Z | Codex | Planned the owner’s skill correction under D-DEFAULT-1 and D-DEFAULT-6 | Rewrite the existing provider and model guidance, align the skill and plugin at `0.4.4`, and run the Mac mini suite against the pinned host in this checkout. The harness owns the commit. | Provider audit, PRD, architecture and development plan |
| 2026-12-03T07:35Z | Codex | Verified the rewritten skill and patch version in this checkout | `npm test` passed all 82 tests with the pinned Total Recall host. The full Mac mini gate passed SSSS conformance, plugin compliance and the test suite with zero findings. The checkout CLI returned the configured profile order and `0.4.4`. The skill, manifest, package and both lockfile version fields agree. | Gate receipt `d1c07440-43f7-4565-9740-fb9cdd2256ba`, checkout CLI status, version check |
| 2026-12-03T07:35Z | Codex | Prepared the checkout for the harness | The diff contains the shipped skill, version metadata and this tracker. The harness owns the commit and push. | `total-recall git diff --check`, `total-recall git unmerged` |

## AI Models integration AIM-13 Action Log

- [x] Verify the shared credit callback for both provider response handlers and the selected Auth key.
- [x] Verify the installed client against a live rejection.
- 2026-12-04T21:36Z | Codex | Decision preflight passed and response paths reviewed. | Documented missing alert handoff in the five project files. |
- 2026-12-04T21:43Z | Codex | Both provider handlers now forward credit failures through AI Models. The configured client preserves the actual Auth key name when the preferred key is absent. The existing SDK still receives the credential string from its existing resolver. | All three Mac mini gates passed with zero findings in `d6635b14-a9cb-4d1f-b26b-c1803aad6d9d`. Tests covered 402, depleted OpenAI credit, unrelated rate limits and successful fallback after reporting. |
- 2026-12-04T21:47Z | Codex | Released Decision v0.4.5 from `2521437` and verified the installed client against a live personal-organization rejection. | Clean main gates passed in `04d55467-b3d8-4b1b-8890-dd615e212ae9`. The provider returned HTTP 429 `credit_balance_exhausted`. AI Models received `OPENAI_API_KEY` and reused the existing incident without another notice. |

### Lesson-review action log

| Timestamp (UTC) | Agent | Action / files or commands | Result | Evidence |
|---|---|---|---|---|
| 2026-12-06T07:08:34Z | Codex | Read all five active DECISION_PLUGIN documents and the relevant source; ran the Mac mini baseline `npm test`; recorded D-B04 and its implementation plan across AUDIT, PRD, ARCHITECTURE, DEVELOPMENT_PLAN and PROJECT_TRACKER. | Confirmed the reported defect. Baseline: 84 passed, 1 skipped, 0 failed (exit 0). | `cli.mjs`, `src/gates.mjs`, `src/decision.mjs`, `src/client.mjs`, `npm test` |
| 2026-12-06T07:14:56Z | Codex | Reviewed the shipped Decision skill against D-B04 and added its response-contract update to the PRD, architecture, plan and tracker. | Skill currently documents refusals but not confidence absence or partial-result action eligibility; the plan now requires the shipped skill to match the new CLI contract. | `skills/decision/SKILL.md`, D-B04 in the five project documents |
| 2026-12-06T07:20:52Z | Codex | Implemented fail-closed missing-answer and missing-confidence handling in the client adapters, gate evaluator and public CLI; updated the shipped skill; ran the focused CLI/adapter regressions, full suite, package validation and `total-recall git diff --check`. | Focused regressions: 5 passed. Full suite: 89 passed, 1 skipped, 0 failed (exit 0). `npm run validate` and diff check exited 0. | `cli.mjs`, `src/client.mjs`, `src/decision.mjs`, `src/gates.mjs`, `skills/decision/SKILL.md`, `test/client.test.mjs`, `test/default-config.test.mjs`, `npm test`, `npm run validate` |
