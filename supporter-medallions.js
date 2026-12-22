/* The optional supporter art is shared across all milestones in one private request.
   Only the device knows which design and year are used. */
(function(){
 const ids={'day:30':'days-30','day:60':'days-60','day:90':'days-90',
  'month:6':'months-6','month:9':'months-9','month:18':'months-18',
  'year:1':'years-1','year:2':'years-2','year:3':'years-3','year:4':'years-4'};
 function keyFor(m){
  if(!m || m.reached!==true || !Number.isSafeInteger(m.n))return null;
  return m.unit==='year' && m.n>=5 ? 'years-5-plus':ids[m.unit+':'+m.n] || null;
 }
 async function identity(client){
  if(!client)return null;
  const {data,error}=await client.auth.getSession();
  return !error && data?.session?.user?.id && data.session.access_token ? data.session : null;
 }
 async function canAccess(client,session){
  if(!session)return false;
  const {data,error}=await client.rpc('get_my_supporter_benefits');
  return !error && data?.can_write===true && ['no_charge','paid','promo'].includes(data.access_source) && Date.parse(data.access_until)>Date.now();
 }
 async function render({client,session,milestone,url,anonKey,fetcher=window.fetch.bind(window)}){
  const key=keyFor(milestone);
  if(!key || !session?.access_token)throw Error('Unavailable');
  const target=new URL('/functions/v1/supporter-medallions',url);
  const result=await fetcher(target.href,{method:'POST',cache:'no-store',redirect:'error',credentials:'omit',headers:{authorization:'Bearer '+session.access_token,apikey:anonKey}});
  if(!result.ok)throw Error('Unavailable');
  const catalog=await result.json(),art=catalog?.images?.[key];
  if(catalog?.version!==1 || typeof art!=='string' || art.length>440000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(art))throw Error('Unavailable');
  const img=await new Promise((resolve,reject)=>{
   const img=new Image();
   img.onload=()=>resolve(img);img.onerror=reject;img.src='data:image/jpeg;base64,'+art;
  });
  if((await identity(client))?.user?.id!==session.user.id)throw Error('Unavailable');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1254;
  const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,1254,1254);
  if(key==='years-5-plus')drawYear(ctx,milestone.n);
  return canvas;
 }
 function drawYear(ctx,n){
  const num=String(n),x=625,y=426,max=485;
  let size=340;
  ctx.font='700 '+size+'px "FPR Cinzel", Georgia, serif';
  const width=ctx.measureText(num).width;
  if(width>max){size*=max/width;ctx.font='700 '+size+'px "FPR Cinzel", Georgia, serif';}
  ctx.textBaseline='alphabetic';ctx.textAlign='center';ctx.lineJoin='round';
  ctx.shadowColor='#32190c';ctx.shadowBlur=8;ctx.shadowOffsetY=6;
  ctx.lineWidth=9;ctx.strokeStyle='#493017';ctx.strokeText(num,x,y);
  const gold=ctx.createLinearGradient(0,y-size,0,y);
  gold.addColorStop(0,'#fff1c7');gold.addColorStop(0.54,'#f2c671');gold.addColorStop(1,'#c58c3b');
  ctx.fillStyle=gold;ctx.fillText(num,x,y);
 }
 window.FPRSupporterMedallions={keyFor,identity,canAccess,render};
})();
