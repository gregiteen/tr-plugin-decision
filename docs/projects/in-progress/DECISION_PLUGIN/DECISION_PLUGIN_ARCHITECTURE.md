# DECISION_PLUGIN — Architecture

> **Project Prefix**: `DECISION_PLUGIN`  
> **Kanban State**: 🏗️ In Progress  
> **Author**: Greg Iteen / Antigravity  
> **Date**: 2026-09-28  

---

## 1. Architecture Diagram

```mermaid
flowchart TD
    A["Application / CLI Request"] --> B["Decision Plugin Engine\n(cli.mjs / index.mjs)"]
    B --> C{"Model & Key Configured?"}
    C -->|No / Budget Exceeded| D["Fallback Path\n(Legacy / Heuristic)"]
    C -->|Yes| E["OpenRouter Decisions API\n(POST /api/alpha/decisions)"]
    E --> F["TypeSafe Jev Engine\n(System One Parallel Pass)"]
    F --> G["Typed Answers Object\n(choice, noul, score + latency/cost)"]
    G --> H["Confidence Gate Evaluation\n(Code-level thresholds)"]
    H --> I["SSSS Event & Record Persistence\n(record:decision in vault)"]
    I --> J["Return Result / UI Blueprint"]
```

## 2. Component Design

1. **`src/client.mjs`**: Lightweight OpenRouter Decisions client.
   - Timeout: 10s default.
   - Cost tracking: parses `usage.cost`, enforces per-call budget ceiling ($0.01).
   - Zero external npm dependencies (uses standard Node 18+ `fetch`).
2. **`src/decision.mjs`**: Decision data class wrapping raw response with `.choice(name)`, `.noul(name)`, `.score(name)`.
3. **`src/composer.mjs`**: Layout & UI composition engine.
   - Evaluates SSSS document frontmatter + component catalog.
   - Produces structured component tree (`hero`, `features`, `cta`, `layout`).
4. **`src/gates.mjs`**: Threshold gating engine mapping outcomes to confidence checks.
5. **`cli.mjs`**: Composable CLI entry point registering `status`, `run`, `test`, `compose`.

## 3. SSSS Integration

- **Extension Schema**: `registry/extensions/decision.json` defining `record:decision` and `record:layout_blueprint`.
- **Vault Location**: `vault/decisions/<id>.md`.
- **Audit Events**: `decision.executed`, `layout.composed`.
