const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const code=html.slice(html.indexOf('(function initSupporterPromo(){'),html.indexOf('(function initProductionMembership(){'));
const tick=()=>new Promise(r=>setTimeout(r,10));
function fixture({signed=false,open=true,fail=false,missing=false,redeemed=false}={}){
 const els=new Map();
 const el=(id)=>{if(!els.has(id))els.set(id,{hidden:false,disabled:false,value:'',textContent:'',events:{},addEventListener(key,fn){this.events[key]=fn;},querySelector(){return el('submit');},click(){this.events.click?.();}});return els.get(id);};
 el('page-supporter').classList={contains:()=>true};
 const calls=[];let signedIn=signed,problem=fail,authHandler;
 let state={open,stops_at:'2027-02-01T07:00:00Z',redeemed_at:redeemed?'2026-12-29T00:00:00Z':null,access_until:redeemed?'2099-01-01T00:00:00Z':null};
 const client={auth:{getSession:async()=>({data:{session:signedIn?{user:{id:'example'}}:null}}),onAuthStateChange:fn=>{authHandler=fn;}},rpc:async(name,args)=>{calls.push({name,args});if(problem)return {error:{message:'offline'}};if(name==='get_supporter_promo_status')return {data:state};if(name==='redeem_my_supporter_promo')return {data:{status:'invalid_code'}};if(name==='get_annual_guide_status')return {data:{available:true,eligible:true}};throw Error(name);}};
 const doc={getElementById:el,addEventListener(){},dispatchEvent(){}};
 let opened=0;el('header-account-btn').events.click=()=>opened++;
 new Function('window','document','location','setTimeout',code)({__fprSupabaseClient:missing?null:client},doc,{reload(){}},setTimeout);
 return {el,calls,get opened(){return opened;},recover(){problem=false;},signIn(){signedIn=true;authHandler();}};
}
test('home route is immediately after free help and leads to visible promo panel',()=>{
 const home=html.slice(html.indexOf('id="page-home">'),html.indexOf('id="page-checkin">'));
 assert.match(home,/<aside class="home-supporter-entry"[\s\S]*?data-nav="supporter" data-scroll-target="supporter-promo-title"/);
 assert.ok(home.indexOf('id="home-urgent-link"')<home.indexOf('id="home-supporter-title"'));
 assert.ok(home.indexOf('class="home-checkin-link"')<home.indexOf('id="home-supporter-title"'));
 assert.match(html,/<section class="supporter-panel" id="supporter-promo" style=/);
});
test('signed-out visitor sees sign-in and verified Mountain Time deadline',async()=>{
 const f=fixture();await tick();assert.equal(f.el('supporter-promo').hidden,false);assert.equal(f.el('supporter-promo-signin').hidden,false);assert.equal(f.el('supporter-promo-form').hidden,true);assert.match(f.el('supporter-promo-deadline').textContent,/January 31, 2027/);
 f.el('supporter-promo-signin').click();assert.equal(f.opened,1);assert.ok(!f.calls.some(c=>c.name==='redeem_my_supporter_promo'));
 f.signIn();await tick();assert.equal(f.el('supporter-promo-form').hidden,false);assert.equal(f.el('supporter-promo-signin').hidden,true);
});
test('network failure keeps panel visible; retry restores code entry',async()=>{
 const f=fixture({signed:true,fail:true});await tick();assert.equal(f.el('supporter-promo').hidden,false);assert.equal(f.el('supporter-promo-retry').hidden,false);assert.equal(f.el('supporter-promo-form').hidden,true);assert.match(f.el('supporter-promo-status').textContent,/check promo availability/);
 f.recover();f.el('supporter-promo-retry').click();await tick();assert.equal(f.el('supporter-promo-form').hidden,false);assert.equal(f.el('supporter-promo-retry').hidden,true);
});
test('unavailable client gives a retry without silently hiding the section',async()=>{
 const f=fixture({missing:true});assert.equal(f.el('supporter-promo').hidden,false);assert.equal(f.el('supporter-promo-retry').hidden,false);assert.match(f.el('supporter-promo-status').textContent,/could not load/);
});
test('closed campaigns or already-claimed memberships cannot redeem again',async()=>{
 for(const config of [{signed:true,open:false},{signed:true,redeemed:true}]){
  const f=fixture(config);await tick();assert.equal(f.el('supporter-promo-form').hidden,true);assert.equal(f.el('supporter-promo').hidden,false);assert.ok(!f.calls.some(c=>c.name==='redeem_my_supporter_promo'));
 }
});
