---
type: API Documentation
title: API Operations
description: Documents the API interactions, including endpoints, request/response formats, and error handling for the Decisions API.
tags: [api, decisions, client]
sources:
  - id: openwiki-source-ce55a6868a4a3b6feb2f13e2
    resource: repo://test/auth-client.test.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-09T23:33:05.464Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-10T23:01:03.044Z
---

## API Operations

The Decisions API provides a structured way to request typed decisions from OpenRouter. This document covers the endpoints, request/response formats, and error handling mechanisms.

### Endpoints

- **Primary Endpoint**: `https://openrouter.ai/api/alpha/decisions`
- **Fallback Endpoint**: `https://openrouter.ai/api/v1/systemone` (for clients already using the TypeSafe System One SDK)

Both endpoints require HTTPS and reject requests with credentials, query parameters, or fragments.

### Request Format

The API expects a POST request with the following JSON payload:

```json
{
  "model": "string",
  "state": {},
  "questions": {
    "question_key": {
      "type": "choice | noul | score",
      "instructions": "string",
      "criteria": {
        // Type-specific structure
      }
    }
  }
}
```

#### Question Types

1. **Choice Questions (`type: "choice"`)**
   - `criteria`: An object mapping option names to descriptions.
   - Example:
     ```json
     {
       "type": "choice",
       "instructions": "Which team owns this?",
       "criteria": {
         "payments": "Payments Team",
         "frontend": "Frontend Team"
       }
     }
     ```

2. **Noul Questions (`type: "noul"`)**
   - `criteria`: An optional object with exactly `true` and `false` keys.
   - Example:
     ```json
     {
       "type": "noul",
       "instructions": "Is this a bug?",
       "criteria": {
         "true": "Yes, it's a bug",
         "false": "No, it's not a bug"
       }
     }
     ```

3. **Score Questions (`type: "score"`)**
   - `criteria`: An ordered array, lowest level first.
   - Example:
     ```json
     {
       "type": "score",
       "instructions": "Rate the risk level",
       "criteria": ["low", "medium", "high"]
     }
     ```

### Response Format

A successful response includes:

```json
{
  "id": "string",
  "model": "string",
  "provider": "string",
  "answers": {
    "question_key": {
      "type": "choice | noul | score",
      "choice": "string",
      "noul": number,
      "score": number,
      "confidence": number,
      "probabilities": {
        "option": number
      }
    }
  },
  "usage": {
    "cost": number,
    "prompt_tokens": number,
    "completion_tokens": number
  }
}
```

### Error Handling

- **400 Bad Request**: Malformed request payload.
- **404 Not Found**: Endpoint not found (triggers fallback).
- **405 Method Not Allowed**: Incorrect HTTP method (e.g., GET instead of POST).
- **410 Gone**: Endpoint deprecated (triggers fallback).
- **502 Bad Gateway**: Temporary failure (triggers fallback).

### Client Behavior

The client (`src/client.mjs`) handles:

1. **Request Validation**: Ensures required fields (`apiKey`, `model`, `questions`) are present.
2. **Endpoint Validation**: Rejects insecure or malformed URLs.
3. **Fallback Logic**: Retries on fallback endpoint for specific HTTP statuses (404, 405, 410, 502).
4. **Response Parsing**: Extracts answers and normalizes them into a `Decision` object.

### Example Usage

```javascript
import { requestDecision } from './client.mjs';

const decision = await requestDecision({
  apiKey: 'your-api-key',
  model: 'typesafe/jev-1.14-20261014',
  questions: {
    is_bug: {
      type: 'noul',
      instructions: 'Is this a bug?',
    },
    team: {
      type: 'choice',
      options: ['payments', 'frontend'],
    },
  },
});

if (decision) {
  console.log(decision.noul('is_bug')); // true/false
  console.log(decision.choice('team')); // 'payments' or 'frontend'
}
```

### Testing

Tests (`test/client.test.mjs`) verify:

- Endpoint validation and fallback behavior.
- Request/response parsing and normalization.
- Error handling and edge cases (e.g., missing answers, mismatched types).

For detailed test cases, refer to the test file.
