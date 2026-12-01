import assert from 'node:assert/strict';
import {
  candidateBudget,
  evaluateHealthTransition,
  proxySafeTimestamp
} from '../receiver-health-backfill.js';

const success = { reachable: true, sndSuccess: true, wfSuccess: true, connectMs: 1800 };
const failure = { reachable: true, sndSuccess: true, wfSuccess: false, connectMs: 5200 };

let state = evaluateHealthTransition({ trusted: 0, history: '[]', consecutive_failures: 0 }, success);
assert.equal(state.trusted, false, 'one success must not publish a new receiver');
assert.deepEqual(state.history, [1]);

state = evaluateHealthTransition({ trusted: 0, history: JSON.stringify(state.history), consecutive_failures: 0 }, success);
assert.equal(state.trusted, true, 'two real successes must promote a receiver');
assert.equal(state.successRate, 1);

state = evaluateHealthTransition({ trusted: 1, history: JSON.stringify(state.history), consecutive_failures: 0 }, failure);
assert.equal(state.trusted, true, 'one transient failure must not immediately remove a trusted receiver');
assert.equal(state.consecutiveFailures, 1);

state = evaluateHealthTransition({ trusted: 1, history: JSON.stringify(state.history), consecutive_failures: 1 }, failure);
assert.equal(state.trusted, false, 'two consecutive failures must remove trust');
assert.equal(state.consecutiveFailures, 2);

const warmupBudget = candidateBudget(0, 10);
assert.equal(warmupBudget.promotion, 6);
assert.equal(warmupBudget.trusted, 1);
assert.equal(warmupBudget.limit, 10);

const matureBudget = candidateBudget(200, 10);
assert.equal(matureBudget.trusted, 6);
assert.equal(matureBudget.promotion, 4);
assert.equal(matureBudget.trusted + matureBudget.promotion, 10);
assert.equal(matureBudget.limit, 10);

const ts = BigInt(proxySafeTimestamp('1700000000'));
assert.ok((ts & (1n << 62n)) !== 0n, 'Cloudflare-safe session timestamp must use the Kiwi high-bit namespace');

console.log('Receiver health backfill policy checks passed.');

import { readFileSync } from 'node:fs';
const workerSource = readFileSync(new URL('../worker-program-v19.js', import.meta.url), 'utf8');
const eligibilitySql = workerSource.match(/async function trustedReceiverRows\(env\) \{[\s\S]*?prepare\(\x60([\s\S]*?)\x60\)/)?.[1];
assert.ok(eligibilitySql);
assert.match(eligibilitySql, /snd_success=1 AND wf_success=1/);
assert.match(eligibilitySql, /last_tested_at=last_success_at AND consecutive_failures=0/);
assert.match(eligibilitySql, /trusted=1 AND last_success_at>=\? AND last_discovered_at>=\?/);
const partial = evaluateHealthTransition({ trusted: 1, history: '[1,1,1,1]', consecutive_failures: 0 }, failure);
assert.equal(partial.trusted, true);
assert.equal(partial.success, false);
assert.equal(partial.consecutiveFailures, 1);

// Persisted Explore selection must not bypass the same latest-proof gate.
const zeroSource = readFileSync(new URL('../receiver-health-d1.js', import.meta.url), 'utf8');
for (const name of ['trustedRows', 'trustedReceiver']) {
  const query = zeroSource.match(new RegExp('async function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?prepare\\(\\x60([\\s\\S]*?)\\x60\\)'))?.[1];
  assert.ok(query, name);
  assert.match(query, /snd_success=1 AND wf_success=1/);
  assert.match(query, /last_tested_at=last_success_at AND consecutive_failures=0/);
}
