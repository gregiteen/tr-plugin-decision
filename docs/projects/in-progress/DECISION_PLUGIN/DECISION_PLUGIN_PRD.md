# DECISION_PLUGIN — PRD

> **Project Prefix**: `DECISION_PLUGIN`  
> **Kanban State**: 🏗️ In Progress  
> **Author**: Greg Iteen / Antigravity  
> **Date**: 2026-09-28  

---

## 1. Overview & Vision

`tr-plugin-decision` is the white-label Total Recall capability plugin for **typed decisions** and **sub-second Generative UI composition**. Backed by TypeSafe Jev (via OpenRouter), it provides fast (70–300ms) System One judgments over application state without token-by-token text generation.

## 2. Core Capabilities & User Stories

### Capability 1: Typed Fast Decisions
- **User Story**: As an application or agent workflow, I want to classify inputs, verify conditions, or score items against a fixed rubric in under 300ms without hallucination risk.
- **Requirements**:
  - Typed questions: `choice`, `noul` (boolean probability), and `score`.
  - Parallel evaluation in a single API pass.
  - Transparent fallback: returns `null` on error/timeout, letting caller fall back to heuristics.

### Capability 2: Confidence Gating Framework
- **User Story**: As a developer, I want to define explicit confidence thresholds for actions so high-stakes operations require high confidence or human review.
- **Requirements**:
  - Configurable gates per outcome (e.g. `approve: 0.90`, `merge: 0.95`).
  - Safe abstention: returns `ask_human` when confidence is below threshold.

### Capability 3: Sub-Second Generative UI Composition
- **User Story**: As a developer or user, I want to compose complete, valid site layouts from SSSS markdown frontmatter and a component catalog in under 1 second.
- **Requirements**:
  - Evaluates page frontmatter and component catalog.
  - Returns a validated layout tree / UI blueprint.
  - Zero syntax errors, zero broken DOM tags.

### Capability 4: SSSS Record Persistence
- **User Story**: As an operator, I want all decisions to be logged as auditable SSSS records for tuning and verification.
- **Requirements**:
  - Emits SSSS events and vault markdown records storing input hash, decision label, confidence, latency, cost, and model version.

## 3. CLI Requirements

```bash
npx total-recall decision status
npx total-recall decision test [--model <id>]
npx total-recall decision run --state <json|file> --questions <json|file>
npx total-recall decision compose --from <markdown-file> [--target <format>]
```

## 4. Acceptance Criteria
- [ ] 100% test pass rate on Node test runner (`node --test`).
- [ ] Full remote gate passing on Mac mini.
- [ ] No hardcoded model strings or API keys.
- [ ] Sub-second latency verified on live OpenRouter Jev model.
