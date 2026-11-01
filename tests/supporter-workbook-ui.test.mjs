import {parseHTML} from 'npm:linkedom@0.18.12';
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const data=html.slice(html.indexOf('const SUPPORTER_WORKBOOK ='),html.indexOf('function drawSupporterSample'));
const start=html.indexOf('(function initPrivateSupporterWorkbook(){');const code=html.slice(start,html.indexOf('})();',start)+5);
const tick=()=>new Promise(r=>setTimeout(r,10));
function fixture({allowed=true,entries=[],user='A',access={}}={}){
 const {window}=parseHTML(html);const {document}=window;document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));document.getElementById('page-workbook').classList.add('active');
 let onAuth,identity=user,canWrite=allowed,records=entries,saveFailure=null,saveOverride=null,getOverride=null,startOverride=null;const calls=[],timers=new Map();let timerId=1000000;const schedule=(fn,ms)=>{if(ms>100){timers.set(++timerId,fn);return timerId;}return setTimeout(fn,ms);};const cancel=id=>{if(timers.has(id))timers.delete(id);else clearTimeout(id);};
 const client={auth:{getSession:async()=>({data:{session:identity?{user:{id:identity}}:null}}),onAuthStateChange:f=>onAuth=f},rpc:async(name,args)=>{calls.push({name,args});
 if(name==='get_my_supporter_workbook')return getOverride?await getOverride():{data:{can_write:canWrite,access_until:null,...access,entries:structuredClone(records)}};
 if(name==='start_my_supporter_workbook_trial')return startOverride?await startOverride():{error:{code:'55000'}};
 if(name==='save_my_supporter_reflection'){if(saveOverride)return await saveOverride(args);if(saveFailure)return {error:{code:saveFailure}};records=[{reflection_number:args.p_reflection,answers:args.p_answers,completed:args.p_completed,version:2}];return {data:2};}
 if(name==='clear_my_supporter_reflection'){records=[];return {data:null};}
 throw Error('Unexpected RPC '+name)}};
 window.__fprSupabaseClient=client;window.confirm=()=>true;new Function('window','document','CustomEvent','setTimeout','clearTimeout',data+code)(window,document,window.CustomEvent,schedule,cancel);
 return {window,document,calls,async changeUser(id,newEntries=[]){identity=id;records=newEntries;onAuth('SIGNED_OUT',id?{user:{id}}:null);await tick();},setFailure:value=>saveFailure=value,setGetter:f=>getOverride=f,setAllowed:v=>canWrite=v,setStarter:f=>startOverride=f,setSaver:f=>saveOverride=f,expire(){const callback=[...timers.values()].at(-1);assert.ok(callback);callback();}};
}
Deno.test('workbook saves only explicitly, validates completion, and preserves a failed draft',async()=>{
 const f=fixture();await tick();const d=f.document,form=d.getElementById('supporter-workbook-form');assert.equal(form.hidden,false);
 const inputs=[...d.querySelectorAll('#supporter-answer-fields textarea')];inputs.forEach((t,i)=>{t.value='answer '+i;t.dispatchEvent(new f.window.Event('input'));});assert.equal(f.calls.filter(c=>c.name.startsWith('save')).length,0);
 form.dispatchEvent(new f.window.Event('submit',{cancelable:true}));await tick();assert.equal(f.calls.find(c=>c.name==='save_my_supporter_reflection').args.p_version,0);assert.match(d.getElementById('supporter-workbook-status').textContent,/saved privately/);
 const first=d.querySelector('#supporter-answer-fields textarea');first.value='unsaved private draft';first.dispatchEvent(new f.window.Event('input'));f.setFailure('40001');form.dispatchEvent(new f.window.Event('submit',{cancelable:true}));await tick();assert.equal(first.value,'unsaved private draft');assert.match(d.getElementById('supporter-workbook-status').textContent,/another tab/);
});
Deno.test('switching reflections respects unsaved-change confirmation',async()=>{
 const f=fixture();await tick();const first=f.document.querySelector('#supporter-answer-fields textarea');first.value='keep draft';first.dispatchEvent(new f.window.Event('input'));f.window.confirm=()=>false;
 const event=new f.window.CustomEvent('fpr:workbookselect',{detail:{index:1},cancelable:true});f.document.dispatchEvent(event);assert.equal(event.defaultPrevented,true);assert.equal(first.value,'keep draft');
});
Deno.test('revoked access is read-only; owner can still clear saved answers',async()=>{
 const f=fixture({allowed:false,entries:[{reflection_number:1,answers:['private','',''],completed:false,version:3}]});await tick();const d=f.document;assert.equal(d.getElementById('supporter-workbook-form').hidden,false);assert.equal(d.querySelector('#supporter-answer-fields textarea').readOnly,true);assert.equal(d.getElementById('supporter-workbook-save').disabled,true);
 d.getElementById('supporter-workbook-clear').click();await tick();assert(f.calls.some(c=>c.name==='clear_my_supporter_reflection'));assert.equal(d.getElementById('supporter-workbook-form').hidden,true);
});
Deno.test('signout and account switching clear private answers immediately',async()=>{
 const f=fixture({entries:[{reflection_number:1,answers:['OWNER A SECRET','',''],completed:false,version:1}]});await tick();assert.equal(f.document.querySelector('#supporter-answer-fields textarea').value,'OWNER A SECRET');await f.changeUser(null);assert.equal(f.document.getElementById('supporter-workbook-form').hidden,true);assert(!f.document.getElementById('supporter-answer-fields').textContent.includes('OWNER A SECRET'));await f.changeUser('B');assert.equal(f.document.querySelector('#supporter-answer-fields textarea').value,'');
});
Deno.test('late responses from the previous identity cannot restore old answers',async()=>{
 const f=fixture();await tick();let resolve;f.setGetter(()=>new Promise(r=>resolve=r));f.document.getElementById('supporter-workbook-reload').click();await tick();await f.changeUser(null);resolve({data:{can_write:true,entries:[{reflection_number:1,answers:['OLD SECRET','',''],version:1}]}});await tick();assert.equal(f.document.getElementById('supporter-workbook-form').hidden,true);assert(!f.document.getElementById('supporter-answer-fields').textContent.includes('OLD SECRET'));
});
Deno.test('signed-out workbook never requests private records',async()=>{const f=fixture({user:null});await tick();assert.equal(f.calls.length,0);assert.equal(f.document.getElementById('supporter-workbook-form').hidden,true)});

