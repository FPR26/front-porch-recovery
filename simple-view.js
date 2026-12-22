/* Front Porch's optional Simple view. Only the display preference stays on this device. */
(function(){
 'use strict';
 const home=document.getElementById('page-home');
 if(!home || home.querySelector('.fpr-simple-shell'))return;
 const key='fpr-simple-view-v1';
 const params=new URL(window.location.href);
 const isDirect=params.searchParams.get('view')==='simple';
 function readPref(){try{return localStorage.getItem(key)==='simple';}catch(_){return false;}}
 function savePref(value){try{localStorage.setItem(key,value?'simple':'full');}catch(_){}}

 const mount=home.querySelector('#fpr-simple-mount');
 const host=mount || document.createElement('div');
 const initial=host.querySelector('#fpr-simple-initial');
 host.className='fpr-simple-host';
 // Fixed markup only. No user details, credentials or private plan data go here.
 if(initial){ initial.className='fpr-simple-shell'; }
 else host.insertAdjacentHTML('beforeend',`
  ${mount ? '' : `<div class="fpr-simple-launch"><button type="button" data-porch-action="simple"><span aria-hidden="true">✦</span> Open Simple view</button><span>Three choices. No searching through menus.</span></div>`}
  <div class="fpr-simple-shell" hidden>
   <div class="fpr-simple-brand"><img src="icon-192.png" alt="" width="43" height="43"><div><strong>Front Porch Recovery</strong><span>One Honest Day at a Time</span></div></div>
   <section data-porch-screen="home" aria-labelledby="fpr-simple-title">
    <div class="fpr-simple-hero"><span class="fpr-simple-kicker">Simple view</span><h1 tabindex="-1" id="fpr-simple-title">What do you<br>need right now?</h1><p>Pick one thing. That’s enough.</p></div>
    <div class="fpr-simple-actions">
     <button type="button" class="fpr-simple-choice fpr-simple-main" data-porch-action="support"><span class="fpr-simple-icon" aria-hidden="true">✦</span><span><strong>I need support now</strong><small>Reach someone, find a meeting, or take a pause.</small></span><span class="fpr-simple-arrow" aria-hidden="true">›</span></button>
     <button type="button" class="fpr-simple-choice" data-porch-action="checkin"><span class="fpr-simple-icon" aria-hidden="true">✓</span><span><strong>Check in</strong><small>Notice how you’re doing. No pressure.</small></span><span class="fpr-simple-arrow" aria-hidden="true">›</span></button>
     <button type="button" class="fpr-simple-choice" data-porch-action="next"><span class="fpr-simple-icon" aria-hidden="true">→</span><span><strong>Find my next step</strong><small>Open my plan or start with one small step.</small></span><span class="fpr-simple-arrow" aria-hidden="true">›</span></button>
    </div>
    <div class="fpr-simple-tail"><span>These tools are free.</span><button type="button" class="fpr-simple-link" data-porch-action="full">Browse the full app</button></div>
   </section>
   <section data-porch-screen="support" aria-labelledby="fpr-simple-support-title" hidden>
    <button type="button" class="fpr-simple-link fpr-simple-back" data-porch-action="home">‹ Back to Simple view</button>
    <div class="fpr-simple-hero"><span class="fpr-simple-kicker">Support now</span><h1 tabindex="-1" id="fpr-simple-support-title">You don’t have to<br>do this alone.</h1><p>Choose what feels doable right now. No sign-in or payment needed.</p></div>
    <div class="fpr-simple-actions">
     <button type="button" class="fpr-simple-choice fpr-simple-main" data-porch-action="reach"><span class="fpr-simple-icon" aria-hidden="true">✦</span><span><strong>Reach out to someone</strong><small>Pick a trusted person to call or text.</small></span><span class="fpr-simple-arrow" aria-hidden="true">›</span></button>
     <button type="button" class="fpr-simple-choice" data-porch-action="meetings"><span class="fpr-simple-icon" aria-hidden="true">≈</span><span><strong>Find a meeting</strong><small>See online and local options.</small></span><span class="fpr-simple-arrow" aria-hidden="true">›</span></button>
     <button type="button" class="fpr-simple-choice" data-porch-action="ground"><span class="fpr-simple-icon" aria-hidden="true">○</span><span><strong>Take a quiet minute</strong><small>Open a simple grounding exercise.</small></span><span class="fpr-simple-arrow" aria-hidden="true">›</span></button>
    </div>
    <div class="fpr-simple-emergency"><strong>Need urgent help?</strong><button type="button" class="fpr-simple-link" data-porch-action="crisis">See crisis and emergency options</button></div>
   </section>
   <section data-porch-screen="next" aria-labelledby="fpr-simple-next-title" hidden>
    <button type="button" class="fpr-simple-link fpr-simple-back" data-porch-action="home">‹ Back to Simple view</button>
    <div class="fpr-simple-hero"><span class="fpr-simple-kicker">One small step</span><h1 tabindex="-1" id="fpr-simple-next-title">Just the next thing.</h1><p>You don’t have to figure out the whole day right now.</p></div>
    <div class="fpr-simple-actions">
     <button type="button" class="fpr-simple-choice fpr-simple-main" data-porch-action="support"><span class="fpr-simple-icon" aria-hidden="true">✦</span><span><strong>I need support now</strong><small>Reach someone, find a meeting, or take a pause.</small></span><span class="fpr-simple-arrow" aria-hidden="true">›</span></button>
     <button type="button" class="fpr-simple-choice" data-porch-action="ground"><span class="fpr-simple-icon" aria-hidden="true">○</span><span><strong>Take a quiet minute</strong><small>Start by noticing what’s around you.</small></span><span class="fpr-simple-arrow" aria-hidden="true">›</span></button>
     <button type="button" class="fpr-simple-choice" data-porch-action="plan" hidden><span class="fpr-simple-icon" aria-hidden="true">→</span><span><strong>Open my plan</strong><small>See the steps you saved for yourself.</small></span><span class="fpr-simple-arrow" aria-hidden="true">›</span></button>
    </div>
   </section>
  </div>`);
 if(!mount)home.prepend(host);
 const s=document.createElement('style');
 s.textContent=`
  .fpr-simple-host [hidden]{display:none!important}
  .fpr-simple-launch{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:10px 16px;background:#e5eddf;color:#244637;border-bottom:1px solid #d7e0d2;font-size:.84rem}
  .fpr-simple-launch button{font:inherit;font-weight:750;color:#fffdf1;background:#244637;border:none;border-radius:999px;min-height:44px;padding:7px 15px}
  .fpr-simple-launch button span{color:#f8d990;margin-right:5px}
  #page-home.fpr-simple-expanded > :not(.fpr-simple-host),#page-home.fpr-simple-expanded .fpr-simple-launch{display:none!important}
  body.fpr-simple-active{background:#f6f3e9}
  body.fpr-simple-active header.site,body.fpr-simple-active footer{display:none}
  .fpr-simple-host .fpr-simple-shell{width:min(100%,450px);margin:auto;padding:20px 22px 22px;color:#1b3328;background:#f6f3e9}
  .fpr-simple-brand{display:flex;align-items:center;gap:10px;border-bottom:1px solid #d8d9c9;padding:1px 0 15px}
  .fpr-simple-brand img{height:43px;width:43px;border-radius:9px;flex:none}
  .fpr-simple-brand strong{display:block;font:700 clamp(16px,4.8vw,20px)/1.1 Georgia,serif}
  .fpr-simple-brand span{font-size:12px;color:#516357}
  .fpr-simple-hero{margin-top:16px;padding:17px 17px 15px;border-radius:20px;background:#e4eddf;border:1px solid #d6e2d1}
  .fpr-simple-kicker{font-size:.69rem;font-weight:750;letter-spacing:.16em;text-transform:uppercase;color:#526451}
  .fpr-simple-hero h1{font:400 clamp(1.8rem,8.5vw,2.15rem)/1.05 Georgia,serif;letter-spacing:-.028em;margin:6px 0 8px;color:#1b3328}
  .fpr-simple-hero h1:focus{outline:none}
  .fpr-simple-hero p{margin:0;color:#445a4e;font-size:.94rem}
  .fpr-simple-actions{display:grid;gap:9px;margin:13px 0}
  .fpr-simple-choice{width:100%;min-height:70px;display:flex;align-items:center;gap:11px;text-align:left;border-radius:16px;background:#fffefa;border:1px solid #d7dacb;color:#1b3328;padding:10px 11px;font:inherit}
  .fpr-simple-main{background:#244637;border-color:#244637;color:#fffdf1}
  .fpr-simple-choice strong{display:block;font-size:1.04rem;line-height:1.16;margin-bottom:4px}
  .fpr-simple-choice small{display:block;font-size:.79rem;line-height:1.3;color:#53675b}.fpr-simple-main small{color:#e2ecdb}
  .fpr-simple-icon{flex:none;width:33px;height:33px;border-radius:10px;display:grid;place-items:center;background:#eaf0e4}
  .fpr-simple-main .fpr-simple-icon{background:#41604e;color:#f8d990}
  .fpr-simple-arrow{margin-left:auto;color:#53695a;font-size:1.4rem;line-height:1}.fpr-simple-main .fpr-simple-arrow{color:#f8dfae}
  .fpr-simple-link{min-height:44px;border:0;background:none;color:#1b3328;text-align:left;text-decoration:underline;text-underline-offset:3px;padding:6px 0;font:inherit;font-weight:700}
  .fpr-simple-host button:focus-visible{outline:3px solid #9b5e24;outline-offset:3px}
  .fpr-simple-tail{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px 10px;border-top:1px solid #d8d9c9;margin-top:13px;padding-top:4px;font-size:.81rem}
  .fpr-simple-back{font-size:.85rem}
  .fpr-simple-back + .fpr-simple-hero{margin-top:0}
  .fpr-simple-emergency{background:#efe8d8;border:1px solid #ded2ba;border-radius:13px;padding:8px 11px 3px;font-size:.83rem;color:#513e27}
  .fpr-simple-emergency strong{display:block}
  .fpr-simple-return{padding:6px 18px;background:#e5eddf;color:#1b3328;border-bottom:1px solid #d7e0d2}
  .fpr-simple-return[hidden]{display:none!important}
  #fpr-simple-reach,#fpr-simple-ground,#fpr-simple-crisis{scroll-margin-top:120px}
 `;
 if(!initial)document.head.append(s);
 const back=document.createElement('div');
 back.className='fpr-simple-return';
 back.hidden=true;
 const backButton=document.createElement('button');
 backButton.type='button';backButton.className='fpr-simple-link';backButton.textContent='‹ Back to Simple view';
 back.append(backButton);
 document.querySelector('header.site')?.after(back);
 const fullButton=host.querySelector('[data-porch-action="simple"]');
 fullButton.disabled=false;
 const shell=host.querySelector('.fpr-simple-shell');
 const plan=host.querySelector('[data-porch-action="plan"]');
 let simple=readPref() || isDirect, onHome=home.classList.contains('active'), returning=false;

 // Anchor directly to the existing public sections instead of copying crisis content.
 const rough=document.getElementById('page-roughday');
 const anchors=[
  ['reach', rough?.querySelector('#roughday-reach-out')?.closest('.form-card')],
  ['ground', [...(rough?.querySelectorAll('.form-card') || [])].find(n=>n.querySelector('h3')?.textContent.trim()==='Get grounded')],
  ['crisis', rough?.querySelector('.crisis-box')]
 ];
 const supportTargets={reach:'roughday-reach-out',ground:'roughday-grounding',crisis:'roughday-crisis-options'};
 for(const [name,node] of anchors){if(node && !document.getElementById(supportTargets[name])){node.id=node.id || 'fpr-simple-'+name;supportTargets[name]=node.id;node.tabIndex=-1;}}

 function repaint(){
  const active=simple && onHome;
  shell.hidden=!simple;
  home.classList.toggle('fpr-simple-expanded',simple);
  document.body.classList.toggle('fpr-simple-active',active);
  back.hidden=!(simple && !onHome && returning);
 }

 function screen(name,focus=true){
  for(const item of shell.querySelectorAll('[data-porch-screen]'))item.hidden=item.dataset.porchScreen!==name;
  if(focus){
   window.scrollTo(0,0);
   shell.querySelector('[data-porch-screen="'+name+'"] h1')?.focus({preventScroll:true});
  }
 }

 function go(route,anchor){
  if(typeof window.goTo!=='function')return;
  returning=true;
  window.goTo(route,anchor && document.getElementById(anchor)?{scrollTarget:anchor}:{});
  if(!anchor)requestAnimationFrame(()=>{
   const title=document.querySelector('.page.active h1');
   if(title){if(!title.hasAttribute('tabindex'))title.tabIndex=-1;title.focus({preventScroll:true});}
  });
 }

 function toFull(){
  simple=false;returning=false;savePref(false);
  const current=new URL(window.location.href);
  if(current.searchParams.get('view')==='simple'){
   current.searchParams.delete('view');
   try{history.replaceState(null,'',current);}catch(_){}
  }
  window.goTo?.('home',{historyMode:'replace'});
  repaint();window.scrollTo(0,0);fullButton.focus({preventScroll:true});
 }

 backButton.addEventListener('click',()=>{window.goTo?.('home');screen('home');});
 document.addEventListener('fpr:pagechange',e=>{
  onHome=e.detail?.page==='home';
  repaint();
  if(onHome && simple){
   const current=e.detail?.simpleScreen;
   screen(current==='support'||current==='next'?current:'home',Boolean(current));
   returning=false;
  } else if(simple && !onHome){returning=true;repaint();}
 });

 const client=window.__fprSupabaseClient;
 let seenAuth=false;
 if(client?.auth){
  client.auth.onAuthStateChange((_event,session)=>{seenAuth=true;plan.hidden=!session?.user;});
  client.auth.getSession().then(r=>{if(!seenAuth)plan.hidden=!r.data?.session?.user;}).catch(()=>{});
 }
 host.addEventListener('click',e=>{
  const action=e.target.closest('[data-porch-action]')?.dataset.porchAction;
  if(action==='support')e.preventDefault();
  if(action==='simple'){simple=true;savePref(true);repaint();screen('home');}
  else if(action==='full')toFull();
  else if(['support','home','next'].includes(action)){
   if(typeof window.goTo==='function'){window.goTo('home',{simpleScreen:action});if(action==='home')screen('home');}
   else screen(action);
  }
  else if(['reach','ground','crisis'].includes(action))go('roughday',supportTargets[action]);
  else if(action==='plan' && !plan.hidden)go('recoveryplan');
  else if(action==='meetings')go('meetings','ms-find-title');
  else if(action==='checkin')go(action);
 });
 if(simple && onHome){
  const saved=history.state?.fprRoute;
  if(saved?.hash===location.hash && ['support','next'].includes(saved.simpleScreen)) screen(saved.simpleScreen,false);
 }
 repaint();
 document.documentElement.classList.remove('fpr-simple-before-ready');
})();
