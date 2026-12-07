# TR_PLUGIN_DECISION_MASTER — Development Plan

> **Project Prefix**: `TR_PLUGIN_DECISION_MASTER`
> **Kanban State**: 🏗️ In Progress
> **Author**: Codex
> **Date**: 2026-12-05
> **Based on audit**: [TR_PLUGIN_DECISION_MASTER_AUDIT.md](TR_PLUGIN_DECISION_MASTER_AUDIT.md) (Complete, `7e48620`)

## Phase 0 — Audit and consolidation

M-18 preserves the two sources and verifies the disposition ledger and archived Quickstart. M-19 records the completed hash correction. The [audit](TR_PLUGIN_DECISION_MASTER_AUDIT.md#13-disposition-ledger-and-counts) binds the original open items to this plan.

## Phase 1 — P1 inputs, persistence and outcomes

1. **M-02 Question-set contract and validation.** Align stored YAML and supported inline criteria, validate before effects, and prove strict nested YAML round trips and rejection of null maps, non-finite gates, and invalid options. Cover malformed input without throws from the validation command, provider calls or persistence. Confirm stated write acceptance with DEP-CORE and DEP-SSSS, and manifest, package and lockfile version parity.
2. **M-01 Authorized native ledger.** With M-02, M-19, DEP-CORE and DEP-SSSS, specify the event and retry identity contract. Verify extension registration, validated append, permission/effect denial, one durable event and its audit receipt on replay, and clean recovery and readback after restart. Confirm parser/ledger failures leave no extra writes and distinguish provider usage from reads.
3. **M-03 Typed outcome and safety contract.** With M-02 and the event contract from M-01, verify exit and provenance for typed results, partial answers, abstention, fallback, provider failure, setup, timeout and write errors. Reconcile legacy cost-ceiling and raw-state opt-in expectations with the owner contracts. Preserve safe Auth and endpoint handling, explicit consumer and default profile behavior, fixed Git diagnostics and AIM-13 reporting. Coordinate with DEP-AUTH, DEP-AIM, DEP-GIT and DEP-JOBS.
4. **M-04 Recent decision log.** After the ledger contract, cover set and time filtering and apply limits to the most recent matching events. Align the CLI, Home labels and tests.

## Phase 2 — Portable clients, evals and discovery

1. **M-05 Portable Python client.** Derive a generated dependency-free client from M-03 and include the key-resolver hook. Share typed wire fixtures for no model/key, timeout, malformed response, HTTP failure, success and low confidence.
2. **M-06 Reference app adoption.** After M-05, DEP-REFERENCE owns the application integration and regression run. Preserve the reference app's credential and spend behavior and obtain its result.
3. **M-07 Decision evaluations.** After M-02 and M-03, obtain the approved reference fixture format from DEP-REFERENCE. Cover the CLI, suite agreement, gate-change reporting and result records offline. If reference agreement needs a live rerun, obtain the separate approval in M-14 before recording the comparison.
4. **M-08 Decision discovery.** Package the existing audit method as an honest owner command. Demonstrate findings from real call sites, typed candidate questions with evidence, and explicit missing evidence.

## Phase 3 — Composition

1. **M-09 Catalog composition and blueprint.** After M-02 and M-03, agree the host and renderer contracts with DEP-CORE and DEP-UI. Reuse the authorized workspace pool and real SSSS candidates. Preserve the contextual Home and named page paths. Cover batched placement within the 32k context budget, catalog schema/slots, content-only output, `html`, `json-render` and `ssss-app` targets, and durable `layout_blueprint` and `layout_composed` receipts. Reconcile the originally proposed `--from/--catalog/--target` interface with the host contract.
2. **M-10 Deterministic composition fallback.** After M-09, verify a model-less blueprint against the same catalog. Make downstream provenance explicit and honor host publication permissions.

## Phase 4 — Verification and release

1. **M-11 Candidate gates.** After the candidate implementation, run the exact candidate on the Mac mini through the configured full gate. Keep revision, host, commands, counts, skips and failures. Include plugin compliance, conformance, white-label and package checks. Gate evidence in the audit is the consolidation baseline.
2. **M-12 Clean brain and registered destinations.** After M-11, run an isolated manifest install and exercise real dispatch, extension registration, allowed and denied effects, persistence and registered `--brain` Home routing, with and without a named page. Verify the installed Node SDK, Git and Jobs consumer entry points with their owners and scoped fixtures.
3. **M-14 Authorized live Decision evidence.** After M-12 and explicit separate approval for bounded metered calls, capture the real endpoint, model, confidence, cost and latency for smoke and typed outcomes. Read back durable records, confirm failure/fallback provenance, and remove test artifacts. Keep live receipts distinct from fixtures.
4. **M-15 Live composition and benchmark.** After M-09, M-10 and M-12, use separately approved Jev access and the real authenticated preview. Check registered Home and named destinations, exact block and revision readback, real vault content, and the original under-one-second benchmark. Capture deterministic fallback behavior without provider calls separately.
5. **M-13 Installed Home and capability acceptance.** After M-04, M-06, M-07 and M-12–M-15 as applicable, walk through actual controls on a real host at 360, 768 and 1280 pixels. Check empty, failed, denied, abstained, fallback and recovery states, ledger readback after restart, and the absence of legacy static preview dependencies. Close PIC-047 only after the composer, client and eval acceptance receipts exist.
6. **M-16 Packaging and release readiness.** After M-11–M-15, reconcile manifest, package, documentation, package contents, version/tag rules and rollback. Verify installed identity and attach receipts for each closed correction.
7. **M-17 Operator release authorization.** Keep Git push and npm publication blocked until explicitly authorized. The harness owns this documentation commit and approved landing. Apply the owner push skill, use Total Recall Git for the authorized commit and push, and respect the operator hold. Documentation-only landing requires no release bump or tag. Preserve any side copy through landing.
