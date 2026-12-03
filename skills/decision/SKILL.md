---
name: decision
description: "White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents."
version: 0.4.3
---

# Decision

White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents.

## Usage

This skill is provided by the `decision` Total Recall capability plugin.

### Providers

Decisions run on one of two providers, and nowhere else: never Anthropic, never Google.

- `openai`: OpenAI's Decisions API, `POST https://api.openai.com/v1/decisions` with the selected AI Models target
  ([guide](https://developers.openai.com/api/docs/guides/decisions),
  [reference](https://developers.openai.com/api/reference/resources/decisions/methods/create)).
  `noul` maps to `predicate`, `choice` criteria to `choices`, `score` criteria to `levels`
  (lowest first). A refused question gets no answer.
- `openrouter` (default): the [Jev Decisions endpoint](https://openrouter.ai/docs/guides/community/jev) on OpenRouter. Store the model and provider in the AI Models `decision/default` profile.

A provider or provider endpoint is added here, in this plugin, so every caller gets it through the same profile and Auth resolution. Changing only a host app's local decision code does not add one.

Apps decide through the plugin, never with provider code of their own: load the client with
`loadPluginModule('decision', 'client')` from `total-recall-brain/src/core/plugin-runtime.mjs`
and call `requestDecision({ state, questions })` to use the same ordered profile and Auth resolution as the CLI. It returns the first available
`Decision` (`choice`, `score`, `noul`, `probability`, `confidence`) or `null`. The optional
`onFailure(error)` callback receives final configuration or provider failure details.
Run the call in a process with access to the owning profile and Auth store.

### Composable CLI
```bash
npx total-recall decision status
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

Model priority is `--model`, saved settings, `DECISION_MODEL`, then `decision/default`. The default path tries the primary and supported fallbacks in profile order until a target answers. Check `profile_chain` in status JSON. Read or replace saved settings using the authenticated dashboard or `total-recall api plugins configuration-get|configuration-put decision`.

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

- `DECISION_PROVIDER` — `openai` or `openrouter` (default)
- `DECISION_MODEL` — explicit model ID selected through AI Models
- `DECISION_ENDPOINT` — API endpoint URL
- `DECISION_TIMEOUT` — request timeout in ms (default 30000)
- `DECISION_VAULT` — vault directory for events and question sets
- `DECISION_COST_CEILING` — max cost per call in USD (default 0.01)
