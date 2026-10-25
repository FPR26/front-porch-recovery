export const home='https://fpr26.github.io/front-porch-recovery/';
export const webhookURL='https://ptmazxslypzslhhcqudn.supabase.co/functions/v1/stripe-live-webhook';
export const events=['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','customer.subscription.paused','customer.subscription.resumed','invoice.paid','invoice.payment_failed','invoice.payment_action_required','invoice.voided','invoice.marked_uncollectible'];
const marker='fpr-production-preparation-v1';
function need(value,message){if(!value)throw Error(message)}
function live(object,prefix){need(object?.livemode===true && object.id?.startsWith(prefix),'Live object validation failed')}
async function one(call,path,predicate){const page=await call('GET',path,{limit:100});need(page.has_more===false,'Catalog is too large for automatic preparation; no first-page assumptions are allowed');const matches=page.data.filter(predicate);need(matches.length<=1,'Duplicate preparation objects need review');return matches[0]}
export async function prepare({call,state={},persist=async()=>{},closed,progress=()=>{}}){
 need(await closed(),'Production processing must still be disabled before preparation');
 const account=await call('GET','/account');need(account?.id?.startsWith('acct_'),'Stripe account could not be verified');
 need(account.charges_enabled===true && account.payouts_enabled===true,'Stripe account activation or payouts are not ready; no catalog changes made');
 need(!state.account || state.account===account.id,'Checkpoint belongs to a different Stripe account');
 state.account=account.id;await persist(state);
 const tagged=o=>o.metadata?.fpr_setup===marker;
 progress('Preparing the live product');
 let product=await one(call,'/products',tagged);
 if(!product)product=await call('POST','/products',{name:'Porch Supporter',description:'Seven private workbook reflections and six celebration-card designs. Existing recovery tools remain free.','metadata[fpr_setup]':marker},'product');
 live(product,'prod_');need(product.active===true,'Prepared product is archived');state.product=product.id;await persist(state);
 const prices=await call('GET','/prices',{product:product.id,limit:100});need(prices.has_more===false,'Price list needs review');
 state.prices={};
 for(const [plan,amount,interval] of [['monthly',300,'month'],['yearly',2500,'year']]){
  const matches=prices.data.filter(p=>tagged(p)&&p.metadata.fpr_plan===plan);need(matches.length<=1,'Duplicate plan prices need review');let price=matches[0];
  if(!price)price=await call('POST','/prices',{product:product.id,currency:'usd',unit_amount:amount,'recurring[interval]':interval,'recurring[interval_count]':1,'recurring[usage_type]':'licensed','metadata[fpr_setup]':marker,'metadata[fpr_plan]':plan},'price-'+plan);
  live(price,'price_');need(price.product===product.id && price.active===true && price.currency==='usd' && price.unit_amount===amount && price.recurring?.interval===interval && price.recurring.interval_count===1 && price.recurring.usage_type==='licensed','Existing price differs from the approved plan');
  state.prices[plan]=price.id;await persist(state);
 }
 progress('Preparing period-end cancellation and invoice management');
 let portal=await one(call,'/billing_portal/configurations',tagged);
 if(!portal)portal=await call('POST','/billing_portal/configurations',{
  'business_profile[headline]':'Front Porch Recovery membership','business_profile[privacy_policy_url]':home+'#privacy','business_profile[terms_of_service_url]':home+'#terms',default_return_url:home+'#supporter',
  'features[customer_update][enabled]':true,'features[customer_update][allowed_updates][]':'email','features[invoice_history][enabled]':true,'features[payment_method_update][enabled]':true,
  'features[subscription_cancel][enabled]':true,'features[subscription_cancel][mode]':'at_period_end','features[subscription_cancel][proration_behavior]':'none','features[subscription_cancel][cancellation_reason][enabled]':false,'features[subscription_cancel][cancellation_reason][options][0]':'unused','features[subscription_cancel][cancellation_reason][options][1]':'other',
  'features[subscription_update][enabled]':false,'login_page[enabled]':false,'metadata[fpr_setup]':marker},'portal-v3-two-reasons');
 live(portal,'bpc_');need(portal.active===true && portal.features?.subscription_cancel?.enabled===true && portal.features.subscription_cancel.mode==='at_period_end' && portal.features.subscription_cancel.proration_behavior==='none' && portal.features.subscription_update?.enabled===false && portal.features.invoice_history?.enabled===true && portal.features.payment_method_update?.enabled===true && portal.login_page?.enabled===false && portal.features.customer_update?.enabled===true && portal.features.customer_update.allowed_updates?.includes('email') && portal.default_return_url===home+'#supporter' && portal.business_profile?.privacy_policy_url===home+'#privacy' && portal.business_profile?.terms_of_service_url===home+'#terms','Existing portal settings need review');
 state.portal=portal.id;await persist(state);
 progress('Preparing the separate live webhook, then disabling delivery');
 let webhook=await one(call,'/webhook_endpoints',o=>o.url===webhookURL);
 if(webhook){live(webhook,'we_');need(webhook.id===state.webhook && /^whsec_[A-Za-z0-9]+$/.test(state.webhookSecret||''),'Existing webhook signing secret is not in the protected checkpoint; recover it securely in Stripe before continuing');}
 else{
  const data={url:webhookURL,api_version:'2025-09-30.clover',description:'FPR production preparation — checkout remains closed','metadata[fpr_setup]':marker};events.forEach((e,i)=>data['enabled_events['+i+']']=e);
  webhook=await call('POST','/webhook_endpoints',data,'webhook');live(webhook,'we_');need(/^whsec_[A-Za-z0-9]+$/.test(webhook.secret||''),'Stripe did not return a signing secret');
  state.webhook=webhook.id;state.webhookSecret=webhook.secret;
  try{await persist(state)}catch{
   try{await call('POST','/webhook_endpoints/'+webhook.id,{disabled:true},'disable-webhook')}catch{throw Error('Protected checkpoint failed and webhook disable could not be confirmed; inspect the live Stripe destination')}
   throw Error('Protected checkpoint failed; webhook delivery was disabled. Recover its signing secret securely before retrying');
  }
 }
 if(webhook.status!=='disabled')webhook=await call('POST','/webhook_endpoints/'+webhook.id,{disabled:true},'disable-webhook');
 webhook=await call('GET','/webhook_endpoints/'+webhook.id);
 need(webhook.status==='disabled','Webhook delivery could not be disabled; inspect the live Stripe destination before retrying');
 need(webhook.api_version==='2025-09-30.clover' && webhook.enabled_events?.length===events.length && events.every(e=>webhook.enabled_events.includes(e)),'Existing webhook configuration differs; manual review required');
 need(await closed(),'Closed deployment changed during preparation; do not upload configuration');
 state.prepared=true;await persist(state);progress('Live objects prepared; checkout and processing remain closed');
 return {STRIPE_LIVE_PRODUCT_ID:state.product,STRIPE_LIVE_MONTHLY_PRICE_ID:state.prices.monthly,STRIPE_LIVE_YEARLY_PRICE_ID:state.prices.yearly,STRIPE_LIVE_PORTAL_CONFIGURATION_ID:state.portal,STRIPE_LIVE_WEBHOOK_SECRET:state.webhookSecret,FPR_MEMBERSHIP_LIVE_ENABLED:'false'};
}
