import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from '@gregiteen/ssss-cli/frontmatter';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'plugin.json'), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const chunkDir = path.join(root, 'ui', 'chunks');
const operations = manifest.cli.subcommands.map(s => s.name);

// JSON paths each operation emits with --json (cli.mjs CMD.status, CMD.sets, CMD.log, CMD.run, CMD.test, CMD.compose, fail()).
const VERIFIED = {
  status: ['/plugin', '/version', '/configured', '/model', '/endpoint', '/vault_dir', '/has_key', '/key_source', '/question_sets', '/implemented_commands', '/ok', '/error'],
  sets: ['/ok', '/sets', '/data', '/results', '/total', '/passed', '/id', '/error'],
  log: ['/ok', '/count', '/events', '/error'],
  run: ['/ok', '/act', '/outcome', '/answers', '/model', '/endpoint', '/latency_ms', '/cost_usd', '/fallback', '/error'],
  test: ['/ok', '/ready', '/confidence', '/act', '/model', '/endpoint', '/latency_ms', '/cost_usd', '/error'],
  compose: ['/ok', '/path', '/error'],
};

function readChunk(file) {
  const raw = fs.readFileSync(path.join(chunkDir, file), 'utf8');
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  assert.ok(m, `${file}: YAML frontmatter delimited by --- lines`);
  return { data: parseFrontmatter(m[1], { strict: true }), body: m[2] };
}

test('manifest declares the native Home and design tokens without a legacy card', () => {
  assert.equal(typeof manifest.ui.home, 'string');
  const home = manifest.ui.elements.find(e => e.id === manifest.ui.home);
  assert.ok(home, 'ui.home names a declared element');
  assert.equal(home.kind, 'panel');
  assert.equal(home.tag, 'tr-decision-home');
  assert.equal(home.module, 'ui/home.js');
  assert.ok(manifest.ui.elements.every(e => e.kind !== 'card' && e.id !== 'card'));
  assert.ok(!Object.hasOwn(manifest, 'card_face'));
  assert.ok(!fs.existsSync(path.join(root, 'ui', 'card.js')));
  assert.equal(manifest.ui.design_tokens, 'DESIGN.md');
  assert.deepEqual(operations, ['status', 'run', 'sets', 'compose', 'log', 'test']);
  assert.ok(manifest.configuration.fields.some(f => f.name === 'credentialSource'), 'credential source setting kept');
  assert.deepEqual(manifest.auth, { plugin: 'auth', methods: ['passkey', 'google-oauth2'], session_verification: true });
  assert.ok(pkg.files.includes('DESIGN.md') && pkg.files.includes('ui/'), 'package ships DESIGN.md and ui/');
});

test('DESIGN.md carries its tokens and the named recipes in YAML frontmatter', () => {
  const raw = fs.readFileSync(path.join(root, 'DESIGN.md'), 'utf8');
  const m = /^---\n([\s\S]*?)\n---\n/.exec(raw);
  assert.ok(m, 'frontmatter present');
  const tokens = parseFrontmatter(m[1], { strict: true });
  for (const group of ['colors', 'typography', 'rounded', 'spacing', 'components']) assert.ok(tokens[group], `declares ${group}`);
  const recipes = new Set(Object.keys(tokens.components));
  const used = new Set();
  for (const file of [path.join(root, 'ui', 'home.js'), ...fs.readdirSync(chunkDir).map(f => path.join(chunkDir, f))]) {
    for (const [, name] of fs.readFileSync(file, 'utf8').matchAll(/data-design-component="([a-z-]+)"/g)) used.add(name);
  }
  for (const name of used) assert.ok(recipes.has(name), `recipe ${name} is declared in DESIGN.md`);
});

