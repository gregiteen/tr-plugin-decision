---
type: concept
title: Decision Model
description: How the decision plugin turns typed questions (choice, noul, score) into gated decisions, records them in an SSSS ledger, and reports provider connection state.
tags: [decision-making, plugins, confidence, gates, ssss]
sources:
  - id: openwiki-source-6e6e0516c7e2cc93dd718b69
    resource: repo://cli.mjs
  - id: openwiki-source-ca9eabc24825e6ff0edc2967
    resource: repo://DESIGN.md
  - id: openwiki-source-4fac6d67bc4ae44403aedb90
    resource: repo://plugin.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
  - id: openwiki-source-d37be9122ad5139329023edd
    resource: repo://src/client.mjs
  - id: openwiki-source-4c0ccd92c4c37b5174bd80a9
    resource: repo://src/connections.mjs
  - id: openwiki-source-177fb2895d7cc400c3313823
    resource: repo://src/decision.mjs
  - id: openwiki-source-98d6aa7a30f970132c400ab2
    resource: repo://src/gates.mjs
  - id: openwiki-source-761d6a17e0ddbd8a252914ff
    resource: repo://src/ssss-store.mjs
  - id: openwiki-source-311fe7b79104413c3108535c
    resource: repo://src/store.mjs
  - id: openwiki-source-430410181b8dc3a279166e42
    resource: repo://vault/decisions/smoke-test.md
verified:
  - by: openwiki/0.7.3
    at: 2026-11-13T04:00:51.841Z
generated: { by: "openwiki/0.7.3", at: "2026-11-13T04:00:51.841Z" }
---

# Decision Model

The decision plugin (`id: decision`, package `tr-plugin-decision`) asks a model for typed
answers to a fixed question set, applies confidence gates to those answers, and appends the
result to an SSSS decision ledger. It is a Total Recall plugin: `plugin.json` declares the
CLI command, the manifest fields, the secrets, the UI element and the storage schemas.

