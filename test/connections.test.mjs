import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { recordDecisionEvent, providerDecisionEvent, fallbackDecisionEvent } from '../src/store.mjs';
import { requestDecision } from '../src/client.mjs';
import { applyGates } from '../src/gates.mjs';
import { readConnection, METHOD } from '../src/connections.mjs';

const manifest = JSON.parse(fs.readFileSync(new URL('../plugin.json', import.meta.url), 'utf8'));

function brain() {
  const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-connection-'));
  const brainDir = path.join(projectRoot, '.agent', 'skills', 'total-recall');
  fs.mkdirSync(path.join(projectRoot, 'vault'), { recursive: true });
  return { projectRoot, brainDir, vault: path.join(projectRoot, 'vault') };
}
function tree(dir) {
  return fs.readdirSync(dir, { recursive: true }).map(name => `${name}:${fs.statSync(path.join(dir, name)).mtimeMs}`).sort();
}
const answered = { decision_id: 'set', model: 'provider-model', act: true, endpoint_used: 'https://openrouter.ai/api/alpha/decisions' };
const fallback = { decision_id: 'set', model: 'deterministic-fallback', act: false, fallback: 'human_review', endpoint_used: 'fallback' };

test('the manifest declares the connections runtime module', () => {
  assert.equal(manifest.runtime.modules.connections, './src/connections.mjs');
  assert.ok(fs.existsSync(new URL('../src/connections.mjs', import.meta.url)));
});

test('no ledger reports unknown with the known method and writes nothing', () => {
  const { projectRoot, brainDir } = brain();
  const before = tree(projectRoot);
  assert.deepEqual(readConnection({ projectRoot, brainDir }), { status: 'unknown', method: METHOD });
  assert.deepEqual(tree(projectRoot), before);
});

test('a provider-answered decision is the connected receipt', () => {
  const { projectRoot, brainDir, vault } = brain();
  const event = recordDecisionEvent(vault, answered);
  assert.deepEqual(readConnection({ projectRoot, brainDir }), { status: 'connected', method: METHOD, checkedAt: new Date(event.timestamp).toISOString() });
});

test('a recorded fallback reports a curated failure and a later answer recovers', () => {
  const { projectRoot, brainDir, vault } = brain();
  recordDecisionEvent(vault, answered);
  recordDecisionEvent(vault, fallback);
  const failed = readConnection({ projectRoot, brainDir });
  assert.equal(failed.status, 'failed');
  assert.equal(failed.failure, 'request-failed');
  recordDecisionEvent(vault, answered);
  assert.equal(readConnection({ projectRoot, brainDir }).status, 'connected');
});

test('the report never carries ledger content, makes no request and leaves the ledger untouched', () => {
  const { projectRoot, brainDir, vault } = brain();
  recordDecisionEvent(vault, { ...answered, state_hash: 'CANARY-STATE', evaluations: { q: { choice: 'CANARY-ANSWER' } } });
  const before = tree(projectRoot);
  const fetch = globalThis.fetch;
  globalThis.fetch = () => { throw new Error('network is not allowed'); };
  let report;
  try { report = readConnection({ projectRoot, brainDir }); } finally { globalThis.fetch = fetch; }
  assert.deepEqual(Object.keys(report).sort(), ['checkedAt', 'method', 'status']);
  assert.ok(!JSON.stringify(report).includes('CANARY'));
  assert.deepEqual(tree(projectRoot), before);
});

test('a ledger in another brain is never read', () => {
  const one = brain();
  const two = brain();
  recordDecisionEvent(one.vault, answered);
  assert.equal(readConnection({ projectRoot: two.projectRoot, brainDir: two.brainDir }).status, 'unknown');
});

test('rows without a valid timestamp are not receipts', () => {
  const { projectRoot, brainDir, vault } = brain();
  recordDecisionEvent(vault, { ...answered, timestamp: 'bad' });
  const event = recordDecisionEvent(vault, answered);
  assert.equal(readConnection({ projectRoot, brainDir }).checkedAt, new Date(event.timestamp).toISOString());
});

