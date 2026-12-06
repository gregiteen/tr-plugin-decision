import './auth-fixture.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requestDecision, DEFAULT_ENDPOINT, FALLBACK_ENDPOINT } from '../src/client.mjs';

test('credential-bearing requests reject insecure endpoints, redirects and cross-origin fallback', async () => {
  const calls = [];
  const fetchFn = async (url, options) => { calls.push([url, options.redirect]); return { ok: false, status: 404 }; };
  const request = { model: 'fixture', apiKey: 'fixture', questions: { safe: { type: 'noul', instructions: 'Test' } }, fetchFn };
  assert.equal(await requestDecision({ ...request, endpoint: 'http://decisions.example.test/api' }), null);
  assert.deepEqual(calls, []);
  assert.equal(await requestDecision({ ...request, endpoint: 'https://decisions.example.test/api' }), null);
  assert.deepEqual(calls, [['https://decisions.example.test/api', 'error']]);
});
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

/** Build a Decisions API response in the documented shape. */
const decisionsResponse = (answers, usage = { input_tokens: 476, output_tokens: 70, cost: 0.000019992 }) => ({
  ok: true,
  status: 200,
  json: async () => ({
    id: 'gen-dec-1',
    model: 'typesafe/jev-1.14-20261014',
    provider: 'TypeSafe',
    answers,
    usage,
  }),
});

test('parses the documented answers shape into typed answers', async () => {
  // Every answer carries `type` and a type-named field; there is no `value`.
  const mockFetch = async () => decisionsResponse({
    is_bug: { type: 'noul', noul: 0.96 },
    team: { type: 'choice', choice: 'payments', probabilities: { payments: 0.8, frontend: 0.2 }, confidence: 0.7 },
  });

  const decision = await requestDecision({
    apiKey: 'k', model: 'typesafe/jev-1.14-20261014',
    questions: { is_bug: { type: 'noul', instructions: 'Is it a defect?' }, team: { type: 'choice', options: ['payments', 'frontend'] } },
    fetchFn: mockFetch,
  });

  assert.ok(decision instanceof Decision);
  // 0.96 is the probability of yes, so it reads as true.
  assert.equal(decision.noul('is_bug'), true);
  assert.equal(decision.choice('team'), 'payments');
  // The chosen option's own probability is the better confidence signal here.
  assert.equal(decision.confidence('team'), 0.8);
  assert.equal(decision.modelVersion, 'typesafe/jev-1.14-20261014');
});

test('reads a noul below 0.5 as false with mirrored confidence', async () => {
  const mockFetch = async () => decisionsResponse({ is_bug: { type: 'noul', noul: 0.2 } });
  const decision = await requestDecision({ apiKey: 'k', model: 'm', questions: { is_bug: { type: 'noul' } }, fetchFn: mockFetch });
  assert.equal(decision.noul('is_bug'), false);
  assert.equal(decision.confidence('is_bug'), 0.8);
});

test('OpenRouter choice and score answers keep omitted confidence absent', async () => {
  const questions = {
    fit: { type: 'score', criteria: ['poor', 'good'] },
    route: { type: 'choice', options: ['ship', 'hold'] },
  };
  const decision = await requestDecision({
    apiKey: 'k',
    model: 'm',
    questions,
    fetchFn: async () => decisionsResponse({
      fit: { type: 'score', score: 1 },
      route: { type: 'choice', choice: 'ship' },
    }),
  });
  assert.deepEqual(decision.answers, {
    fit: { value: 1, confidence: null },
    route: { value: 'ship', confidence: null },
  });
  assert.equal(decision.confidence('fit'), null);
  assert.equal(decision.confidence('route'), null);
  assert.equal(applyGates(decision, { fit: 0.7, route: 0.7 }).act, false);
});

test('rejects an option the caller never offered', async () => {
  // A hallucinated choice is worse than no answer: the deterministic fallback
  // can run, but a made-up option cannot be acted on.
  const mockFetch = async () => decisionsResponse({ action: { type: 'choice', choice: 'launch_missiles', confidence: 0.99 } });
  const decision = await requestDecision({ apiKey: 'k', model: 'm', questions: { action: { type: 'choice', options: ['ship', 'hold'] } }, fetchFn: mockFetch });
  assert.equal(decision, null);
});

