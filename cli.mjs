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
import { validateQuestionSet, parseQuestionSet, recordDecisionEvent, readDecisionEvents, hashState, providerDecisionEvent, fallbackDecisionEvent } from './src/store.mjs';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const CREDENTIAL = 'DECISION_MODEL_API_KEY';
const OPENROUTER_CREDENTIAL = 'OPENROUTER_API_KEY';
const OPENAI_CREDENTIAL = 'OPENAI_API_KEY';
const DEFAULT_PROFILE = 'decision/default';
const PROFILE_SETUP = 'total-recall ai-models profile set --app decision --use default --provider openrouter --model <model-id>';
const VERSION = JSON.parse(fs.readFileSync(new URL('./plugin.json', import.meta.url), 'utf8')).version;

class ConfigurationError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function defaultTarget() {
  const binary = process.env.TOTAL_RECALL_BIN || 'total-recall';
  const command = ['ai-models', 'profile', 'get', '--app', 'decision', '--use', 'default', '--json'];
  const script = binary.endsWith('.mjs');
  const result = spawnSync(script ? process.execPath : binary, script ? [binary, ...command] : command, {
    encoding: 'utf8', timeout: 10000, maxBuffer: 1024 * 1024,
  });
  let body;
  try { body = JSON.parse(result.stdout); } catch { /* Diagnose from the safe contract below. */ }
  const target = body?.profile?.primary;
  if (!result.error && result.status === 0 && body?.ok === true && typeof target?.model === 'string'
      && target.model.trim() && DECISION_PROVIDERS.includes(target.provider)) return target;
  if (!result.error && body?.ok === false && body.error?.code === 'not_found') {
    throw new ConfigurationError('profile_missing', `No model configured. Create the ${DEFAULT_PROFILE} profile with: ${PROFILE_SETUP}`);
  }
  if (body?.ok === true) {
    throw new ConfigurationError('profile_invalid', `The ${DEFAULT_PROFILE} profile must have an OpenAI or OpenRouter primary model. Update it with: ${PROFILE_SETUP}`);
  }
  throw new ConfigurationError('profile_unavailable', `Could not read the ${DEFAULT_PROFILE} profile. Check: total-recall ai-models profile get --app decision --use default`);
}

function credentialName(name) {
  const credential = name.trim();
  if (!/^[A-Z][A-Z0-9_]*$/.test(credential)) throw new ConfigurationError('credential_invalid', 'Invalid credential name');
  return credential;
}

function resolveConfig(options) {
  const saved = JSON.parse(process.env.TR_PLUGIN_CONFIG || '{}');
  const explicitModel = (options.model || saved.model || process.env.DECISION_MODEL || '').trim();
  const target = explicitModel ? null : defaultTarget();
  const model = explicitModel || target.model;
  const provider = target?.provider || (options.provider || saved.provider || process.env.DECISION_PROVIDER || 'openrouter').trim();
  if (!DECISION_PROVIDERS.includes(provider)) throw new ConfigurationError('provider_invalid', 'Decision provider must be openai or openrouter');
  const timeoutMs = Number(options.timeout || process.env.DECISION_TIMEOUT || DEFAULT_TIMEOUT_MS);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 300_000) throw new Error('Invalid decision timeout');
  const explicitCredential = options.credential || saved.credential || target?.credential;
  const config = { provider, model, timeoutMs, profile: target ? DEFAULT_PROFILE : null };
  if (provider === 'openai') {
    if (options.endpoint) throw new Error('The OpenAI provider uses its documented endpoint only');
    return { ...config, endpoint: OPENAI_DECISIONS_ENDPOINT, credentials: [credentialName(explicitCredential || OPENAI_CREDENTIAL)] };
  }
  const approved = decisionEndpoint(process.env.DECISION_ENDPOINT || DEFAULT_ENDPOINT).href;
  const endpoint = decisionEndpoint(options.endpoint || approved).href;
  if (endpoint !== approved && !(approved === DEFAULT_ENDPOINT && endpoint === FALLBACK_ENDPOINT)) {
    throw new Error('Decision endpoint override is outside the configured provider');
  }
  const official = endpoint === DEFAULT_ENDPOINT || endpoint === FALLBACK_ENDPOINT;
  const credentials = explicitCredential ? [credentialName(explicitCredential)]
    : saved.credentialSource === 'openrouter' ? [OPENROUTER_CREDENTIAL]
      : saved.credentialSource === 'dedicated' || !official ? [CREDENTIAL] : [CREDENTIAL, OPENROUTER_CREDENTIAL];
  if (!official && credentials.includes(OPENROUTER_CREDENTIAL)) {
    throw new ConfigurationError('credential_endpoint', 'The OpenRouter credential is only available to the official Decisions endpoint');
  }
  return { ...config, endpoint, credentials };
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

