import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../freqbeacon-zero-identify.js', import.meta.url), 'utf8');

function identifyClick(kHz, initial, resolved) {
  class Element {
    constructor(value = '') {
      this.textContent = value;
      this.hidden = false;
      this.handlers = {};
      this.children = {};
    }
    addEventListener(name, callback) { this.handlers[name] = callback; }
    prepend(child) { this.trigger = child; }
    appendChild(child) { this.lastChild = child; }
    querySelector(key) { return this.children[key] ||= new Element(); }
    setAttribute() {}
    focus() {}
  }
  const readout = new Element();
  const body = new Element();
  const elementMap = {
    '.zero-readout':readout,
    '#frequencyDisplay':new Element(String(kHz)),
    '#frequencyUnit':new Element('kHz'),
    '#frequencyValue':new Element(String(kHz/1000))
  };
  const document = {
    cookie:'', body, createElement:()=>new Element(),
    addEventListener:()=>{}, querySelector:s=>elementMap[s] || null
  };
  const engine = {
    identify:()=>initial,
    identifyAsync:async()=>resolved,
    formatFrequency:freq=>freq+' kHz',
    formatRange:()=> '520–1710 kHz'
  };
  const window = { FREQBEACON_IDENTIFICATION_ENGINE:engine, requestAnimationFrame:callback=>callback() };
  vm.runInNewContext(source,{window,document,localStorage:{getItem:()=>null},
    location:{protocol:'https:'},console},{filename:'freqbeacon-zero-identify.js'});
  readout.trigger.handlers.click();
  return body.lastChild;
}
const mwRange = freq => ({
  kind:'range', frequencyKHz:freq,
  range:{type:'broadcast-band',name:'Medium Wave / AM Broadcast',
    mode:'AM',description:'Traditional AM broadcasting'}
});
const backNoMatch=identifyClick(610,mwRange(610),{
  kind:'no-schedule', frequencyKHz:610, scope:'partial-international-mw-lw',
  season:'B26',guide:mwRange(610)
});
const backScheduled=identifyClick(990,mwRange(990),{
  kind:'scheduled', frequencyKHz:990, scope:'partial-international-mw-lw',
  season:'B26',candidates:[{entry:{
    name:'Global 990',frequencyKHz:990,start:'1000',end:'1200'
  },active:true}]
});
const backDistant=identifyClick(700,{
  kind:'frequency-candidates',frequencyKHz:700,
  entries:[{entry:{callsign:'WLW',location:'Ohio'},distance:4000}]
},{
  kind:'no-schedule',frequencyKHz:700,season:'B26',
  scope:'partial-international-mw-lw',
  guide:{kind:'frequency-candidates',
    entries:[{entry:{callsign:'WLW',location:'Ohio'},distance:4000}]}
});

// Promise-based identifyAsync renders into the sheet asynchronously.
await Promise.resolve();
function cell(sheet,key){ return sheet.querySelector('.zero-identify-'+key).textContent; }
assert.equal(cell(backNoMatch,'title'),'610 kHz');
assert.equal(cell(backNoMatch,'eyebrow'),'NO CURRENT SCHEDULE MATCH');
assert.match(cell(backNoMatch,'description'),/listings remain incomplete/i);
assert.equal(cell(backScheduled,'title'),'Global 990');
assert.match(cell(backScheduled,'description'),/cannot prove/i);
assert.match(cell(backScheduled,'note'),/Partial worldwide MW\/LW coverage/);
assert.equal(cell(backDistant,'title'),'700 kHz');
assert.match(cell(backDistant,'note'),/WLW/);
assert.match(cell(backDistant,'note'),/not receiver-confirmed/);
console.log('Zero Identify mobile sheet: missing, scheduled and distant stations render meaningful results.');
