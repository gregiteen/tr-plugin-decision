import './auth-fixture.mjs';
/**
 * Phase 2 tests: question set validation, serialization round-trips,
 * decision_made events (record + read), hashState, and CLI subcommand dispatch.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

import {
  validateQuestionSet,
  serializeQuestionSet,
  parseQuestionSet,
  recordDecisionEvent,
  readDecisionEvents,
  hashState,
} from '../src/store.mjs';

/* ── validateQuestionSet: full validation coverage ── */

test('validateQuestionSet rejects non-object', () => {
  assert.equal(validateQuestionSet(null).ok, false);
  assert.equal(validateQuestionSet(undefined).ok, false);
  assert.equal(validateQuestionSet('string').ok, false);
  assert.equal(validateQuestionSet(42).ok, false);
});

test('validateQuestionSet catches all missing required fields', () => {
  let r = validateQuestionSet({});
  assert.equal(r.ok, false);
  assert.ok(r.error.includes('Missing required field: type'));

  r = validateQuestionSet({ type: 'decision_questions' });
  assert.equal(r.ok, false);
  assert.ok(r.error.includes('Missing required field: id'));

  r = validateQuestionSet({ type: 'decision_questions', id: 'test' });
  assert.equal(r.ok, false);
  assert.ok(r.error.includes('Missing required field: questions'));
});

test('validateQuestionSet enforces type marker', () => {
  const r = validateQuestionSet({
    type: 'some_other', id: 'x',
    questions: { a: { type: 'noul', criteria: 'ok' } },
    gates: { a: 0.8 }, fallback: 'x', owner: 'x',
  });
  assert.equal(r.ok, false);
  assert.ok(r.error.includes('Invalid type'));
});

test('validateQuestionSet requires valid id format', () => {
  const base = {
    type: 'decision_questions', id: '',
    questions: { a: { type: 'noul', criteria: 'ok' } },
    gates: { a: 0.8 }, fallback: 'x', owner: 'x',
  };
  assert.equal(validateQuestionSet({ ...base, id: 'UPPERCASE' }).ok, false);
  assert.equal(validateQuestionSet({ ...base, id: 'with space' }).ok, false);
  assert.equal(validateQuestionSet({ ...base, id: '' }).ok, false);
  assert.equal(validateQuestionSet({ ...base, id: 'valid-id_123' }).ok, true);
});

test('validateQuestionSet validates each question shape', () => {
  const base = {
    type: 'decision_questions', id: 'test',
    questions: {}, gates: { a: 0.8 },
    fallback: 'x', owner: 'x',
  };

  // Empty questions map
  assert.equal(validateQuestionSet({ ...base }).ok, false);

  // Missing type
  assert.equal(validateQuestionSet({ ...base, questions: { a: { criteria: 'ok' } } }).ok, false);

  // Invalid type
  assert.equal(validateQuestionSet({ ...base, questions: { a: { type: 'text', criteria: 'ok' } } }).ok, false);

  // Missing criteria
  assert.equal(validateQuestionSet({ ...base, questions: { a: { type: 'noul' } } }).ok, false);

  // choice without options
  assert.equal(validateQuestionSet({ ...base, questions: { a: { type: 'choice', criteria: 'pick one' } } }).ok, false);

  // choice with only 1 option
  assert.equal(validateQuestionSet({ ...base, questions: { a: { type: 'choice', criteria: 'pick one', options: ['only'] } } }).ok, false);

  // Valid choice
  assert.equal(validateQuestionSet({ ...base, questions: { a: { type: 'choice', criteria: 'pick one', options: ['a', 'b'] } } }).ok, true);
});

