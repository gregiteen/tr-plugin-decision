---
title: Quickstart
description: Install Decision, validate a question set offline, and run with a configured AI Models profile.
type: guide
tags: [decision, setup, guide]
---

# Quickstart

`tr-plugin-decision` 0.4.5 registers the `decision` command and a Node runtime client. It asks OpenRouter or OpenAI for typed answers (`choice`, `noul` for yes/no, and `score`). The CLI gates the answers and records provider results or a configured set fallback. See the [plugin manifest](../plugin.json), [CLI handler](../cli.mjs), and [decision model](concepts/decision-model.md).

## Install and validate a question set

```sh
total-recall plugin install <git-url-of-this-repository>
```

From a checkout of this repository, validate the sample. This reads the file and makes no provider request or credential lookup.

```sh
total-recall decision sets validate vault/decisions/smoke-test.md --json
```

A valid file returns `ok: true`. The sample contains one `noul` question gated at `0.7` and declares `human_review` as its fallback. See the [sample](../vault/decisions/smoke-test.md) and [validation handler](../cli.mjs).

## Configure and run

Set `decision/default` in AI Models with your selected model ID and store the relevant key through Auth. The following command includes an optional, ordered OpenAI fallback. Replace the model IDs with your own selections.

```sh
total-recall ai-models profile set --app decision --use default --provider openrouter --model <model-id> --fallback openai:<fallback-model-id>
total-recall decision status --json
```

`status` shows the ordered `profile_chain` and Auth key presence. For OpenRouter, the default lookup checks `DECISION_MODEL_API_KEY` first and can use `OPENROUTER_API_KEY` on official endpoints. OpenAI defaults to `OPENAI_API_KEY`. An explicit `--model` bypasses the profile. See [model and credential configuration](operations/configuration.md) and the [resolver](../src/config.mjs).

```sh
total-recall decision run --set <set-id> --state '{"message":"Example task"}' --json
total-recall decision log --set <set-id> --limit 10 --json
```

`run` sends the questions and state to the configured provider and can write a native event. Use `--questions <json-or-file>` for an inline question map. For each requested question, inspect `answered` alongside the run-level `act` and `outcome` before consuming the result. Exit `4` covers abstention and a recorded set fallback. `decision test --json` makes a live readiness request without appending a decision event. See [CLI workflows](workflows/cli.md), [outcome and error codes](operations/diagnostics.md), and the [CLI handler](../cli.mjs).

## Repository checks

At `7e48620`, the package pins `@gregiteen/ssss-cli` and the `@ssss/cli` override to `0.14.8`, and pins the development host `total-recall-brain` to `3.52.20`. `npm test` runs `node --test test/*.test.mjs` and `npm run validate` runs `ssss conformance --engine`. The quality configuration lists SSSS validation and `total-recall code-quality plugin-check` as fast checks and the test suite as a full check. See the [package scripts and pins](../package.json) and [quality configuration](../.agent/skills/code-quality/config.json).

## Reading map

- [Architecture](architecture.md) covers the CLI, client, and host boundaries.
- [Concepts](concepts/index.md) covers question sets, gates, and persistence.
- [Operations](operations/index.md) covers configuration, API contracts, and diagnostics.
- [Workflows](workflows/index.md) covers CLI commands and dashboard composition.
- [OpenWiki index](index.md) lists the documentation hubs.
