import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const router = 'https://openrouter.ai/api/alpha/decisions';
const openai = 'https://api.openai.com/v1/decisions';
const profileArgs = ['ai-models', 'profile', 'get', '--app', 'decision', '--use', 'default', '--json'];

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-default-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const binary = path.join(dir, 'total-recall.mjs');
  const calls = path.join(dir, 'calls.jsonl');
  fs.writeFileSync(binary, `
import { appendFileSync } from 'node:fs';
const args = process.argv.slice(2);
appendFileSync(process.env.FIXTURE_CALLS, JSON.stringify(args) + '\\n');
const keys = JSON.parse(process.env.FIXTURE_KEYS);
if (args[0] === 'ai-models') {
  const primary = JSON.parse(process.env.FIXTURE_TARGET);
  console.log(JSON.stringify(primary ? { ok: true, profile: { primary } }
    : { ok: false, error: { code: 'not_found', message: 'no such profile' } }));
  process.exitCode = primary ? 0 : 1;
} else if (args[2] === 'list') {
  console.log(JSON.stringify({ keys: keys.map(key => ({ key })) }));
} else if (args[2] === 'get') {
  const key = args[3];
  console.log(JSON.stringify(keys.includes(key) ? { found: true, value: 'fixture-' + key } : { found: false }));
} else {
  process.exitCode = 1;
}
`);
  const cli = new URL('../cli.mjs', import.meta.url).href;
  const client = new URL('../src/client.mjs', import.meta.url).href;
  const entrypoint = `
import { appendFileSync } from 'node:fs';
globalThis.fetch = async (endpoint, { headers, body }) => {
  const { model } = JSON.parse(body);
  appendFileSync(process.env.FIXTURE_CALLS, JSON.stringify({ endpoint, model, auth: headers.Authorization }) + '\\n');
  const answers = endpoint === ${JSON.stringify(openai)}
    ? [{ name: 'system_ready', type: 'predicate', probability: 0.99 }]
    : { system_ready: { type: 'noul', noul: 0.99 } };
  return { ok: true, json: async () => ({ model, answers }) };
};
if (process.env.FIXTURE_CLIENT) {
  const { requestDecision } = await import(${JSON.stringify(client)});
  const decision = await requestDecision({
    state: { ready: true },
    questions: { system_ready: { type: 'noul', instructions: 'Is the service ready?' } },
    ...JSON.parse(process.env.FIXTURE_CLIENT),
  });
  console.log(JSON.stringify(decision && { model: decision.modelVersion, ready: decision.noul('system_ready') }));
} else {
  await (await import(${JSON.stringify(cli)})).run(['node', 'total-recall', 'decision', ...process.argv.slice(1)]);
}
`;
  return ({
    args = ['test'], target = { provider: 'openrouter', model: 'profile-model' },
    keys = ['OPENROUTER_API_KEY'], saved = {}, overrides = {}, clientOptions,
  } = {}) => {
    fs.writeFileSync(calls, '');
    const env = {
      PATH: process.env.PATH,
      DECISION_VAULT: path.join(dir, 'vault'),
      TOTAL_RECALL_BIN: binary,
      TR_PLUGIN_CONFIG: JSON.stringify(saved),
      FIXTURE_TARGET: JSON.stringify(target),
      FIXTURE_KEYS: JSON.stringify(keys),
      FIXTURE_CALLS: calls,
      ...(clientOptions ? { FIXTURE_CLIENT: JSON.stringify(clientOptions) } : {}),
      ...overrides,
    };
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', entrypoint, ...args, '--json'], { env, encoding: 'utf8' });
    assert.equal(result.stderr, '');
    const recorded = fs.readFileSync(calls, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
    return { exit: result.status, out: JSON.parse(result.stdout), calls: recorded };
  };
}