test('validateQuestionSet validates gate thresholds', () => {
  const validBase = {
    type: 'decision_questions', id: 'gates',
    questions: { a: { type: 'noul', criteria: 'ok' } },
    fallback: 'x', owner: 'x',
  };

  assert.equal(validateQuestionSet({ ...validBase, gates: { a: 1.5 } }).ok, false);
  assert.equal(validateQuestionSet({ ...validBase, gates: { a: -0.1 } }).ok, false);
  assert.equal(validateQuestionSet({ ...validBase, gates: { a: 'high' } }).ok, false);
  assert.equal(validateQuestionSet({ ...validBase, gates: { a: 0.8 } }).ok, true);
  assert.equal(validateQuestionSet({ ...validBase, gates: { a: 0.0 } }).ok, true);
  assert.equal(validateQuestionSet({ ...validBase, gates: { a: 1.0 } }).ok, true);
});

test('validateQuestionSet accepts optional record_state', () => {
  const valid = {
    type: 'decision_questions', id: 'test',
    questions: { a: { type: 'noul', criteria: 'ok' } },
    gates: { a: 0.8 }, fallback: 'human', owner: 'plugin',
  };
  assert.equal(validateQuestionSet({ ...valid, record_state: true }).ok, true);
  assert.equal(validateQuestionSet({ ...valid, record_state: false }).ok, true);
  assert.equal(validateQuestionSet({ ...valid, record_state: 'yes' }).ok, false);
});

test('validateQuestionSet validates fallback and owner types', () => {
  const valid = {
    type: 'decision_questions', id: 'test',
    questions: { a: { type: 'noul', criteria: 'ok' } },
    gates: { a: 0.8 },
  };
  assert.equal(validateQuestionSet({ ...valid, fallback: 42, owner: 'x' }).ok, false);
  assert.equal(validateQuestionSet({ ...valid, fallback: 'x', owner: null }).ok, false);
  assert.equal(validateQuestionSet({ ...valid, fallback: 'x', owner: 'owner' }).ok, true);
});

/* ── serialize/parse round-trips ── */

test('serializeQuestionSet and parseQuestionSet round-trip all three question types', () => {
  const data = {
    type: 'decision_questions',
    id: 'routing',
    owner: 'system',
    fallback: 'route_a',
    questions: {
      route: { type: 'choice', criteria: 'Which route?', options: ['a', 'b', 'c'] },
      urgent: { type: 'noul', criteria: 'Is this urgent?' },
      risk: { type: 'score', criteria: 'Risk level 0-1' },
    },
    gates: { route: 0.8, urgent: 0.9, risk: 0.7, '*': 0.65 },
  };
  const body = 'Routing decisions for incoming traffic.';
  const serialized = serializeQuestionSet(data, body);
  const parsed = parseQuestionSet(serialized);

  assert.equal(parsed.ok, true);
  assert.equal(parsed.data.id, 'routing');
  assert.equal(parsed.data.fallback, 'route_a');
  assert.equal(parsed.data.questions.route.type, 'choice');
  assert.deepEqual(parsed.data.questions.route.options, ['a', 'b', 'c']);
  assert.equal(parsed.data.questions.urgent.type, 'noul');
  assert.equal(parsed.data.questions.risk.type, 'score');
  assert.equal(parsed.data.gates.route, 0.8);
  assert.equal(parsed.data.gates['*'], 0.65);
  assert.equal(parsed.body, body);
});

test('parseQuestionSet rejects malformed SSSS document format', () => {
  assert.equal(parseQuestionSet('no frontmatter').ok, false);
  assert.equal(parseQuestionSet('---\nmalformed').ok, false);
});

/* ── hashState ── */

test('hashState produces deterministic SHA-256', () => {
  const state = { purpose: 'test', value: 42 };
  const h1 = hashState(state);
  const h2 = hashState({ value: 42, purpose: 'test' });
  assert.equal(h1, h2);
  assert.equal(h1.length, 64); // hex sha256 = 64 chars

  const h3 = hashState({ purpose: 'different' });
  assert.notEqual(h1, h3);
  assert.notEqual(hashState({ outer: { value: 1 } }), hashState({ outer: { value: 2 } }));
  assert.equal(hashState({ outer: { x: 1, y: 2 } }), hashState({ outer: { y: 2, x: 1 } }));
  assert.notEqual(hashState({ ordered: [1, 2] }), hashState({ ordered: [2, 1] }));
});

