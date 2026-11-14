#!/usr/bin/env node
/**
 * Decision CLI Handler
 * Executed via: npx total-recall decision <subcommand>
 * Subcommands: status, run, compose, sets (list|show|validate), log, test
 * Exit codes: 0 ok, 1 usage, 2 not configured, 3 API failure, 4 abstained
 */
import { hasAuthSecret, readAuthSecret } from './auth-client.mjs';
import { requestDecision, decisionEndpoint, DEFAULT_ENDPOINT, FALLBACK_ENDPOINT, DEFAULT_TIMEOUT_MS, DECISION_PROVIDERS, OPENAI_DECISIONS_ENDPOINT } from './src/client.mjs';
import { applyGates } from './src/gates.mjs';
import { validateQuestionSet, parseQuestionSet, recordDecisionEvent, readDecisionEvents, hashState } from './src/store.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const CREDENTIAL = 'DECISION_MODEL_API_KEY';
const OPENROUTER_CREDENTIAL = 'OPENROUTER_API_KEY';
const OPENAI_CREDENTIAL = 'OPENAI_API_KEY';
const VERSION = JSON.parse(fs.readFileSync(new URL('./plugin.json', import.meta.url), 'utf8')).version;

function resolveConfig(options) {
  const saved = JSON.parse(process.env.TR_PLUGIN_CONFIG || '{}');
  const model = (options.model || saved.model || process.env.DECISION_MODEL || '').trim();
  const provider = (options.provider || saved.provider || process.env.DECISION_PROVIDER || 'openrouter').trim();
  if (!DECISION_PROVIDERS.includes(provider)) throw new Error(`Decision provider must be ${DECISION_PROVIDERS.join(' or ')}`);
  const timeoutMs = Number(options.timeout || process.env.DECISION_TIMEOUT || DEFAULT_TIMEOUT_MS);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 300_000) throw new Error('Invalid decision timeout');
  if (provider === 'openai') {
    if (options.endpoint) throw new Error('The OpenAI provider uses its documented endpoint only');
    // The caller names its own app credential (e.g. PORTFOLIO_OPENAI_API_KEY); never a value.
    const credential = (options.credential || saved.credential || OPENAI_CREDENTIAL).trim();
    if (!/^[A-Z][A-Z0-9_]*$/.test(credential)) throw new Error('Invalid credential name');
    return { provider, model, endpoint: OPENAI_DECISIONS_ENDPOINT, timeoutMs, credential };
  }
  const approved = decisionEndpoint(process.env.DECISION_ENDPOINT || DEFAULT_ENDPOINT).href;
  const endpoint = decisionEndpoint(options.endpoint || approved).href;
  if (endpoint !== approved && !(approved === DEFAULT_ENDPOINT && endpoint === FALLBACK_ENDPOINT)) {
    throw new Error('Decision endpoint override is outside the configured provider');
  }
  const credential = saved.credentialSource === 'openrouter' ? OPENROUTER_CREDENTIAL : CREDENTIAL;
  if (credential === OPENROUTER_CREDENTIAL && endpoint !== DEFAULT_ENDPOINT && endpoint !== FALLBACK_ENDPOINT) {
    throw new Error('The OpenRouter credential is only available to the official Decisions endpoint');
  }
  return { provider, model, endpoint, timeoutMs, credential };
}

async function authCredential(key, presenceOnly = false) {
  if (!process.env.TR_PACKAGE_ROOT) return presenceOnly ? hasAuthSecret(key) : readAuthSecret(key);
  const { loadPluginModule } = await import(pathToFileURL(path.join(process.env.TR_PACKAGE_ROOT, 'src/core/plugin-runtime.mjs')).href);
  const { hostSecretsBrainDir } = await loadPluginModule('auth', 'host-secrets-store', { activeRequired: true });
  const { listSecretsMeta, getSecret } = await loadPluginModule('auth', 'secrets-store', { activeRequired: true });
  const brain = hostSecretsBrainDir();
  if (presenceOnly) return (await listSecretsMeta(brain)).some(row => row.key === key && row.set === true);
  const result = await getSecret(brain, key, { actor: 'decision', action: 'use' });
  return result.found ? result.value : '';
}

function resolveVaultDir() {
  if (process.env.DECISION_VAULT) return process.env.DECISION_VAULT;
  const cwdVault = path.join(process.cwd(), 'vault');
  if (fs.existsSync(cwdVault)) return cwdVault;
  const agentVault = path.join(process.cwd(), '.agent', 'skills', 'total-recall', 'memory-vault');
  if (fs.existsSync(agentVault)) return agentVault;
  return cwdVault;
}

