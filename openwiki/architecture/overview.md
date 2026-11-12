---
type: architecture
title: Architecture Overview
description: The high-level architecture of the OpenRouter Decisions system, including the client API, decision processing, and store components.
tags: [architecture, API, decision-making]
sources:
  - id: openwiki-source-d37be9122ad5139329023edd
    resource: repo://src/client.mjs
  - id: openwiki-source-177fb2895d7cc400c3313823
    resource: repo://src/decision.mjs
  - id: openwiki-source-311fe7b79104413c3108535c
    resource: repo://src/store.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-09T22:36:13.228Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-10T23:01:03.044Z
---

## Overview

The OpenRouter Decisions system architecture consists of three main components:

1. **Client API** (`client.mjs`)
2. **Decision Processor** (`decision.mjs`)
3. **Store** (`store.mjs`)

These components work together to provide a typed decision-making API for applications.

## Main Components

### Client API

The Client API provides the interface for submitting decision requests:

- Handles HTTP interactions with the decision endpoint
- Supports both main Decisions API and System One fallback
- Includes timeout and retry logic
- Validates API credentials and request parameters
- Transforms responses into structured Decision objects

### Decision Processor

The Decision Processor handles the core decision logic:

- Maintains state for decision questions
- Processes different question types (choice, noul, score)
- Calculates confidence scores and thresholds
- Provides accessors for retrieving decision results
- Handles validation and normalization of questions

### Store

The Store component manages persistence of decision data:

- Validates and parses decision question sets
- Handles serialization/deserialization of decision data
- Maintains SHA256 checksums for question sets
- Implements persistence plugin interface
- Provides helper methods for working with question sets

## Component Relationships

The Client API submits decision requests to the Decision Processor, which leverages the Store for persistence. The Store acts as the system's state layer, while the Decision Processor handles the core logic.

```mermaid
graph TD
    Client -->|submits| DecisionProcessor
    DecisionProcessor -->|stores| Store
    Store -->|retrieves| DecisionProcessor
```

## Decision Flow

1. Client submits decision request via API
2. Decision Processor validates and processes questions
3. Store persists decision state
4. Results returned to Client

This architecture provides a clear separation of concerns while enabling reliable decision-making capabilities.
