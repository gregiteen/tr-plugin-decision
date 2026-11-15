import fs from 'node:fs';
import path from 'node:path';
import { PluginStateStore } from './ssss-store.mjs';

/**
 * Owner connection report for the host Settings page.
 *
 * Reads only the decision ledger this plugin already wrote. It never calls the
 * provider, reads a credential, or writes anything: a decision that returned a
 * provider answer is the receipt for "connected", and a recorded deterministic
 * fallback is the receipt for "failed". With no ledger the connection is
 * unknown. A key being present proves nothing here and is never consulted.
 */
export const METHOD = 'api-key';
const TAIL_ROWS = 25;
const FALLBACK_MODEL = 'deterministic-fallback';

/** Ledger locations for one brain: the project vault, then the brain's own vault. */
function ledgerFiles({ brainDir, projectRoot }) {
  const vaults = [];
  if (typeof projectRoot === 'string' && path.isAbsolute(projectRoot)) vaults.push(path.join(projectRoot, 'vault'));
  if (typeof brainDir === 'string' && path.isAbsolute(brainDir)) vaults.push(path.join(brainDir, 'memory-vault'));
  return vaults.map(vault => path.join(vault, '.events', 'decisions.jsonl'))
    .filter(file => fs.existsSync(path.join(path.dirname(file), '.ssss')));
}

function receipt(row) {
  if (!row || row.type !== 'decision_made' || typeof row.timestamp !== 'string') return null;
  const at = Date.parse(row.timestamp);
  if (!Number.isFinite(at)) return null;
  return { at, fallback: row.model === FALLBACK_MODEL || row.endpoint_used === 'fallback' };
}

export function readConnection({ brainDir, projectRoot } = {}) {
  let latest = null;
  for (const file of ledgerFiles({ brainDir, projectRoot })) {
    for (const row of new PluginStateStore(file, 'decision').readTail(TAIL_ROWS)) {
      const found = receipt(row);
      if (found && (!latest || found.at >= latest.at)) latest = found;
    }
  }
  if (!latest) return { status: 'unknown', method: METHOD };
  const checkedAt = new Date(latest.at).toISOString();
  return latest.fallback
    ? { status: 'failed', method: METHOD, checkedAt, failure: 'request-failed' }
    : { status: 'connected', method: METHOD, checkedAt };
}