test('ignores answers for questions that were not asked', async () => {
  const mockFetch = async () => decisionsResponse({ action: { type: 'choice', choice: 'ship', confidence: 0.8 }, invented: { type: 'noul', noul: 1 } });
  const decision = await requestDecision({ apiKey: 'k', model: 'm', questions: { action: { type: 'choice', options: ['ship', 'hold'] } }, fetchFn: mockFetch });
  assert.equal(decision.choice('action'), 'ship');
  assert.equal(decision.choice('invented'), '');
});

test('treats a mismatched answer type as an error, not a default', async () => {
  const mockFetch = async () => decisionsResponse({ team: { type: 'noul', noul: 0.9 } });
  const decision = await requestDecision({ apiKey: 'k', model: 'm', questions: { team: { type: 'choice', options: ['a'] } }, fetchFn: mockFetch });
  assert.equal(decision, null);
});

test('normalises a plain criteria string into instructions', async () => {
  const { normalizeQuestions } = await import('../src/client.mjs');
  const q = normalizeQuestions({ ready: { type: 'noul', criteria: 'Is it ready?' } });
  assert.equal(q.ready.instructions, 'Is it ready?');
  // A string criteria must not be sent where the API expects an object.
  assert.equal(q.ready.criteria, undefined);
});

test('builds choice criteria from a bare options list', async () => {
  const { normalizeQuestions } = await import('../src/client.mjs');
  const q = normalizeQuestions({ pick: { type: 'choice', options: ['a', 'b'] } });
  assert.deepEqual(q.pick.criteria, { a: 'a', b: 'b' });
});

test('returns null when no answer matches the questions asked', async () => {
  const mockFetch = async () => decisionsResponse({ some_other_key: { type: 'noul', noul: 1 } });
  const decision = await requestDecision({ apiKey: 'k', model: 'm', questions: { wanted: { type: 'noul' } }, fetchFn: mockFetch });
  assert.equal(decision, null);
});

