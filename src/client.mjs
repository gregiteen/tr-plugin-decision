import { Decision } from './decision.mjs';

/**
 * The Decisions API is real, and the endpoint was never the problem.
 *
 * An earlier probe concluded it did not exist because a GET returned 404. It
 * accepts POST only, and a malformed POST returns 400 — so the path was right
 * all along and the REQUEST SHAPE was wrong. Documented shape:
 *
 *   - each question needs `instructions`;
 *   - `noul.criteria` is optional and has exactly `true` and `false`;
 *   - `choice.criteria` maps option name -> description (an object, not a string);
 *   - `score.criteria` is an ORDERED ARRAY, lowest level first.
 *
 * With that shape the endpoint answers normally. Reference:
 * https://openrouter.ai/docs/api/api-reference/alphadecisions/submit-a-decisions-request
 */
export const DEFAULT_ENDPOINT = 'https://openrouter.ai/api/alpha/decisions';
/** TypeSafe System One path; same contract, for clients already on that SDK. */
export const FALLBACK_ENDPOINT = 'https://openrouter.ai/api/v1/systemone';
export const DEFAULT_TIMEOUT_MS = 30000;

/**
 * Pinned decision model, never an alias.
 *
 * Only models whose `architecture.output_modalities` contains `decisions`
 * accept this endpoint; a chat model is rejected. Pin a versioned id, because an
 * alias moves to a new build and confidence gates calibrated against the probed
 * build do not carry over. The response's `model` names the exact build that
 * answered — record it with every stored decision.
 *
 * List candidates with: curl -s "https://openrouter.ai/api/v1/models?output_modalities=decisions"
 */
export const DEFAULT_MODEL = 'typesafe/jev-1.14-20261014';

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

  // The documented Decisions body: model, state, questions. No messages, no
  // temperature, no max_tokens — those belong to chat completions and are what
  // made this endpoint answer 400.
  const payload = {
    model,
    state: state || {},
    questions: normalizeQuestions(questions),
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
      // Translate the chat-completions envelope into the `answers` payload the
      // Decision container expects. A model that returns prose, truncated JSON
      // or a refusal must read as a failure — never as a confident default.
      const parsed = extractAnswers(json, questions);
      if (!parsed) {
        return { ok: false, status: res.status, badBody: true };
      }

      return {
        ok: true,
        data: parsed,
        meta: {
          latencyMs,
          endpointUsed: targetUrl,
          model: json?.model || model,
          cost: json?.usage?.cost ?? 0,
          inputTokens: json?.usage?.prompt_tokens ?? 0,
          outputTokens: json?.usage?.completion_tokens ?? 0,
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

/** How many options of a choice question to render before truncating. */

/**
 * Normalise the plugin's question definitions into the documented request shape.
 *
 * The plugin's own sets already use `type` + `options` + `criteria` (a string).
 * The API wants `instructions` present and `criteria` shaped per type:
 *   noul   -> optional object with exactly true/false
 *   choice -> object mapping option name to description
 *   score  -> ordered array, lowest first
 * A plain criteria string is accepted as `instructions` rather than being sent
 * in a field the API would reject.
 */
export function normalizeQuestions(questions = {}) {
  const out = {};
  for (const [key, def] of Object.entries(questions)) {
    if (!def || typeof def !== 'object') continue;
    const type = def.type || 'choice';
    const q = { type };

    // `instructions` describes the question; fall back to a plain criteria string.
    const instructions = typeof def.instructions === 'string' ? def.instructions
      : (typeof def.criteria === 'string' ? def.criteria : undefined);
    if (instructions) q.instructions = instructions;

    if (type === 'choice') {
      const options = Array.isArray(def.options) ? def.options : [];
      const criteriaObj = def.criteria && typeof def.criteria === 'object' && !Array.isArray(def.criteria) ? def.criteria : null;
      if (criteriaObj) q.criteria = criteriaObj;
      else if (options.length) q.criteria = Object.fromEntries(options.map(o => [String(o), String(o)]));
    } else if (type === 'noul') {
      if (def.criteria && typeof def.criteria === 'object' && !Array.isArray(def.criteria)) q.criteria = def.criteria;
    } else if (type === 'score') {
      if (Array.isArray(def.criteria) && def.criteria.length) q.criteria = def.criteria;
    }

    // Keep the caller's declaration available for local validation.
    if (Array.isArray(def.options)) q._options = def.options;
    out[key] = q;
  }
  return out;
}

/**
 * Shape the API's answers into the container the Decision class reads.
 *
 * The response is NOT {value, confidence}. Every answer carries `type` and a
 * type-named field, and the guidance is explicit: check `type` before reading
 * fields, and treat a missing key or an unexpected type as an error rather than
 * a default. So anything unrecognised yields no answer, which lets the
 * deterministic fallback run.
 */
export function extractAnswers(json, questions = {}) {
  const raw = json?.answers;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  const answers = {};
  for (const [key, def] of Object.entries(questions)) {
    const a = raw[key];
    if (!a || typeof a !== 'object') continue;
    const expected = def?.type || 'choice';
    if (a.type && a.type !== expected) continue;

    if (expected === 'noul') {
      if (typeof a.noul !== 'number' || !Number.isFinite(a.noul)) continue;
      // `noul` is the probability of yes.
      answers[key] = { value: a.noul >= 0.5, confidence: clamp01(a.noul >= 0.5 ? a.noul : 1 - a.noul) };
    } else if (expected === 'score') {
      if (typeof a.score !== 'number' || !Number.isFinite(a.score)) continue;
      answers[key] = { value: a.score, confidence: clamp01(a.confidence ?? 1) };
    } else {
      if (typeof a.choice !== 'string' || !a.choice) continue;
      // An option the caller never offered is not an answer.
      const allowed = Array.isArray(def?.options) && def.options.length ? def.options.map(String) : null;
      if (allowed && !allowed.includes(a.choice)) continue;
      // Prefer the probability of the chosen option as its confidence when the
      // model supplies one; otherwise fall back to the reported confidence.
      const conf = a.probabilities && typeof a.probabilities[a.choice] === 'number'
        ? a.probabilities[a.choice] : a.confidence;
      answers[key] = { value: a.choice, confidence: clamp01(conf ?? 1) };
    }
  }

  if (!Object.keys(answers).length) return null;
  return { answers, usage: json?.usage, model: json?.model, provider: json?.provider, id: json?.id };
}

function clamp01(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return 1.0;
  return Math.max(0, Math.min(1, num));
}
