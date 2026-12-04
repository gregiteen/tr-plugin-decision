import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { requestConfiguredDecision } from '../src/client.mjs';

test('configured Decision reports native credential failures as fixed pre-provider codes', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-native-host-'));
  const previous = process.env.TR_PACKAGE_ROOT;
  const core = path.join(root, 'src/core');
  fs.mkdirSync(core, { recursive: true });
  fs.writeFileSync(path.join(core, 'plugin-runtime.mjs'), `
    export async function loadPluginModule(id, name, options) {
      if (id !== 'auth' || options.activeRequired !== true) throw new Error('Unexpected activation policy');
      if (name === 'host-secrets-store') return { hostSecretsBrainDir: () => '/private/test-store' };
      return {
        getSecret: async (brain, key, usage) => {
          if (brain !== '/private/test-store' || key !== 'SCOPED_DECISION_KEY' || usage.requireReady !== true) {
            throw new Error('Unexpected credential scope');
          }
          const code = globalThis.decisionFixtureAuthCode;
          if (!code) return { found: false };
          throw Object.assign(new Error('private native message'), {
            name: 'AuthStoreError', code, stage: 'private native stage', value: 'private native detail',
          });
        },
      };
    }
  `);
  process.env.TR_PACKAGE_ROOT = root;
  t.after(() => {
    if (previous === undefined) delete process.env.TR_PACKAGE_ROOT;
    else process.env.TR_PACKAGE_ROOT = previous;
    delete globalThis.decisionFixtureAuthCode;
    fs.rmSync(root, { recursive: true, force: true });
  });
  let providerCalls = 0;
  const request = {
    model: 'fixture-decision', provider: 'openrouter', credential: 'SCOPED_DECISION_KEY',
    questions: { example: { type: 'choice', options: ['a', 'b'] } },
    fetchFn: async () => { providerCalls += 1; },
  };
  for (const [nativeCode, code, stage] of [
    ['auth_store_uninitialized', 'auth_store_uninitialized', 'store_read'],
    ['auth_store_locked', 'auth_store_locked', 'store_unlock'],
    ['auth_carrier_unavailable', 'auth_carrier_unavailable', 'store_unlock'],
    ['auth_audit_unavailable', 'auth_audit_unavailable', 'credential_audit'],
    ['private_native_code', 'auth_unavailable', 'credential_lookup'],
    [null, 'credential_missing', 'credential_lookup'],
  ]) {
    globalThis.decisionFixtureAuthCode = nativeCode;
    await assert.rejects(requestConfiguredDecision(request), error => {
      assert.deepEqual(error.diagnostic, { code, stage, providerAttempted: false });
      assert.doesNotMatch(error.message, /private native/);
      return true;
    });
  }
  assert.equal(providerCalls, 0);
});
