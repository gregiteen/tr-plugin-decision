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

## Public boundary requirements from the December 6 audit

These requirements refine R-01 through R-04 and the named consumer acceptance in R-09. The compatibility period satisfies R-02 for existing explicit SDK users. Owner changes and migration need their own evidence before the legacy interfaces can be retired.

| Requirement | Acceptance | Audit and tasks |
| --- | --- | --- |
| R-10. Provide one supported typed evaluation call. | Add a documented `evaluateDecision` export to the installed `client` module. The existing `decision run` operation exposes the same evaluator and a versioned JSON contract for command callers. The package identifies supported imports. Preserve legacy SDK, CLI and installed Home contracts during migration. Keep ledger writes on authorized operation paths. | A-010, M-21, M-22, M-24 |
| R-11. Base gates on present, typed answers and traceable measurements. | Validate named Choice, Noul and ordered Score definitions before any outbound request. Each answer identifies presence, type and the actual value or an explicit missing/refused/invalid reason. Retain P(yes), provider confidence, selected-option probability and distributions with their meaning. Reject values outside the offered options, valid numeric ranges or rubric. Required missing or invalid answers cannot satisfy gates. Preserve false and zero as real answers. | A-002, A-003, A-011, M-02, M-03, M-21 |
| R-12. Resolve provider attempts through configuration and Auth. | Use a named AI Models app/use profile with scoped Auth references. Preserve approved order, deadline, cancellation, retry policy and spend/credit signals. OpenAI-only development and diagnostics resolve to the authorized credit organization. An explicitly configured production use can enable Jev on OpenRouter. Verify configured and actual provider/model identity, record real usage with unknowns explicit, and keep fixed pre-provider failure codes and safe diagnostics. | A-011, A-012, A-015, M-03, M-21, M-24 |
| R-13. Evaluate source-backed state assembled by the caller. | The example calls installed Creative Search, selects and verifies excerpts, and supplies URLs, UTC observation times and outstanding gaps as state. Both provider adapters receive the same selected evidence. Fixtures include degraded/empty search, inaccessible/stale and conflicting sources, a clean supported claim, and a case that requires a hold. Any future context provider requires a separate, explicitly enabled allowlisted contract. | A-013, M-23 |
| R-14. Prove each migration in the owning workflow. | Keep Git proposal and apply gates, Jobs' worker scope and per-feature gates, Metaharness admission/recovery and its separate study forecasts, host Invoke and composition permissions, and Skill Manager's advisory fallback. Verify fresh scaffold installs, including legacy routing and approval paths where supported. Expose stable typed setup, partial, refusal, abstention, timeout, cancellation and fallback outcomes. Treat provider success, application behavior, installed receipt and deployment as separate evidence. Preserve scoped approvals and external code ownership. | A-010, A-012, A-014, A-015, M-22, M-24 |
