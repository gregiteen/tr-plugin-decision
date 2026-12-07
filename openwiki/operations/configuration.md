---
title: Model and credential configuration
description: Decision resolves model overrides, ordered AI Models targets, endpoints, and Auth key references.
type: reference
tags: [configuration, ai-models, auth, providers]
---

# Model and credential configuration

## Choose a model

For CLI `run`, `test`, and `status`, model precedence is `--model`, saved `model`, then `DECISION_MODEL`. For an explicit model, provider precedence is `--provider`, saved `provider`, then `DECISION_PROVIDER`, with `openrouter` as the default. The supported provider IDs are `openrouter` and `openai`. See the [CLI handler](../../cli.mjs) and [configuration resolver](../../src/config.mjs).

Without a model override, Decision reads the AI Models profile with `total-recall ai-models profile get --app decision --use default --json`. It considers the primary followed by fallbacks in order, dropping targets with blank models or unsupported providers. The provider and model come from each retained target. There is no built-in model ID. In profile mode, passing `--provider`, `--credential`, or `--endpoint` restricts resolution to the first supported target. Its provider still comes from the profile. `--timeout` applies per request attempt and leaves the chain intact. See the [resolver](../../src/config.mjs) and [configuration tests](../../test/default-config.test.mjs).

`run`, `test` and the configured Node client continue past a target that cannot be configured, has no usable credential, or returns no usable answers. The first target with at least one parsed answer wins. Confidence gates run afterward in the CLI. The first setup error is returned when no target reaches the request path. See the [provider client](../../src/client.mjs) and [CLI handler](../../cli.mjs).

## Resolve the Auth reference

For the first supported target, the key name comes from `--credential`, saved `credential`, the profile target's `credential`, or provider defaults, in that order. Later targets use their own `credential` or provider defaults. Explicit names match `^[A-Z][A-Z0-9_]*$` after trimming.

| Target | Default Auth lookup |
| --- | --- |
| OpenAI | `OPENAI_API_KEY` |
| OpenRouter, official endpoint | `DECISION_MODEL_API_KEY` first, then `OPENROUTER_API_KEY` if the dedicated key is absent |
| OpenRouter, custom endpoint | `DECISION_MODEL_API_KEY` |

For OpenRouter, saved `credentialSource: dedicated` restricts lookup to `DECISION_MODEL_API_KEY` and `credentialSource: openrouter` selects `OPENROUTER_API_KEY`. An explicit key name takes precedence over `credentialSource`. The resolver rejects the shared `OPENROUTER_API_KEY` on custom endpoints. A credential lookup error ends lookup for that target. See the [configuration schema](../../core/config.schema.json) and [resolver](../../src/config.mjs).

With `TR_PACKAGE_ROOT`, the resolver loads active Auth modules, selects the host secrets brain and requests a ready store. Inference reads the key with `actor: decision` and `action: use`. Status queries metadata for a row with `set: true`. Without `TR_PACKAGE_ROOT` the adapter runs `total-recall auth secret get <key> --json` or `total-recall auth secret list --json`. `TOTAL_RECALL_BIN` selects the executable for CLI Auth and AI Models profile calls. See the [resolver](../../src/config.mjs) and [Auth adapter](../../auth-client.mjs).

Edit saved settings in the dashboard or through the host configuration API. Read the current values first. `configuration-put` replaces saved values. The host passes the saved object in `TR_PLUGIN_CONFIG`.

```sh
total-recall api plugins configuration-get decision
total-recall api plugins configuration-put decision --data '{"values":{"credentialSource":"openrouter"}}'
```

See the [saved settings example](../../README.md#install-in-total-recall) and [manifest](../../plugin.json).

## Endpoint and timeout controls

- OpenRouter uses `DECISION_ENDPOINT` or `https://openrouter.ai/api/alpha/decisions`. `--endpoint` may select that approved URL or, when the approved URL is the official alpha endpoint, `https://openrouter.ai/api/v1/systemone`. The resolver requires HTTPS without embedded credentials, query, or fragment.
- OpenAI uses `https://api.openai.com/v1/decisions` and rejects `--endpoint`.
- `--timeout` takes precedence over `DECISION_TIMEOUT`. The configured path accepts integer milliseconds in `1..300000`, default `30000`. The runtime records reported cost in results but implements no `DECISION_COST_CEILING` check.

See the [configuration resolver](../../src/config.mjs) and [provider transport](api.md).
