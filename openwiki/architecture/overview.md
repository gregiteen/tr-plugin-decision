---
title: Architecture overview
description: The Decision runtime shares configured provider selection between the CLI and Node client and uses the host for persistence and dashboard composition.
type: architecture
tags: [architecture, decision, ssss]
---

# Architecture overview

The [manifest](../../plugin.json) registers the `decision` CLI and the `client` and `connections` runtime modules. The CLI and exported Node client both support configured decisions. The CLI also owns confidence gating, ledger writes, and the dashboard composition command.

| Component | Responsibility |
| --- | --- |
| [CLI handler](../../cli.mjs) | Parses command arguments, loads question sets, gates results, records `run` outcomes, and renders CLI output. |
| [Configuration resolver](../../src/config.mjs) | Resolves explicit overrides or the ordered AI Models `decision/default` profile, validates target configuration, and looks up credentials through Auth. |
| [Provider client](../../src/client.mjs) | Tries configured targets, shapes and sends requests, handles provider responses, and reports qualifying credit failures via AI Models. |
| [Decision container](../../src/decision.mjs) and [gates](../../src/gates.mjs) | Expose typed values and compare confidence against per-question thresholds. |
| [Question and event store](../../src/store.mjs) | Parses and validates SSSS question documents, hashes state, and reads or writes decision records through the host. |
| [Connection report](../../src/connections.mjs) | Classifies the latest qualifying ledger receipt for host Settings. |
| [Home element](../../ui/home.js) | Presents CLI-backed readiness, question sets, decision log, smoke test, and composition controls. |

## Host boundaries

- AI Models owns `decision/default`. Auth owns the stored key values. The [configuration resolver](../../src/config.mjs) loads the host Auth modules when `TR_PACKAGE_ROOT` is set and otherwise uses the [Auth CLI adapter](../../auth-client.mjs).
- The [storage adapter](../../src/ssss-store.mjs) binds `PluginStateStore` from `src/core/plugin-state-store.mjs` **in the Total Recall host package**. It checks `TR_PACKAGE_ROOT`, a resolvable `total-recall-brain` dependency, checkout candidates, and the working directory, verifies package identity, and fails at import time if no verified host is found.
- `decision compose` forwards a request to the host's `POST /api/ui-chunks/compose`. See the [CLI handler](../../cli.mjs) and [composition workflow](../workflows/cli.md#publish-a-dashboard-view).
- The [extension registry](../../registry/extensions/decision.json) declares `decision_questions` as structural and `decision_made` as append-only and tenant-private. The [core registry](../../registry/core.json) describes resource-bound exports as requirement declarations for resources such as domains, phone numbers, and integration connections.

## Manifest declarations

The manifest lists `decision-records` and `decision-choices` as memory categories. It identifies the Auth plugin with `passkey` and `google-oauth2` methods and requires session verification. Its deploy block lists `ssss-app`, `nextjs`, `react`, and `flask`, requires SSSS `>=0.9.3`, and declares `auth:session:verify`, `ssss:vault:read`, `ssss:vault:write`, and `ssss:events:append`. The Home element references [design tokens](../../DESIGN.md). See the [manifest](../../plugin.json).

For model selection and Auth bindings, see [configuration](../operations/configuration.md). For record shapes and gates, see the [decision model](../concepts/decision-model.md).