test('default resolves the AI Models profile and falls back from an absent dedicated Auth key to the shared key', t => {
  const run = fixture(t);
  const status = run({ args: ['status'] });
  assert.equal(status.out.profile, 'decision/default');
  assert.equal(status.out.provider, 'openrouter');
  assert.equal(status.out.has_key, true);
  const result = run();
  assert.equal(result.exit, 0);
  assert.deepEqual(result.calls, [
    profileArgs,
    ['auth', 'secret', 'get', 'DECISION_MODEL_API_KEY', '--json'],
    ['auth', 'secret', 'get', 'OPENROUTER_API_KEY', '--json'],
    { endpoint: router, model: 'profile-model', auth: 'Bearer fixture-OPENROUTER_API_KEY' },
  ]);
});

test('default uses the profile provider and its explicit credential', t => {
  const result = fixture(t)({
    saved: { provider: 'openrouter' },
    target: { provider: 'openai', model: 'different-profile-model', credential: 'PROFILE_KEY' },
    keys: ['PROFILE_KEY'],
  });
  assert.equal(result.exit, 0);
  assert.deepEqual(result.calls, [
    profileArgs,
    ['auth', 'secret', 'get', 'PROFILE_KEY', '--json'],
    { endpoint: openai, model: 'different-profile-model', auth: 'Bearer fixture-PROFILE_KEY' },
  ]);
});

test('missing default reports exit 2 and the creation command before looking at credentials', t => {
  const run = fixture(t);
  const question = JSON.stringify({ system_ready: { type: 'noul', criteria: 'Is this ready?' } });
  for (const args of [['test'], ['run', '--questions', question], ['status']]) {
    const result = run({ args, target: null });
    assert.equal(result.exit, 2);
    assert.equal(result.out.error_code, 'profile_missing');
    assert.match(result.out.error, /total-recall ai-models profile set --app decision --use default --provider openrouter --model <model-id>$/);
    assert.deepEqual(result.calls, [profileArgs]);
  }
});

test('OpenRouter preserves its dedicated key and permits explicitly selecting either source', t => {
  const run = fixture(t);
  const keys = ['DECISION_MODEL_API_KEY', 'OPENROUTER_API_KEY', 'CALLER_KEY'];
  for (const [saved, expected] of [[{}, 'DECISION_MODEL_API_KEY'], [{ credentialSource: 'openrouter' }, 'OPENROUTER_API_KEY'],
    [{ credentialSource: 'dedicated' }, 'DECISION_MODEL_API_KEY'], [{ credential: 'CALLER_KEY' }, 'CALLER_KEY']]) {
    const result = run({ saved, keys });
    assert.equal(result.exit, 0);
    assert.equal(result.calls.at(-1).auth, 'Bearer fixture-' + expected);
  }
  const missingDedicated = run({ saved: { credentialSource: 'dedicated' } });
  assert.equal(missingDedicated.exit, 2);
  assert.equal(missingDedicated.out.error_code, 'credential_missing');
  assert.deepEqual(missingDedicated.calls.slice(1), [['auth', 'secret', 'get', 'DECISION_MODEL_API_KEY', '--json']]);
});

test('the shared OpenRouter credential is confined to official endpoints', t => {
  const result = fixture(t)({
    args: ['test', '--credential', 'OPENROUTER_API_KEY'],
    overrides: { DECISION_ENDPOINT: 'https://decision.example.test/' },
  });
  assert.equal(result.exit, 2);
  assert.equal(result.out.error_code, 'credential_endpoint');
  assert.deepEqual(result.calls, [profileArgs]);
});

test('explicit caller model, provider and credential bypass the default profile', t => {
  const result = fixture(t)({
    args: ['test', '--provider', 'openai', '--model', 'caller-model', '--credential', 'CALLER_KEY'],
    target: null, keys: ['CALLER_KEY'],
    saved: { provider: 'openrouter', model: 'saved-model', credential: 'SAVED_KEY' },
    overrides: { DECISION_MODEL: 'environment-model' },
  });
  assert.equal(result.exit, 0);
  assert.deepEqual(result.calls, [
    ['auth', 'secret', 'get', 'CALLER_KEY', '--json'],
    { endpoint: openai, model: 'caller-model', auth: 'Bearer fixture-CALLER_KEY' },
  ]);
});