Deno.test('verified sandbox entitlement is labeled test access and scheduled cancellation is explicit',async()=>{
 const f=fixture();await tick();f.setGetter(async()=>({data:{can_write:true,access_source:'sandbox',sandbox:true,access_until:'2027-01-01T00:00:00Z',cancellation_scheduled:true,entries:[]}}));
 f.document.getElementById('supporter-workbook-reload').click();await tick();
 const text=f.document.getElementById('supporter-workbook-status').textContent;
 assert.match(text,/Sandbox workbook test access/);assert.match(text,/Cancellation is scheduled/);assert.match(text,/No real paid membership is active/);assert.equal(f.document.getElementById('supporter-workbook-save').disabled,false);
 f.setGetter(async()=>({data:{can_write:false,access_source:'none',entries:[{reflection_number:1,answers:['saved test','',''],version:4}]}}));
 f.document.getElementById('supporter-workbook-reload').click();await tick();
 assert.equal(f.document.querySelector('#supporter-answer-fields textarea').value,'saved test');assert.equal(f.document.getElementById('supporter-workbook-save').disabled,true);assert.doesNotMatch(f.document.getElementById('supporter-workbook-status').textContent,/Sandbox workbook test access/);
});

Deno.test('billing sync automatically updates workbook cancellation without losing unsaved answers',async()=>{
 const {window}=parseHTML(html),{document}=window;
 document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));document.getElementById('page-workbook').classList.add('active');
 let scheduled=false,syncs=0;const calls=[];
 const client={auth:{getSession:async()=>({data:{session:{user:{id:'ADMIN'}}}}),onAuthStateChange(){}},functions:{invoke:async()=>{syncs++;return {data:{sandbox:true,updated:true}}}},rpc:async name=>{
 calls.push(name);
 if(name==='is_admin')return {data:true};
 if(name==='get_my_supporter_membership')return {data:[{sandbox:true,has_access:true,access_until:'2027-01-01T00:00:00Z',cancel_at_period_end:scheduled}]};
 if(name==='get_my_supporter_workbook')return {data:{can_write:true,access_source:'sandbox',access_until:'2027-01-01T00:00:00Z',cancellation_scheduled:scheduled,entries:[]}};
 throw Error('Unexpected RPC '+name);
 }};
 window.location={search:''};window.__fprSupabaseClient=client;window.confirm=()=>true;
 const memberStart=html.indexOf('(function initMembershipSandbox(){'),memberCode=html.slice(memberStart,html.indexOf('})();',memberStart)+5);
 new Function('window','document','CustomEvent','setTimeout','URL',data+memberCode+code)(window,document,window.CustomEvent,setTimeout,URL);
 await tick();await tick();assert.equal(syncs,1);assert.match(document.getElementById('supporter-sandbox-status').textContent,/Sandbox subscription verified/);
 const input=document.querySelector('#supporter-answer-fields textarea');input.value='KEEP MY UNSAVED DRAFT';input.dispatchEvent(new window.Event('input'));
 scheduled=true;document.querySelector('[data-member-action="sync"]').click();await tick();await tick();
 assert.equal(syncs,2);assert.match(document.getElementById('supporter-sandbox-status').textContent,/cancellation is scheduled/);
 assert.match(document.getElementById('supporter-workbook-status').textContent,/Cancellation is scheduled/);
 assert.equal(document.querySelector('#supporter-answer-fields textarea').value,'KEEP MY UNSAVED DRAFT');
 assert.match(document.getElementById('supporter-workbook-status').textContent,/unsaved answers are still here/);
});
Deno.test('access refresh failure preserves an unsaved workbook draft',async()=>{
 const f=fixture();await tick();const input=f.document.querySelector('#supporter-answer-fields textarea');input.value='KEEP ON NETWORK FAILURE';input.dispatchEvent(new f.window.Event('input'));
 f.setGetter(async()=>({error:{message:'offline'}}));f.document.dispatchEvent(new f.window.CustomEvent('fpr:membershipchange'));await tick();
 assert.equal(f.document.querySelector('#supporter-answer-fields textarea').value,'KEEP ON NETWORK FAILURE');assert.equal(f.document.getElementById('supporter-workbook-form').hidden,false);assert.equal(f.document.getElementById('supporter-workbook-save').disabled,true);
});

