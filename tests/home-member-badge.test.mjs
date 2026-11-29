import {parseHTML} from 'npm:linkedom@0.18.12';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const html=fs.readFileSync('index.html','utf8');
const source=fs.readFileSync('supporter-access-status.js','utf8');
const tick=()=>new Promise(resolve=>setTimeout(resolve,15));
const member=(id='member-a',date='2026-01-01T00:01:00Z')=>({user:{id,created_at:date}});
const active=(source='no_charge')=>({can_write:true,access_source:source,access_until:'2099-01-01T00:00:00Z'});
function fixture({session=member(),access=active()}={}){
 const {document}=parseHTML(html);
 let authListener;
 const calls=[];
 const client={
  auth:{getSession:async()=>({data:{session}}),onAuthStateChange(fn){authListener=fn;}},
  rpc:async name=>{calls.push(name);return name==='get_my_supporter_benefits'?
    (typeof access==='function'?await access():{data:access}):{data:{}};}
 };
 new Function('window','document','setTimeout',source)({__fprSupabaseClient:client},document,setTimeout);
 return {
  document,calls,
  badge:document.querySelector('[data-home-member-badge]'),
  since:document.querySelector('[data-member-since]'),
  supporter:document.querySelector('[data-porch-supporter]'),
  auth(next){session=next;authListener(next?'SIGNED_IN':'SIGNED_OUT',next);},
  access(next){access=next;document.dispatchEvent(new document.defaultView.CustomEvent('fpr:membershipchange'));},
  go(page){document.dispatchEvent(new document.defaultView.CustomEvent('fpr:pagechange',{detail:{page}}));}
 };
}
Deno.test('shows signup year and active Porch Supporter under the existing account control on Home',async()=>{
 const f=fixture();await tick();
 assert.equal(f.since.textContent,'Member since 2026');
 assert.equal(f.badge.hidden,false);assert.equal(f.since.hidden,false);
 assert.equal(f.supporter.hidden,false);
 assert.equal(f.badge.previousElementSibling.id,'header-account-btn');
 assert.deepEqual(f.calls,['get_my_supporter_benefits','get_supporter_founding_offer']);
 f.go('community');assert.equal(f.badge.hidden,true);
 f.go('home');assert.equal(f.badge.hidden,false);
});
Deno.test('signed-out visitors never see the badge and make no entitlement request',async()=>{
 const f=fixture({session:null});await tick();
 assert.equal(f.badge.hidden,true);assert.equal(f.since.textContent,'');
 assert.deepEqual(f.calls,[]);
});
Deno.test('only current paid or no-charge access earns the Porch Supporter badge',async()=>{
 const f=fixture({access:active('paid')});await tick();assert.equal(f.supporter.hidden,false);
 for(const access of [active('admin'),active('sandbox'),active('trial'),
   {...active(),access_until:'2001-01-01'}, {...active(),can_write:false}, {},
   ()=>({error:new Error('network')})]){
  f.access(access);await tick();assert.equal(f.supporter.hidden,true);
  assert.equal(f.since.textContent,'Member since 2026');assert.equal(f.badge.hidden,false);
 }
 f.access(active());await tick();assert.equal(f.supporter.hidden,false);
});
Deno.test('stale entitlements cannot mark a different account or a signed-out visitor',async()=>{
 let resolve;
 const f=fixture({access:()=>new Promise(done=>{resolve=done;})});await tick();
 const resolveOld=resolve;
 f.auth(member('member-b','2024-09-05T19:00:00Z'));
 assert.equal(f.since.textContent,'Member since 2024');
 assert.equal(f.supporter.hidden,true);
 resolveOld({data:active()});await tick();
 assert.equal(f.supporter.hidden,true);
 f.auth(null);
 resolve({data:active()});await tick();
 assert.equal(f.badge.hidden,true);assert.equal(f.since.textContent,'');
});
Deno.test('missing or invalid signup date does not invent a year',async()=>{
 for(const date of ['', 'not-a-date']){
  const f=fixture({session:member('member-a',date),access:{}});
  await tick();assert.equal(f.since.textContent,'');assert.equal(f.badge.hidden,true);
 }
});