function loadQuestionSet(setId) {
  if (typeof setId !== 'string' || !/^[a-z0-9_-]+$/.test(setId)) return null;
  const vaultDir = resolveVaultDir();
  const candidates = [
    path.join(vaultDir, 'decisions', setId + '.md'),
    path.join(process.cwd(), setId + '.md'),
    path.join(process.cwd(), 'vault', 'decisions', setId + '.md'),
  ];
  for (const fp of candidates) {
    if (fs.existsSync(fp)) {
      const parsed = parseQuestionSet(fs.readFileSync(fp, 'utf8'));
      if (parsed.ok) return parsed.data;
    }
  }
  return null;
}

function listQuestionSets() {
  const dir = path.join(resolveVaultDir(), 'decisions');
  if (!fs.existsSync(dir)) return [];
  const sets = [];
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.md')) continue;
    try {
      const parsed = parseQuestionSet(fs.readFileSync(path.join(dir, file), 'utf8'));
      if (parsed.ok) {
        sets.push({ id: parsed.data.id, file, questions: Object.keys(parsed.data.questions), gates: parsed.data.gates, fallback: parsed.data.fallback, owner: parsed.data.owner });
      }
    } catch { /* skip */ }
  }
  return sets;
}

function parseJsonArg(raw) {
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { /* not inline */ }
  const fp = path.resolve(raw);
  if (fs.existsSync(fp)) try { return JSON.parse(fs.readFileSync(fp, 'utf8')); } catch { /* not json */ }
  return null;
}

function fail(msg, json, code) {
  if (json) console.log(JSON.stringify({ ok: false, error: msg }));
  else console.error('Error: ' + msg);
  process.exitCode = code || 1;
}

const CMD = {};

CMD.compose = async (subArgs, opts) => {
  const { values: { plugin, intent, brain, page, title } } = parseArgs({
    args: subArgs,
    options: {
      plugin: { type: 'string' },
      intent: { type: 'string' },
      brain: { type: 'string' },
      page: { type: 'string' },
      title: { type: 'string' },
    },
  });
  const namedPage = page !== undefined || title !== undefined;
  if (namedPage && (!page?.trim() || !title?.trim() || !brain?.trim())) {
    return fail('A saved page requires --page <id>, --title <title>, and --brain <id>.', opts.json, 1);
  }
  if (!plugin || !intent?.trim() || (brain !== undefined && !brain.trim())) {
    return fail('Use decision compose --plugin <id> --intent <request> [--brain <id>].', opts.json, 1);
  }
  if (!process.env.TR_PACKAGE_ROOT) return fail('Run this command through Total Recall with a configured dashboard connection.', opts.json, 2);
  const { callApi } = await import(pathToFileURL(path.join(process.env.TR_PACKAGE_ROOT, 'src/cli/api.mjs')).href);
  const { ok, body } = await callApi('POST', '/api/ui-chunks/compose', {
    data: JSON.stringify({ plugin, query: intent, brainId: brain, pageId: page, pageTitle: title }),
  });
  if (!ok) process.exitCode = 3;
  if (opts.json) return console.log(JSON.stringify({ ...body, ok }));
  if (!ok) return console.error(body?.error || 'The dashboard could not publish the view.');
  console.log('Published ' + body.path);
};

CMD.status = async (subArgs, opts) => {
  const config = resolveConfig(opts);
  const vaultDir = resolveVaultDir();
  const sets = listQuestionSets();
  let hasKey = null;
  try { hasKey = await authCredential(config.credential, true); } catch { /* unavailable metadata is distinct from a missing key */ }
  const keySrc = hasKey ? 'auth' : null;
  const out = { plugin: 'decision', version: VERSION, configured: !!config.model, model: config.model || null, endpoint: config.endpoint, vault_dir: vaultDir, has_key: hasKey, key_source: keySrc, question_sets: sets.length, implemented_commands: Object.keys(CMD) };
  if (opts.json) return console.log(JSON.stringify(out));
  console.log('Decision Plugin Status\n───────────────────────');
  console.log('  Model:       ' + (out.model || '(not configured)'));
  console.log('  Endpoint:    ' + out.endpoint);
  console.log('  API Key:     ' + (hasKey ? 'listed in auth' : hasKey === false ? 'not found' : 'metadata unavailable'));
  console.log('  Vault:       ' + vaultDir);
  console.log('  Sets:        ' + out.question_sets);
  console.log('  Commands:    ' + out.implemented_commands.join(', '));
};