async function configuredCredential(config, presenceOnly = false) {
  try {
    for (const name of config.credentials) {
      const value = await authCredential(name, presenceOnly);
      if (value) return value;
    }
  } catch {
    throw new ConfigurationError('auth_unavailable', 'Could not read the configured Decision credential from Auth');
  }
  return presenceOnly ? false : '';
}

async function requireCredential(config) {
  const value = await configuredCredential(config);
  if (!value) throw new ConfigurationError('credential_missing', `No ${config.credentials.join(' or ')} found in Auth`);
  return value;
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

function fail(msg, json, code, errorCode) {
  if (json) console.log(JSON.stringify({ ok: false, error: msg, ...(errorCode ? { error_code: errorCode } : {}) }));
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
  try { hasKey = await configuredCredential(config, true); } catch { /* unavailable metadata is distinct from a missing key */ }
  const keySrc = hasKey ? 'auth' : null;
  const out = { plugin: 'decision', version: VERSION, configured: true, model: config.model, provider: config.provider, profile: config.profile, endpoint: config.endpoint, vault_dir: vaultDir, has_key: hasKey, key_source: keySrc, question_sets: sets.length, implemented_commands: Object.keys(CMD) };
  if (opts.json) return console.log(JSON.stringify(out));
  console.log('Decision Plugin Status\n───────────────────────');
  console.log('  Model:       ' + out.model);
  if (out.profile) console.log('  Profile:     ' + out.profile);
  console.log('  Endpoint:    ' + out.endpoint);
  console.log('  API Key:     ' + (hasKey ? 'listed in auth' : hasKey === false ? 'not found' : 'metadata unavailable'));
  console.log('  Vault:       ' + vaultDir);
  console.log('  Sets:        ' + out.question_sets);
  console.log('  Commands:    ' + out.implemented_commands.join(', '));
};

CMD.run = async (subArgs, opts) => {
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
  const config = resolveConfig(opts);
  const apiKey = await requireCredential(config);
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
      const fallbackEvent = fallbackDecisionEvent(set, state, fallbackAnswers);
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
    return fail('Decision request failed or timed out', opts.json, 3, 'provider_failed');
  }
  const gates = set ? set.gates : {};
  const gated = applyGates(decision, gates);
  recordDecisionEvent(resolveVaultDir(), providerDecisionEvent(set, state, decision, gated));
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
  const apiKey = await requireCredential(config);
  const decision = await requestDecision({
    provider: config.provider,
    apiKey,
    model: config.model,
    endpoint: config.endpoint,
    timeoutMs: config.timeoutMs,
    state: { readiness: 'The service passed all health checks and is ready to process requests.' },
    questions: { system_ready: { type: 'noul', instructions: 'Does the health report say the service is ready to process requests?' } },
  });
  if (!decision) return fail('Decision request failed or timed out', json, 3, 'provider_failed');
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
  --model <id>             Override the model from saved configuration, DECISION_MODEL or AI Models decision/default
  --endpoint <url>         Decision endpoint override
  --timeout <ms>           Decision timeout in milliseconds
  --provider <id>          openai (OpenAI Decisions API) or openrouter (default); never Anthropic or Google
  --credential <NAME>      Override the Auth key name for the selected provider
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
  catch (error) { return fail(error.message, json, 2, error instanceof ConfigurationError ? error.code : undefined); }
}

export default run;
