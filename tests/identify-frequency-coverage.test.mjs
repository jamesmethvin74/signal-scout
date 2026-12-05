import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

// Load the actual Zero static scripts in production order. Do not give the
// renderer fixture-only station data: the regression is missing coverage.
const scripts = [
  'freqbeacon-zero-am-catalog.js',
  'freqbeacon-zero-us-am-fcc.js',
  'freqbeacon-zero-am-merge.js',
  'freqbeacon-context-stations.js',
  'stations.js',
  'ham-bands.js',
  'freqbeacon-zero-identification-data.js',
  'freqbeacon-identification-engine.js'
];
const ctx = { console, Date, Math, Number, String, Array, Object, Map,
  Set, Promise, JSON, RegExp, Infinity, NaN };
ctx.window = ctx;
vm.createContext(ctx);
for (const path of scripts) {
  const source = await readFile(new URL('../' + path, import.meta.url), 'utf8');
  vm.runInContext(source,ctx,{filename:path});
}
const engine = ctx.FREQBEACON_IDENTIFICATION_ENGINE;
const entries = ctx.FREQBEACON_IDENTIFICATION_CATALOG.entries;
const mw = entries.filter(e => e.type === 'station' && e.band === 'MW');
const sw = entries.filter(e => e.type === 'station' && e.band === 'SW');
assert.ok(mw.length >= 70, 'AM catalog was unexpectedly emptied');
assert.ok(sw.length >= 20, 'SW seed catalog was unexpectedly emptied');
const mexico = { lat:19.43, lon:-99.13, country:'Mexico' };
const arkansas = { lat:35.08, lon:-92.44, country:'United States' };

const mexico590 = engine.identify(590,{receiver:mexico});
assert.equal(mexico590.kind,'exact');
assert.equal(mexico590.entry.callsign,'XEPH-AM');
assert.equal(mexico590.confidence,'cataloged');
const ar920 = engine.identify(920,{receiver:arkansas});
assert.equal(ar920.kind,'exact');
assert.equal(ar920.entry.callsign,'KARN');
const distant700 = engine.identify(700,{receiver:mexico});
assert.equal(distant700.kind,'frequency-candidates');
assert.equal(distant700.entries[0].entry.callsign,'WLW');
assert.equal(distant700.confidence,'unverified');
const local700 = engine.identify(700,{receiver:arkansas});
assert.equal(local700.kind,'exact');
assert.equal(local700.entry.callsign,'WLW');
const noCoverage = engine.identify(610,{receiver:mexico});
assert.notEqual(noCoverage.kind,'exact',
  'missing station records must not invent an AM identification');
const shortwave = engine.identify(9955,{receiver:mexico});
assert.equal(shortwave.kind,'exact');
assert.equal(shortwave.entry.band,'SW');
const time = engine.identify(10000,{receiver:mexico});
assert.equal(time.kind,'exact');
assert.equal(time.entry.name,'WWV');

const ui = await readFile(new URL('../freqbeacon-zero-identify.js',import.meta.url),'utf8');
assert.ok(ui.includes('renderFrequencyCandidates'));
assert.ok(ui.includes('NO STATION MATCH'));
assert.ok(ui.includes('CHECKING CURRENT SCHEDULE'));
const adapter = await readFile(new URL('../freqbeacon-eibi-identification.js',import.meta.url),'utf8');
assert.match(adapter,/frequency < 148/);
assert.match(adapter,/partial-international-mw-lw/);

console.log('AM local/distant/unknown, SW and time-signal identification coverage regressions passed.');