CMD.run = async (subArgs, opts) => {
  const config = resolveConfig(opts);
  const sidx = subArgs.indexOf('--state');
  const qidx = subArgs.indexOf('--questions');
  const setIdx = subArgs.indexOf('--set');
  let state = {};
  let questions = {};
  let set = null;
  if (setIdx !== -1 && subArgs[setIdx + 1]) {
    set = loadQuestionSet(subArgs[setIdx + 1]);
    if (!set) return fail('Question set "' + subArgs[setIdx + 1] + '" not found', opts.json, 1);
    questions = set.questions;
  } else if (qidx !== -1 && subArgs[qidx + 1]) {
    const parsed = parseJsonArg(subArgs[qidx + 1]);
    if (!parsed) return fail('Invalid --questions (must be JSON or file path)', opts.json, 1);
    questions = parsed;
  }
  if (sidx !== -1 && subArgs[sidx + 1]) {
    const parsed = parseJsonArg(subArgs[sidx + 1]);
    if (!parsed) return fail('Invalid --state (must be JSON or file path)', opts.json, 1);
    state = parsed;
  }
  if (!questions || typeof questions !== 'object' || Array.isArray(questions) || !Object.keys(questions).length || Object.values(questions).some(question => !question || !['choice', 'noul', 'score'].includes(question.type))) return fail('Supply a non-empty map of typed questions with --questions or --set', opts.json, 1);
  if (typeof state !== 'object' || Array.isArray(state)) return fail('State must be a JSON object', opts.json, 1);
  if (!config.model) return fail('No model configured. Set DECISION_MODEL or pass --model.', opts.json, 2);
  const apiKey = await authCredential(config.credential);
  if (!apiKey) return fail(`No ${config.credential} found in Auth`, opts.json, 2);
  const decision = await requestDecision({ provider: config.provider, apiKey, model: config.model, state, questions, endpoint: config.endpoint, timeoutMs: config.timeoutMs });
  if (!decision) {
    if (set && set.fallback) {
      const fallbackAnswers = Object.fromEntries(Object.keys(questions).map(k => [k, {
        choice: null,
        score: 0,
        noul: false,
        confidence: null,
        act: false,
      }]));
      const fallbackEvent = {
        decision_id: set.id,
        model: 'deterministic-fallback',
        act: false,
        fallback: set.fallback,
        cost_usd: 0,
        latency_ms: 0,
        input_tokens: 0,
        endpoint_used: 'fallback',
        state_hash: hashState(state),
        evaluations: fallbackAnswers,
      };
      recordDecisionEvent(resolveVaultDir(), fallbackEvent);
      const out = {
        ok: true,
        act: false,
        outcome: 'fallback',
        fallback: set.fallback,
        model: 'deterministic-fallback',
        endpoint: 'fallback',
        latency_ms: 0,
        cost_usd: 0,
        answers: fallbackAnswers,
      };
      process.exitCode = 4;
      if (opts.json) return console.log(JSON.stringify(out));
      console.log('Decision Result: FALLBACK (' + set.fallback + ')');
      console.log('  Model:     deterministic-fallback');
      console.log('  Reason:    Remote provider unavailable; applied question set fallback');
      for (const [k, a] of Object.entries(out.answers)) {
        console.log('    ' + k + ': no provider answer (fallback)');
      }
      return;
    }
    return fail('Decision request failed or timed out', opts.json, 3);
  }
  const gates = set ? set.gates : {};
  const gated = applyGates(decision, gates);
  recordDecisionEvent(resolveVaultDir(), { decision_id: set ? set.id : 'inline', model: decision.modelVersion, act: gated.act, cost_usd: decision.cost, latency_ms: decision.latencyMs, input_tokens: decision.inputTokens, endpoint_used: decision.endpointUsed, state_hash: hashState(state), evaluations: gated.evaluations });
  const answers = {};
  for (const key of Object.keys(questions)) {
    const e = gated.evaluations[key];
    answers[key] = { choice: decision.choice(key), score: decision.score(key), noul: decision.noul(key), probability: decision.probability(key), confidence: decision.confidence(key), answered: key in decision.answers, act: e ? e.act : true };
  }
  const out = { ok: true, act: gated.act, outcome: gated.act ? 'decision' : 'abstained', answers, model: decision.modelVersion, endpoint: decision.endpointUsed, latency_ms: decision.latencyMs, cost_usd: decision.cost };
  if (!gated.act) process.exitCode = 4;
  if (opts.json) return console.log(JSON.stringify(out));
  console.log('Decision Result: ' + (out.act ? 'PASS' : 'ABSTAIN'));
  console.log('  Model:     ' + out.model);
  console.log('  Endpoint:  ' + out.endpoint + ' (' + out.latency_ms + 'ms)');
  console.log('  Cost:      $' + out.cost_usd.toFixed(6));
  for (const [k, a] of Object.entries(out.answers)) { console.log('    ' + k + ': "' + a.choice + '" score=' + a.score + ' noul=' + a.noul + ' conf=' + a.confidence.toFixed(3)); }
};

