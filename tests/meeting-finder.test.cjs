const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

async function check(){
  const finder = fs.readFileSync('meeting-finder.js','utf8');
  const simple = fs.readFileSync('simple-view.js','utf8');
  const loader = fs.readFileSync('section-maintenance.js','utf8');
  const html = fs.readFileSync('index.html','utf8');
  assert.doesNotMatch(finder,/localStorage|sessionStorage|indexedDB|navigator\.geolocation|\bfetch\s*\(|sendBeacon|XMLHttpRequest/);
  for(const target of ['https://aajapan.org/english/','https://najapan.org/english-information/','https://www.aabeijing.com/meetings/?tsml-day=any','https://aabangladesh.org/meeting.html','https://nadhaka.org/na-meetings/'])
    assert.ok(finder.includes(target), target);
  assert.match(finder,/e\.key === 'Enter' && !e\.isComposing && singleMatch/);
  assert.match(simple,/action==='meetings'\)go\('meetings','ms-find-title'\)/);
  assert.match(loader,/'simple-view\.js','meeting-finder\.js'/);
  assert.match(html,/data-nav="meetings" data-scroll-target="ms-find-title"/);
  assert.match(html,/href="tel:988"/);
  assert.match(html,/href="tel:911"/);

  const events = new Map(), stores = new Map(), deleted = [];
  let skip = 0, claim = 0, networkCalls = 0;
  stores.set('fpr-core-v43',new Map());
  stores.set('unrelated-cache',new Map());
  const Request = class { constructor(path,opts){this.url=new URL(path,'https://test.local/front-porch-recovery/').href;this.cache=opts?.cache;this.method='GET';} };
  const key = (r) => new URL(r.url).pathname;
  const caches = {
    keys:async()=>Array.from(stores.keys()),
    delete:async(name)=>{deleted.push(name);return stores.delete(name);},
    open:async name=>{
      if(!stores.has(name))stores.set(name,new Map());
      const store=stores.get(name);
      return {
        addAll:async reqs=>reqs.forEach(r=>{assert.equal(r.cache,'reload');store.set(key(r),new Response(r.url));}),
        match:async r=>store.get(key(r))
      };
    }
  };
  const self={location:{origin:'https://test.local'},addEventListener:(name,cb)=>events.set(name,cb),skipWaiting:async()=>{skip++;},clients:{claim:async()=>{claim++;}}};
  vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,caches,Request,URL,Response,fetch:async()=>{networkCalls++;throw Error('offline');}});
  const dispatch=async(name,data={})=>{let work;events.get(name)({...data,waitUntil:p=>work=p});await work;};
  await dispatch('install');
  assert.equal(skip,0);
  assert.ok(stores.has('fpr-core-v43'));
  assert.ok(stores.get('fpr-core-v44').has('/front-porch-recovery/meeting-finder.js'));
  await dispatch('message',{data:{type:'FPR_APPLY_UPDATE'}});
  assert.equal(skip,1);
  await dispatch('activate');
  assert.equal(claim,1);
  assert.deepEqual(deleted,['fpr-core-v43']);
  let response;
  events.get('fetch')({request:new Request('meeting-finder.js'),respondWith:p=>response=p});
  assert.equal(await (await response).text(),'https://test.local/front-porch-recovery/meeting-finder.js');
  assert.equal(networkCalls,0);
  console.log('PASS: both Find a Meeting shortcuts, no finder network/storage/GPS interfaces, v43 to v44 explicit upgrade, offline finder asset, existing emergency links, unrelated cache untouched.');
}
check().catch(err=>{console.error(err);process.exitCode=1;});
