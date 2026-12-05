---
type: architecture
title: Client and target resolution
description: How the Decision plugin resolves provider targets and Auth credentials, calls the provider, and translates answers.
tags: [architecture, client, config, auth, providers]
---

# Client and target resolution

Sources: [src/config.mjs](../../src/config.mjs), [src/client.mjs](../../src/client.mjs), [src/failures.mjs](../../src/failures.mjs), [auth-client.mjs](../../auth-client.mjs).

## Target resolution (`resolveConfigs`)

`resolveConfigs(options)` is a generator that yields one entry per provider target, either `{ provider, model, profile, config }` or `{ ..., error }` when that target cannot be configured ([src/config.mjs](../../src/config.mjs)).

- **Explicit model.** If `--model`, the saved `model` field (from `TR_PLUGIN_CONFIG`, ignored when `TR_PLUGIN_ID` names another plugin) or `DECISION_MODEL` is set, exactly one target is used, with provider from `--provider`, saved `provider`, `DECISION_PROVIDER` or `openrouter`.
- **Profile chain.** Otherwise `defaultTargets()` runs `total-recall ai-models profile get --app decision --use default --json` (binary overridable with `TOTAL_RECALL_BIN`; 10 s timeout) and uses `profile.primary` followed by `profile.fallbacks`, keeping entries that have a non-empty `model` and a supported provider. A `not_found` error becomes `profile_missing`; a successful reply with no usable target becomes `profile_invalid`; anything else is `profile_unavailable` ([src/config.mjs](../../src/config.mjs)). The profile id reported is `decision/default`.
- **Pinned target.** Passing `--provider`, `--credential` or `--endpoint` restricts the chain to its first target.
- **Per-target config.** `timeoutMs` comes from `--timeout`, then `DECISION_TIMEOUT`, then 30000, and must be an integer from 1 to 300000. Only the primary target uses `--credential` or the saved `credential`; later targets use the profile target's own `credential`.

### Provider rules

| Provider | Endpoint | Credential names |
| --- | --- | --- |
| `openai` | `https://api.openai.com/v1/decisions`; `--endpoint` is refused (`openai_endpoint_override`) | the named credential, else `OPENAI_API_KEY` |
| `openrouter` | `DECISION_ENDPOINT` or `https://openrouter.ai/api/alpha/decisions`; an override must equal that approved endpoint, or be `https://openrouter.ai/api/v1/systemone` when the approved one is the default (`endpoint_override`) | the named credential; else saved `credentialSource` `openrouter` gives `OPENROUTER_API_KEY`; `dedicated` or a non-official endpoint gives `DECISION_MODEL_API_KEY`; otherwise `DECISION_MODEL_API_KEY` then `OPENROUTER_API_KEY` |

`OPENROUTER_API_KEY` is never usable against a non-official endpoint (`credential_endpoint`). Endpoints must be HTTPS without credentials, query or fragment (`endpoint_invalid`). Credential names must match `^[A-Z][A-Z0-9_]*$` (`credential_invalid`).

## Credential lookup

`authCredential` ([src/config.mjs](../../src/config.mjs)) has two paths:

- Under a Total Recall host (`TR_PACKAGE_ROOT` set) it loads the `auth` plugin's `host-secrets-store` and `secrets-store` modules and reads through `getSecret(..., { actor: 'decision', action: 'use', requireReady: true })`; presence checks use `listSecretsMeta`.
- Otherwise [auth-client.mjs](../../auth-client.mjs) shells out to `total-recall auth secret get|list|set` (30 s timeout, `TOTAL_RECALL_BIN` override).

Typed `AuthStoreError` codes (`auth_store_uninitialized`, `auth_store_unreadable`, `auth_store_locked`, `auth_carrier_unavailable`, `auth_store_format_refused`, `auth_store_decrypt_failed`, `auth_audit_busy`, `auth_audit_unavailable`) are preserved as `DecisionFailure` codes with a diagnostic `stage` (`store_read`, `store_unlock`, `store_decrypt` or `credential_audit`) and `providerAttempted: false`; any other error becomes `auth_unavailable`. `credential_missing` is raised when none of a target's credential names is set.

## Requesting a decision

`requestConfiguredDecision(options)` ([src/client.mjs:58-78](../../src/client.mjs)) walks the targets in order. A target with a setup error or missing credential is skipped and the first such failure is remembered; the first target whose provider returns a `Decision` wins. If no target was ever attempted, the remembered setup failure is thrown; if targets were attempted and none answered, it returns `null`.

`requestDecision(options)` is the programmatic entry. With no `model` it delegates to `requestConfiguredDecision` and reports failures through `options.onFailure`; with a `model` it calls the single target directly with the caller's key.

- **OpenRouter** posts `{ model, state, questions }` (questions through `normalizeQuestions`) with `redirect: 'error'` and an abort timeout. On 404, 405, 410, 502 or an unusable body it retries once on the same-origin fallback endpoint.
- **OpenAI** posts `{ model, input, questions }` where `input` is the JSON-encoded state and questions go through `toOpenAiQuestions`. No fallback endpoint.
- Answers are translated by `extractAnswers` / `fromOpenAiAnswers`; anything unrecognised yields no answer. Provider failures that look like exhausted credit are reported as described in [Credit Alerts](../operations/credit-alerts.md).

Next: [Architecture Overview](overview.md), [API Operations](../operations/api.md).
