---
type: client-component  
title: Client Architecture
description: The OpenWiki client component handles authentication and decision-making API interactions with the OpenRouter AI platform.
tags: [client, api, authentication]
sources:
  - id: openwiki-source-682b3a55d56fdd7d71929a0b
    resource: repo://auth-client.mjs
  - id: openwiki-source-d37be9122ad5139329023edd
    resource: repo://src/client.mjs
generated: { by: "openwiki/0.7.3", at: "2026-10-31T00:55:15.261Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-12T21:01:02.511Z
---

## Overview

The OpenWiki client component provides two main capabilities:

1. **Authentication**: Handles credential management through an external auth binary
2. **Decision API**: Interacts with OpenRouter's Decisions API for structured decision-making

## Authentication

The auth-client module (`auth-client.mjs`) provides a secure interface for managing credentials. Key characteristics:

- Uses an external auth binary (default `total-recall`)
- Supports reading, checking existence, and writing credentials  
- Validates credentials follow expected format (uppercase alphanumeric with underscores)
- Throws specific errors for various failure modes

```javascript
// Example auth client usage
import { readAuthSecret, hasAuthSecret, writeAuthSecret } from 'auth-client.mjs';

const apiKey = readAuthSecret('API_KEY'); 
const exists = hasAuthSecret('API_KEY');
const result = writeAuthSecret('NEW_KEY', 'value');
```

## Decision API 

The client module (`client.mjs`) handles interactions with OpenRouter's Decisions API. Key features:

- Supports both primary (`/alpha/decisions`) and fallback (`/v1/systemone`) endpoints
- Validates endpoint URLs and request parameters
- Normalizes question formats for API compatibility  
- Translates API responses into consumable decision objects

```javascript
// Example API request
import { requestDecision } from 'client.mjs';

const decision = await requestDecision({
  apiKey: '...',
  model: '...', 
  questions: {
    example: {
      type: 'choice',
      options: ['yes', 'no'],
      criteria: 'Pick one'
    }
  }
});
```

## Error Handling

Both components implement robust error handling:

- Auth failures throw specific errors (e.g. invalid credential format, read/write failures)
- API failures return null with HTTP status codes preserved
- Timeouts and invalid responses trigger fallback path when available

## Implementation Details

Key architectural aspects:

- **Pure functions**: No persistent state or side effects beyond API calls
- **Configurable dependencies**: Allow dependency injection for testing
- **Strict validation**: Enforce proper input formats and API contracts
- **Metadata tracking**: Capture latency, tokens used, and other operational data

The client components abstract away the complexities of credential management and API interactions, providing a clean interface for the rest of the OpenWiki system.
