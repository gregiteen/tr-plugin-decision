---
type: reference
title: API Operations
description: Documents the provider endpoints, request and response formats, and error handling for the OpenRouter and OpenAI Decisions APIs.
tags: [api, decisions, client]
sources:
  - id: openwiki-source-ce55a6868a4a3b6feb2f13e2
    resource: repo://test/auth-client.test.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-09T23:33:05.464Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-12T21:01:02.511Z
---

## API Operations

The plugin requests typed decisions from two providers, OpenRouter and OpenAI. Sources: [src/client.mjs](../../src/client.mjs), [src/config.mjs](../../src/config.mjs).

### Endpoints

- **OpenRouter primary**: `https://openrouter.ai/api/alpha/decisions` (override with `DECISION_ENDPOINT`).
- **OpenRouter fallback**: `https://openrouter.ai/api/v1/systemone` (TypeSafe System One path, same contract), used only when the primary is the default endpoint or shares the fallback's origin.
- **OpenAI**: `https://api.openai.com/v1/decisions`; no override and no fallback.

Endpoints must be HTTPS and are rejected if they carry credentials, a query or a fragment. Requests use `redirect: 'error'`.

## OpenRouter

### Request Format

The API expects a POST request with the following JSON payload:

```json
{
  "model": "string",
  "state": {},
  "questions": {
    "question_key": {
      "type": "choice | noul | score",
      "instructions": "string",
      "criteria": {
        // Type-specific structure
      }
    }
  }
}
```

#### Question Types

1. **Choice Questions (`type: "choice"`)**
   - `criteria`: An object mapping option names to descriptions.
   - Example:
     ```json
     {
       "type": "choice",
       "instructions": "Which team owns this?",
       "criteria": {
         "payments": "Payments Team",
         "frontend": "Frontend Team"
       }
     }
     ```

2. **Noul Questions (`type: "noul"`)**
   - `criteria`: An optional object with exactly `true` and `false` keys.
   - Example:
     ```json
     {
       "type": "noul",
       "instructions": "Is this a bug?",
       "criteria": {
         "true": "Yes, it's a bug",
         "false": "No, it's not a bug"
       }
     }
     ```

3. **Score Questions (`type: "score"`)**
   - `criteria`: An ordered array, lowest level first.
   - Example:
     ```json
     {
       "type": "score",
       "instructions": "Rate the risk level",
       "criteria": ["low", "medium", "high"]
     }
     ```

### Response Format

A successful response includes:

```json
{
  "id": "string",
  "model": "string",
  "provider": "string",
  "answers": {
    "question_key": {
      "type": "choice | noul | score",
      "choice": "string",
      "noul": number,
      "score": number,
      "confidence": number,
      "probabilities": {
        "option": number
      }
    }
  },
  "usage": {
    "cost": number,
    "prompt_tokens": number,
    "completion_tokens": number
  }
}
```


### Error Handling

- **Non-2xx or unusable body on the primary**: 404, 405, 410, 502 or a body with no valid answers triggers one retry on the fallback endpoint (`targetShouldFallback`). Other statuses end the attempt.
- **402**: reported as a provider credit failure, see [Credit Alerts](credit-alerts.md).
- **Network error, timeout or abort**: treated as no answer.
- No answer from a target moves the run to the next profile target; when none answers, the CLI applies the set fallback or fails with `provider_failed` ([Failure Codes](failure-codes.md)).

## OpenAI

Request: `POST` `{ "model", "input", "questions": [...] }` with `Authorization: Bearer <key>`. `input` is the JSON-encoded state. Questions map as follows (`toOpenAiQuestions`):

| Plugin type | OpenAI type | Fields |
| --- | --- | --- |
| `noul` | `predicate` | `name`, `instructions` |
| `choice` | `choice` | `name`, `instructions`, `choices: [{ value, description? }]` from `criteria` or `options` |
| `score` | `score` | `name`, `instructions`, `levels: [{ label, description? }]` from the ordered `criteria` array |

`instructions` is the question's `instructions`, else its string `criteria`, else its name. Answers arrive as a list matched by `name`: a `predicate` needs a finite `probability` (`value = probability >= 0.5`, confidence is the larger of the probability and its complement), a `score` needs a finite `score` (clamped to the number of levels minus one), and a `choice` needs a non-empty `choice` that is one of the allowed values; `confidence` defaults to 1. Refusals, missing answers and mismatched types yield no answer for that question. The `Decision` reports `cost` `0` and token counts from `usage.input_tokens` and `usage.output_tokens`.

### Client Behavior

1. **Request validation**: a missing `apiKey`, `model` or `questions` returns no decision.
2. **Provider check**: any provider other than `openai` or `openrouter` throws.
3. **Fallback logic**: OpenRouter only, for the statuses above.
4. **Response parsing**: answers are normalised into a `Decision`; OpenRouter metadata records latency, endpoint used, model, `usage.cost` and token counts (`prompt_tokens`, `completion_tokens`).
5. **Target order**: through the CLI, `requestConfiguredDecision` tries each target of the `decision/default` profile in order ([Client and target resolution](../architecture/client.md)).

### Example Usage

```javascript
import { requestDecision } from './src/client.mjs';

const decision = await requestDecision({
  apiKey: 'your-api-key',
  model: 'your-model-id',
  questions: {
    is_bug: { type: 'noul', instructions: 'Is this a bug?' },
    team: { type: 'choice', options: ['payments', 'frontend'] },
  },
});

if (decision) {
  console.log(decision.noul('is_bug'));
  console.log(decision.choice('team'));
}
```

With a `model`, the call goes to a single target using the caller's key and provider (default `openrouter`); without one it uses the CLI's profile and Auth resolution.

### Testing

`test/client.test.mjs` covers endpoint validation, fallback behaviour, request and response parsing, mismatched types and missing answers, and credit reporting. `test/default-config.test.mjs` covers profile-chain resolution.
