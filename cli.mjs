#!/usr/bin/env node
/**
 * Decision CLI Handler
 * Executed via: npx total-recall decision <subcommand>
 * Subcommands: status, run, sets (list|show|validate), log, test
 * Exit codes: 0 ok, 1 usage, 2 not configured, 3 API failure, 4 abstained
 */
import { readAuthSecret } from './auth-client.mjs';
import { requestDecision, DEFAULT_ENDPOINT, DEFAULT_MODEL, DEFAULT_TIMEOUT_MS } from './src/client.mjs';
import { applyGates } from './src/gates.mjs';
import { validateQuestionSet, parseQuestionSet, recordDecisionEvent, readDecisionEvents, hashState } from './src/store.mjs';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function resolveConfig(options) {
  // The default MUST be a decision model. This endpoint accepts only models
  // whose output modalities include `decisions`; the previous default was
  // `deepseek/deepseek-v4.1-flash`, a chat model the endpoint rejects, so every
  // decision silently fell back to deterministic. Pinned, never an alias.
  const model = options.model || process.env.DECISION_MODEL || DEFAULT_MODEL;
  const endpoint = options.endpoint || process.env.DECISION_ENDPOINT || DEFAULT_ENDPOINT;
  const timeoutMs = parseInt(options.timeout || process.env.DECISION_TIMEOUT || String(DEFAULT_TIMEOUT_MS), 10);
  return { model, endpoint, timeoutMs };
}

