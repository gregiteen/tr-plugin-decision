---
name: decision
description: "White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents."
version: 0.3.0
---

# Decision

White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents.

## Usage

This skill is provided by the `decision` Total Recall capability plugin.

### Providers

Decisions run on one of two providers, and nowhere else: never Anthropic, never Google.

- `openai`: OpenAI's Decisions API, `POST https://api.openai.com/v1/decisions` with `gpt-6-luna`
  ([guide](https://developers.openai.com/api/docs/guides/decisions),
  [reference](https://developers.openai.com/api/reference/resources/decisions/methods/create)).
  `noul` maps to `predicate`, `choice` criteria to `choices`, `score` criteria to `levels`
  (lowest first). A refused question gets no answer.
- `openrouter` (default): the Jev Decisions endpoint on OpenRouter.

Apps decide through the plugin, never with provider code of their own: load the client with
`loadPluginModule('decision', 'client')` from `total-recall-brain/src/core/plugin-runtime.mjs`
and call `requestDecision({ provider, apiKey, model, state, questions })`. It returns a
`Decision` (`choice`, `score`, `noul`, `probability`, `confidence`) or `null`. A service
running as its own user sets `TR_RUNTIME_PLUGINS_DIR` to its brain's plugins folder. Each app
spends its own key: the CLI takes `--credential <NAME>` for the openai provider.

### Composable CLI
```bash
npx total-recall decision status
npx total-recall decision run --set <set-id> --state <json>
npx total-recall decision run --questions <json-or-file> --state <json-or-file>
npx total-recall decision run --provider openai --model gpt-6-luna --credential PORTFOLIO_OPENAI_API_KEY --questions <file> --state <file>
npx total-recall decision sets list
npx total-recall decision sets show <set-id>
npx total-recall decision sets validate [set-id-or-file]
npx total-recall decision log [--set <set-id>] [--since <iso-timestamp>] [--limit N]
npx total-recall decision test [--model <model-id>]
```

All commands support `--json` for machine-readable output.

Exit codes: 0 ok, 1 usage, 2 not configured, 3 API failure, 4 abstained.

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
- `DECISION_MODEL` — model ID (`gpt-6-luna` for openai; a Jev id such as typesafe/jev-1.13 for openrouter)
- `DECISION_ENDPOINT` — API endpoint URL
- `DECISION_TIMEOUT` — request timeout in ms (default 10000)
- `DECISION_VAULT` — vault directory for events and question sets
- `DECISION_COST_CEILING` — max cost per call in USD (default 0.01)