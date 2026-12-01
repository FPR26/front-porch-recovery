const origin='https://fpr26.github.io';
export function makeAnnualGuideHandler({verifyAccess,readGuide}){
 return async function(req){
  const supplied=req.headers.get('origin');
  const cors=supplied===origin?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{};
  const headers={'Cache-Control':'private, no-store',...cors};
  if(supplied && supplied!==origin)return new Response(null,{status:403,headers});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,
   'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info'}});
  if(req.method!=='POST')return new Response(null,{status:405,headers});
  const auth=req.headers.get('authorization') || '';
  if(!/^Bearer \S+$/.test(auth))return new Response(null,{status:401,headers});
  try{
   const access=await verifyAccess(auth);
   if(!access)return new Response(null,{status:401,headers});
   if(access.eligible!==true || access.available!==true)return new Response(null,{status:403,headers});
   const pdf=await readGuide();
   if(!pdf?.size || new TextDecoder().decode(await pdf.slice(0,5).arrayBuffer())!=='%PDF-')throw Error('Guide unavailable');
   return new Response(pdf,{headers:{...headers,'Content-Type':'application/octet-stream',
    'Content-Disposition':'attachment; filename="Early-Sobriety-Survival-Guide.pdf"','X-Content-Type-Options':'nosniff'}});
  }catch{return new Response(null,{status:503,headers});}
 };
}
