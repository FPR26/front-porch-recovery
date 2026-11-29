import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
import {makeSupporterMedallionHandler} from '../supabase/functions/_shared/supporter-medallion-handler.mjs';
const active={can_write:true,access_source:'no_charge',access_until:'2099-01-01'};
const url='https://fpr26.github.io';
const req=(headers={},options={})=>new Request(url,{method:'POST',headers:{origin:url,...headers},...options});
test('edge gate re-authenticates on every call and reads art only for active support',async()=>{
 let access=active,loadCount=0;
 const handler=makeSupporterMedallionHandler({verifyAccess:async token=>token==='Bearer ok'?access:null,
  readCatalog:async()=>{loadCount++;return new Blob(['{"version":1,"images":{}}']);}});
 assert.equal((await handler(req())).status,401);
 for(const state of [{...active,access_source:'trial'},{...active,access_source:'admin'},{...active,access_source:'sandbox'},{...active,access_until:'2024-01-01'},{...active,can_write:false}]){
  access=state;assert.equal((await handler(req({authorization:'Bearer ok'}))).status,403);
 }
 access=active;
 const response=await handler(req({authorization:'Bearer ok'}));
 assert.equal(response.status,200);assert.match(response.headers.get('Cache-Control'),/private, no-store/);
 assert.equal((await response.json()).version,1);
 const emptyStream=new ReadableStream({start(controller){controller.close();}});
 assert.equal((await handler(req({authorization:'Bearer ok'},{body:emptyStream,duplex:'half'}))).status,200);
 access={...active,access_source:'paid'};
 assert.equal((await handler(req({authorization:'Bearer ok'}))).status,200);
 access=null;
 assert.equal((await handler(req({authorization:'Bearer ok'}))).status,401);
 assert.equal(loadCount,3);
});
test('edge accepts no milestone information and denies foreign origins',async()=>{
 const handler=makeSupporterMedallionHandler({verifyAccess:()=>active,readCatalog:()=>{throw Error('private failure');}});
 assert.equal((await handler(req({origin:'https://elsewhere.invalid'}))).status,403);
 assert.equal((await handler(req({authorization:'Bearer ok'},{body:JSON.stringify({milestone:15})}))).status,400);
 const error=await handler(req({authorization:'Bearer ok'}));
 assert.equal(error.status,503);assert.doesNotMatch(await error.text(),/private failure/);
});
test('all existing milestone types are mapped, and later years reuse one image',()=>{
 const window={};vm.runInNewContext(fs.readFileSync('supporter-medallions.js','utf8'),{window});
 const {keyFor}=window.FPRSupporterMedallions;
 for(const [unit,values] of Object.entries({day:[30,60,90],month:[6,9,18],year:[1,2,3,4,5]}))
  for(const n of values)assert.equal(keyFor({unit,n,reached:true}),n===5 && unit==='year'?'years-5-plus':unit+'s-'+n);
 for(const n of [5,6,10,42])assert.equal(keyFor({unit:'year',n,reached:true}),'years-5-plus');
 for(const ms of [{unit:'day',n:7,reached:true},{unit:'day',n:90,reached:false},{unit:'year',n:5.5,reached:true}])assert.equal(keyFor(ms),null);
});
test('render sends an identical empty request for every year and paints the number locally',async()=>{
 let user='test-user';
 const calls=[],labels=[];
 const client={auth:{getSession:async()=>({data:{session:{user:{id:user},access_token:'test-token'}}})}};
 const ctx={drawImage(){},measureText(){return {width:200}},strokeText(n){labels.push(n)},fillText(){},createLinearGradient(){return {addColorStop(){}}}};
 class Image{set src(_){queueMicrotask(()=>this.onload())}}
 const window={};vm.runInNewContext(fs.readFileSync('supporter-medallions.js','utf8'),{window,URL,Image,document:{createElement:()=>({getContext:()=>ctx})}});
 const render=window.FPRSupporterMedallions.render;
 const fetcher=async (url,args)=>{calls.push({url,args});return {ok:true,json:async()=>({version:1,images:{'years-5-plus':'YWJjZA=='}})};};
 const options={client,session:{access_token:'test-token',user:{id:user}},url:'https://project.supabase.co',anonKey:'public',fetcher};
 for(const n of [5,10]) await render({...options,milestone:{unit:'year',n,reached:true,date:'NEVER-SEND'}});
 assert.deepEqual(calls[0],calls[1]);
 assert.equal(calls[0].args.body,undefined);
 assert.equal(calls[0].args.cache,'no-store');
 assert.deepEqual(labels,['5','10']);
 user='new-user';
 await assert.rejects(render({...options,milestone:{unit:'year',n:6,reached:true}}));
});
