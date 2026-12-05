---
type: reference
title: Credit Alerts
description: How the Decision client reports exhausted provider credit through the AI Models credit-alerts module.
tags: [operations, credit, alerts, ai-models, providers]
---

# Credit Alerts

When a provider rejects a Decision request because credit is exhausted, the client reports it through the host's AI Models plugin so Operator Alerts can deliver it. Source: `reportProviderFailure` and `reportHostCreditError` in [src/client.mjs:188-211](../../src/client.mjs); tests in `test/client.test.mjs`.

## When a report is sent

| Provider | Condition |
| --- | --- |
| `openrouter` | the response status is `402` |
| `openai` | the target has a named credential **and** the error body's `error.code` is `credit_balance_exhausted` |

Any other failed response is not reported. The error `code` is read from the JSON body when present and passed on only if it matches `^[\w-]{1,80}$`; a `402` alone is enough for OpenRouter.

## What is sent

`reportCreditError({ provider, status, credential, app: 'decision', use: 'default', code })`. The default implementation, `reportHostCreditError`:

1. Does nothing when `TR_PACKAGE_ROOT` is unset (no host).
2. Loads the `ai-models` plugin's `credit-alerts` module via the host's `src/core/plugin-runtime.mjs` (`activeRequired: true`) and calls `reportProviderCreditError(details)`.
3. Throws if the report is not `ok`, with the message `Operator Alerts did not confirm delivery`.

A caller may inject its own `reportCreditError` into the request options.

## Failure handling

A reporting error never changes the decision result: it is caught and logged with `console.warn('Decision could not deliver the provider credit alert through AI Models.')`, and the request still counts as a failed target so the run continues to the next profile target or the set fallback ([Client and target resolution](../architecture/client.md)).

See also [API Operations](api.md) and [Failure Codes](failure-codes.md).
