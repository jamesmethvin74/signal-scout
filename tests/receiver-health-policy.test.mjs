import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  RECEIVER_PROOF_MAX_AGE_MS, VERIFIED_RECEIVER_SQL,
  verifiedReceiverCutoffs, isVerifiedReceiver
} from '../receiver-health-policy.js';

const now = Date.parse('2026-12-02T15:00:00Z');
const good = {
  id:'healthy-kiwi', trusted:1, snd_success:1, wf_success:1,
  consecutive_failures:0, last_tested_at:now-60000,
  last_success_at:now-60000, last_discovered_at:now-3600000
};
assert.equal(RECEIVER_PROOF_MAX_AGE_MS, 24*60*60*1000);
assert.deepEqual(verifiedReceiverCutoffs(now),
  [now-24*60*60*1000, now-14*86400000]);
assert.equal(isVerifiedReceiver(good,now),true);

for (const variant of [
  {trusted:0}, {snd_success:0}, {wf_success:0}, {consecutive_failures:1},
  {last_tested_at:now-24*60*60*1000-1,last_success_at:now-24*60*60*1000-1},
  {last_tested_at:now-1000,last_success_at:now-2*60000},
  {last_discovered_at:now-15*86400000},
  {last_tested_at:null,last_success_at:null}
]) {
  assert.equal(isVerifiedReceiver({...good,...variant},now),false,
    'Receiver with failed/stale/unproven latest observation must be hidden: '+JSON.stringify(variant));
}
for (const clause of [
  'trusted=1','snd_success=1','wf_success=1','consecutive_failures=0',
  'last_tested_at>=?','last_success_at>=last_tested_at','last_discovered_at>=?'
]) assert.ok(VERIFIED_RECEIVER_SQL.includes(clause), 'Server gate missing '+clause);

const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
const feed=read('worker-program-v19.js');
const selected=read('receiver-health-d1.js');
const directory=read('kiwi-public-directory.js');
const summary=read('receiver-health-backfill.js');
const cron=read('worker-program-v18.js');
const explore=read('explore-page.js');
assert.match(feed,/WHERE \$\{VERIFIED_RECEIVER_SQL\}/);
assert.match(feed,/cache-control': 'no-store, max-age=0'/);
assert.match(selected,/WHERE id=\? AND \$\{VERIFIED_RECEIVER_SQL\}/);
assert.match(summary,/SUM\(CASE WHEN \$\{VERIFIED_RECEIVER_SQL\}/);
assert.match(directory,/return rows.length \|\| trustedOnly \? rows : staticFallbackReceivers\(\)/);
assert.match(directory,/return trustedOnly \? null : staticFallbackReceivers/);
assert.match(cron,/MAINTENANCE_EVERY_MINUTES = 10/);
assert.match(explore,/fetch\(RECEIVER_FEED, \{ cache: 'no-store'/);

// Preview deployment smoke contract. Keep /zero, /explore, and current-season
// identification assets present without modifying any waterfall or Kiwi RF code.
const zeroHtml = read('freqbeacon-zero.html');
const exploreHtml = read('explore.html');
const entry = read('worker-program-v22.js');
const config = read('wrangler.jsonc');
assert.ok(zeroHtml.includes('freqbeacon-eibi-identification.js?v=2'));
assert.ok(zeroHtml.includes('freqbeacon-zero-identify.js?v=8'));
assert.ok(exploreHtml.includes('explore-page.js?v=10'));
assert.ok(entry.includes("pathname === '/api/eibi/identify'"));
assert.ok(config.includes('"preview_urls": true'));
assert.ok(config.includes('"main": "worker-program-v22.js"'));

console.log('Strict fresh SDR eligibility, latest full proof, and fail-closed feed checks passed.');
