export function makeSupporterMedallionHandler({verifyAccess,readCatalog,now=Date.now}){
 const origin='https://fpr26.github.io';
 const headers={'Content-Type':'application/json','Cache-Control':'private, no-store','Vary':'Origin, Authorization','Access-Control-Allow-Origin':origin,'X-Content-Type-Options':'nosniff'};
 const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
 return async req=>{
  if(req.headers.get('origin') && req.headers.get('origin')!==origin)return json({error:'Origin not allowed.'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'}});
  if(req.method!=='POST')return json({error:'Use POST.'},405);
  // Request intentionally has no input: never reveal the badge being made or the member's recovery date.
  try{
   if(Number(req.headers.get('content-length') || 0)>0)return json({error:'Send no request body.'},400);
   if(req.body){
    const reader=req.body.getReader();
    const first=await reader.read();
    if(!first.done){await reader.cancel();return json({error:'Send no request body.'},400);}
   }
   const access=await verifyAccess(req.headers.get('authorization') || '');
   if(!access)return json({error:'Sign in required.'},401);
   if(access.can_write!==true || !['paid','no_charge','promo'].includes(access.access_source) || !(Date.parse(access.access_until)>now())){
    return json({error:'Active Porch Supporter access is required.'},403);
   }
   const catalog=await readCatalog();
   if(!(catalog instanceof Blob) || catalog.size<1 || catalog.size>5000000)throw Error('Catalog unavailable');
   return new Response(catalog,{headers});
  }catch{return json({error:'The medallions are unavailable. The free badges are still available.'},503);}
 };
}