/* ── decision_made event lifecycle ── */

test('readDecisionEvents returns empty array when no event file', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-no-events-'));
  try {
    const events = readDecisionEvents(tmp);
    assert.deepEqual(events, []);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('recordDecisionEvent and readDecisionEvents integration', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-events-'));
  try {
    // Record first event with a precise timestamp
    const before = new Date(Date.now() - 100).toISOString();
    const d1 = recordDecisionEvent(tmp, {
      decision_id: 'routing', model: 'typesafe/jev-1.13', act: true,
      cost_usd: 0.0001, latency_ms: 234, input_tokens: 150,
      state_hash: 'abc123', endpoint_used: 'alpha',
    });
    assert.equal(d1.type, 'decision_made');
    assert.equal(d1.decision_id, 'routing');
    assert.ok(d1.event_id);
    assert.ok(d1.timestamp);

    const d2 = recordDecisionEvent(tmp, {
      decision_id: 'smoke_test', model: 'deepseek/deepseek-v4.1-flash', act: false,
      cost_usd: 0.0002,
    });

    // Read all
    const all = readDecisionEvents(tmp);
    assert.equal(all.length, 2);
    assert.equal(all[0].decision_id, 'routing');
    assert.equal(all[1].decision_id, 'smoke_test');

    // Filter by set
    const filtered = readDecisionEvents(tmp, { set: 'smoke_test' });
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].decision_id, 'smoke_test');

    // Filter by since (before both events)
    const past = readDecisionEvents(tmp, { since: before });
    assert.ok(past.length >= 2);

    // Limit
    const limited = readDecisionEvents(tmp, { limit: 1 });
    assert.equal(limited.length, 1);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('recordDecisionEvent throws on missing required fields', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-bad-event-'));
  try {
    assert.throws(() => recordDecisionEvent(tmp, { type: 'decision_made' }));
    assert.throws(() => recordDecisionEvent(tmp, { decision_id: 'test' }));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

/* ── CLI subcommand dispatch ── */

test('CLI status --json returns valid JSON', async () => {
  const { run } = await import('../cli.mjs');
  let output = '';
  const origLog = console.log;
  console.log = (msg) => { output += msg; };
  try {
    await run(['node', 'cli.mjs', 'decision', 'status', '--model', 'fixture-model', '--json']);
    const parsed = JSON.parse(output);
    assert.equal(parsed.plugin, 'decision');
    assert.ok(Array.isArray(parsed.implemented_commands));
    assert.ok(parsed.implemented_commands.includes('status'));
    assert.ok(parsed.implemented_commands.includes('run'));
    assert.ok(parsed.implemented_commands.includes('sets'));
    assert.ok(parsed.implemented_commands.includes('log'));
  } finally {
    console.log = origLog;
  }
});

test('CLI sets list with empty vault returns gracefully', async () => {
  const { run } = await import('../cli.mjs');
  const origVault = process.env.DECISION_VAULT;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-empty-vault-'));
  process.env.DECISION_VAULT = tmp;
  let output = '';
  const origLog = console.log;
  console.log = (msg) => { output += msg; };
  try {
    await run(['node', 'cli.mjs', 'decision', 'sets', 'list']);
    assert.ok(output.includes('No decision question sets'));
  } finally {
    console.log = origLog;
    if (origVault) process.env.DECISION_VAULT = origVault;
    else delete process.env.DECISION_VAULT;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI sets validate catches invalid set', async () => {
  const { run } = await import('../cli.mjs');
  const origVault = process.env.DECISION_VAULT;
  const origCode = process.exitCode;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-validate-'));
  process.env.DECISION_VAULT = tmp;
  fs.mkdirSync(path.join(tmp, 'decisions'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'decisions', 'bad.md'), '---\ntype: "wrong"\nid: "bad"\n---\nbody');
  let output = '';
  const origLog = console.log;
  console.log = (msg) => { output += msg; };
  try {
    await run(['node', 'cli.mjs', 'decision', 'sets', 'validate']);
    assert.ok(output.includes('0/1'));
    assert.equal(process.exitCode, 1);
  } finally {
    console.log = origLog;
    process.exitCode = origCode;
    if (origVault) process.env.DECISION_VAULT = origVault;
    else delete process.env.DECISION_VAULT;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI sets show returns error for unknown set', async () => {
  const { run } = await import('../cli.mjs');
  const origCode = process.exitCode;
  process.exitCode = 0;
  const origError = console.error;
  let errorMsg = '';
  console.error = (msg) => { errorMsg += msg; };
  try {
    await run(['node', 'cli.mjs', 'decision', 'sets', 'show', 'nonexistent']);
    assert.notEqual(process.exitCode, 0);
  } finally {
    console.error = origError;
    process.exitCode = origCode;
  }
});

test('CLI compose forwards a named destination and preserves the Home request', async t => {
  const { run } = await import('../cli.mjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-compose-'));
  const packageRoot = process.env.TR_PACKAGE_ROOT;
  t.after(() => {
    if (packageRoot === undefined) delete process.env.TR_PACKAGE_ROOT;
    else process.env.TR_PACKAGE_ROOT = packageRoot;
    fs.rmSync(root, { recursive: true, force: true });
  });
  fs.mkdirSync(path.join(root, 'src', 'cli'), { recursive: true });
  fs.writeFileSync(path.join(root, 'src', 'cli', 'api.mjs'), `
    export async function callApi(method, route, { data }) {
      const payload = JSON.parse(data);
      const path = payload.pageId
        ? '/memory?page=release-verification&brain=global'
        : '/memory?plugin=decision';
      return { ok: true, body: { method, route, payload, path } };
    }
  `);
  process.env.TR_PACKAGE_ROOT = root;
  const log = t.mock.method(console, 'log', () => {});
  const argv = ['node', 'cli.mjs', 'decision', 'compose', '--plugin', 'decision', '--intent', 'Verify release', '--json'];

  await run(argv);
  await run([...argv, '--brain', 'global', '--page', 'release-verification', '--title', 'Release verification']);

  const [home, saved] = log.mock.calls.map(call => JSON.parse(call.arguments[0]));
  assert.deepEqual(home, {
    ok: true,
    method: 'POST',
    route: '/api/ui-chunks/compose',
    payload: { plugin: 'decision', query: 'Verify release' },
    path: '/memory?plugin=decision',
  });
  assert.deepEqual(saved, {
    ...home,
    payload: { ...home.payload, brainId: 'global', pageId: 'release-verification', pageTitle: 'Release verification' },
    path: '/memory?page=release-verification&brain=global',
  });
});

test('CLI compose rejects an incomplete named destination before contacting the host', async t => {
  const { run } = await import('../cli.mjs');
  const packageRoot = process.env.TR_PACKAGE_ROOT;
  const originalExitCode = process.exitCode;
  t.after(() => {
    if (packageRoot === undefined) delete process.env.TR_PACKAGE_ROOT;
    else process.env.TR_PACKAGE_ROOT = packageRoot;
    process.exitCode = originalExitCode;
  });
  delete process.env.TR_PACKAGE_ROOT;
  const log = t.mock.method(console, 'log', () => {});
  const argv = ['node', 'cli.mjs', 'decision', 'compose', '--plugin', 'decision', '--intent', 'Verify release', '--json'];

  for (const flags of [
    ['--brain', 'global', '--page', 'release-verification'],
    ['--brain', 'global', '--title', 'Release verification'],
    ['--page', 'release-verification', '--title', 'Release verification'],
    ['--brain', 'global', '--page', 'release-verification', '--title', '   '],
  ]) {
    await run([...argv, ...flags]);
    assert.equal(process.exitCode, 1);
    const response = JSON.parse(log.mock.calls.at(-1).arguments[0]);
    assert.equal(response.ok, false);
    assert.match(response.error, /requires --page <id>, --title <title>, and --brain <id>/);
  }
});
