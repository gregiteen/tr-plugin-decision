# TR_PLUGIN_DECISION_MASTER — Product Requirements

> **Project Prefix**: `TR_PLUGIN_DECISION_MASTER`
> **Kanban State**: 🏗️ In Progress
> **Author**: Codex
> **Date**: 2026-12-05
> **Based on audit**: [TR_PLUGIN_DECISION_MASTER_AUDIT.md](TR_PLUGIN_DECISION_MASTER_AUDIT.md) (Complete, `7e48620`)

## Goal

Give Total Recall operators and application developers one typed decision workflow for choice, yes/no and scores. Operators can validate a question set offline, configure a permitted model, run a decision, inspect its provenance and check its durable record. Applications can reuse the same decision and confidence contract in Node and Python.

## Requirements and acceptance

| Requirement | Acceptance | Audit and tasks |
| --- | --- | --- |
| R-01. Validate question sets before use or persistence. | The documented YAML forms round-trip. Invalid maps, options, criteria and thresholds produce structured errors before provider use or writes. Package and manifest versions agree. | A-002, M-02 |
| R-02. Preserve configured routing and an explicit SDK caller's control. | The configured CLI and Node SDK share ordered supported targets, per-target Auth references and endpoint boundaries. Existing explicit SDK calls still work. Agree on timeout, spend-limit and failure semantics and cover them with fixtures. | A-003, M-03 |
| R-03. Distinguish decisions, abstentions, deterministic fallback and failure. | Provider answers expose typed values and provenance. Unanswered questions are identifiable and cannot authorize an action. Abstention and set fallback exit 4. Provider failure without fallback exits 3. Invalid input and missing setup retain their stable codes. | A-003, M-03, M-13 |
| R-04. Keep durable, authorized decision records. | A valid decision produces one queryable event. A retry with the same operation identity preserves one event. Denied or malformed writes leave the ledger unchanged. After restart, read back the event, audit receipt, and canonical hash. Keep raw state private by default and reconcile the documented opt-in with the approved storage contract. | A-001, A-004, M-01, M-12, M-14, M-19 |
| R-05. Show real Decision data in the dashboard. | Native Home reads only on open. Explicit clicks trigger run, validate, test and compose. Provider answers, abstention, fallback, failure and recovery render with genuine provenance and no credential, model name or endpoint leakage. The limited log includes recent events. Check the installed Home and six chunks at phone, tablet and desktop widths. | A-003, A-005, M-04, M-13 |
| R-06. Support portable clients and evaluation. | The dependency-free Python client uses a consumer-supplied key resolver and passes equivalent typed transport, gate and failure cases. The reference app's own regression suite passes. Eval reads the reference case format, reports agreement and flags gate changes. Reproduce the reference result within one case. Discovery identifies real decision points and explains candidate gates and fallback paths. | A-006, M-05–M-08 |
| R-07. Compose from authorized source content. | Preserve contextual Home, registered brain and named workspace publication. For blueprint exports, validate candidates and output only against the supplied content and catalog, persist an auditable result and support the documented target formats. An approved deterministic mode handles missing model configuration. A separately approved real-page run verifies the under-one-second target and readback. | A-007, M-09, M-10, M-12, M-15 |
| R-08. Keep the offline Quickstart usable. | The README command validates the archived synthetic example with exit 0 and `ok: true`. Its evidence links resolve. Provider prerequisites and side effects remain adjacent to the practical workflow. | A-009, M-18 |
| R-09. Release with evidence and approval. | Keep shipped files white-label. Run the exact candidate gates on the Mac mini and verify package contents and a clean installed dispatch. Record release identity, rollback and affected consumers. Keep Git push and npm publication blocked until the operator authorizes them. Keep metered probes behind separate approval. | A-008, M-11–M-17 |

The consolidation delivers the master project and preserved source folders. Runtime improvements, consumer adoption and product release remain tracked work. Copy generation, renderer ownership and hosted credential storage sit with their respective owners.
