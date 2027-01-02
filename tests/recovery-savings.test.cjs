const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const script = html.slice(html.indexOf('const FPRMilestones = (function(){'), html.indexOf('/* ---------- 3. FPRBadgePrefs'));
function fixture(initial={}){
  const data = new Map(Object.entries(initial));
  const elements = new Map();
  class Element {
    constructor(){this.value='';this.textContent='';this.hidden=false;this.children=[];this.events={};this.classList={add(){},remove(){}};}
    addEventListener(type,fn){this.events[type]=fn;}
    appendChild(el){this.children.push(el);}
    focus(){}
    fire(type){this.events[type]({preventDefault(){}});}
  }
  const window={};
  const document={getElementById(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id);},createElement(){return new Element();},dispatchEvent(){}};
  const localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const ctx={window,document,localStorage,Intl,Date,CustomEvent:class{},console};
  vm.runInNewContext(script,ctx);
  const get=id=>document.getElementById(id);
  function date(days){const d=new Date();d.setDate(d.getDate()-days);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
  function setDate(days,prefix='home-'){const el=get(prefix+'milestone-date');el.value=date(days);el.fire('change');}
  function save(amount,currency='USD',prefix='home-ms-'){get(prefix+'savings-amount').value=amount;get(prefix+'savings-currency').value=currency;get(prefix+'savings-form').fire('submit');}
  return {data,get,setDate,save,window};
}
test('optional estimate remains private and both counter views share daily spending and date',()=>{
  const f=fixture(); assert.equal(f.get('home-ms-savings-total').hidden,true);
  f.setDate(100);f.save('40.25');
  assert.equal(f.get('home-ms-days').textContent,100);
  assert.equal(f.get('ms-days').textContent,100);
  for(const pre of ['home-ms-','ms-']) {
    assert.match(f.get(pre+'savings-total').textContent,/4,025\.00/);
    assert.match(f.get(pre+'savings-note').textContent,/100 completed days/);
  }
  assert.deepEqual(JSON.parse(f.data.get('fpr_recovery_savings')),{amount:40.25,currency:'USD'});
  f.setDate(5,'');assert.match(f.get('ms-savings-total').textContent,/201\.25/);
  f.save('20','EUR','ms-');assert.match(f.get('home-ms-savings-total').textContent,/EUR.*100\.00/);
  assert.match(f.get('ms-savings-total').textContent,/EUR.*100\.00/);
  const reload=fixture(Object.fromEntries(f.data));assert.match(reload.get('ms-savings-total').textContent,/EUR.*100\.00/);
  reload.get('ms-savings-remove').fire('click');
  assert.equal(reload.data.has('fpr_recovery_savings'),false);
  assert.equal(reload.get('home-ms-savings-total').hidden,true);
  assert.equal(reload.get('ms-days').textContent,5);
});
test('invalid inputs do not change previous estimate; date required to show total',()=>{
  const f=fixture();f.save('40');assert.equal(f.get('home-ms-savings-total').hidden,true);
  f.setDate(7);for(const bad of ['','-10','Infinity','1000001','1.001']){
    f.save(bad);assert.equal(JSON.parse(f.data.get('fpr_recovery_savings')).amount,40);
    assert.match(f.get('home-ms-savings-status').textContent,/Enter a daily amount/);
  }
  f.setDate(-1);assert.equal(f.get('home-ms-savings-total').hidden,true);
});
test('cards are beneath both milestone panels, optional, and explicitly device-only',()=>{
  for(const pre of ['ms-','home-ms-']){
    assert.ok(html.indexOf('id="'+pre+'milestones"')<html.indexOf('id="'+pre+'savings"'));
    assert.match(html,new RegExp('id="'+pre+'savings-title">Estimated money saved <small>\\(optional\\)'));
  }
  assert.match(html,/previous daily spending and chosen currency are also saved only in this browser/);
  assert.doesNotMatch(script,/fetch\(|\.rpc\(|supabase/);
});
