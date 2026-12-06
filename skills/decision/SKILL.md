---
name: decision
description: "White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents."
version: 0.4.5
---

# Decision

White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents.

## Usage

This skill is provided by the `decision` Total Recall capability plugin.

### Providers

The plugin accepts exactly two provider IDs.

- `openai` uses the OpenAI Decisions API at `POST https://api.openai.com/v1/decisions`
  ([guide](https://developers.openai.com/api/docs/guides/decisions),
  [reference](https://developers.openai.com/api/reference/resources/decisions/methods/create)).
  `noul` maps to `predicate`, `choice` criteria to `choices`, `score` criteria to `levels`
  (lowest first). A refused question gets no answer.
- `openrouter` uses `POST https://openrouter.ai/api/alpha/decisions` by default and can retry the same model on OpenRouter's System One endpoint at `https://openrouter.ai/api/v1/systemone`. [Jev Decisions guide](https://openrouter.ai/docs/guides/community/jev)

A provider or provider endpoint is added here, in this plugin, so every caller gets it through the same profile and Auth resolution. Changing only a host app's local decision code does not add one.

Apps decide through the plugin, never with provider code of their own: load the client with
`loadPluginModule('decision', 'client')` from `total-recall-brain/src/core/plugin-runtime.mjs`
and call `requestDecision({ state, questions })` to use the same model, profile and Auth resolution as the CLI. Run this call in a process with access to the owning profile and Auth store. The optional `onFailure(error)` callback receives final configuration or provider failure details on this path.
When you pass a `model` directly to `requestDecision`, the client uses your `apiKey` and defaults to `openrouter` if you omit `provider`. The client returns a `Decision` (`choice`, `score`, `noul`, `probability`, `confidence`) or `null` when no target answers.

### Composable CLI
```bash
npx total-recall decision status --json
npx total-recall decision run --set <set-id> --state <json>
npx total-recall decision run --questions <json-or-file> --state <json-or-file>
npx total-recall ai-models profile set --app decision --use default --provider openrouter --model <model-id> --fallback openai:<model-id>
npx total-recall decision run --provider openai --model <model-id> --credential APP_OPENAI_API_KEY --questions <file> --state <file>
npx total-recall decision sets list
npx total-recall decision sets show <set-id>
npx total-recall decision sets validate [set-id-or-file]
npx total-recall decision log [--set <set-id>] [--since <iso-timestamp>] [--limit N]
npx total-recall decision test [--model <model-id>]
```

All commands support `--json` for machine-readable output.

Exit codes: 0 ok, 1 usage, 2 not configured, 3 API failure, 4 abstained.

### Partial answers and confidence gates

Provider responses can contain only some requested answers, such as when one question is refused. The client preserves each valid answer for inspection. `Decision.confidence(key)` returns null when the provider did not supply a finite confidence in the range 0–1.

In `decision run --json`, an unanswered requested key has `answered: false`, null value fields and `act: false`. An answered choice or score without provider confidence retains its value, reports `confidence: null` and has `act: false`. The aggregate `act` signal is true only when every requested answer is present and has confidence that meets its gate. Treat partial results as evidence; before committing a mutation, require every mutation-critical answer to be present and eligible. Never infer confidence from an absent field.

The CLI checks `--model`, saved `model`, and `DECISION_MODEL` in that order. When one supplies a model, the CLI checks `--provider`, saved `provider`, and `DECISION_PROVIDER` in that order, with `openrouter` as the fallback. Read or replace saved settings using the authenticated dashboard or `total-recall api plugins configuration-get|configuration-put decision`.

Without a model override, the AI Models `decision/default` profile supplies both the provider and model. The plugin ships without a built-in model ID. `run` and `test` try supported profile targets in order until a target answers. In this profile mode, `--provider`, `--credential`, or `--endpoint` limits the attempt to the first supported target, whose provider still comes from the profile. If the profile is missing, the CLI exits 2 and prints the setup command. Check `profile_chain` in status JSON.

Name the Auth credential explicitly with `--credential`, saved `credential`, or the selected profile's credential. OpenRouter uses an existing `DECISION_MODEL_API_KEY` before the default `OPENROUTER_API_KEY` unless saved `credentialSource` selects `dedicated` or `openrouter` explicitly. The shared key is restricted to official OpenRouter endpoints. OpenAI defaults to `OPENAI_API_KEY`.

### Question sets (SSSS documents)

Live in `vault/decisions/<set-id>.md` as SSSS frontmatter documents:

```yaml
---
type: "decision_questions"
id: "routing"
questions:
  route:
    type: "choice"
    criteria: "Which route should this take?"
    options: ["a", "b", "c"]
  urgent:
    type: "noul"
    criteria: "Is this urgent?"
  risk:
    type: "score"
    criteria: "Risk level (0-1)"
gates:
  route: 0.8
  urgent: 0.9
  risk: 0.7
  "*": 0.65
fallback: "route_a"
owner: "my_plugin"
record_state: false
---
Body describing when to use this question set.
```

### Environment variables

- `DECISION_PROVIDER` — `openai` or `openrouter` for a model override, after the caller and saved provider settings
- `DECISION_MODEL` — model override used when the caller and saved settings supply no model
- `DECISION_ENDPOINT` — API endpoint URL
- `DECISION_TIMEOUT` — request timeout in ms (default 30000)
- `DECISION_VAULT` — vault directory for events and question sets
- `DECISION_COST_CEILING` — max cost per call in USD (default 0.01)
