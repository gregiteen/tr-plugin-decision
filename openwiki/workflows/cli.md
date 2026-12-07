---
title: Run decisions and publish views
description: Use the Decision CLI and native Home to validate sets, run decisions, inspect the ledger, and publish dashboard views.
type: guide
tags: [cli, workflows, dashboard, ssss]
---

# Run decisions and publish views

## Inspect and run a set

```sh
total-recall decision sets list --json
total-recall decision sets show <set-id> --json
total-recall decision sets validate <file-or-set-id> --json
total-recall decision status --json
total-recall decision run --set <set-id> --state <json-or-file> --json
total-recall decision log --set <set-id> --since <iso-timestamp> --limit 10 --json
```

- `sets validate` without an operand checks all Markdown sets under the selected vault's `decisions/` directory without accessing Auth or any provider.
- `status` reports the configured model, provider, endpoint, vault directory, question-set count, and credential presence. In profile mode, `profile_chain` shows supported targets in order and the key presence or setup error for each. The top-level model and endpoint refer to the first valid configuration. The top-level `has_key` aggregates across the chain and does not attest provider readiness.
- `run` takes `--questions <json-or-file>` or `--set <id>`. If both are supplied, `--set` takes precedence. `--state` defaults to `{}` and must be a JSON object. Inline question input must be a non-empty map of supported types. Its validation is less strict than stored set validation.
- `log --set` filters using the recorded decision ID. `log --since` filters by timestamp, and `--limit` defaults to 100 matching rows in ledger order.

See the [CLI handler](../../cli.mjs), [configuration](../operations/configuration.md), and [decision model](../concepts/decision-model.md).

## Check provider readiness

```sh
total-recall decision test --json
```

`test` makes a live configured request for `system_ready` with a confidence threshold of `0.70`. It reports `ready: true` only when the gate passes and the answer is yes. It exits `4` for a valid response that fails to establish readiness. The command uses built-in sample input and does not write a decision event. See the [test handler](../../cli.mjs) and [failure reference](../operations/diagnostics.md).

## Publish a dashboard view

```sh
total-recall decision compose --plugin decision --intent "Summarize release verification"
total-recall decision compose --plugin decision --intent "Summarize release verification" \
  --brain global --page release-verification --title "Release verification" --json
```

The shorter form asks the host to compose a plugin Home and accepts optional `--brain`. A named page requires non-blank `--brain`, `--page`, and `--title` together. The CLI forwards `plugin`, `query`, `brainId`, `pageId` and `pageTitle` to the host via `POST /api/ui-chunks/compose`. On success the text output includes the published path. The handler exits `1` when required arguments are absent or a supplied brain ID is blank. Argument parser errors or missing `TR_PACKAGE_ROOT` exit `2`. An unsuccessful host response exits `3`. See the [compose handler](../../cli.mjs) and [manifest](../../plugin.json).

## Use Decision Home

The manifest declares the `tr-decision-home` element. Six SSSS chunks expose [status](../../ui/chunks/status.md), [sets](../../ui/chunks/sets.md), [run](../../ui/chunks/run.md), [log](../../ui/chunks/log.md), [test](../../ui/chunks/test.md), and [compose](../../ui/chunks/compose.md). See the [Home implementation](../../ui/home.js) and [Home and chunk tests](../../test/ui-home-chunks.test.mjs).
