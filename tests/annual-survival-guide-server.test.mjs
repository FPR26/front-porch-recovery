import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeAnnualGuideHandler} from '../supabase/functions/_shared/annual-survival-guide-handler.mjs';
test('only verified annual members receive fixed PDF bytes, not a reusable URL',async()=>{
 let reads=0;
 const handle=makeAnnualGuideHandler({
   verifyAccess:async header=>header==='Bearer annual'?{available:true,eligible:true}:header==='Bearer monthly'?{available:true,eligible:false}:null,
   readGuide:async()=>{reads++; return new Blob(['%PDF-private-fixture']);}
 });
 const req=(auth,origin='https://fpr26.github.io',method='POST')=>new Request('https://example.test',{method,headers:{origin,...(auth?{authorization:'Bearer '+auth}:{})},...(method==='POST'?{body:JSON.stringify({path:'other',plan:'yearly'})}:{})});
 assert.equal((await handle(req(null))).status,401);
 assert.equal((await handle(req('unknown'))).status,401);
 assert.equal((await handle(req('monthly'))).status,403);
 assert.equal((await handle(req('annual','https://other.invalid'))).status,403);
 assert.equal((await handle(req('annual','https://fpr26.github.io','GET'))).status,405);
 assert.equal((await handle(req(null,'https://fpr26.github.io','OPTIONS'))).status,204);
 assert.equal(reads,0);
 const res=await handle(req('annual'));
 assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'private, no-store');
 assert.match(res.headers.get('content-disposition'),/Early-Sobriety-Survival-Guide.pdf/);
 assert.equal(await res.text(),'%PDF-private-fixture');assert.equal(reads,1);
});
test('never return a missing, invalid, or non-PDF file',async()=>{
 for(const body of [null,new Blob([]),new Blob(['<html>not the PDF</html>'])]){
  const h=makeAnnualGuideHandler({verifyAccess:async()=>({available:true,eligible:true}),readGuide:async()=>body});
  assert.equal((await h(new Request('https://example.test',{method:'POST',headers:{authorization:'Bearer annual'}}))).status,503);
 }
});