test('returns null when the response carries no answers at all', async () => {
  const mockFetch = async () => ({ ok: true, status: 200, json: async () => ({ id: 'x' }) });
  const decision = await requestDecision({ apiKey: 'k', model: 'm', questions: { a: { type: 'noul' } }, fetchFn: mockFetch });
  assert.equal(decision, null);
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
    return decisionsResponse({ fallback_check: { type: 'choice', choice: 'passed', probabilities: { passed: 0.91 }, confidence: 0.91 } }, { cost: 0.00002 });
  };

  const decision = await requestDecision({
    apiKey: 'mock-key',
    model: 'typesafe/jev-1.14-20261014',
    questions: { fallback_check: { type: 'choice', options: ['passed', 'failed'] } },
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

test('missing confidence is absent and makes a returned answer ineligible', () => {
  const decision = new Decision({ answers: { route: { value: 'ship', confidence: null } } });
  assert.equal(decision.confidence('route'), null);
  const result = applyGates(decision, { route: 0.7 });
  assert.equal(result.evaluations.route.act, false);
  assert.equal(result.act, false);
});

// OpenAI Decisions API (https://developers.openai.com/api/reference/resources/decisions/methods/create)
import { toOpenAiQuestions, fromOpenAiAnswers, OPENAI_DECISIONS_ENDPOINT, DECISION_PROVIDERS } from '../src/client.mjs';

const jobQuestions = {
  fit: { type: 'score', instructions: 'How well does it fit?', criteria: ['Poor fit', 'Stretch', 'Good fit', 'Strong fit'] },
  triage: { type: 'choice', instructions: 'What next?', criteria: { track: 'Apply', save: 'Maybe', dismiss: 'No' } },
  qualified: { type: 'noul', instructions: 'Qualified?' },
};

test('OpenAI questions use the documented shape: predicate, choices, levels lowest first', () => {
  assert.deepEqual(toOpenAiQuestions(jobQuestions), [
    { name: 'fit', type: 'score', instructions: 'How well does it fit?', levels: [{ label: 'Poor fit' }, { label: 'Stretch' }, { label: 'Good fit' }, { label: 'Strong fit' }] },
    { name: 'triage', type: 'choice', instructions: 'What next?', choices: [{ value: 'track', description: 'Apply' }, { value: 'save', description: 'Maybe' }, { value: 'dismiss', description: 'No' }] },
    { name: 'qualified', type: 'predicate', instructions: 'Qualified?' },
  ]);
});

test('the openai provider posts model, input and questions to the Decisions endpoint and reads typed answers', async () => {
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return { ok: true, status: 200, json: async () => ({
      model: 'gpt-6-luna',
      answers: [
        { type: 'score', name: 'fit', score: 2, confidence: 0.81, probabilities: [] },
        { type: 'choice', name: 'triage', choice: 'track', confidence: 0.9, probabilities: [] },
        { type: 'predicate', name: 'qualified', probability: 0.3 },
      ],
      usage: { input_tokens: 900, output_tokens: 12 },
    }) };
  };
  const decision = await requestDecision({ provider: 'openai', apiKey: 'sk-test', model: 'gpt-6-luna', state: { job: 'AE' }, questions: jobQuestions, fetchFn });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, OPENAI_DECISIONS_ENDPOINT);
  assert.equal(calls[0].init.headers.Authorization, 'Bearer sk-test');
  assert.equal(calls[0].body.model, 'gpt-6-luna');
  assert.equal(calls[0].body.input, JSON.stringify({ job: 'AE' }));
  assert.ok(!calls[0].init.body.includes('sk-test'), 'the key travels only in the header');
  assert.equal(decision.score('fit'), 2);
  assert.equal(decision.confidence('fit'), 0.81);
  assert.equal(decision.choice('triage'), 'track');
  assert.equal(decision.noul('qualified'), false);
  assert.equal(decision.probability('qualified'), 0.3);
  assert.equal(decision.modelVersion, 'gpt-6-luna');
});

test('OpenAI choice and score answers keep omitted confidence absent', () => {
  const parsed = fromOpenAiAnswers({ answers: [
    { type: 'score', name: 'fit', score: 2 },
    { type: 'choice', name: 'triage', choice: 'track' },
  ] }, jobQuestions);
  assert.deepEqual(parsed.answers, {
    fit: { value: 2, confidence: null },
    triage: { value: 'track', confidence: null },
  });
  const decision = new Decision(parsed);
  assert.equal(decision.confidence('fit'), null);
  assert.equal(decision.confidence('triage'), null);
  const result = applyGates(decision, { fit: 0.7, triage: 0.7 });
  assert.equal(result.act, false);
});

test('refused, missing, mistyped or out-of-set answers are never filled with a default', () => {
  const parsed = fromOpenAiAnswers({ answers: [
    { type: 'refusal', name: 'fit' },
    { type: 'score', name: 'triage', score: 1, confidence: 1 },
    { type: 'predicate', name: 'qualified', probability: 0.7 },
  ] }, jobQuestions);
  assert.deepEqual(Object.keys(parsed.answers), ['qualified']);
  assert.equal(fromOpenAiAnswers({ answers: [{ type: 'choice', name: 'triage', choice: 'hire', confidence: 1 }] }, jobQuestions), null);
  assert.equal(fromOpenAiAnswers({}, jobQuestions), null);
});

test('a failed OpenAI request returns null; Anthropic and Google are not decision providers', async () => {
  const decision = await requestDecision({ provider: 'openai', apiKey: 'k', model: 'gpt-6-luna', questions: jobQuestions, fetchFn: async () => ({ ok: false, status: 401 }) });
  assert.equal(decision, null);
  assert.deepEqual(DECISION_PROVIDERS, ['openai', 'openrouter']);
  for (const provider of ['anthropic', 'google', 'gemini']) {
    await assert.rejects(requestDecision({ provider, apiKey: 'k', model: 'm', questions: jobQuestions, fetchFn: async () => ({ ok: true }) }), /Unsupported decision provider/);
  }
});
test('Decision reports only provider credit failures and passes the Auth reference', async () => {
  const effects = [];
  const reportCreditError = async (details) => { effects.push(details); };
  const options = {
    model: 'fixture-model', apiKey: 'fixture-secret', credential: 'APP_MODEL_KEY',
    questions: { ready: { type: 'noul' } }, reportCreditError,
  };
  const errorResponse = (status, code) => async () => Response.json({ error: { code } }, { status });
  for (const [provider, status, code] of [
    ['openai', 429, 'rate_limit_exceeded'],
    ['openai', 429, 'credit_balance_exhausted'],
    ['openrouter', 402, 402],
  ]) {
    assert.equal(await requestDecision({ ...options, provider, fetchFn: errorResponse(status, code) }), null);
  }
  assert.deepEqual(effects, [
    { provider: 'openai', status: 429, code: 'credit_balance_exhausted', credential: 'APP_MODEL_KEY', app: 'decision', use: 'default' },
    { provider: 'openrouter', status: 402, code: undefined, credential: 'APP_MODEL_KEY', app: 'decision', use: 'default' },
  ]);
});
