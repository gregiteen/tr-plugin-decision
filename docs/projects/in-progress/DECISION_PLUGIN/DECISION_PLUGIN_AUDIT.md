---
type: project_document
title: DECISION_PLUGIN — Audit
description: What exists today for typed model decisions (TypeSafe Jev) across the reference app, the global skill and Total Recall core, and what the plugin must carry over.
timestamp: 2026-09-30T00:00:00Z
tags: [project-management, audit, total-recall, plugins, decision, jev]
---


## Default typed decisions (2026-12-01)

On the Mac mini, Decision 0.4.0 showed no model and no key. The live smoke command failed during configuration. Auth listed `OPENROUTER_API_KEY`, with no `DECISION_MODEL_API_KEY`, and AI Models reported `not_found` for `decision/default`. The standard OpenRouter catalog search for Jev returned `typesafe/jev-router`. OpenRouter describes that product as a chat router and documents `typesafe/jev-1.14` for typed Decisions. The Decision baseline passed 64 tests. Jobs resolves its own `portfolio-site/screening` target and calls the exported client with explicit provider, model and Auth-resolved key. [Decisions API](https://openrouter.ai/docs/guides/features/decisions) · [Jev guide](https://openrouter.ai/docs/guides/community/jev) · [Jev Router](https://openrouter.ai/typesafe/jev-router)

The release white-label scan found one pre-existing repository-specific example in the shipped registry description. Generalize the example without changing the registry contract.

An isolated copy of the staged release failed 10 tests before assertions. The storage adapter asks Node to resolve the host’s unexported `package.json`. The ordinary Mac mini checkout passed by finding a sibling host checkout. The pinned host exports the storage module itself.
# DECISION_PLUGIN — Audit

> **Project Prefix**: `DECISION_PLUGIN`
> **Kanban State**: 🚧 In progress — corrections and acceptance pending
> **Author**: Claude (Opus 5.5) with Greg Iteen
> **Date**: 2026-09-28
> **Audit Status**: Complete
> **Audited commit**: 63b8f84 (base for the November 5 working source review)

Read from source on 2026-09-28. Planning docs may name the apps they audit; shipped plugin code may not.

## 1. Reference implementation: Dabber CRM (`moogie_crm`)

Jev is integrated, live and tested there. This plugin generalizes it.

| Piece | Where | What it does |
|---|---|---|
| Client | `decision_model.py` (668 lines) | `call()` POSTs `{model, state, questions}` to the OpenRouter Decisions API (`/api/alpha/decisions`), 10 s timeout, returns a `Decision` (answers, model version, `usage.cost`, latency, input tokens) or `None` on any failure |
| Accessors | `Decision.choice/noul/score` | typed reads; missing answers read as `""`/`0.0` |
| Key + spend | `decide()` | acting rep's OpenRouter connection first, then any other connected rep; `can_spend(0.01)` before, `record_spend(cost)` after |
| Model id | Market Intel settings `llm.decision_model` | never a literal; unset → every feature keeps its old path; set via `dabber market decision-model` |
| Question sets | 13 module constants | newsletter reply intent, copy guardrails, claim support, outlet type, same store, social promo (4 questions), signal scoring, intake email, touch outcome, buying signals, inbound email, CSV column, file type, command guard |
| Gates | helper functions | per-outcome thresholds in code (e.g. same store ≥0.95, CSV column ≥0.80, touch outcome ≥0.65; command guard falls to `ask` below 0.70) |
| Call sites | 15 across 10 modules | CLI guard, drip replies, outlet import/dedupe, touch pre-fill and signals, inbound Gmail triage, file typing, CSV import, market scoring, social collectors, newsletter reply/guardrails/fact check |
| Tests | `tests/test_jev_decisions.py` (11), `tests/test_jev_drip.py` (10), plus endpoint assertion in `test_crm_service.py` | the API is mocked; act, low-confidence and failure paths covered |
| Eval | `scripts/jev_eval.py` + `tests/jev_eval/cases.json` | live edge-case suites (negation, sarcasm, other languages) scored against expected labels |
| Skill | `.agent/skills/dabber-jev` overlay | decision-point table, key/model/test rules for that repo |

What is Dabber-specific and must not ship in the plugin: the rep-connection key store, Market Intel settings, the domain question sets and thresholds, the `HTTP-Referer`/`X-Title` values.

## 2. Global skill `typesafe-jev` (`~/.agent/skills/typesafe-jev`)

Method, API reference (`references/jev-api.md`), rules (keys, model id as config, gates in code, fallback, fan-out, small state, record decisions, mocked tests), `evals/evals.json`, a `find-decision-points` audit subagent and `scripts/jev_probe.py`.

Endpoint check (live, 2026-09-28): the global probe defaults to `POST /api/v1/systemone`, the reference app to `POST /api/alpha/decisions`. OpenRouter documents both: the Decisions API (alpha) for plain HTTP and the OpenRouter SDKs, the System One API (v1) for the TypeSafe SDK wire format. The same request to `typesafe/jev-1.13` on each returned identical answers, 358 input tokens and $0.000015. Not a bug; two valid paths.

## 3. Total Recall core

No decision-model client exists in core (`src/` has no Jev/System One code; the "decision" hits are the memory category). Plugin infrastructure this plugin can use today: `plugin install` (git/path/share/peer), plugin `cli` dispatch, generated `app_cli` (Node and Python), `ui` elements with design tokens, the secrets store (`secret get`, provider tags), SSSS events. Not yet available: plugin runtime (jobs/daemons), untrusted-plugin grants, the default plugin lock.

## 4. Second job: UI composition

This plugin is also the engine that composes sites and app screens: SSSS frontmatter documents are the state, a component catalog (installed plugins' `ui` elements) supplies the candidates, Jev picks/orders/places them and the result is a validated layout blueprint. Published prior art: json-render `experimental_composeSpec` (candidates in, validated spec out; defaults 32 elements, depth 8) and CopilotKit panel selection. The composer lives in this plugin (`decision compose`); the frontend-designer plugin supplies catalogs and renders blueprints.

## 5. Findings

1. The client, gate pattern, fallback and tests are proven in one app and portable as-is; only key resolution and settings are app-specific.
2. Question sets are data, not code: they belong in SSSS documents so apps and plugins declare them and the CLI can run them.
3. Decisions are not yet recorded as SSSS events anywhere; Dabber stores label/confidence/model in feature records. Tuning thresholds needs one queryable log.
4. Two languages are needed from day one: Node (Total Recall, Next hosts) and Python (Flask hosts like the reference app).
5. Two valid endpoints with the same wire format today (section 2); the alpha one may change.

## 2026-09-30 evidence and correction scope

This reconciliation supersedes earlier readiness claims wherever they conflict. The five canonical documents remain tracked in this repository. Source inspection covered the manifest, CLI, relevant modules and tests at HEAD `a30a25d` plus the current worktree; pre-existing concurrent implementation edits were preserved. No implementation changed and no external-repository tests ran during this documentation review. An implementation checkbox means code exists, not that live behavior has been certified.

The Total Recall host owns discovery, installation and dispatch; this repository owns the capability implementation, extension declarations and functional UI. Central static previews are currently unwired; their fabricated displays must not be attributed to a working plugin runtime. No product mock, stub, placeholder, fixed success or simulated metric is an acceptable delivered capability. Synthetic fixtures remain appropriate inside tests. Missing configuration and unavailable services must report non-success explicitly.

The September handoff and showcase work are archived in Total Recall under `docs/projects/archived/consolidated-into-tr-core-plugin-split/PLUGIN_IMPLEMENTATION_CORRECTIONS/` and `PLUGIN_SHOWCASE_UI/`. Current host coordination lives in `docs/projects/in-progress/TOTAL_RECALL_LAUNCH_PLAN/`.

### Reconciled findings register

| ID | Priority | Source evidence | Required correction | Disposition |
|---|---|---|---|---|
| PIC-044 | P1 | src/store.mjs:183 appends decisions.jsonl directly despite tracker claim that records use the host operation path. | Register owned extension primitives in the live host and persist decisions via validated SSSS operations with authorization, idempotency and audit. | Fix in active correction scope; unverified |
| PIC-045 | P1 | src/store.mjs:220 hashes state with a root-key JSON replacer, excluding nested keys absent from the root key list. | Use canonical recursive serialization preserving all nested values and array ordering. | Fix in active correction scope; unverified |
| PIC-046 | P1 | src/store.mjs:141 parses one line per key and JSON values rather than general YAML, while the skill documents nested YAML question sets. | Use the canonical SSSS frontmatter parser and full schema validation; reject null maps, non-finite thresholds and invalid choice options. Reconcile package/manifest version mismatch. | Fix in active correction scope; unverified |
| PIC-047 | P1 | The September review found fixed confidence values in the host preview. The owner now ships a native Home. | Verify Home against real question sets, decisions, gates and recorded outcomes, and finish composer/client/eval acceptance. | Fix in active correction scope. Runtime verification open. |

September 30 scope was source and documentation reconciliation. The November 5 update below adds the current owner test baseline and keeps clean install, provider, UI and release verification open.

## Decision CLI and provider acceptance — 2026-11-05

Current Mac mini baseline from a disposable copy of the working source (base `63b8f84` with local changes) and already installed dependencies. `npm test` exited 0. 40 Node tests passed. Installed-host, hardware and provider receipts remain separate.

**D-B01 (P1, PIC-044/PIC-045)**. `plugin.json` declares `run` and `test` as read. `cli.mjs:145–195` calls a metered provider and records success/fallback to the legacy decision log for `run`. The test command also invokes the provider (`cli.mjs:284–293`). A local read-only reproduction passed `{outer:{value:1}}` and `{outer:{value:2}}` into `src/store.mjs:213` and got identical hashes.

**D-B02 (P1, PIC-046/PIC-047)**. The JSON branches at `cli.mjs:178–196` return before any documented abstention exit 4. The named fallback sets confidence to 1 while reporting `act: false`. Keep fallback, abstention and provider success distinct. `ui/card.js` now exists in owner source, so the September observation that there was no owner UI is historical. No `capability` declaration or verified installed composer/Python/eval completion exists in this snapshot.

Reviewed [OpenRouter structured-output support](https://openrouter.ai/docs/guides/features/structured-outputs) and [JSON Schema enums](https://json-schema.org/understanding-json-schema/reference/enum) on November 5. No live inference was requested for this audit.

**D-B03 (P1)**. `auth-client.mjs` probes several brain paths including the current directory, `cli.mjs` tries undeclared fallback keys and a hardcoded model, and `src/client.mjs` retries the default provider after custom endpoints. Restrict the plugin to its declared Auth reference, require a configured model, and bind credential-bearing transport to the approved HTTPS endpoint. The native `PluginStateStore` already implements SSSS operations. Remove the redundant filesystem initialization and verify its actual audit record and receipt. [Decisions API](https://openrouter.ai/docs/api/api-reference/alphadecisions/submit-a-decisions-request) and [OWASP outbound request controls](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).

### Current owner audit scope and method

Read the manifest, CLI, state handling, README and current tests in the owner checkout. Compared them with the launch plan's declared command, effect and native state requirements. The baseline above applies to that working source.

| Audit area | Current evidence |
| --- | --- |
| Inventory | `plugin.json`, `cli.mjs`, `src/client.mjs`, `src/store.mjs` and `ui/card.js` own the declared plugin surfaces. No declared scheduler or runtime router. |
| Runtime surface | The installed CLI declares status, run, sets, log and test. Run and test can invoke the configured provider. Run writes the local event log. |
| Data and state | The owner reads question sets and appends local decision events. The current JSONL path is tracked for migration to validated SSSS operations. |
| Integrations | The client calls a configured endpoint and obtains the key through Auth. The links above document the standard response contract. Verify the selected endpoint and availability separately. |
| Security and privacy | Treat decision state as potentially private outbound data. Keep credentials on the owner path and exclude values from reports and logs. Check scope/effect denial before allowing hosted execution. |
| Standing-rule conflicts | Manifest read effects understate persisted state and provider use. Local JSONL is outside the required native operation path. |
| Quality baseline | The disposable Mac mini run above passed 40 tests. Provider fixtures are local and do not prove configured account behavior. |
| Debt and dead code | The shallow hash and parser remain live. Composer, portable client and eval work are open on the tracker. |
| Deploy and operations | Install through the plugin manager against a compatible host. Reconcile manifest identity and verify clean install, upgrade and rollback before release. |
| Content and product fit | Distinguish provider response, abstention, fallback and failure in CLI and UI. |
| Impact on the requested change | Fix D-B01 and D-B02 before marking the card or the installed integration ready. |
| Decisions | Use the owning plugin and scoped test fixtures for baseline evidence. Keep the original correction IDs and obtain separate approval before a metered live test. |

| ID | Priority | Evidence | Disposition |
| --- | --- | --- | --- |
| A-101 | P1 | D-B01, CLI and hash reproduction above | Fix effects, hash and native persistence in the active plan. |
| A-102 | P1 | D-B02, current CLI and owner UI source | Fix outcome/provenance contract and verify remaining provider and consumer work. |

- The installed CLI accepts a model flag or environment, and reads only DECISION_MODEL_API_KEY. The shared OpenRouter key already exists in the host Auth store. OpenRouter documents typed choices, the alpha Decisions endpoint and the Jev Latest alias. https://openrouter.ai/docs/guides/community/jev

## Native Home and SSSS blocks — 2026-11-08

Owner-worktree audit, read from source only. No CLI, provider or Jev call was made.

**Host contract (read from Total Recall `frontend/src/components/plugins/plugin-frame.ts` and `PluginPanel.tsx`).** The owner element runs in an opaque-origin iframe with `connect-src 'none'`. Its only channel is `host.run(subcommand, args)`. The host appends `--json`, resolves with the parsed stdout on exit 0, and **rejects with the raw stdout as the error message on any non-zero exit**. The frame also calls `element.load()` after mount when the element defines it and lacks `data-loaded`.

**Consequence.** `run` and `test` exit 4 for abstention, fallback and not-ready, and `compose` exits 2 or 3. All of them print a JSON body that the Home only receives through the rejection. The Home must parse a rejection message as JSON before treating it as unavailable.

**Verified `--json` output per declared operation (`cli.mjs`).**

| Operation | Effect | Paths |
| --- | --- | --- |
| `status` | read | `/plugin /version /configured /model /endpoint /vault_dir /has_key /key_source /question_sets /implemented_commands`; on config error `/ok /error` |
| `sets` | read | list: `/ok /sets` (items `id file questions gates fallback owner`); validate: `/ok /results /total /passed` |
| `log` | read | `/ok /count /events` (items `decision_id model act cost_usd latency_ms input_tokens endpoint_used state_hash evaluations fallback type event_id timestamp`) |
| `run` | write, provider | `/ok /act /outcome /answers /model /endpoint /latency_ms /cost_usd /fallback /error` |
| `test` | write, provider | `/ok /ready /confidence /act /model /endpoint /latency_ms /cost_usd /error` |
| `compose` | write, Jev | `/ok /path /error` |

**Findings.**

| ID | Priority | Evidence | Disposition |
| --- | --- | --- | --- |
| H-01 | P1 | `plugin.json` has no `ui.home`, no `ui.design_tokens`, no `ui/chunks/`. `package.json` `files` omits `DESIGN.md`. | Author the native Home, root `DESIGN.md` and one chunk per operation. |
| H-02 | P1 | The historical `ui/card.js` returned fabricated defaults when owner operations failed. | Retire the legacy surface. The native Home consumes the actual owner envelopes and shows failures explicitly. |
| H-03 | P2 | `readDecisionEvents` (`src/store.mjs:144-159`) returns the oldest events up to the limit (default 100), so newer events can be missing from `log`. | CLI change is outside this task. The Home states "oldest first" and the count. Track as follow-up. |
| H-04 | P2 | `status` reports `has_key` for the selected credential source but not which source is selected. | The Home reports key presence only and does not name or guess the source. |
| H-05 | Info | The decision Home shows model selection and provenance without identifying the model or endpoint host. | Preserve Home and its existing chunk contracts. |

### Legacy card retirement

Before retirement, the linked owner declared `card_face` and a separate `kind: card` element. Its module registered `tr-decision-card` and `decision-card`. The native Home and all six chunks use `ui/home.js` independently, and the manifest points to root `DESIGN.md`. The full creator recorder also rejected the prior manifest because Auth CLI reuse was undeclared, while `auth-client.mjs` calls `total-recall auth secret`.

The package check uses the local npm dry-run file listing. [npm pack documentation](https://docs.npmjs.com/cli/pack/)

## Registered brain targets

The authenticated host resolves the CLI's existing optional `--brain` selector for page publication. The earlier implementation had forwarded only plugin and intent.

## Named workspace pages

The existing CLI sends `plugin`, `query`, and optional `brainId` to the authenticated host composition endpoint. The dashboard currently uses a plugin's Home as the publication destination. The owner CLI needs paired page ID and title flags for the host's separate saved-page destination. The Mac mini baseline passed all 46 tests and reported complete chunk coverage for all six declared operations. The current parser supports optional string flags without changing its required-argument behavior. [Node.js parseArgs documentation](https://nodejs.org/api/util.html#utilparseargsconfig)

PW-30 installed follow-up. The existing six owner blocks bind all six operations. Decision status through the live browser runner confirmed the configured provider and a credential available through Auth. Verify the Creator's missing-block workflow with a separately saved page. [Jev typed selection](https://openrouter.ai/blog/tutorials/how-to-use-jev/)

## Exported Decision defaults and safe failure follow-up

The released CLI resolves the default, but importing `runtime.modules.client` and omitting `model` returned `null` without a provider attempt. The exported explicit-target path is used by an existing screening consumer and takes its own provider, model, and Auth-resolved key. The CLI also reports some configuration and request failures without a code, including the reproduced `Invalid decision timeout` error. The OpenRouter Decisions and Jev documentation still describe the existing transport. [Decisions API](https://openrouter.ai/docs/guides/features/decisions) · [Jev](https://openrouter.ai/docs/guides/community/jev)

## Decision profile fallback chain

`src/config.mjs` selects only the primary AI Models target. The cloud host answered with its root profile and Auth store, while the Jobs service user had neither and made no provider request. The installed 0.4.2 baseline recorded 75 passing tests. The current tree also carries a matched Total Recall Brain dependency and lockfile bump to 3.52.14. The provider request and response contracts remain covered by the existing adapters. [OpenRouter Jev](https://openrouter.ai/docs/guides/community/jev) · [OpenAI Decisions](https://developers.openai.com/api/docs/guides/decisions)

## AI Models integration AIM-13

`src/client.mjs` drops non-2xx response details on both provider paths, and `src/config.mjs` returns the Auth value without its name. AI Models owns credit incidents and Operator Alerts owns delivery. Verified provider semantics are recorded in the AI Models AIM-13 audit.

## Lesson Review — Partial Answers and Confidence Eligibility (2026-12-06)

**D-B04 (P1) — Missing evidence can still produce a positive action signal.** The defect is present in the current owner source. `src/gates.mjs:5-35` evaluates only keys in `decision.answers`; omitted requested answers do not fail the aggregate gate. `cli.mjs:209-218` then emits `act: true` for a question with no evaluation. `src/client.mjs:285-307, 374-385` replaces absent choice/score confidence with 1, and `src/decision.mjs:66-70` also returns 1 when confidence is absent or invalid. A consumer can therefore receive a positive signal without evidence for every requested mutation-critical answer.

OpenAI's Decisions API explicitly allows a refusal for one question while other questions in the request receive answers; its choice and score results carry confidence fields. OpenRouter's Decisions documentation says confidence may be present on answers. These response shapes require clients to preserve partial answers while treating missing answers and missing confidence as ineligible. [OpenAI Decisions API guide](https://developers.openai.com/api/docs/guides/decisions) · [OpenAI create-decision reference](https://developers.openai.com/api/reference/resources/decisions/methods/create) · [OpenRouter Decisions docs](https://docs.router.com/api/decisions)

**Required correction.** Preserve valid provider answers as inspectable evidence. Mark an unanswered requested item `answered: false`, `confidence: null`, and `act: false`; keep an answered item with missing confidence visible but ineligible. Aggregate `act` must remain false unless every requested mutation-critical key has an answer with real finite confidence meeting its gate. Consumers may inspect partial results but must require each key needed for a mutation before committing.

The declared `skills/decision/SKILL.md` currently describes refusals but not missing confidence or action eligibility for partial results; align its consumer guidance with the corrected CLI contract.

**Baseline.** On Gregory's Mac mini, `npm test` passed 84 tests with 1 skip and 0 failures (exit 0). Existing tests did not cover partial answers or missing choice/score confidence at the public CLI boundary. The preflight also reported that this checkout has no configured Code Quality gate.

**Disposition:** Fix in the active Decision CLI and provider acceptance scope; no live provider call is needed for this correction.
