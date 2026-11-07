---
type: architecture
title: Agent Runtime Architecture
description: Overview of the core runtime components and flow of the agent system, including decision-making, state management, and execution gates.
tags: [runtime, architecture, agent]
verified:
  - by: openwiki/0.7.3
    at: 2026-10-31T00:55:15.261Z
---

## Agent Runtime Architecture

The agent runtime is composed of several core components that handle decision-making, state management, and execution flow. These components work together to process inputs, manage state transitions, and execute actions based on the agent's current context and goals.

### Core Components

#### Decision Module (`src/decision.mjs`)
The decision module is responsible for evaluating the current state and determining the appropriate actions. It uses a series of decision gates to filter and prioritize actions based on predefined criteria.

#### State Management (`src/store.mjs`)
The state management module handles the persistence and retrieval of the agent's state. It ensures that state transitions are atomic and consistent, supporting both in-memory and persistent storage backends.

#### Execution Gates (`src/gates.mjs`)
Execution gates control the flow of actions within the agent runtime. They enforce constraints and conditions that must be met before an action can be executed. Gates can be chained together to create complex execution flows.

### Flow Diagram

```mermaid
graph TD
    A[Input] --> B[Decision Module]
    B --> C[Execution Gates]
    C --> D[Action Execution]
    D --> E[State Management]
    E --> B
```

### Related Pages
- [States](../concepts/states.md)
- [Decision Flow](../workflows/decision-flow.md)
