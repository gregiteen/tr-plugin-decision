import './auth-fixture.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestDecision, DEFAULT_ENDPOINT, FALLBACK_ENDPOINT } from '../src/client.mjs';
import { Decision } from '../src/decision.mjs';
import { applyGates } from '../src/gates.mjs';

test('Decision accessors extract typed values correctly', () => {
  const d = new Decision({
    answers: {
      action: { value: 'deploy', confidence: 0.95 },
      ready: { value: 'yes', confidence: 0.88 },
      risk_score: { value: 0.15, confidence: 0.90 },
      plain_str: 'simple',
    },
    usage: { cost: 0.0001, prompt_tokens: 150 },
  }, { latencyMs: 45, endpointUsed: DEFAULT_ENDPOINT });

  assert.equal(d.choice('action'), 'deploy');
  assert.equal(d.choice('unknown', 'default-val'), 'default-val');
  assert.equal(d.noul('ready'), true);
  assert.equal(d.noul('unknown', false), false);
  assert.equal(d.score('risk_score'), 0.15);
  assert.equal(d.score('missing', 0.5), 0.5);
  assert.equal(d.choice('plain_str'), 'simple');
  assert.equal(d.confidence('action'), 0.95);
  assert.equal(d.cost, 0.0001);
  assert.equal(d.latencyMs, 45);
  assert.equal(d.endpointUsed, DEFAULT_ENDPOINT);
});

test('requestDecision returns Decision on valid mock response', async () => {
  const mockFetch = async (url) => {
    return {
      ok: true,
      status: 200,
      json: async () => ({
        answers: {
          should_proceed: { value: 'yes', confidence: 0.98 },
        },
        usage: { cost: 0.00005, prompt_tokens: 120 },
      }),
    };
  };

  const decision = await requestDecision({
    apiKey: 'mock-key',
    model: 'deepseek/deepseek-v4.1-flash',
    questions: { should_proceed: { type: 'noul' } },
    fetchFn: mockFetch,
  });

  assert.ok(decision instanceof Decision);
  assert.equal(decision.noul('should_proceed'), true);
  assert.equal(decision.confidence('should_proceed'), 0.98);
  assert.equal(decision.endpointUsed, DEFAULT_ENDPOINT);
});

test('requestDecision returns null on HTTP error without throwing', async () => {
  const mockFetch = async () => ({
    ok: false,
    status: 500,
  });

  const decision = await requestDecision({
    apiKey: 'mock-key',
    model: 'deepseek/deepseek-v4.1-flash',
    questions: { test: { type: 'choice' } },
    fetchFn: mockFetch,
  });

  assert.equal(decision, null);
});

test('requestDecision retries on fallback endpoint when primary fails with 404', async () => {
  let callCount = 0;
  const calledUrls = [];

  const mockFetch = async (url) => {
    callCount++;
    calledUrls.push(url);
    if (url === DEFAULT_ENDPOINT) {
      return { ok: false, status: 404 };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        answers: {
          fallback_check: { value: 'passed', confidence: 0.91 },
        },
        usage: { cost: 0.00002 },
      }),
    };
  };

  const decision = await requestDecision({
    apiKey: 'mock-key',
    model: 'deepseek/deepseek-v4.1-flash',
    questions: { fallback_check: { type: 'choice' } },
    fetchFn: mockFetch,
  });

  assert.ok(decision instanceof Decision);
  assert.equal(decision.choice('fallback_check'), 'passed');
  assert.equal(callCount, 2);
  assert.equal(calledUrls[0], DEFAULT_ENDPOINT);
  assert.equal(calledUrls[1], FALLBACK_ENDPOINT);
  assert.equal(decision.endpointUsed, FALLBACK_ENDPOINT);
});

test('requestDecision returns null when missing required parameters', async () => {
  const d1 = await requestDecision({ apiKey: '', model: 'm', questions: {} });
  assert.equal(d1, null);

  const d2 = await requestDecision({ apiKey: 'k', model: '', questions: {} });
  assert.equal(d2, null);

  const d3 = await requestDecision({ apiKey: 'k', model: 'm', questions: null });
  assert.equal(d3, null);
});

test('applyGates validates confidence against thresholds', () => {
  const d = new Decision({
    answers: {
      high_conf: { value: 'approved', confidence: 0.95 },
      low_conf: { value: 'rejected', confidence: 0.60 },
    },
  });

  // Strict gate on low_conf -> overall act should be false
  const r1 = applyGates(d, {
    high_conf: 0.90,
    low_conf: 0.80,
  });
  assert.equal(r1.ok, true);
  assert.equal(r1.act, false);
  assert.equal(r1.evaluations.high_conf.act, true);
  assert.equal(r1.evaluations.low_conf.act, false);

  // Permissive gate -> overall act should be true
  const r2 = applyGates(d, {
    high_conf: 0.90,
    low_conf: 0.50,
  });
  assert.equal(r2.ok, true);
  assert.equal(r2.act, true);
  assert.equal(r2.evaluations.low_conf.act, true);
});
