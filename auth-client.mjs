/** Auth-only CLI transport. No ambient credential or alternate-store resolution. */
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

function invoke(args, { env = process.env, run = spawnSync, input } = {}) {
  const binary = env.TOTAL_RECALL_BIN || 'total-recall';
  const script = binary.endsWith('.mjs');
  const result = run(script ? process.execPath : binary, [...(script ? [binary] : []), 'auth', 'secret', ...args], {
    env, input, encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024,
  });
  if (result.error || result.status !== 0) throw new Error('Auth credential operation failed; unlock and check the selected auth store');
  return result.stdout;
}

function candidateStores() {
  const list = [];
  if (process.env.TR_SECRETS_BRAIN) list.push(process.env.TR_SECRETS_BRAIN);
  list.push(process.cwd());
  const trGithub = '/Users/gregoryiteen/github/total-recall/.agent/skills/total-recall';
  if (fs.existsSync(trGithub)) list.push(trGithub);
  const homeBrain = path.join(os.homedir(), '.agent', 'skills', 'total-recall');
  if (fs.existsSync(homeBrain)) list.push(homeBrain);
  return [...new Set(list)];
}

export function readAuthSecret(key, options = {}) {
  if (!/^[A-Z][A-Z0-9_]*$/.test(key)) throw new Error('Invalid credential reference');
  const stores = (options.env?.TR_SECRETS_BRAIN || options.run) ? [options.env?.TR_SECRETS_BRAIN || ''] : candidateStores();
  for (const store of stores) {
    const env = { ...process.env, ...options.env, ...(store ? { TR_SECRETS_BRAIN: store } : {}) };
    let result;
    try {
      const raw = invoke(['get', key, '--json'], { ...options, env });
      result = JSON.parse(raw);
    } catch (error) {
      throw new Error('Auth credential read failed', { cause: error });
    }
    if (result?.found === true && typeof result.value === 'string') {
      return result.value;
    }
    if (result?.found !== false) {
      throw new Error('Invalid auth credential response');
    }
  }
  return '';
}
export function writeAuthSecret(key, value, options = {}) {
  if (!/^[A-Z][A-Z0-9_]*$/.test(key) || typeof value !== 'string' || !value) throw new Error('Credential reference and value required');
  invoke(['set', key, '--stdin'], { ...options, input: value });
  if (readAuthSecret(key, options) !== value) throw new Error('Auth credential readback failed');
  return { saved: true, secretKey: key };
}
