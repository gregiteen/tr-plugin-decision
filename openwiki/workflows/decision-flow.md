---
type: workflow
title: Decision Workflow
description: Explains how decisions are structured, evaluated against confidence gates, and accessed in the system  
tags: [decision-making, confidence-gating]
---

## Decision Workflow

The decision workflow defines how decisions are structured, evaluated against confidence gates, and accessed in the system. It consists of two main components:

### Decision Class

The `Decision` class provides a typed container for decision results with access methods for:

- **Choices**: Retrieve a labeled choice answer by question key using `choice()`
- **Scores**: Get a numeric score answer using `score()`  
- **Boolean/NoUL**: Access a yes-no answer via `noul()`
- **Confidence**: Retrieve the confidence level for an answer using `confidence()`

A Decision encapsulates the raw decision payload along with metadata like model version, latency, cost, and token usage.

### Gate Evaluator

The `applyGates()` function evaluates whether decision outcomes meet required confidence thresholds. It:

1. Takes a Decision and optional gate thresholds as input
2. For each answer, compares its confidence against:
   - A question-specific threshold if defined
   - A default threshold (0.7 by default) 
3. Returns an object with:
   - Per-answer evaluation details (value, confidence, threshold, pass/fail)
   - An overall pass/fail result (`act`)

Together, these components provide a structured workflow for accessing and validating decisions based on field type and confidence levels.
