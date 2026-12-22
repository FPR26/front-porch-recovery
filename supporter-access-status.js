/* Access labels are metadata only; workbook answers are never requested here. */
(function(){
 const client=window.__fprSupabaseClient,nodes=Array.from(document.querySelectorAll('[data-supporter-access-status]'));
 const account=document.getElementById('header-account-btn'),home=document.getElementById('page-home');
 if(!nodes.length && !account)return;

 // The header badge is private to this browser session and only appears on Home.
 const badge=account && home ? mountBadge(account) : null;
 let epoch=0,identity=null,year='',accessUntil=0,onHome=!!home?.classList.contains('active');
 const show=text=>nodes.forEach(node=>node.textContent=text);
 function mountBadge(button){
  const header=button.closest('.header-inner');
  const group=document.createElement('div'),status=document.createElement('div');
  const since=document.createElement('span'),supporter=document.createElement('span');
  group.className='fpr-home-account';status.className='fpr-home-member-badge';status.hidden=true;
  status.dataset.homeMemberBadge='';since.dataset.memberSince='';supporter.dataset.porchSupporter='';
  since.hidden=true;supporter.hidden=true;supporter.textContent='Porch Supporter';
  status.append(since,supporter);button.before(group);group.append(button,status);
  const style=document.createElement('style');
  style.textContent=`
    .fpr-home-account{display:flex;flex-direction:column;align-items:flex-end;min-width:0}
    .fpr-home-member-badge{display:flex;flex-direction:column;align-items:flex-end;gap:2px;margin:0 6px 3px;color:var(--sage-text);font-size:.72rem;font-weight:600;line-height:1.2;white-space:nowrap}
    .fpr-home-member-badge [data-porch-supporter]{border:1px solid #ddbd8b;background:#f9ecd6;color:#613e19;padding:2px 6px;border-radius:999px;font-weight:700}
    .fpr-home-member-badge[hidden],.fpr-home-member-badge [hidden]{display:none}
    @media(max-width:599px){
      .header-inner.fpr-member-badge-visible .header-cta{display:none}
      .header-inner.fpr-member-badge-visible .brand-name{white-space:normal;overflow-wrap:normal}
    }
  `;
  document.head.append(style);
  return {header,status,since,supporter};
 }
 function paintBadge(){
  if(!badge)return;
  const active=accessUntil>Date.now();
  badge.since.textContent=year?'Member since '+year:'';
  badge.since.hidden=!year;
  badge.supporter.hidden=!active;
  badge.status.hidden=!onHome || !identity || (!year && !active);
  badge.header?.classList.toggle('fpr-member-badge-visible',!badge.status.hidden);
 }
 function useSession(session){
  const user=session?.user,next=user?.id || null,changed=next!==identity;
  if(changed){identity=next;accessUntil=0;}
  const signup=user?.created_at?new Date(user.created_at):null;
  year=identity && signup && Number.isFinite(signup.getTime())?String(signup.getUTCFullYear()):'';
  paintBadge();
  return changed;
 }
 async function refresh(){
  const seq=++epoch;
  try{
   if(!client)throw Error('unavailable');
   const session=await client.auth.getSession();
   if(seq!==epoch)return;
   if(session.error)throw session.error;
   useSession(session.data?.session);
   if(!identity){show('Sign in to check your supporter access. Free recovery tools remain available.');return;}
   const [access,founding]=await Promise.all([client.rpc('get_my_supporter_benefits'),client.rpc('get_supporter_founding_offer')]);
   if(seq!==epoch)return;
   if(access.error)throw access.error;
   const data=access.data || {},end=data.access_until?new Date(data.access_until).toLocaleDateString():null;
   accessUntil=data.can_write && ['no_charge','paid','promo'].includes(data.access_source)?Date.parse(data.access_until)||0:0;
   paintBadge();
   if(data.can_write && data.access_source==='sandbox'){show('Test access only'+(end?' · Through '+end:'')+'. No paid membership is active.');return;}
   if(data.can_write && data.access_source==='admin'){show('Administrator access · Workbook and card collection available.');return;}
   if(data.can_write){const isFounding=!founding.error && Date.parse(founding.data?.access_until)>Date.now() && data.access_source==='no_charge';show('Porch Supporter active · '+(isFounding?'Free founding year':data.access_source==='paid'?'Paid membership':data.access_source==='promo'?'Free promo year':'No-charge access')+(end?' · Through '+end:'')+'. Workbook and card collection included.');}
   else show('Full supporter access is not active. The workbook preview and your free recovery tools remain available.');
  }catch(_){
   if(seq===epoch){accessUntil=0;paintBadge();show('Could not confirm supporter access. Reopen Account or the workbook when connected to refresh.');}
  }
 }
 client?.auth.onAuthStateChange((_event,session)=>{
  if(useSession(session)){
   ++epoch;show(identity?'Checking supporter access…':'Sign in to check your supporter access.');
   // No RPC inside the Supabase auth callback.
   if(identity)setTimeout(refresh,0);
  }
 });
 document.addEventListener('fpr:pagechange',e=>{
  onHome=e.detail?.page==='home';paintBadge();
  if(['home','workbook','supporter'].includes(e.detail?.page) && identity)refresh();
 });
 document.addEventListener('fpr:membershipchange',refresh);
 document.querySelectorAll('[data-account-action="open"]').forEach(button=>button.addEventListener('click',refresh));
 refresh();
})();
