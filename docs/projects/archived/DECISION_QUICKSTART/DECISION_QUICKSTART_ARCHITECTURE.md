# DECISION_QUICKSTART — Architecture

> **Project Prefix**: `DECISION_QUICKSTART`
> **Kanban State**: 🏗️ In Progress
> **Author**: Codex
> **Date**: 2026-11-21
> **Based on audit**: DECISION_QUICKSTART_AUDIT.md (Complete, eebb216)

---

## Ownership

The plugin manifest and installed CLI define the command surface. The owner README documents it. The observed output is rendered locally into one evidence asset, [Local CLI screenshot](quickstart.png).

## Boundaries

Validation reads the specified file and uses neither provider nor credentials. `run` can transmit its inputs to the selected provider and write a native decision record. An accepted schema does not establish provider readiness.

The delivery changes documentation and evidence files. It leaves the plugin runtime, installed bundle, and generated wiki allocation under their existing owners.
