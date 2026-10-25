// Only fixed request field names and allowlisted Stripe error identifiers may be printed.
export function preparationError({status,method,resource,fields,payload,requestId}){
 const error=payload?.error||{},codes=new Set(['parameter_missing','parameter_unknown','resource_missing','url_invalid','invalid_integer','idempotency_key_in_use','permission_missing','secret_key_required','api_key_expired','invalid_api_key']);
 const types=new Set(['invalid_request_error','authentication_error','permission_error','rate_limit_error','api_error','idempotency_error']);
 const allowed=new Set();
 for(const field of fields){let current=field;allowed.add(current);while(current.includes('[')){current=current.slice(0,current.lastIndexOf('['));allowed.add(current)}}
 const parts=['Stripe '+method+' '+resource.replace(/\/we_[A-Za-z0-9_]+$/,'/:id')+' failed (HTTP '+status+')'];
 if(types.has(error.type))parts.push('type='+error.type);
 if(codes.has(error.code))parts.push('code='+error.code);
 if(allowed.has(error.param))parts.push('field='+error.param);
 if(/^req_[A-Za-z0-9]{1,80}$/.test(requestId||''))parts.push('request='+requestId);
 return Error(parts.join('; ')+'. No credential or raw Stripe message is printed.');
}
