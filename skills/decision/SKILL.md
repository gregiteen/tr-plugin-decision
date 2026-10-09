---
name: decision
description: "White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents."
version: 0.2.0
---

# Decision

White-label Total Recall decision plugin: typed decisions (choice, yes/no, score) from a System One decision model with confidence gates, fallbacks and SSSS decision records; the layout engine for composing UI from SSSS documents.

## Usage

This skill is provided by the `decision` Total Recall capability plugin.

### Composable CLI
```bash
npx total-recall decision status
npx total-recall decision run --set <set-id> --state <json>
npx total-recall decision run --questions <json-or-file> --state <json-or-file>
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

- `DECISION_MODEL` — model ID (deepseek/deepseek-v4.1-flash, typesafe/jev-1.13, etc.)
- `DECISION_ENDPOINT` — API endpoint URL
- `DECISION_TIMEOUT` — request timeout in ms (default 10000)
- `DECISION_VAULT` — vault directory for events and question sets
- `DECISION_COST_CEILING` — max cost per call in USD (default 0.01)