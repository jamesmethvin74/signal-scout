import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
const source = read('freqbeacon-eibi-identification.js');
const ui = read('freqbeacon-zero-identify.js');
const html = read('freqbeacon-zero.html');
const baseRange = {kind:'range',range:{name:'31 Meter Broadcast Band'}};

function build(fetchResult, base = baseRange) {
  const original = {
    identify: () => base,
    identifyAsync: async () => base,
    resolveReceiver: () => ({}),
    formatFrequency: (v) => String(v)+' kHz'
  };
  const sandbox = {
    window:{ FREQBEACON_IDENTIFICATION_ENGINE:original },
    fetch:async () => {
      if (fetchResult instanceof Error) throw fetchResult;
      return fetchResult;
    },
    AbortSignal,
    console:{warn:()=>{}}
  };
  vm.runInNewContext(source,sandbox,{filename:'freqbeacon-eibi-identification.js'});
  return sandbox.window.FREQBEACON_IDENTIFICATION_ENGINE;
}
const reply = (data,ok=true,status=200) => ({ok,status,json:async()=>data});
const match = {frequencyKHz:9955,name:'Test SW Radio',itu:'USA',
  language:'E',start:'0100',end:'0300',days:'1234567',active:true};
const active = await build(reply({status:'ok',season:'B26',matches:[match]})).identifyAsync(9955);
assert.equal(active.kind,'exact');
assert.equal(active.entry.name,'Test SW Radio');
assert.equal(active.entry.season,'B26');
assert.equal(active.schedule.active,true);

const inactive = await build(reply({status:'ok',season:'B26',
  matches:[{...match,active:false}]})).identifyAsync(9955);
assert.equal(inactive.kind,'scheduled');
assert.equal(inactive.candidates[0].active,false);
assert.equal(inactive.candidates[0].entry.name,'Test SW Radio');

const unconfirmed = await build(reply({status:'ok',season:'B26',
  matches:[{...match,active:null}]})).identifyAsync(9955);
assert.equal(unconfirmed.kind,'scheduled');
assert.equal(unconfirmed.candidates[0].active,null);

const noMatch = await build(reply({status:'ok',season:'B26',matches:[]})).identifyAsync(9955);
assert.equal(noMatch.kind,'no-schedule');
const unavailable = await build(reply({status:'unavailable',matches:[]})).identifyAsync(9955);
assert.equal(unavailable.kind,'schedule-unavailable');
const failure = await build(reply(null,false,503)).identifyAsync(9955);
assert.equal(failure.kind,'schedule-unavailable');
const fetchError = await build(new Error('network down')).identifyAsync(9955);
assert.equal(fetchError.kind,'schedule-unavailable');

const fixed = {kind:'exact',entry:{type:'signal',name:'Known fixed service'}};
assert.equal((await build(reply({status:'ok',season:'B26',matches:[]}),fixed)
  .identifyAsync(9955)).kind,'exact');
assert.equal((await build(reply({status:'ok',season:'B26',matches:[]})).identifyAsync(560)).kind,'range');

for (const marker of ['renderScheduled','renderNoSchedule','renderScheduleUnavailable',
  'CHECKING CURRENT SCHEDULE']) assert.ok(ui.includes(marker),'Missing UI status: '+marker);
for (const version of ['freqbeacon-identification-engine.js?v=4',
  'freqbeacon-eibi-identification.js?v=2','freqbeacon-zero-identify.js?v=8'])
  assert.ok(html.includes(version),'Stale Zero asset link: '+version);
assert.ok(read('freqbeacon-identification-engine.js').includes('const shard = inA26 ? shardFor(kHz) : null'));

console.log('Current-season EiBi active, inactive, unknown-day, empty, failed and RF-safe UI states passed.');