Deno.test('production workbook access is labeled paid without sandbox wording',async()=>{
 const f=fixture();await tick();f.setGetter(async()=>({data:{can_write:true,access_source:'paid',access_until:'2027-01-01T00:00:00Z',cancellation_scheduled:true,entries:[]}}));f.document.getElementById('supporter-workbook-reload').click();await tick();const message=f.document.getElementById('supporter-workbook-status').textContent;assert.match(message,/Paid workbook access/);assert.match(message,/Cancellation is scheduled/);assert.doesNotMatch(message,/Sandbox|No real paid/);
});

const trialData=entries=>({can_write:true,access_source:'trial',access_until:'2026-11-04T12:00:00Z',trial_ends_at:'2026-11-04T12:00:00Z',server_now:'2026-10-28T12:00:00Z',trial_available:false,entries});
Deno.test('trial requires an explicit start and unlocks question fields without a payment call',async()=>{
 const f=fixture({allowed:false,access:{trial_available:true}});await tick();const d=f.document;
 assert.equal(d.getElementById('supporter-trial-offer').hidden,false);assert.equal(f.calls.some(c=>c.name==='start_my_supporter_workbook_trial'),false);
 f.setStarter(async()=>({data:trialData([])}));d.getElementById('supporter-trial-start').click();d.getElementById('supporter-trial-start').click();await tick();
 assert.equal(f.calls.filter(c=>c.name==='start_my_supporter_workbook_trial').length,1);assert.equal(d.getElementById('supporter-trial-offer').hidden,true);assert.equal(d.querySelector('#supporter-answer-fields textarea').readOnly,false);assert.match(d.getElementById('supporter-workbook-status').textContent,/seven-day free trial ends/);assert.equal(f.calls.some(c=>/checkout|billing/.test(c.name)),false);
});
Deno.test('saved questions and answers appear once in Journal and edits update the same reflection',async()=>{
 const f=fixture();await tick();const d=f.document,form=d.getElementById('supporter-workbook-form');
 for(const input of d.querySelectorAll('#supporter-answer-fields textarea')){input.value='<img src=x onerror=alert(1)> private answer';input.dispatchEvent(new f.window.Event('input'));}
 form.dispatchEvent(new f.window.Event('submit',{cancelable:true}));await tick();assert.equal(d.querySelectorAll('#jr-workbook-entries details').length,1);assert.match(d.getElementById('jr-workbook-entries').textContent,/What feels heaviest today/);assert.match(d.getElementById('jr-workbook-entries').textContent,/private answer/);assert.equal(d.querySelector('#jr-workbook-entries img'),null);
 const input=d.querySelector('#supporter-answer-fields textarea');input.value='changed';input.dispatchEvent(new f.window.Event('input'));form.dispatchEvent(new f.window.Event('submit',{cancelable:true}));await tick();assert.equal(d.querySelectorAll('#jr-workbook-entries details').length,1);assert.match(d.getElementById('jr-workbook-entries').textContent,/changed/);assert.equal(f.calls.filter(c=>/journal/.test(c.name)).length,0);
 await f.changeUser(null);assert.equal(d.getElementById('jr-workbook').hidden,true);assert.equal(d.getElementById('jr-workbook-entries').textContent,'');
});
Deno.test('trial expiry locks fields, preserves the draft and saved Journal reflection, and cannot restart',async()=>{
 const records=[{reflection_number:1,answers:['Saved before expiry','',''],version:5}];const f=fixture({entries:records,access:trialData(records)});await tick();const d=f.document,input=d.querySelector('#supporter-answer-fields textarea');input.value='unsaved at expiry';input.dispatchEvent(new f.window.Event('input'));f.expire();
 assert.equal(input.value,'unsaved at expiry');assert.equal(input.readOnly,true);assert.equal(d.getElementById('supporter-workbook-save').disabled,true);assert.equal(d.getElementById('supporter-trial-offer').hidden,true);assert.match(d.getElementById('jr-workbook-entries').textContent,/Saved before expiry/);assert.match(d.getElementById('supporter-workbook-status').textContent,/trial has ended/);assert.equal(d.getElementById('supporter-workbook-clear').disabled,false);
});
Deno.test('signout during trial activation cannot restore answers from the old account',async()=>{
 const f=fixture({allowed:false,access:{trial_available:true}});await tick();let resolve;f.setStarter(()=>new Promise(r=>resolve=r));f.document.getElementById('supporter-trial-start').click();await tick();await f.changeUser(null);resolve({data:trialData([{reflection_number:1,answers:['OLD SECRET','',''],version:5}])});await tick();assert.equal(f.document.getElementById('supporter-workbook-form').hidden,true);assert.equal(f.document.getElementById('jr-workbook-entries').textContent,'');
});
Deno.test('Journal opens the selected reflection rather than resetting to reflection one',async()=>{
 const f=fixture({entries:[{reflection_number:2,answers:['Reflection two','',''],version:5}]});await tick();f.window.goTo=()=>f.document.dispatchEvent(new f.window.CustomEvent('fpr:pagechange',{detail:{page:'supporter'}}));f.document.querySelector('#jr-workbook-entries button').click();await tick();assert.equal(f.document.querySelector('#supporter-answer-fields textarea').value,'Reflection two');
});
Deno.test('a failed activation leaves the trial fields locked and offers a status reload',async()=>{
 const f=fixture({allowed:false,access:{trial_available:true}});await tick();f.setStarter(async()=>({error:{code:'offline'}}));f.document.getElementById('supporter-trial-start').click();await tick();assert.equal(f.document.getElementById('supporter-workbook-form').hidden,true);assert.match(f.document.getElementById('supporter-workbook-status').textContent,/Reload to check/);
});