test('every declared operation has exactly one well-formed chunk', () => {
  const files = fs.readdirSync(chunkDir).filter(f => f.endsWith('.md')).sort();
  assert.deepEqual(files.map(f => f.replace(/\.md$/, '')), [...operations].sort());
  for (const file of files) {
    const { data, body } = readChunk(file);
    const stem = file.replace(/\.md$/, '');
    assert.equal(data.type, 'ui-chunk:chunk', `${file}: type`);
    assert.equal(data.plugin, manifest.id, `${file}: plugin`);
    assert.equal(data.id, stem, `${file}: id is the filename stem`);
    assert.ok(typeof data.title === 'string' && data.title.length > 0 && data.title.length <= 60, `${file}: short title`);
    assert.ok(typeof data.description === 'string' && data.description.length > 0, `${file}: description`);
    assert.equal(data.timestamp, '2026-11-08T08:12:00Z', `${file}: timestamp`);
    assert.ok(Array.isArray(data.intents) && data.intents.length > 0 && data.intents.every(i => typeof i === 'string' && i), `${file}: intents`);
    assert.deepEqual(data.surfaces, ['page'], `${file}: surfaces`);
    assert.ok(Array.isArray(data.operations) && data.operations.length > 0, `${file}: operations`);
    for (const op of data.operations) assert.ok(operations.includes(op), `${file}: ${op} is a manifest command`);
    for (const key of ['schema_version', 'created', 'updated']) assert.ok(!(key in data), `${file}: no ${key}`);
    if (data.panel !== undefined) {
      const el = manifest.ui.elements.find(e => e.id === data.panel);
      assert.ok(el && el.kind !== 'card', `${file}: panel is a native non-card element`);
    }
    if (data.data !== undefined) {
      assert.ok(Array.isArray(data.data) && data.data.length <= 24, `${file}: at most 24 data paths`);
      for (const entry of data.data) {
        const [op, ...rest] = String(entry).split(':');
        assert.ok(data.operations.includes(op), `${file}: ${entry} names a chunk operation`);
        assert.ok(VERIFIED[op]?.includes(rest.join(':')), `${file}: ${entry} is a verified output path`);
      }
    }
    assert.ok(body.startsWith('<'), `${file}: body is raw HTML`);
    assert.ok(!body.includes('```'), `${file}: no fenced code`);
    assert.ok(!/<script|<form|<input|<button|<select|<textarea|\son[a-z]+=/i.test(body), `${file}: scriptless, no inert controls`);
    assert.ok(!/data-(bind|field|model|source|value)\b/i.test(body), `${file}: no fake data bindings`);
    assert.ok(body.includes('data-design-component='), `${file}: names a design recipe`);
  }
});

test('Home reads status, sets and log on open and calls the provider only on a click', () => {
  const source = fs.readFileSync(path.join(root, 'ui', 'home.js'), 'utf8');
  assert.ok(source.includes("customElements.define('tr-decision-home'"));
  assert.ok(source.includes("this.read('status', ['--json'])"));
  assert.ok(source.includes("this.read('sets', ['list', '--json'])"));
  assert.ok(source.includes("this.read('log', ['--json'])"));
  const load = source.slice(source.indexOf('  async load()'), source.indexOf('  async guarded('));
  assert.ok(!/'run'|'test'|'compose'|'validate'/.test(load), 'load runs no provider, compose or validate operation');
  assert.ok(/addEventListener\('click', \(\) => this\.runSmoke\(\)\)/.test(source), 'smoke test is bound to a click');
  assert.ok(/addEventListener\('click', \(\) => this\.runCompose\(\)\)/.test(source), 'compose is bound to a click');
  assert.ok(/addEventListener\('click', \(\) => this\.runSet\(/.test(source), 'run is bound to a click');
  assert.ok(source.includes('No Total Recall host is connected'), 'explicit unavailable state');
  assert.ok(source.includes("setAttribute('data-loaded'"), 'guards against the frame calling load() a second time');
  for (const leak of ['.model}', 'd.model', 'd.endpoint', 'ev.model', 'ev.endpoint_used}']) assert.ok(!source.includes(leak), `Home does not render ${leak}`);
});

test('Home classifies outcomes and reads JSON from a non-zero exit', async () => {
  globalThis.HTMLElement ??= class {};
  globalThis.customElements ??= { get: () => undefined, define: () => {} };
  const { outcomeOf, rejectionBody, parseResult } = await import('../ui/home.js');
  assert.equal(outcomeOf({ ok: true, act: true, outcome: 'decision' }), 'decision');
  assert.equal(outcomeOf({ ok: true, act: false, outcome: 'abstained' }), 'abstained');
  assert.equal(outcomeOf({ ok: true, act: false, outcome: 'fallback', fallback: 'manual_review' }), 'fallback');
  assert.equal(outcomeOf({ ok: false, error: 'No model configured' }), 'failed');
  assert.equal(outcomeOf({ decision_id: 's', act: false, endpoint_used: 'fallback', fallback: 'x' }), 'fallback');
  assert.equal(outcomeOf({ decision_id: 's', act: true, endpoint_used: 'https://example.test/route' }), 'decision');
  assert.deepEqual(rejectionBody(new Error('{"ok":true,"act":false,"outcome":"abstained"}')), { ok: true, act: false, outcome: 'abstained' });
  assert.equal(rejectionBody(new Error('Operation failed')), null);
  assert.deepEqual(parseResult({ stdout: '{"ok":true}' }), { ok: true });
  assert.throws(() => parseResult('not json'));
});
