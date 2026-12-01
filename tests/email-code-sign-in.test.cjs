const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(process.argv[2]||'index.html','utf8');
const start=source.indexOf('(function(){',source.lastIndexOf('/* ---------- Optional account sign-in (Phase 1) ----------'));
const end=source.indexOf('/* ---------- Community (Phase 6A)',start);
const account=source.slice(start,end);
assert.ok(start>=0&&end>start);

function harness(existing){
  let focused, now=1000;
  const elements=new Map();
  const create=id=>{
    if(elements.has(id))return elements.get(id);
    const events={},attrs={};
    const el={id,value:'',textContent:'',hidden:id==='account-modal'||id==='account-code-form',disabled:false,events,
      addEventListener(type,fn){(events[type]??=[]).push(fn)},
      async fire(type){for(const fn of events[type]||[])await fn({preventDefault(){}});await new Promise(setImmediate)},
      querySelector:create,querySelectorAll(s){return [create(s)]},
      focus(){focused=this},reset(){if(id==='account-code-form')create('account-code').value='';if(id==='account-signin-form'){create('account-email').value='';create('account-display-name').value='';}},
      setAttribute(k,v){attrs[k]=v},getAttribute(k){return attrs[k]},removeAttribute(k){delete attrs[k]},
      classList:{add(){},remove(){},toggle(){}},replaceChildren(){},removeAttribute(){},style:{}
    };
    el.removeAttribute=k=>delete attrs[k];
    elements.set(id,el);return el;
  };
  const key=(suffix)=>create('account-'+suffix);
  const signedIn=create('[data-account-view="signed-in"]');
  const signedOut=create('[data-account-view="signed-out"]');
  let session=existing||null;
  const data={requests:[],verifications:[],options:null,sendError:null,codeError:null};
  const chain=new Proxy({}, {get(_t,k){return k==='then'?(resolve)=>resolve({data:null,error:null}):()=>chain;}});
  let listener=()=>{};
  const client={auth:{
    getSession:async()=>({data:{session}}),
    onAuthStateChange(fn){listener=fn},
    async signInWithOtp(request){data.requests.push(request);return {error:data.sendError}},
    async verifyOtp(request){data.verifications.push(request);if(data.codeError instanceof Error)throw data.codeError;if(data.codeError)return {error:data.codeError}; session={user:{id:'mock-id',email:request.email}};listener('SIGNED_IN',session);return {data:{session},error:null}},
    async signOut(){session=null;listener('SIGNED_OUT',session)}
  },rpc:async()=>({data:null,error:null}),from:()=>chain};
  const window={location:{origin:'https://test.invalid',pathname:'/porch/'},supabase:{createClient(a,b,c){data.options=c.auth;return client}}};
  const document={documentElement:create('html'),getElementById:create,querySelector:create,querySelectorAll(s){return [create(s)]},addEventListener(){}};
  const ctx={window,document,CONFIG:{services:{supabaseUrl:'https://mock.invalid',supabaseAnonKey:'public-mock'}},
     setTimeout,clearTimeout,URLSearchParams,CustomEvent:function(){},Date:{now:()=>now}};
  vm.runInNewContext(account,ctx);
  return {key,create,signedIn,signedOut,data,advance(ms){now+=ms},focus:()=>focused?.id,session:()=>session};
}
function send(h){h.key('email').value='fictional@example.test';h.key('display-name').value='Fictional';return h.key('signin-form').fire('submit')}
function verify(h,code){h.key('code').value=code;return h.key('code-form').fire('submit')}
const plain=x=>JSON.parse(JSON.stringify(x));
test('send validation, recoverable send failure, resend and change email',async()=>{
 const h=harness();
 await h.create('mobile-account-btn').fire('click');
 await h.key('signin-form').fire('submit');
 assert.equal(h.data.requests.length,0);
 assert.match(h.key('email-error').textContent,/valid email/);
 h.data.sendError={code:'over_email_send_rate_limit'};
 await send(h);
 assert.match(h.key('status').textContent,/Could not send/);
 assert.ok(h.key('code-form').hidden);
 h.data.sendError=null;
 await send(h);
 assert.ok(!h.key('code-form').hidden);
 assert.deepEqual(plain(h.data.requests.at(-1)),{email:'fictional@example.test',options:{emailRedirectTo:'https://test.invalid/porch/auth-callback.html',data:{display_name:'Fictional'}}});
 assert.equal(h.focus(),'account-code');
 await h.key('code-resend').fire('click');
 assert.equal(h.data.requests.length,2);
 h.advance(61000);
 await h.key('code-resend').fire('click');
 assert.equal(h.data.requests.length,3);
 await h.key('code-back').fire('click');
 assert.ok(h.key('code-form').hidden);
 assert.equal(h.key('email').value,'fictional@example.test');
});
test('invalid, expired, offline and valid code; verified session restores and can sign out',async()=>{
 const h=harness();
 await h.create('mobile-account-btn').fire('click');
 await send(h);
 await verify(h,'abc');
 assert.equal(h.data.verifications.length,0);
 assert.match(h.key('status').textContent,/full sign-in code/);
 h.data.codeError={code:'otp_expired'};
 await verify(h,'654321');
 assert.match(h.key('status').textContent,/didn’t work/);
 h.data.codeError=Error('offline');
 await verify(h,'012345');
 assert.match(h.key('status').textContent,/Check your connection/);
 h.data.codeError=null;
 await verify(h,'012-345');
 assert.deepEqual(plain(h.data.verifications.at(-1)),{email:'fictional@example.test',token:'012345',type:'email'});
 assert.ok(!h.signedIn.hidden);
 assert.equal(h.key('email-display').textContent,'fictional@example.test');
 assert.equal(h.key('code').value,'');
 assert.deepEqual(plain(h.data.options),{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false});
 const reopened=harness(h.session());
 await reopened.create('mobile-account-btn').fire('click');
 assert.ok(!reopened.signedIn.hidden);
 assert.equal(reopened.data.requests.length,0);
 await reopened.create('[data-account-action="signout"]').fire('click');
 assert.ok(reopened.signedIn.hidden);
});

test('accepts the full eight-digit email code without dropping its leading zero',async()=>{
 const h=harness();
 await h.create('mobile-account-btn').fire('click');
 await send(h);
 await verify(h,'12345');
 await verify(h,'12345678901');
 assert.equal(h.data.verifications.length,0);
 await verify(h,'0123-4567');
 assert.deepEqual(plain(h.data.verifications.at(-1)),{email:'fictional@example.test',token:'01234567',type:'email'});
 assert.ok(!h.signedIn.hidden);
});
