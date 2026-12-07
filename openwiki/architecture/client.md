---
title: Client
description: The exported Node client supports host-configured decisions and explicit requests with caller-supplied credentials.
type: reference
tags: [client, node, sdk, decision]
---

# Client

The [manifest](../../plugin.json) exports `src/client.mjs` as the `client` runtime module. The [shipped skill](../../skills/decision/SKILL.md) shows how Total Recall callers load it.

```js
import { loadPluginModule } from 'total-recall-brain/src/core/plugin-runtime.mjs';

const { requestDecision } = await loadPluginModule('decision', 'client');
const decision = await requestDecision({
  state: { ready: true },
  questions: { ready: { type: 'noul', instructions: 'Is the service ready?' } },
  onFailure(error) {
    console.error(error.code);
  },
});

if (decision && Object.hasOwn(decision.answers, 'ready')) {
  console.log(decision.noul('ready'), decision.confidence('ready'));
}
```

## Configured requests

With `model` omitted or `null`, `requestDecision` uses the CLI's model override, profile, endpoint and Auth resolution. Auth supplies the key on this path. A `TR_PLUGIN_CONFIG` belonging to another `TR_PLUGIN_ID` is ignored. The client returns the first `Decision` with at least one usable answer, or `null` on a typed setup failure or exhaustion. Optional `onFailure(error)` receives the final `DecisionFailure` in those cases. The client returns `null` before invoking it when questions are missing or `fallbackEndpoint` specifies an unapproved non-null URL. A `null` `fallbackEndpoint` disables the OpenRouter endpoint retry. See the [client](../../src/client.mjs), [resolver](../../src/config.mjs), and [configured-client tests](../../test/default-config.test.mjs).

## Explicit requests

Passing `model` directly uses the caller's `apiKey`, `provider` (default `openrouter`), and transport options such as `timeoutMs`, `fetchFn`, and OpenRouter `endpoint` and `fallbackEndpoint`. A supported provider failure returns `null`, and an unsupported provider throws. The explicit path bypasses the configured profile and Auth lookup. A caller that supplies the Auth key reference as `credential` can include it in [credit error reporting](../operations/diagnostics.md#provider-credit-alerts). See the [provider client](../../src/client.mjs) and [client tests](../../test/client.test.mjs).

## Results

`Decision` exposes `answers`, `choice(key)`, `noul(key)`, `score(key)`, `probability(key)`, and `confidence(key)`. Missing answers yield accessor defaults, including `1.0` for confidence, so check membership in `answers` before using these values. The result includes `modelVersion`, `endpointUsed`, `latencyMs`, `cost` and `inputTokens`. Callers apply their own gates or use `applyGates`. The client does not append the CLI ledger. See the [result container](../../src/decision.mjs), [gate evaluator](../../src/gates.mjs), and [CLI handler](../../cli.mjs).