function resolveApiKey() {
  try {
    const direct = readAuthSecret('DECISION_MODEL_API_KEY');
    if (direct) return direct;
  } catch {}
  try {
    const or = readAuthSecret('OPENROUTER_API_KEY');
    if (or) return or;
  } catch {}
  try {
    return readAuthSecret('DEVELOPER_OPENROUTER_API_KEY');
  } catch {
    return '';
  }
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

CMD.status = async (subArgs, opts) => {
  const config = resolveConfig(opts);
  const vaultDir = resolveVaultDir();
  const apiKey = resolveApiKey();
  const sets = listQuestionSets();
  const keySrc = apiKey ? 'auth' : null;
  const out = { plugin: 'decision', version: '0.2.0', configured: !!config.model, model: config.model || null, endpoint: config.endpoint, vault_dir: vaultDir, has_key: !!apiKey, key_source: keySrc, question_sets: sets.length, implemented_commands: Object.keys(CMD) };
  if (opts.json) return console.log(JSON.stringify(out));
  console.log('Decision Plugin Status\n───────────────────────');
  console.log('  Model:       ' + (out.model || '(not configured)'));
  console.log('  Endpoint:    ' + out.endpoint);
  console.log('  API Key:     ' + (out.has_key ? ' (' + keySrc + ')' : ' not found'));
  console.log('  Vault:       ' + vaultDir);
  console.log('  Sets:        ' + out.question_sets);
  console.log('  Commands:    ' + out.implemented_commands.join(', '));
};

CMD.run = async (subArgs, opts) => {
  const config = resolveConfig(opts);
  const apiKey = resolveApiKey();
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
  if (!config.model) return fail('No model configured. Set DECISION_MODEL env or plugin settings.', opts.json, 2);
  if (!apiKey) return fail('No OpenRouter API key found', opts.json, 2);
  if (!questions || !Object.keys(questions).length) return fail('No questions. Use --questions <json> or --set <set-id>', opts.json, 1);
  const decision = await requestDecision({ apiKey, model: config.model, state, questions, endpoint: config.endpoint, timeoutMs: config.timeoutMs });
  if (!decision) {
    if (set && set.fallback) {
      const fallbackAnswers = Object.fromEntries(Object.keys(questions).map(k => [k, {
        choice: questions[k].options ? questions[k].options[0] : set.fallback,
        score: 0,
        noul: false,
        confidence: 1.0,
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
        fallback: set.fallback,
        model: 'deterministic-fallback',
        endpoint: 'fallback',
        latency_ms: 0,
        cost_usd: 0,
        answers: fallbackAnswers,
      };
      if (opts.json) return console.log(JSON.stringify(out));
      console.log('Decision Result: FALLBACK (' + set.fallback + ')');
      console.log('  Model:     deterministic-fallback');
      console.log('  Reason:    Remote provider unavailable; applied question set fallback');
      for (const [k, a] of Object.entries(out.answers)) {
        console.log('    ' + k + ': "' + a.choice + '" (fallback)');
      }
      return;
    }
    return fail('Decision request failed or timed out', opts.json, 3);
  }
  const gates = set ? set.gates : {};
  const gated = applyGates(decision, gates);
  recordDecisionEvent(resolveVaultDir(), { decision_id: set ? set.id : 'inline', model: config.model, act: gated.act, cost_usd: decision.cost, latency_ms: decision.latencyMs, input_tokens: decision.inputTokens, endpoint_used: decision.endpointUsed, state_hash: hashState(state), evaluations: gated.evaluations });
  const answers = {};
  for (const key of Object.keys(questions)) {
    const e = gated.evaluations[key];
    answers[key] = { choice: decision.choice(key), score: decision.score(key), noul: decision.noul(key), confidence: decision.confidence(key), act: e ? e.act : true };
  }
  const out = { ok: true, act: gated.act, answers, model: decision.modelVersion, endpoint: decision.endpointUsed, latency_ms: decision.latencyMs, cost_usd: decision.cost };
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
        const all = listQuestionSets();
        const results = all.map(s => { const full = loadQuestionSet(s.id); const v = validateQuestionSet(full); return { id: s.id, ok: v.ok, error: v.error || null }; });
        if (opts.json) return console.log(JSON.stringify({ ok: true, results, total: results.length, passed: results.filter(r => r.ok).length }));
        const p = results.filter(r => r.ok).length;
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
        if (opts.json) return console.log(JSON.stringify({ ok: v.ok, id: target, error: v.error || null }));
        console.log((v.ok ? 'VALID' : 'INVALID') + ': ' + target + (v.error ? ' - ' + v.error : ''));
      } else {
        const v = validateQuestionSet(content);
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
  const modelIdx = subArgs.indexOf('--model');
  const config = resolveConfig({ model: modelIdx !== -1 ? subArgs[modelIdx + 1] : undefined });
  const apiKey = resolveApiKey();
  if (!apiKey) return fail('No OpenRouter API key found', json, 1);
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
  const out = { ok: true, ready: decision.noul('system_ready'), confidence: decision.confidence('system_ready'), act: gated.act, model: decision.modelVersion, endpoint: decision.endpointUsed, latency_ms: decision.latencyMs, cost_usd: decision.cost };
  if (json) return console.log(JSON.stringify(out));
  console.log('V Decision smoke test passed.\n  Model: ' + out.model + '\n  Ready: ' + out.ready + ' (confidence: ' + out.confidence + ')\n  Endpoint: ' + out.endpoint + ' (' + out.latency_ms + 'ms)');
};

CMD.help = async (subArgs, opts) => {
  console.log(`
Decision Plugin — Total Recall

Usage: total-recall decision <subcommand> [options]

Subcommands:
  status                   Display configuration and health
  run [options]            Run a typed decision (--state <json>, --questions <json>, or --set <id>)
  sets <list|show|validate> Manage decision question sets
  log [options]            Inspect recorded decision events (--set, --since, --limit)
  test [options]           Live smoke test against configured model (--model)
  help                     Show this help reference

Options:
  --json                   Output structured JSON results
  --model <id>             Model override (defaults to DECISION_MODEL or OpenRouter)
  --endpoint <url>         Decision endpoint override
  --timeout <ms>           Decision timeout in milliseconds
`);
};

export async function run(argv) {
  const args = Array.isArray(argv) ? argv.slice(3) : process.argv.slice(3);
  const sub = args[0] || 'status';
  if (sub === '--help' || sub === '-h' || sub === 'help') {
    return await CMD.help();
  }
  const json = args.includes('--json');
  const subArgs = [];
  const opts = { json };
  for (let i = 1; i < args.length; i++) {
    if (args[i] === '--json') continue;
    const m = args[i].match(/^--([^=]+)=(.+)/);
    if (m) { opts[m[1]] = m[2]; continue; }
    subArgs.push(args[i]);
  }
  if (CMD[sub]) { await CMD[sub](subArgs, opts); } else { console.error('Decision: "' + sub + '" is not implemented. Use total-recall decision help.'); process.exitCode = 2; }
}

export default run;
