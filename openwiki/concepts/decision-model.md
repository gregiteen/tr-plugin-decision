---
type: plugin
title: Decision Model
description: A plugin for making typed decisions (choices, yes/no, scores) with confidence gates, fallbacks, and SSSS decision records.
tags: [decision-making, plugins, confidence]
sources:
  - id: openwiki-source-4fac6d67bc4ae44403aedb90
    resource: repo://plugin.json
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
generated: { by: "openwiki/0.7.3", at: "2026-11-10T21:00:43.477Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-10T23:01:03.044Z
---

# Decision Model

The Decision Model plugin provides a system for making structured decisions within Total Recall. It supports three types of decisions:

1. Choice (selecting from multiple options)
2. Yes/No (binary decisions)
3. Score (graded evaluations)

## Key Features

- **Confidence Gates**: Each decision includes configurable confidence thresholds that must be met for the result to be considered valid.

- **Fallbacks**: When confidence thresholds aren't met, fallback mechanisms provide alternative paths forward.

- **SSSS Decision Records**: All decisions are recorded in the System State Service Store (SSSS) for audit and analysis.

## Implementation

The plugin integrates with Total Recall's core systems through interfaces defined in the plugin.json:

```json
{
  "id": "decision",
  "name": "Decisions", 
  "version": "0.1.3",
  "description": "Typed decisions (choice, binary, rank) with confidence gates..."
}
```

## Usage

Common use cases include:

- Product feature prioritization
- Risk assessment and mitigation
- Resource allocation decisions

To use the Decision Model plugin:

```bash
npx total-recall decision status
npx total-recall decision run --state <json>
npx total-recall decision sets validate
```

The implementation validates question-set frontmatter and gate configuration while writing decision events through the native SSSS state service.
