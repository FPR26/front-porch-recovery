const backend='https://ptmazxslypzslhhcqudn.supabase.co',site='https://fpr26.github.io/front-porch-recovery/',key='sb_publishable_1_TI_W8Zuk9319d-akZYrw_uAEVBtz8';
const headers={apikey:key,'Content-Type':'application/json'},checks=[];
async function check(name,fn){try{await fn();checks.push({name,passed:true});}catch(e){checks.push({name,passed:false,reason:e.message});}}
const expect=(value,message)=>{if(!value)throw Error(message);};
async function get(url,options={}){return await fetch(url,{...options,signal:AbortSignal.timeout(15000)});}
await check('Public maintenance status exposes 21 sections, all available',async()=>{const r=await get(backend+'/rest/v1/rpc/get_section_maintenance',{method:'POST',headers,body:'{}'});expect(r.ok,'Status HTTP '+r.status);const rows=await r.json();expect(rows.length===21 && rows.every(row=>row.enabled===false),'Expected 21 available sections');expect(rows.every(row=>!('changed_by' in row) && !('user_id' in row)),'Unexpected private field');});
await check('Anonymous callers cannot edit maintenance settings',async()=>{const r=await get(backend+'/rest/v1/rpc/admin_set_section_maintenance',{method:'POST',headers,body:JSON.stringify({p_section:'home',p_enabled:false,p_message:'Availability check',p_version:0})});expect(r.status===401 || r.status===403,'Expected permission denial, got '+r.status);});
if(!process.argv.includes('--backend-only')){
 await check('Published app includes maintenance routing',async()=>{const r=await get(site+'?maintenance-check='+Date.now());expect(r.ok,'App HTTP '+r.status);const text=await r.text();expect(text.includes('section-maintenance.js') && text.includes('id="page-maintenance"'),'Maintenance app not published yet');});
 await check('Published admin includes section controls',async()=>{const r=await get(site+'admin.html?maintenance-check='+Date.now());const text=await r.text();expect(r.ok && text.includes('section-maintenance-controls') && text.includes('admin-section-maintenance.js'),'Admin controls not published yet');});
 for(const name of ['section-maintenance.js','admin-section-maintenance.js'])await check('Published asset '+name,async()=>{const r=await get(site+name);expect(r.ok,'Asset HTTP '+r.status);expect((await r.text()).includes('FPRMaintenance'),'Wrong asset');});
}
console.log(JSON.stringify({scope:'No settings changed, no member writes or payments',checks,passed:checks.every(c=>c.passed)},null,2));if(checks.some(c=>!c.passed))process.exitCode=1;
