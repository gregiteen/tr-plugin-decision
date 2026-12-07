# TR_PLUGIN_DECISION_MASTER — Architecture

> **Project Prefix**: `TR_PLUGIN_DECISION_MASTER`
> **Kanban State**: 🏗️ In Progress
> **Author**: Codex
> **Date**: 2026-12-05
> **Based on audit**: [TR_PLUGIN_DECISION_MASTER_AUDIT.md](TR_PLUGIN_DECISION_MASTER_AUDIT.md) (Complete, `7e48620`)

## Current runtime

1. The host dispatches the six declared CLI operations and supplies saved Decision configuration. The native Home calls these same operations through the host bridge and parses structured JSON even on non-zero exits. The six scriptless chunks bind declared output paths and root design tokens.
2. The CLI and model-less Node client share `src/config.mjs` and `requestConfiguredDecision`. The selected explicit or saved model takes precedence, followed by the environment and the AI Models profile. Configured requests resolve an Auth credential per target. Explicit SDK calls retain their supplied model, provider, key and transport.
3. `src/client.mjs` normalizes provider data into `Decision` from `src/decision.mjs`. Its accessors retrieve typed values and metadata. `src/gates.mjs` computes act or abstain. `cli.mjs` records provider and fallback outcomes and returns stable envelopes. The connections module reads the same ledger for provenance-based status. AI Models receives supported credit failures with the resolved Auth label.
4. `src/store.mjs` parses question-set frontmatter with the shared SSSS parser and validates its shape. Offline Quickstart uses that path. The same store supplies the CLI and ledger consumers with canonical hashes and native state reads and writes through `src/ssss-store.mjs`. The host controls the native operation implementation. Installed acceptance must exercise the actual authorization and retry boundary.
5. `compose` sends plugin, intent and optional brain and named page fields to the authenticated host route. The host selects eligible SSSS blocks, authorizes the destination and persists the published page. Maintain this path when adding catalog validation, export and explicit deterministic fallback.

## Required contract changes

- Validate stored and inline inputs against their documented forms before provider use. Pin outcome and confidence handling where a provider gives only partial answers. Keep existing explicit consumers and shared SDK defaults compatible. Finish stable ledger identity and validation before relying on the log, connection receipts or mounted dashboard for acceptance.
- Separate recent-event slicing from presentation ordering. Preserve set and time filters and ledger provenance when changing the limited result.
- Define one catalog and blueprint contract with host and renderer owners. Catalog candidates come from authorized SSSS input. Preserve established publication semantics and prove bounded batching, selected content validation, audit records, format exports, and deterministic fallback. The published-page path currently rejects a selection without Decision provenance.
- Give the Python client the same documented typed and failure behaviors, with consumer-owned credential resolution. Keep eval fixtures and discovery evidence grounded in real consumers and supplied data.

## Named cross-repository dependencies

| ID | Owner | Required dependency and evidence |
| --- | --- | --- |
| DEP-CORE | `total-recall`, TOTAL_RECALL_LAUNCH_PLAN | Installed dispatch and effect scopes, extension loading, native SSSS authorization and audit, replay and restart readback, authenticated dashboard and registered-brain routing. Coordinate catalog, saved-page and blueprint work through the existing composition host. M-01, M-02, M-09–M-15. |
| DEP-SSSS | `ssss` and `tr-plugin-ssss` | Canonical frontmatter and extension/schema conformance, operation and packaging compatibility. M-01, M-02, M-11, M-12. |
| DEP-AUTH | `tr-plugin-auth` | Scoped credential resolution and safe locked/denied behavior, verified with approved test-account credentials for live acceptance. M-03, M-12–M-15. |
| DEP-AIM | `tr-plugin-ai-models`, with `tr-plugin-operator-alerts` | Ordered profiles and provider-compatible targets. Retain AIM-13 credit incident and downstream alert compatibility. M-03, M-14, M-15. |
| DEP-UI | Frontend Designer and the Creator workspace owner | Agree on the renderable catalog/export contract and use the existing workspace pool, component tokens and saved-page revision readback. M-09, M-10, M-13, M-15. |
| DEP-REFERENCE | Dabber CRM (`moogie_crm` in the source project) | Sanction the shared eval cases and run the reference app's unchanged regression suite against the generated Python SDK, with credential and spend checks left with the app. M-06, M-07. |
| DEP-GIT | `tr-plugin-git` | Preserve Decision error-code compatibility and verify the real Git consumer separately from a Decision provider smoke test. Use the Git owner for approved landing. M-03, M-12, M-16, M-17. |
| DEP-JOBS | Portfolio Site Jobs screening owner | Verify the explicit-model SDK contract in its own service runtime, with that consumer's model profile and Auth scope. M-03, M-12. |
| DEP-GATES | `tr-plugin-code-quality` and `tr-plugin-plugin-manager` | Mac mini configured gates, package inspection, and isolated manifest installation and readback. M-11, M-12, M-16. |

Cross-repository implementation belongs to the listed owners. This consolidation records the handoffs in this repository.