CMD.sets = async (subArgs, opts) => {
  const sub = subArgs[0] || 'list';
  const rest = subArgs.slice(1);
  switch (sub) {
    case 'list': {
      const sets = listQuestionSets();
      if (opts.json) return console.log(JSON.stringify({ ok: true, sets }));
      if (!sets.length) { console.log('No decision question sets found in vault.'); return; }
      for (const s of sets) { console.log('  ' + s.id + '\n    File: ' + s.file + '\n    Owner: ' + s.owner + '\n    Fallback: ' + s.fallback + '\n    Q: ' + s.questions.join(', ')); }
      break;
    }
    case 'show': {
      const setId = rest[0];
      if (!setId) return fail('Usage: decision sets show <set-id>', opts.json, 1);
      const set = loadQuestionSet(setId);
      if (!set) return fail('Question set "' + setId + '" not found', opts.json, 1);
      if (opts.json) return console.log(JSON.stringify({ ok: true, data: set }));
      console.log('Question Set: ' + set.id + '\n  Owner: ' + set.owner + '\n  Fallback: ' + set.fallback + '\n  Record state: ' + (set.record_state || false));
      for (const [k, t] of Object.entries(set.gates || {})) console.log('  Gate ' + k + ': >= ' + t);
      for (const [k, q] of Object.entries(set.questions || {})) console.log('  ' + k + ': ' + q.type + ' - ' + q.criteria + (q.options ? ' [' + q.options.join(',') + ']' : ''));
      break;
    }
    case 'validate': {
      const target = rest[0];
      if (!target) {
        const dir = path.join(resolveVaultDir(), 'decisions');
        const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(file => file.endsWith('.md')).sort() : [];
        const results = files.map(file => {
          const result = parseQuestionSet(fs.readFileSync(path.join(dir, file), 'utf8'));
          return { id: result.data?.id ?? path.basename(file, '.md'), ok: result.ok, error: result.error ?? null };
        });
        const p = results.filter(r => r.ok).length;
        if (p !== results.length) process.exitCode = 1;
        if (opts.json) return console.log(JSON.stringify({ ok: p === results.length, results, total: results.length, passed: p }));
        console.log('Validation: ' + p + '/' + results.length + ' passed');
        for (const r of results) console.log('  ' + (r.ok ? 'V' : 'X') + ' ' + r.id + (r.error ? ': ' + r.error : ''));
        return;
      }
      const fp = path.resolve(target);
      let content;
      if (fs.existsSync(fp)) content = fs.readFileSync(fp, 'utf8');
      else { const s = loadQuestionSet(target); content = s || null; if (!content) return fail('Not found: ' + target, opts.json, 1); }
      if (typeof content === 'string') {
        const parsed = parseQuestionSet(content);
        const v = parsed.ok ? validateQuestionSet(parsed.data) : parsed;
        if (!v.ok) process.exitCode = 1;
        if (opts.json) return console.log(JSON.stringify({ ok: v.ok, id: target, error: v.error || null }));
        console.log((v.ok ? 'VALID' : 'INVALID') + ': ' + target + (v.error ? ' - ' + v.error : ''));
      } else {
        const v = validateQuestionSet(content);
        if (!v.ok) process.exitCode = 1;
        if (opts.json) return console.log(JSON.stringify({ ok: v.ok, id: content.id || target, error: v.error || null }));
        console.log((v.ok ? 'VALID' : 'INVALID') + ': ' + (content.id || target) + (v.error ? ' - ' + v.error : ''));
      }
      break;
    }
    default:
      console.error('Unknown sets subcommand: "' + sub + '". Use: list, show, validate');
      process.exitCode = 1;
  }
};

