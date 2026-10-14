import './auth-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { validateQuestionSet, serializeQuestionSet, parseQuestionSet, recordDecisionEvent } from '../src/store.mjs';

test('validateQuestionSet catches missing fields', () => {
  assert.equal(validateQuestionSet(null).ok, false);
  assert.equal(validateQuestionSet({}).ok, false);
  assert.equal(validateQuestionSet({ type: 'other' }).ok, false);

  const valid = {
    type: 'decision_questions',
    id: 'smoke_test',
    questions: { ready: { type: 'noul', criteria: 'ready?' } },
    gates: { ready: 0.8 },
    fallback: 'human_review',
    owner: 'operator',
  };
  assert.equal(validateQuestionSet(valid).ok, true);
});

test('serializeQuestionSet and parseQuestionSet round-trip cleanly', () => {
  const data = {
    type: 'decision_questions',
    id: 'routing_check',
    questions: { route: { type: 'choice', criteria: 'pick a route', options: ['a', 'b'] } },
    gates: { route: 0.75 },
    fallback: 'a',
    owner: 'system',
  };
  const body = 'This question set handles traffic routing decisions.';
  const serialized = serializeQuestionSet(data, body);
  const parsed = parseQuestionSet(serialized);

  assert.equal(parsed.ok, true);
  assert.equal(parsed.data.id, 'routing_check');
  assert.equal(parsed.data.fallback, 'a');
  assert.equal(parsed.body, body);
});

test('recordDecisionEvent appends immutable jsonl audit records', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-event-test-'));
  try {
    const event = recordDecisionEvent(tmpDir, {
      decision_id: 'smoke_test',
      model: 'deepseek/deepseek-v4.1-flash',
      act: true,
      cost_usd: 0.0001,
    });

    assert.equal(event.type, 'decision_made');
    assert.equal(event.decision_id, 'smoke_test');

    const logFile = path.join(tmpDir, '.events', 'decisions.jsonl');
    assert.equal(fs.existsSync(logFile), true);
    const content = fs.readFileSync(logFile, 'utf8').trim();
    const parsed = JSON.parse(content);
    assert.equal(parsed.decision_id, 'smoke_test');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
