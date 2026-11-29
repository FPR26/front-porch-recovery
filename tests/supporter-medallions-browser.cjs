// Requires Playwright and a running local static server; never calls the production backend.
const {chromium}=require(process.env.FPR_PLAYWRIGHT || 'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base=process.env.FPR_TEST_URL || 'http://127.0.0.1:8876/';
const member={user:{id:'mock-user'},access_token:'mock-token'};
const canned=process.env.FPR_TEST_CATALOG?JSON.parse(fs.readFileSync(process.env.FPR_TEST_CATALOG,'utf8')):{version:1,images:{'years-5-plus':fs.readFileSync('badge-built-this-recovery-thumb.jpg').toString('base64')}};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.FPR_TEST_CHROME || undefined,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await context.addInitScript(()=>localStorage.setItem('fpr_milestone_date','2016-01-18'));
  await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await context.route('**/functions/v1/supporter-medallions',r=>{
   assert.equal(r.request().method(),'POST');assert.equal(r.request().postData(),null);
   assert.equal(r.request().headers().authorization,'Bearer mock-token');
   return r.fulfill({json:canned, headers:{'access-control-allow-origin':'*'}});
  });
  const mod=fs.readFileSync('supporter-medallions.js','utf8');
  await context.route(base+'supporter-medallions.js',r=>r.fulfill({contentType:'text/javascript',body:
   `window.fixture = {session:${JSON.stringify(member)},allowed:true,hooks:[]}; Object.defineProperty(window,'__fprSupabaseClient',{value:{auth:{getSession:async()=>({data:{session:fixture.session}}),onAuthStateChange:f=>fixture.hooks.push(f)},rpc:async()=>({data:{can_write:fixture.allowed,access_source:'no_charge',access_until:'2099-01-01'}})}, configurable:true});\n`+mod}));
  const page=await context.newPage();await page.goto(base);
  await page.evaluate(()=>{const s=FPRMilestones.savedStart(),ms=FPRMilestones.compute(s,FPRMilestones.todayYMD()).all.find(m=>m.unit==='year'&&m.n===10);FPRBadgeUI.openPicker(ms);});
  const med=page.getByRole('button',{name:'Porch Supporter medallion · 10 Years'});
  await med.waitFor();
  assert.equal(await page.locator('.ms-pick-option:visible').count(),4);
  await med.click();
  await page.locator('.ms-preview-img:visible').waitFor({timeout:8000}).catch(async e=>{console.error(await page.locator('.ms-preview-status').textContent());throw e;});
  assert.ok(await page.getByRole('button',{name:'Save / Download'}).isVisible());
  if(process.env.FPR_TEST_PREVIEW)await page.locator('.ms-preview-img').screenshot({path:process.env.FPR_TEST_PREVIEW});
  await page.evaluate(()=>{fixture.session=null;fixture.hooks.forEach(f=>f('SIGNED_OUT',null));});
  await page.locator('.ms-pick-option:visible').first().waitFor();
  assert.equal(await med.count(),0);
  assert.equal(await page.locator('.ms-preview-img').getAttribute('src'),null);
  console.log('PASS: real mobile badge picker retains four free designs; member creates ten-year medallion, and sign-out discards it.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
