# DECISION_PLUGIN — Audit

> **Project Prefix**: `DECISION_PLUGIN`  
> **Kanban State**: 🏗️ In Progress  
> **Author**: Greg Iteen / Antigravity  
> **Date**: 2026-09-28  

---

## 1. Executive Summary

This audit evaluates the requirements, existing codebase, and reference implementation for `tr-plugin-decision`, the white-label Total Recall capability plugin for typed decisions (System One reasoning) and sub-second layout composition powered by TypeSafe Jev via OpenRouter.

## 2. Existing Working Codebase in Dabber CRM

Dabber CRM (`moogie_crm`) contains a fully working, production-tested implementation of TypeSafe Jev decisions:
- **Core Client**: [`decision_model.py`](file:///Users/greg/Github/moogie_crm/decision_model.py) (669 lines)
- **Endpoint**: `https://openrouter.ai/api/alpha/decisions`
- **Key Path**: Uses rep connections (`rep_connections.connected_reps(vault, "openrouter")`) and Total Recall secrets (`OPENROUTER_API_KEY`).
- **Model Configuration**: Loaded dynamically from settings (`llm.decision_model`, currently `typesafe/jev-1.13-20260917`). Never hardcoded.
- **Fail-Safe Contract**: Returns `None` on any timeout, 4xx/5xx HTTP error, budget ceiling exceeded, or malformed JSON. Callers fall back to legacy heuristics immediately.
- **Active Tests**: 21 unit tests passing with 100% coverage across [`tests/test_jev_decisions.py`](file:///Users/greg/Github/moogie_crm/tests/test_jev_decisions.py) and [`tests/test_jev_drip.py`](file:///Users/greg/Github/moogie_crm/tests/test_jev_drip.py).

## 3. Audited Decision Primitives

Jev evaluates input state against typed questions in a single parallel pass:
1. **Choice**: Discrete label selection from an explicit, closed set. Returns `(choice: string, confidence: float)`.
2. **Noul**: Probability of a boolean proposition P(yes). Returns `float` (0.0 to 1.0).
3. **Score**: Position on an ordered discrete scale. Returns `(score: float, confidence: float)`.

## 4. Key Gaps to Bridge for the White-Label Plugin

1. **Language & Runtime**: Port from Python standard library (`urllib.request`) to Node.js ESM (`fetch`) with zero non-Node dependencies.
2. **SSSS Schema Extension**: Provide standard SSSS document and event definitions for decision logs (`record:decision`) and layout blueprints (`record:layout_blueprint`).
3. **CLI Interface**: Implement composable CLI verbs (`decision status`, `decision test`, `decision run`, `decision compose`).
4. **Layout Composition Engine**: Implement constrained composition over component registries and SSSS frontmatter, generating complete UI blueprints in <1 second.
