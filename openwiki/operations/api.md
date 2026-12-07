---
title: API operations
description: This reference describes the provider endpoints, request shapes, response parsing, and retry behavior implemented by Decision.
type: reference
tags: [api, openrouter, openai, transport]
---

# API operations

The [provider client](../../src/client.mjs) sends JSON with HTTP `POST`, a Bearer credential, an `AbortController` timeout per attempt, and `redirect: 'error'`. See [configuration](configuration.md) for endpoint and key restrictions on configured calls and [Client](../architecture/client.md) for explicit SDK calls.

## OpenRouter

The primary endpoint is `https://openrouter.ai/api/alpha/decisions`. The default retry endpoint is `https://openrouter.ai/api/v1/systemone`. The body uses a keyed question map and includes `model`, `state` (default `{}`), and `questions`. For example, the plugin sends this shape after normalizing a yes/no question:

```json
{
  "model": "<model-id>",
  "state": { "ready": true },
  "questions": {
    "ready": {
      "type": "noul",
      "instructions": "Is the service ready?"
    }
  }
}
```

`normalizeQuestions` accepts a string `criteria` as instructions when `instructions` is absent. Choice questions can use an option-to-description `criteria` map or an `options` list that the client turns into that map. It also copies supplied `options` as `_options` into the outgoing question. For `noul` the client passes through an object `criteria` when present. For `score` it passes through a non-empty array of criteria in the supplied order.

`extractAnswers` reads an `answers` object keyed by question. It skips an answer with a conflicting type, a missing or invalid value, or a choice outside a supplied `options` list. A finite `noul` number is treated as probability of yes and converted to a boolean at `0.5` with confidence for the selected side. A finite `score` is retained. A choice prefers its entry in `probabilities` as confidence, then the reported `confidence`. Choice and score use `1` when confidence is absent. OpenRouter usage fields include `cost` and `prompt_tokens`.

One endpoint retry uses the same model and key when the retry URL is different and same-origin, and the primary returned `404`, `405`, `410`, `502`, or a parsed response with no usable answers. Invalid JSON or a transport exception exits that target without an endpoint retry. Both URLs are checked as HTTPS without credentials, queries, or fragments. See [OpenRouter transport and response parsing](../../src/client.mjs) and the [client tests](../../test/client.test.mjs).

## OpenAI

The client posts to `https://api.openai.com/v1/decisions`. Its body uses `{ model, input, questions }`, where `input` is the JSON-encoded state string and `questions` is an array of named entries:

| Plugin type | Wire shape |
| --- | --- |
| `noul` | `predicate` with `name` and `instructions` |
| `choice` | `choice` with `choices` entries containing `value` and optional `description` |
| `score` | `score` with `levels` entries containing `label` and optional `description`, in the supplied order |

Instructions fall back from `instructions` to string `criteria` to the question name. The client reads an `answers` array by `name`. A predicate's `probability` determines yes/no at `0.5`. A score is bounded below by zero and, when levels are present, above by the last level index. Choice parsing checks declared options or the keys of its criteria map. Refusals and unrecognized answers are skipped. OpenAI supplies input token count via `usage.input_tokens` and the client sets cost to `0`. There is one HTTP attempt per OpenAI target. See the [OpenAI adapter](../../src/client.mjs) and [client tests](../../test/client.test.mjs).

## Returning to the target chain

A provider yields a `Decision` with one or more parsed answers or returns `null`. A partial answer stops the configured chain. When a target returns `null`, the configured path can try a later profile target with its own provider, model and credential. This is independent of the OpenRouter same-model endpoint retry. Qualifying HTTP failures can report [provider credit alerts](diagnostics.md#provider-credit-alerts). See [configured request handling](../../src/client.mjs).
