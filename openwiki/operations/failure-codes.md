---
type: reference
title: Failure Codes
description: The stable error codes the decision CLI emits, how they are printed, and which exit code each produces.
tags: [operations, errors, exit-codes, reference]
---

# Failure Codes

Sources: [src/failures.mjs](../../src/failures.mjs), [cli.mjs:70-84](../../cli.mjs), [cli.mjs:353-382](../../cli.mjs), [src/config.mjs](../../src/config.mjs).

`DecisionFailure` carries a stable `code` and fixed message text. With `--json` the CLI prints `{ "ok": false, "error": <message>, "error_code": <code>, "diagnostic"?: {...} }`; without it, `Error: <message>` goes to stderr. Auth failures include `diagnostic: { code, stage, providerAttempted: false }`.

## Codes

| Group | Codes |
| --- | --- |
| Profile | `profile_missing` (create it with `total-recall ai-models profile set --app decision --use default --provider openrouter --model <model-id>`), `profile_invalid` (needs an OpenAI or OpenRouter model), `profile_unavailable` |
| Configuration | `config_invalid`, `provider_invalid`, `timeout_invalid`, `credential_invalid`, `endpoint_invalid`, `endpoint_override`, `openai_endpoint_override`, `credential_endpoint` |
| Auth | `credential_missing`, `auth_unavailable`, `auth_store_uninitialized`, `auth_store_unreadable`, `auth_store_locked`, `auth_carrier_unavailable`, `auth_store_format_refused`, `auth_store_decrypt_failed`, `auth_audit_busy`, `auth_audit_unavailable` |
| Input | `option_value_required`, `question_set_unreadable`, `question_set_missing`, `questions_json_invalid`, `state_json_invalid`, `questions_invalid`, `state_invalid` |
| Run | `provider_failed`, `ledger_write_failed`, `run_failed` |

## Exit codes

| Exit | Source |
| --- | --- |
| `0` | decision passed all gates |
| `1` | input failures raised inside `run` (`question_set_*`, `questions_*`, `state_*`), `option_value_required`, and `sets` / `compose` usage errors |
| `2` | any `DecisionFailure` thrown from a subcommand (profile, configuration, Auth, `ledger_write_failed`), `run_failed` for other errors in `run`, an unknown subcommand, other errors elsewhere, and `compose` without a host |
| `3` | `provider_failed` (no target answered and no set fallback); `compose` when the dashboard call fails |
| `4` | abstained, deterministic fallback applied, or a smoke test that did not establish readiness |

Auth codes map to stages: `store_read` (`auth_store_uninitialized`, `auth_store_unreadable`, `auth_store_format_refused`), `store_unlock` (`auth_store_locked`, `auth_carrier_unavailable`), `store_decrypt` (`auth_store_decrypt_failed`) and `credential_audit` (`auth_audit_busy`, `auth_audit_unavailable`). Any other lookup error is `auth_unavailable`.

Back to [Operations](index.md) and the [Quickstart](../quickstart.md).