Three question types exist. `choice` answers pick one of at least two distinct options,
`noul` is a yes/no predicate (the name is the plugin's own spelling of a boolean), and
`score` is a graded evaluation from an ordered list of levels.

## Question sets

A question set is an SSSS frontmatter document of `type: decision_questions` stored at
`vault/decisions/<set-id>.md`. `validateQuestionSet` enforces the contract before anything
runs:

- required fields `type`, `id`, `questions`, `gates`, `fallback`, `owner`;
- `id` must match `^[a-z0-9_-]+$`;
- `questions` must be a non-empty map, each entry with a `type` in `{choice, noul, score}`
  and a `criteria` string; a `choice` question also needs an `options` array of at least two
  distinct non-empty strings;
- every `gates` value must be a number between 0 and 1;
- `fallback` and `owner` must be strings, with optional `record_state` (boolean) and
  `questions_sha256` (string).

`vault/decisions/smoke-test.md` is the shipped example: one `noul` question
`system_ready` gated at `0.7`, fallback `human_review`, owner `decision_plugin`.

The CLI resolves the vault in a fixed order: `DECISION_VAULT`, then `./vault`, then
`.agent/skills/total-recall/memory-vault`. Sets load from `<vault>/decisions/<id>.md` before
the other candidate paths (`./<id>.md`, `./vault/decisions/<id>.md`), and an unparsable set
is silently skipped when listing.

## The run path

`total-recall decision run` is the write path that produces a decision. It accepts a `--set`
id (which wins when both are given), inline `--questions` JSON or a file path, and a `--state`
JSON object or file path; without a set or valid questions it refuses with `questions_invalid`
(exit 1). The run resolves an ordered list of provider targets (see
[Client and target resolution](../architecture/client.md)) and tries each until one answers.

```mermaid
flowchart TD
  A["decision run --set/--questions --state"] --> B{"model or decision/default profile?"}
  B -- no --> C["exit 2: profile_missing / profile_invalid / profile_unavailable"]
  B -- yes --> D{"credential in Auth for any target?"}
  D -- no --> E["exit 2: credential_missing or an auth_* code"]
  D -- yes --> F["requestConfiguredDecision: try targets in order"]
  F -- null --> G{"set has fallback?"}
  G -- yes --> H["record deterministic-fallback row, exit 4"]
  G -- no --> I["exit 3: provider failure"]
  F -- Decision --> J["applyGates against set.gates"]
  J --> K["record provider decision row"]
  K --> L{"all gates pass?"}
  L -- yes --> M["outcome decision, exit 0"]
  L -- no --> N["outcome abstained, exit 4"]
```

### Gates

`applyGates` iterates the answered questions, takes a per-key threshold from the set's
`gates` map (falling back to `gates['*']`, then to `0.7`), and compares it with
`Decision.confidence(key)`. Each question gets an evaluation of `{value, confidence,
threshold, act}`; the decision's `act` is true only when every question passed. A missing or
non-object decision returns `{ok: false, act: false}`.

### Abstention, fallback and exit codes

The CLI exit codes carry operational meaning and differ from a simple success flag:

| Code | Meaning |
| --- | --- |
| 0 | ok; the decision passed every gate |
| 1 | usage error (bad arguments, invalid question set, unknown set) |
| 2 | not configured or setup failure (no profile or model, no credential, Auth unavailable, unknown subcommand, unexpected error) |
| 3 | provider request failed and no fallback was configured |
| 4 | abstained (a gate failed) or a deterministic fallback was applied |

Because both a recorded abstention and a fallback exit 4, callers must inspect `act` and
`outcome` in the JSON result rather than relying on the exit status. When no provider
target answers and the set declares a fallback, the run writes a fallback ledger row
(`model: deterministic-fallback`, `act: false`, `cost_usd: 0`, `endpoint_used: fallback`,
the set's `fallback` string) and reports `outcome: fallback` with each answer's confidence as
`null` — the confidence was never observed. Without a fallback, the same failure exits 3 and
records nothing.

## Providers and request shaping

Two providers are supported and others (Anthropic, Google) are rejected outright:

- `openrouter` (default) posts to the alpha Decisions endpoint
  (`https://openrouter.ai/api/alpha/decisions`), with the TypeSafe System One path as a
  same-origin fallback. `DECISION_ENDPOINT` may override the primary endpoint, but the CLI
  refuses an override that is neither the configured endpoint nor the documented fallback,
  and `OPENROUTER_API_KEY` is only usable against the official endpoints.
- `openai` posts to `https://api.openai.com/v1/decisions` and rejects `--endpoint` overrides
  entirely; the credential name defaults to `OPENAI_API_KEY` and may be replaced per app with
  `--credential` (only an `^[A-Z][A-Z0-9_]*$` name, never a value).

Without `--model`, saved `model` or `DECISION_MODEL`, the targets come from the AI Models
`decision/default` profile: the primary target and then each fallback, each with its own
provider, model and credential. A pinned `--provider`, `--credential` or `--endpoint` limits the
run to the first target.

`decisionEndpoint` requires an HTTPS URL with no embedded credentials, query or fragment.
Timeouts default to 30 s and must be an integer between 1 and 300000 ms.

The plugin's internal question format is normalized per provider, because the raw API shapes
differ from it: OpenRouter wants `instructions` present and type-specific `criteria` (an
object mapping option name to description for `choice`, an ordered array lowest-first for
`score`, optional true/false object for `noul`); OpenAI wants `predicate`, `choice` with
`choices[]` and `score` with `levels[]`.

Response parsing is deliberately strict. Answers are read only when the expected type-specific
field is present and valid: a numeric `noul` probability, a numeric `score`, or a `choice`
string that was actually offered. An unexpected type, a missing key, a refusal, prose or a
truncated body produces no answer for that question, which drives the fallback path instead of
yielding a confident default. Parsed answers become `{value, confidence}` entries on a
`Decision`, which exposes `choice`, `score`, `noul` and `probability` accessors plus
`confidence`, defaulting to `1.0` when an answer carries none.

## The decision ledger

Every evaluated decision is appended to `<vault>/.events/decisions.jsonl` as an immutable
`decision_made` record with a random `event_id` and an ISO timestamp. Required fields are
`decision_id`, `model` and `act`; a missing one throws instead of writing a partial row.
Provider rows carry `cost_usd`, `latency_ms`, `input_tokens`, `endpoint_used`, the state hash
and the per-question `evaluations`. Writes go through the native `PluginStateStore` with the
event id as the idempotency key.

Raw state is never persisted by default: `hashState` serializes the state with object keys
sorted at every level and stores its SHA-256, so a decision can be tied to the state that
produced it. `decision log` reads the ledger back with `--set`, `--since` and `--limit`
(default 100).

## Connection reporting

`src/connections.mjs` is a separate runtime module the host Settings page reads. It does not
call the provider, read a credential or write anything — a saved key proves nothing here. It
scans the tail of the ledger (25 rows) in the project vault and the brain's `memory-vault`,
and classifies the newest well-formed receipt:

- a row with a model and an HTTPS `endpoint_used` is `connected`;
- a row matching the deterministic-fallback shape is `failed` with `request-failed`;
- no qualifying row is `unknown`.

Rows that mix the shapes or lack `type: decision_made`, a parseable timestamp, a
`decision_id` or a boolean `act` are ignored rather than guessed at.

## Manifest and integration surface

`plugin.json` declares:

- `cli.command: decision` with handler `./cli.mjs` and subcommands `status`, `run`, `sets`,
  `compose`, `log` and `test` (the CLI also answers `help`);
- configuration fields `provider`, `model`, `credentialSource` and `credential`;
- optional secrets `OPENROUTER_API_KEY` (shared OpenRouter key), `DECISION_MODEL_API_KEY` (dedicated OpenRouter key, preferred when present unless the shared source is selected) and `OPENAI_API_KEY`;
- `reuse.commands` `total-recall auth secret` and `total-recall ai-models profile`;
- `ssss_schemas` categories `decision-records` and `decision-choices` (memory nodes);
- a `deploy` block targeting `ssss-app`, `nextjs`, `react` and `flask`, requiring SSSS
  `>=0.9.3`, with grants `auth:session:verify`, `ssss:vault:read`, `ssss:vault:write` and
  `ssss:events:append`;
- `auth` backed by the `auth` plugin with `passkey` / `google-oauth2` methods and session
  verification;
- one UI element, `tr-decision-home` from `ui/home.js`, plus `DESIGN.md` design tokens.

The plugin owns no raw commands and reuses `total-recall auth secret`. Studio storage is
bound through `src/ssss-store.mjs`, which locates the host's
`src/core/plugin-state-store.mjs` via `TR_PACKAGE_ROOT`, an installed `total-recall-brain`
package, or sibling checkout paths, and throws at import time when no host can be found
rather than binding an unrelated package.

## Composing pages

`decision compose --plugin <id> --intent <request>` uses Jev to choose SSSS blocks for a
plugin Home. Adding `--page`, `--title` and an explicit `--brain` publishes a named saved
page, and the command prints the resulting dashboard path. It requires a Total Recall host
(`TR_PACKAGE_ROOT`) and posts to the dashboard's `/api/ui-chunks/compose`; a non-2xx response
exits 3, a missing host exits 2.

## Operating the plugin

- `decision status` reports model, provider, profile, `profile_chain` (per target: provider,
  model, endpoint, `has_key`, or an `error_code`), endpoint, vault, set count and whether a
  credential is listed in Auth; unavailable Auth metadata (`has_key: null`) is reported distinctly
  from a missing key.
- `decision test` runs a live `system_ready` `noul` probe gated at 0.70 through the same
  target chain and exits 4 when readiness is not established.
- `DECISION_MODEL` (or `--model`) pins the model; `DECISION_PROVIDER` and `DECISION_TIMEOUT`
  tune the request, and `TR_PLUGIN_CONFIG` supplies saved defaults.
- Failures carry stable codes; see [Failure Codes](../operations/failure-codes.md). Exhausted
  provider credit is reported as described in [Credit Alerts](../operations/credit-alerts.md).

The repository's own tests cover canonical question parsing, recursive state hashing, and
native SSSS decision records (`test/store.test.mjs`, `test/ssss-conformance.test.mjs`), request
and response shaping for both providers (`test/client.test.mjs`), connection receipt
classification (`test/connections.test.mjs`), CLI behaviour (`test/phase2.test.mjs`),
profile-chain resolution (`test/default-config.test.mjs`), typed Auth failures
(`test/native-auth-failure.test.mjs`), the Auth transport (`test/auth-client.test.mjs`) and the
Home UI chunks (`test/ui-home-chunks.test.mjs`). Provider and consumer acceptance remains
tracked in `docs/projects/`.
