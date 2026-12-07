---
title: Failures and credit alerts
description: Use decision exit codes, Auth diagnostics, and AI Models credit reporting to identify failures.
type: reference
tags: [diagnostics, auth, credit-alerts, cli]
---

# Failures and credit alerts

## Run outcomes

| Exit | `decision run` result |
| --- | --- |
| `0` | `ok: true`, `outcome: decision`, `act: true`. The provider answered and the answered questions passed their gates. |
| `1` | Input or usage error, including invalid state or questions and missing or unreadable question sets. |
| `2` | Configuration, Auth, or runtime error, including `ledger_write_failed` or `run_failed`. An unknown command also exits `2`. |
| `3` | `provider_failed` after the request path produced no usable answers and the run has no non-empty set fallback. |
| `4` | `ok: true`, `act: false`, with `outcome: abstained` for a gate failure or `outcome: fallback` for a recorded set fallback. |

A setup failure before any target reaches the provider path exits `2` without a fallback event. `run --json` reports known failures as `ok: false`, `error`, and `error_code`, plus `diagnostic` when present. `decision test` also uses exits `2` and `3` for setup and provider failure, and exits `4` when its readiness answer is false or below its gate. `test` has no set-level fallback or ledger write. See [CLI handling](../../cli.mjs) and [failure messages](../../src/failures.mjs).

| What failed | `error_code` |
| --- | --- |
| A recognized configuration option needs a value | `option_value_required` |
| Set lookup or read | `question_set_missing`, `question_set_unreadable` |
| Inline questions or state | `questions_json_invalid`, `questions_invalid`, `state_json_invalid`, `state_invalid` |
| Saved configuration, provider, or timeout | `config_invalid`, `provider_invalid`, `timeout_invalid` |
| Endpoint or credential reference | `endpoint_invalid`, `endpoint_override`, `openai_endpoint_override`, `credential_invalid`, `credential_endpoint` |

See the [failure catalog](../../src/failures.mjs), [configuration checks](../../src/config.mjs), and [CLI argument handling](../../cli.mjs).

## Profile and Auth diagnostics

- `profile_missing` means AI Models returned `not_found`. The CLI prints `total-recall ai-models profile set --app decision --use default --provider openrouter --model <model-id>`. `profile_invalid` covers an `ok: true` response that failed profile resolution, such as a profile without a usable target. `profile_unavailable` covers other lookup failures.
- `credential_missing` means none of the configured names resolved to a key. `auth_unavailable` covers unclassified Auth failures. In `status --json`, an entry's `has_key: false` means no name was listed and `has_key: null` means metadata lookup failed. Targets with invalid configuration report an `error_code` instead.
- Auth diagnostics use `{ code, stage, providerAttempted: false }`. Decision maps recognized native `AuthStoreError` codes to fixed stages and messages.

| Stage | Codes |
| --- | --- |
| `store_read` | `auth_store_uninitialized`, `auth_store_unreadable`, `auth_store_format_refused` |
| `store_unlock` | `auth_store_locked`, `auth_carrier_unavailable` |
| `store_decrypt` | `auth_store_decrypt_failed` |
| `credential_audit` | `auth_audit_busy`, `auth_audit_unavailable` |
| `auth_runtime` | `auth_unavailable` while loading Auth or locating the host store |
| `credential_lookup` | `credential_missing` or `auth_unavailable` during lookup |

Setup diagnostics use Decision's messages and omit native error details. For example, an Auth unlock failure on the `run` path with no usable alternate target reports:

```json
{
  "ok": false,
  "error": "The Auth credential store could not be unlocked",
  "error_code": "auth_store_locked",
  "diagnostic": {
    "code": "auth_store_locked",
    "stage": "store_unlock",
    "providerAttempted": false
  }
}
```

See the [resolver](../../src/config.mjs), [failure messages](../../src/failures.mjs), and [native Auth tests](../../test/native-auth-failure.test.mjs).

## Provider credit alerts

On a non-successful HTTP response, Decision recognizes OpenRouter HTTP `402` even when the response body is unreadable. For OpenAI, it recognizes `error.code: credit_balance_exhausted` when a credential reference is available. Ordinary rate-limit responses do not qualify. Configured requests forward the Auth key name that supplied the key, including the shared OpenRouter key when lookup fell through to it.

Under a host, the default reporter loads the active AI Models `credit-alerts` runtime and calls `reportProviderCreditError` with the provider, HTTP status, credential name when available, `app: decision`, `use: default` and an optional safe code. The code must be a string of 1–80 word characters or hyphens. The report omits the key value and raw response body. SDK callers can inject `reportCreditError`. The default reporter returns without delivery when `TR_PACKAGE_ROOT` is absent. If the reporter throws or AI Models returns a non-OK delivery result, the client warns `Decision could not deliver the provider credit alert through AI Models.` and continues normal provider failure handling.

See the [client implementation](../../src/client.mjs), [credit-response tests](../../test/client.test.mjs), and [credential binding and fallback tests](../../test/default-config.test.mjs).
