import {createClient} from 'npm:@supabase/supabase-js@2.57.4';
import {makeAnnualGuideHandler} from '../_shared/annual-survival-guide-handler.mjs';
const env=(name:string)=>Deno.env.get(name) || '';
const options={auth:{persistSession:false,autoRefreshToken:false}};
Deno.serve(makeAnnualGuideHandler({
 async verifyAccess(header:string){
  const caller=createClient(env('SUPABASE_URL'),env('SUPABASE_ANON_KEY'),{...options,global:{headers:{Authorization:header}}});
  const {data,error}=await caller.auth.getUser(header.slice(7));
  if(error || !data.user?.email_confirmed_at)return null;
  const status=await caller.rpc('get_annual_guide_status');
  if(status.error)throw Error('Guide status unavailable');
  return status.data;
 },
 async readGuide(){
  const service=createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'),options);
  const {data,error}=await service.storage.from('porch-annual-guide').download('early-sobriety-survival-guide.pdf');
  if(error)throw Error('Guide unavailable');
  return data;
 }
}));
