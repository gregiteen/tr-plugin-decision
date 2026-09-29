#!/usr/bin/env node
/**
 * Decision CLI Handler
 * Executed via: npx total-recall decision <subcommand>
 */
import { requestDecision, DEFAULT_ENDPOINT } from './src/client.mjs';
import { applyGates } from './src/gates.mjs';
import { spawnSync } from 'node:child_process';

function resolveApiKey() {
  if (process.env.OPENROUTER_API_KEY) return process.env.OPENROUTER_API_KEY;
  if (process.env.DEVELOPER_OPENROUTER_API_KEY) return process.env.DEVELOPER_OPENROUTER_API_KEY;

  try {
    const res = spawnSync('node', [
      new URL('../total-recall/bin/total-recall.mjs', import.meta.url).pathname,
      'secret',
      'get',
      'DEVELOPER_OPENROUTER_API_KEY',
    ], { encoding: 'utf8' });
    const key = (res.stdout || '').trim().split('\n').pop();
    if (key && !key.startsWith('{')) return key;
  } catch {
    // Ignore and proceed
  }
  return null;
}

const IMPLEMENTED = {
  test: async (args) => {
    const json = args.includes('--json');
    const modelIdx = args.indexOf('--model');
    const model = (modelIdx !== -1 && args[modelIdx + 1]) ? args[modelIdx + 1] : 'deepseek/deepseek-v4.1-flash';
    const apiKey = resolveApiKey();

    if (!apiKey) {
      const err = { ok: false, error: 'No OpenRouter API key found in secrets or environment' };
      if (json) console.log(JSON.stringify(err));
      else console.error(`Error: ${err.error}`);
      process.exitCode = 1;
      return;
    }

    const decision = await requestDecision({
      apiKey,
      model,
      state: { purpose: 'Smoke test decision probe' },
      questions: {
        system_ready: {
          type: 'noul',
          criteria: 'Is this system operational and ready to process requests?',
        },
      },
    });

    if (!decision) {
      const err = { ok: false, error: 'Decision request failed or timed out' };
      if (json) console.log(JSON.stringify(err));
      else console.error(`Error: ${err.error}`);
      process.exitCode = 3;
      return;
    }

    const gated = applyGates(decision, { system_ready: 0.70 });
    const output = {
      ok: true,
      ready: decision.noul('system_ready'),
      confidence: decision.confidence('system_ready'),
      act: gated.act,
      model: decision.modelVersion,
      endpoint: decision.endpointUsed,
      latency_ms: decision.latencyMs,
      cost_usd: decision.cost,
    };

    if (json) console.log(JSON.stringify(output));
    else {
      console.log('✔ Decision smoke test passed.');
      console.log(`  Model: ${output.model}`);
      console.log(`  Ready: ${output.ready} (confidence: ${output.confidence})`);
      console.log(`  Endpoint: ${output.endpoint} (${output.latency_ms}ms)`);
    }
  },
};

export async function run(argv = []) {
  const args = Array.isArray(argv) ? argv.slice(3) : [];
  const sub = args[0] || 'status';
  const json = args.includes('--json');

  if (sub === 'status') {
    const status = {
      plugin: 'decision',
      implemented: ['status', ...Object.keys(IMPLEMENTED)],
    };
    if (json) console.log(JSON.stringify(status));
    else {
      console.log(`Decision: implemented subcommands: ${status.implemented.join(', ')}`);
    }
    return;
  }

  if (IMPLEMENTED[sub]) {
    try {
      await IMPLEMENTED[sub](args.slice(1));
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exitCode = err.exitCode || 1;
    }
    return;
  }

  console.error(`Decision: "${sub}" is not implemented.`);
  process.exitCode = 2;
}

export default run;