test('incomplete, malformed and mixed rows are not receipts', () => {
  const { projectRoot, brainDir, vault } = brain();
  const good = recordDecisionEvent(vault, answered);
  const rows = [
    { ...answered, endpoint_used: undefined }, { ...answered, endpoint_used: 'http://insecure.example/x' }, { ...answered, endpoint_used: 'fallback' },
    { ...answered, endpoint_used: 'not a url' }, { ...answered, model: '' }, { ...answered, model: 7 }, { ...answered, act: 'yes' },
    { ...answered, decision_id: '' }, { ...fallback, fallback: undefined }, { ...fallback, act: true },
    { ...fallback, endpoint_used: 'https://openrouter.ai/api/alpha/decisions' },
  ];
  // Later rows of every incomplete shape must never displace the earlier real receipt.
  for (const row of rows) recordDecisionEvent(vault, { decision_id: 'set', model: 'x', act: true, ...row });
  const report = readConnection({ projectRoot, brainDir });
  assert.equal(report.status, 'connected');
  assert.equal(report.checkedAt, new Date(good.timestamp).toISOString());
});

test('a ledger of only incomplete rows is unknown, never connected', () => {
  const { projectRoot, brainDir, vault } = brain();
  recordDecisionEvent(vault, { ...answered, endpoint_used: '' });
  recordDecisionEvent(vault, { ...answered, act: 'true' });
  assert.deepEqual(readConnection({ projectRoot, brainDir }), { status: 'unknown', method: METHOD });
});

const questions = { go: { type: 'noul', criteria: 'proceed?' } };
const bodies = { openrouter: { model: 'fixture-model', answers: { go: { type: 'noul', noul: 0.9 } }, usage: { prompt_tokens: 3, cost: 0 } },
  openai: { model: 'gpt-fixture', answers: [{ name: 'go', type: 'predicate', probability: 0.9 }], usage: { input_tokens: 3 } } };

test('the rows the CLI producers write from a stubbed provider success are connected receipts', async () => {
  for (const provider of ['openrouter', 'openai']) {
    const { projectRoot, brainDir, vault } = brain();
    const calls = [];
    const fetchFn = async url => { calls.push(String(url)); return { ok: true, status: 200, json: async () => bodies[provider] }; };
    const decision = await requestDecision({ provider, apiKey: 'fixture', model: 'fixture-model', state: {}, questions, fetchFn });
    assert.ok(decision, `${provider} stub must parse`);
    recordDecisionEvent(vault, providerDecisionEvent(null, {}, decision, applyGates(decision, {})));
    const row = providerDecisionEvent(null, {}, decision, applyGates(decision, {}));
    assert.equal(row.endpoint_used, calls.at(-1));
    assert.equal(readConnection({ projectRoot, brainDir }).status, 'connected');
    assert.ok(calls.length >= 1 && calls.every(url => url.startsWith('https://')));
  }
});

test('a provider failure followed by the CLI fallback row is a failed receipt', async () => {
  const { projectRoot, brainDir, vault } = brain();
  const fetchFn = async () => ({ ok: false, status: 500 });
  assert.equal(await requestDecision({ provider: 'openrouter', apiKey: 'fixture', model: 'm', state: {}, questions, fetchFn }), null);
  recordDecisionEvent(vault, fallbackDecisionEvent({ id: 'set', fallback: 'human_review' }, {}, {}));
  const report = readConnection({ projectRoot, brainDir });
  assert.deepEqual([report.status, report.failure], ['failed', 'request-failed']);
});

// The host accepts only a strictly validated owner report. Run the real ledger
// receipts through the host's own validator when a host checkout is present.
const hostRoot = [process.env.TR_PACKAGE_ROOT, path.resolve(process.cwd(), '..', 'total-recall')]
  .find(root => root && fs.existsSync(path.join(root, 'src/core/plugin-connections.mjs')));
test('the host validator accepts every real receipt shape the owner reports', { skip: !hostRoot }, async () => {
  const { readPluginConnection } = await import(path.join(hostRoot, 'src/core/plugin-connections.mjs'));
  const { projectRoot, brainDir, vault } = brain();
  const plugin = { id: 'decision', valid: true, dir: process.cwd(), manifest };
  const load = async () => import('../src/connections.mjs');
  const report = () => readPluginConnection(plugin, { projectRoot, brainDir }, { load });
  assert.deepEqual(await report(), { pluginId: 'decision', reported: true, status: 'unknown', method: 'api-key', checkedAt: null, freshness: 'none' });
  recordDecisionEvent(vault, fallback);
  const failed = await report();
  assert.equal(failed.status, 'failed');
  assert.equal(failed.failure.code, 'request-failed');
  recordDecisionEvent(vault, answered);
  const connected = await report();
  assert.equal(connected.status, 'connected');
  assert.equal(connected.freshness, 'fresh');
  assert.ok(Number.isFinite(Date.parse(connected.checkedAt)));
});