CMD.log = async (subArgs, opts) => {
  const vaultDir = resolveVaultDir();
  const options = {};
  const setIdx = subArgs.indexOf('--set');
  const sinceIdx = subArgs.indexOf('--since');
  const limitIdx = subArgs.indexOf('--limit');
  if (setIdx !== -1 && subArgs[setIdx + 1]) options.set = subArgs[setIdx + 1];
  if (sinceIdx !== -1 && subArgs[sinceIdx + 1]) options.since = subArgs[sinceIdx + 1];
  if (limitIdx !== -1 && subArgs[limitIdx + 1]) options.limit = parseInt(subArgs[limitIdx + 1], 10) || 100;
  const events = readDecisionEvents(vaultDir, options);
  if (opts.json) return console.log(JSON.stringify({ ok: true, count: events.length, events }));
  if (!events.length) { console.log('No decision events found' + (options.set ? ' for set "' + options.set + '"' : '') + '.'); return; }
  console.log('Decision Events: ' + events.length);
  for (const ev of events) {
    const ts = (ev.timestamp || '').replace('T', ' ').slice(0, 19);
    console.log('  ' + ts + '  ' + ev.decision_id + '  act=' + ev.act + '  $' + (ev.cost_usd || 0).toFixed(6) + '  ' + ev.model);
  }
};

CMD.test = async (subArgs, opts) => {
  const json = opts.json;
  const config = resolveConfig(opts);
  if (!config.model) return fail('No model configured. Set DECISION_MODEL or pass --model.', json, 2);
  const apiKey = await authCredential(config.credential);
  if (!apiKey) return fail(`No ${config.credential} found in Auth`, json, 2);
  const decision = await requestDecision({
    apiKey,
    model: config.model,
    endpoint: config.endpoint,
    timeoutMs: config.timeoutMs,
    state: { purpose: 'Smoke test decision probe' },
    questions: { system_ready: { type: 'noul', instructions: 'Is this system operational and ready to process requests?' } },
  });
  if (!decision) return fail('Decision request failed or timed out', json, 3);
  const gated = applyGates(decision, { system_ready: 0.70 });
  const ready = gated.act && decision.noul('system_ready');
  const out = { ok: ready, ready, confidence: decision.confidence('system_ready'), act: gated.act, model: decision.modelVersion, endpoint: decision.endpointUsed, latency_ms: decision.latencyMs, cost_usd: decision.cost };
  if (!ready) process.exitCode = 4;
  if (json) return console.log(JSON.stringify(out));
  console.log('Decision smoke test ' + (ready ? 'passed' : 'did not establish readiness') + '.\n  Model: ' + out.model + '\n  Ready: ' + out.ready + ' (confidence: ' + out.confidence + ')\n  Endpoint: ' + out.endpoint + ' (' + out.latency_ms + 'ms)');
};

CMD.help = async (subArgs, opts) => {
  console.log(`
Decision Plugin — Total Recall

Usage: total-recall decision <subcommand> [options]

Subcommands:
  status                   Display configuration and health
  run [options]            Run a typed decision (--state <json>, --questions <json>, or --set <id>)
  compose --plugin <id> --intent <request> [--brain <id>]  Publish a plugin Home view
    Add --page <id> and --title <title> with --brain <id> to publish a saved page.
  sets <list|show|validate> Manage decision question sets
  log [options]            Inspect recorded decision events (--set, --since, --limit)
  test [options]           Live smoke test against configured model (--model)
  help                     Show this help reference

Options:
  --json                   Output structured JSON results
  --model <id>             Model identifier (defaults to DECISION_MODEL)
  --endpoint <url>         Decision endpoint override
  --timeout <ms>           Decision timeout in milliseconds
  --provider <id>          openai (OpenAI Decisions API) or openrouter (default); never Anthropic or Google
  --credential <NAME>      Auth key name for the openai provider (default OPENAI_API_KEY)
`);
};

export async function run(argv) {
  const args = Array.isArray(argv) ? argv.slice(3) : process.argv.slice(3);
  const sub = args[0] || 'status';
  if (args.includes('--help') || args.includes('-h') || sub === 'help') {
    return await CMD.help();
  }
  const json = args.includes('--json');
  const subArgs = [];
  const opts = { json };
  for (let i = 1; i < args.length; i++) {
    if (args[i] === '--json') continue;
    const m = args[i].match(/^--(model|endpoint|timeout|provider|credential)(?:=(.*))?$/);
    if (m) {
      const value = m[2] ?? args[++i];
      if (!value || value.startsWith('--')) return fail(`--${m[1]} requires a value`, json, 1);
      opts[m[1]] = value;
      continue;
    }
    subArgs.push(args[i]);
  }
  if (!Object.hasOwn(CMD, sub)) return fail(`Unknown decision operation: ${sub}`, json, 2);
  try { await CMD[sub](subArgs, opts); }
  catch (error) { return fail(error.message, json, 2); }
}

export default run;
