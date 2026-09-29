import { Decision } from './decision.mjs';

export const DEFAULT_ENDPOINT = 'https://openrouter.ai/api/alpha/decisions';
export const FALLBACK_ENDPOINT = 'https://openrouter.ai/api/v1/systemone';
export const DEFAULT_TIMEOUT_MS = 10000;

/**
 * Request typed decisions from OpenRouter Decisions API with System One fallback.
 * Pure and zero-dependency. Returns a Decision instance or null on failure.
 */
export async function requestDecision(options = {}) {
  const {
    apiKey,
    model,
    state,
    questions,
    endpoint = DEFAULT_ENDPOINT,
    fallbackEndpoint = FALLBACK_ENDPOINT,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    fetchFn = globalThis.fetch,
  } = options;

  if (!apiKey || !model || !questions || typeof fetchFn !== 'function') {
    return null;
  }

  const payload = {
    model,
    state: state || {},
    questions,
  };

  const bodyStr = JSON.stringify(payload);
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
    'HTTP-Referer': 'https://total-recall.local',
    'X-Title': 'Total Recall Decision Plugin',
  };

  const attemptFetch = async (targetUrl) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const start = Date.now();

    try {
      const res = await fetchFn(targetUrl, {
        method: 'POST',
        headers,
        body: bodyStr,
        signal: controller.signal,
      });

      const latencyMs = Date.now() - start;
      if (!res.ok) {
        return { ok: false, status: res.status };
      }

      const json = await res.json();
      if (!json || typeof json !== 'object' || !json.answers) {
        return { ok: false, status: res.status, badBody: true };
      }

      return {
        ok: true,
        data: json,
        meta: {
          latencyMs,
          endpointUsed: targetUrl,
          model,
          cost: json.usage?.cost ?? 0,
          inputTokens: json.usage?.prompt_tokens ?? 0,
        },
      };
    } catch {
      return { ok: false, error: true };
    } finally {
      clearTimeout(timer);
    }
  };

  // Attempt primary endpoint
  let result = await attemptFetch(endpoint);

  // If primary returned 404, 405, 410, or bad body, retry once on fallback endpoint
  if (!result.ok && fallbackEndpoint && targetShouldFallback(result.status, result.badBody)) {
    result = await attemptFetch(fallbackEndpoint);
  }

  if (!result.ok || !result.data) {
    return null;
  }

  return new Decision(result.data, result.meta);
}

function targetShouldFallback(status, badBody) {
  if (badBody) return true;
  return status === 404 || status === 405 || status === 410 || status === 502;
}