test('saved model takes precedence over the environment, then the environment bypasses the default', t => {
  const run = fixture(t);
  for (const [saved, model] of [[{ model: 'saved-model' }, 'saved-model'], [{}, 'environment-model']]) {
    const result = run({ target: null, saved, overrides: { DECISION_MODEL: 'environment-model' } });
    assert.equal(result.exit, 0);
    assert.equal(result.calls.at(-1).model, model);
    assert.equal(result.calls[0][0], 'auth');
  }
});

test('the exported client uses the same default profile, provider and Auth credential as the CLI', t => {
  const run = fixture(t);
  const cli = run();
  const client = run({ clientOptions: {} });
  assert.equal(client.exit, 0);
  assert.deepEqual(client.out, { model: 'profile-model', ready: true });
  assert.deepEqual(client.calls, cli.calls);
  const otherOwner = run({ clientOptions: {}, saved: { model: 'foreign-model', credential: 'FOREIGN_KEY' },
    overrides: { TR_PLUGIN_ID: 'another-owner' } });
  assert.deepEqual(otherOwner.calls, cli.calls);
});

test('the exported client leaves an explicit model, provider and caller key in control', t => {
  const result = fixture(t)({
    clientOptions: { provider: 'openai', model: 'caller-model', apiKey: 'fixture-caller-key' },
    saved: { model: 'saved-model', credential: 'SAVED_KEY' },
    target: null, keys: [], overrides: { DECISION_MODEL: 'environment-model' },
  });
  assert.equal(result.exit, 0);
  assert.deepEqual(result.out, { model: 'caller-model', ready: true });
  assert.deepEqual(result.calls, [{ endpoint: openai, model: 'caller-model', auth: 'Bearer fixture-caller-key' }]);
});

test('the model-less exported client fails closed for missing configuration or an unapproved fallback', t => {
  const run = fixture(t);
  const missing = run({ clientOptions: {}, target: null });
  assert.equal(missing.out, null);
  assert.deepEqual(missing.calls, [profileArgs]);
  const custom = run({ clientOptions: { fallbackEndpoint: 'https://openrouter.ai/unapproved' } });
  assert.equal(custom.out, null);
  assert.deepEqual(custom.calls, []);
});

test('run emits safe owner codes for bad timeouts, URLs, input and saved configuration', t => {
  const run = fixture(t);
  const questions = '{"system_ready":{"type":"noul","criteria":"Is it ready?"}}';
  const valid = ['run', '--questions', questions];
  const scenarios = [
    { args: valid, overrides: { DECISION_TIMEOUT: 'invalid' }, code: 'timeout_invalid', error: 'Invalid decision timeout', exit: 2 },
    { args: valid, overrides: { DECISION_ENDPOINT: 'https://openrouter.ai/?private=fixture-secret' }, code: 'endpoint_invalid', error: 'Decision endpoint must be an HTTPS URL without credentials, a query or a fragment', exit: 2 },
    { args: valid, overrides: { TR_PLUGIN_CONFIG: 'fixture-secret' }, code: 'config_invalid', error: 'Invalid saved Decision configuration', exit: 2 },
    { args: ['run', '--questions', 'fixture-secret'], code: 'questions_json_invalid', error: 'Invalid --questions (must be JSON or file path)', exit: 1 },
  ];
  for (const { args, overrides, code, error, exit } of scenarios) {
    const result = run({ args, overrides });
    assert.equal(result.exit, exit);
    assert.deepEqual(result.out, { ok: false, error, error_code: code });
    assert.ok(result.calls.every(call => Array.isArray(call)));
  }
});