Deno.test('save status clearly distinguishes unsaved, saving, failed and confirmed saved reflections',async()=>{
 const f=fixture();await tick();const d=f.document,state=d.getElementById('supporter-save-state'),input=d.querySelector('#supporter-answer-fields textarea');assert.match(state.textContent,/No saved answers/);input.value='A private draft';input.dispatchEvent(new f.window.Event('input'));assert.equal(state.dataset.state,'unsaved');assert.match(state.textContent,/not in Journal yet/);
 let resolve;f.setSaver(()=>new Promise(r=>resolve=r));d.getElementById('supporter-workbook-form').dispatchEvent(new f.window.Event('submit',{cancelable:true}));await tick();assert.equal(state.dataset.state,'saving');resolve({error:{code:'offline'}});await tick();assert.equal(state.dataset.state,'unsaved');assert.equal(input.value,'A private draft');
 f.setSaver(null);d.getElementById('supporter-workbook-form').dispatchEvent(new f.window.Event('submit',{cancelable:true}));await tick();assert.equal(state.dataset.state,'saved');assert.match(state.textContent,/Available in Journal/);assert.equal(d.getElementById('supporter-workbook-signin').hidden,true);
});
Deno.test('workbook links directly to its Journal section and return buttons identify the reflection',async()=>{
 const f=fixture({entries:[{reflection_number:3,answers:['Saved third reflection','',''],version:5}]});await tick();const d=f.document,link=d.getElementById('workbook-journal-link');assert.equal(link.dataset.nav,'journal');assert.equal(link.dataset.scrollTarget,'jr-workbook-title');assert.equal(d.getElementById(link.dataset.scrollTarget).getAttribute('tabindex'),'-1');assert.match(d.querySelector('#jr-workbook-entries button').textContent,/Return to reflection 3 to edit/);
});
Deno.test('a fresh workbook visit resumes the most recently saved reflection',async()=>{const f=fixture({entries:[{reflection_number:1,answers:['older','b','c'],completed:false,version:1,updated_at:'2026-10-30T00:00:00Z'},{reflection_number:4,answers:['recent','b','c'],completed:false,version:2,updated_at:'2026-11-01T00:00:00Z'}]});await tick();assert.equal(f.document.getElementById('supporter-answer-0').value,'recent');});
