import {test} from 'node:test';import assert from 'node:assert/strict';import {prepare,events,webhookURL,home} from '../tools/prepare-live-membership-core.mjs';
function fixture(){const objects={products:[],prices:[],portal:[],hooks:[]},posts=[],snapshots=[];const state={};let failDisable=false;
 const call=async(method,path,data={},idempotency)=>{
  if(path==='/account')return {id:'acct_fixture',charges_enabled:true,payouts_enabled:true};
  const group=path.startsWith('/products')?'products':path.startsWith('/prices')?'prices':path.startsWith('/billing_portal')?'portal':'hooks';
  const list=objects[group];if(method==='GET')return path.startsWith('/webhook_endpoints/')?structuredClone(list.find(o=>path.endsWith('/'+o.id))):{data:structuredClone(list),has_more:false};
  posts.push({path,data,idempotency});let object;
  if(group==='products')object={id:'prod_fixture',livemode:true,active:true,metadata:{fpr_setup:data['metadata[fpr_setup]']}};
  if(group==='prices')object={id:'price_'+data['metadata[fpr_plan]'],livemode:true,active:true,product:data.product,currency:data.currency,unit_amount:data.unit_amount,recurring:{interval:data['recurring[interval]'],interval_count:1,usage_type:'licensed'},metadata:{fpr_setup:data['metadata[fpr_setup]'],fpr_plan:data['metadata[fpr_plan]']}};
  if(group==='portal'){const options=Object.entries(data).filter(([key])=>/^features\[subscription_cancel\]\[cancellation_reason\]\[options\]\[\d+\]$/.test(key)).map(([,value])=>value);assert(options.length>=2,'Stripe requires at least two cancellation reasons even when disabled');assert.deepEqual(options,['unused','other']);assert.equal(data['features[subscription_cancel][cancellation_reason][enabled]'],false)}
  if(group==='portal')object={id:'bpc_fixture',livemode:true,active:true,metadata:{fpr_setup:data['metadata[fpr_setup]']},default_return_url:home+'#supporter',business_profile:{privacy_policy_url:home+'#privacy',terms_of_service_url:home+'#terms'},features:{customer_update:{enabled:true,allowed_updates:['email']},subscription_cancel:{enabled:true,mode:'at_period_end',proration_behavior:'none'},subscription_update:{enabled:false},invoice_history:{enabled:true},payment_method_update:{enabled:true}},login_page:{enabled:false}};
  if(group==='hooks'){
   if(path!== '/webhook_endpoints'){if(failDisable)throw Error('Simulated interruption');list[0].status='disabled';return structuredClone(list[0])}
   object={id:'we_fixture',livemode:true,url:webhookURL,api_version:data.api_version,enabled_events:[...events],status:'enabled',secret:'whsec_fixture'};
  }
  list.push(object);return structuredClone(object);
 };
 return {objects,posts,snapshots,state,call,closed:async()=>true,persist:async s=>snapshots.push(structuredClone(s)),failDisable(){failDisable=true},resume(){failDisable=false}};
}
test('preparation fixes catalog and portal, disables webhook and never enables production',async()=>{
 const f=fixture(),settings=await prepare(f);assert.equal(settings.FPR_MEMBERSHIP_LIVE_ENABLED,'false');assert.equal(settings.STRIPE_LIVE_SECRET_KEY,undefined);assert.equal(f.objects.hooks[0].status,'disabled');assert.equal(f.posts.length,6);
 const monthly=f.posts.find(p=>p.data.unit_amount===300),yearly=f.posts.find(p=>p.data.unit_amount===2500);assert.equal(monthly.data['recurring[interval]'],'month');assert.equal(yearly.data['recurring[interval]'],'year');
 const portal=f.posts.find(p=>p.path.includes('billing_portal'));assert.equal(portal.data['features[subscription_update][enabled]'],false);assert.equal(portal.data['features[subscription_cancel][mode]'],'at_period_end');
 assert(f.posts.every(p=>!/(customers|subscriptions|checkout|payment_intents|refunds)/.test(p.path)));assert(f.snapshots.some(s=>s.webhookSecret==='whsec_fixture' && !s.prepared));
});
test('re-running preparation reuses all created objects',async()=>{const f=fixture();await prepare(f);const before=f.posts.length;await prepare(f);assert.equal(f.posts.length,before)});
test('disabled-state and account mismatches stop before any Stripe writes',async()=>{
 const closed=fixture();closed.closed=async()=>false;await assert.rejects(prepare(closed),/must still be disabled/);assert.equal(closed.posts.length,0);
 const wrong=fixture();wrong.state.account='acct_other';await assert.rejects(prepare(wrong),/different Stripe account/);assert.equal(wrong.posts.length,0);
 const inactive=fixture(),call=inactive.call;inactive.call=async(...args)=>args[1]==='/account'?{id:'acct_fixture',charges_enabled:false,payouts_enabled:false}:call(...args);await assert.rejects(prepare(inactive),/not ready/);assert.equal(inactive.posts.length,0);
});
test('existing wrong prices and portal settings are not silently changed',async()=>{
 const f=fixture();await prepare(f);f.objects.prices[0].unit_amount=999;const before=f.posts.length;await assert.rejects(prepare(f),/differs/);assert.equal(f.posts.length,before);
 const p=fixture();await prepare(p);p.objects.portal[0].features.subscription_cancel.mode='immediately';const writes=p.posts.length;await assert.rejects(prepare(p),/portal settings/);assert.equal(p.posts.length,writes);
});
test('webhook interruption preserves a resumable signing-secret checkpoint',async()=>{
 const f=fixture();f.failDisable();await assert.rejects(prepare(f),/interruption/);assert.equal(f.state.webhookSecret,'whsec_fixture');assert(f.snapshots.some(s=>s.webhookSecret==='whsec_fixture'));f.resume();await prepare(f);assert.equal(f.objects.hooks.length,1);assert.equal(f.objects.hooks[0].status,'disabled');
});
test('unknown existing webhook secret and truncated catalog stop safely',async()=>{
 const f=fixture();f.objects.hooks.push({id:'we_existing',livemode:true,url:webhookURL});await assert.rejects(prepare(f),/signing secret/);assert(!f.posts.some(p=>p.path==='/webhook_endpoints'));
 const truncated=fixture(),call=truncated.call;truncated.call=async(...args)=>args[1]==='/products'?{data:[],has_more:true}:call(...args);await assert.rejects(prepare(truncated),/too large/);assert.equal(truncated.posts.length,0);
});

test('lost closed state prevents returning an upload configuration',async()=>{const f=fixture();let checks=0;f.closed=async()=>++checks===1;await assert.rejects(prepare(f),/changed during preparation/);assert.equal(f.objects.hooks[0].status,'disabled');assert.notEqual(f.state.prepared,true)});

test('failed protected storage triggers webhook disable before stopping',async()=>{const f=fixture(),persist=f.persist;f.persist=async s=>{if(s.webhookSecret)throw Error('Disk unavailable');return persist(s)};await assert.rejects(prepare(f),/checkpoint failed/);assert.equal(f.objects.hooks[0].status,'disabled');assert.notEqual(f.state.prepared,true)});
