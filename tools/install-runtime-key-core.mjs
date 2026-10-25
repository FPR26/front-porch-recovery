function need(value,message){if(!value)throw Error(message)}
export async function validateRuntimeKey({key,state,get,closed,progress=()=>{}}){
 need(/^rk_live_[A-Za-z0-9]+$/.test(key),'Use a restricted LIVE application key beginning rk_live_, not the setup key or a full-access secret key');
 need(state?.prepared===true && state.uploaded===true,'Complete the disabled live preparation first');
 need(await closed(),'Production processing and checkout must still be disabled');
 const product=await get('/products/'+state.product);need(product.id===state.product && product.livemode===true && product.active===true,'Prepared live product is not accessible with this key');
 for(const [plan,amount,interval] of [['monthly',300,'month'],['yearly',2500,'year']]){
  const p=await get('/prices/'+state.prices[plan]);need(p.id===state.prices[plan] && p.product===state.product && p.livemode===true && p.active===true && p.currency==='usd' && p.unit_amount===amount && p.recurring?.interval===interval && p.recurring.interval_count===1 && p.recurring.usage_type==='licensed','The approved '+plan+' price could not be verified');
 }
 const portal=await get('/billing_portal/configurations/'+state.portal);need(portal.id===state.portal && portal.livemode===true && portal.active===true && portal.features?.subscription_cancel?.enabled===true && portal.features.subscription_cancel.mode==='at_period_end' && portal.features.subscription_update?.enabled===false,'Prepared portal is not accessible or its cancellation settings changed');
 for(const [resource,query] of [['/customers',{limit:1}],['/subscriptions',{limit:1,'expand[0]':'data.latest_invoice'}],['/invoices',{limit:1}],['/checkout/sessions',{limit:1}]]){
  const page=await get(resource,query);need(Array.isArray(page?.data),'Read permission could not be verified for '+resource);
  need(page.data.every(o=>o.livemode===true),'Unexpected test-mode data in production');
 }
 progress('Live catalog, portal and billing read access verified without creating customers or transactions');
 need(await closed(),'Closed deployment changed; configuration upload was not authorized');
 return {STRIPE_LIVE_SECRET_KEY:key,FPR_MEMBERSHIP_LIVE_ENABLED:'false'};
}
