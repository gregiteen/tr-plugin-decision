---
type: guide
title: Run a Decision
description: Step-by-step use of the decision CLI to validate a question set, run it against the configured provider chain and read the outcome and ledger.
tags: [workflow, cli, decision, guide]
---

# Run a Decision

All commands run as `total-recall decision <subcommand>` ([cli.mjs](../../cli.mjs)).

1. **Configure a model.** Either create the AI Models profile (`total-recall ai-models profile set --app decision --use default --provider openrouter --model <model-id>`, the command quoted in [src/failures.mjs](../../src/failures.mjs)) or pass `--model <id>`. See [Client and target resolution](../architecture/client.md).
2. **Check readiness.** `decision status [--json]` prints the model, provider, profile and its ordered targets, endpoint, vault, whether a key is listed in Auth (`listed in auth`, `not found` or `metadata unavailable`), and the set count ([cli.mjs:117-148](../../cli.mjs)).
3. **Validate the set.** `decision sets validate` checks every `vault/decisions/*.md`; `decision sets validate <file|id>` checks one. Invalid input exits `1`. Validation reads files only and uses no provider or credential. A walkthrough set is in `docs/projects/in-progress/DECISION_QUICKSTART/decision-example.md`.
4. **Run.** `decision run --set <id> --state '<json|file>' [--json]`. Inline questions use `--questions <json|file>`. A set takes precedence over `--questions`. Questions must be a non-empty object whose entries have `type` of `choice`, `noul` or `score`; state must be a JSON object.
5. **Read the result.** `outcome` is `decision` (exit `0`), `abstained` (exit `4`) or `fallback` (exit `4`, only when the set declares `fallback` and no target answered). A provider failure without a fallback exits `3`. Check `act` before acting.
6. **Read the ledger.** `decision log [--set <id>] [--since <iso>] [--limit <n>]` (limit defaults to 100) ([cli.mjs:289-306](../../cli.mjs)).
7. **Smoke test.** `decision test` asks one `noul` question (`system_ready`) gated at `0.70` through the same target chain and exits `4` when readiness is not established ([cli.mjs:308-322](../../cli.mjs)).

See [Decision Model](../concepts/decision-model.md) for gates and ledger rows, and [Failure Codes](../operations/failure-codes.md) for error handling.
