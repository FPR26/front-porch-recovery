import {createClient} from 'npm:@supabase/supabase-js@2.57.4';
import {makeSupporterMedallionHandler} from '../_shared/supporter-medallion-handler.mjs';
const url=Deno.env.get('SUPABASE_URL') || '';
const anon=Deno.env.get('SUPABASE_ANON_KEY') || '';
Deno.serve(makeSupporterMedallionHandler({
 async verifyAccess(header:string){
  if(!header.startsWith('Bearer '))return null;
  const client=createClient(url,anon,{global:{headers:{Authorization:header}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.auth.getUser(header.slice(7));
  if(error || !data.user)return null;
  const access=await client.rpc('get_my_supporter_benefits');
  if(access.error)throw Error('Access unavailable');
  return access.data;
 },
 async readCatalog(){
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await client.storage.from('porch-medallions').download('collection-v1.json');
  if(error)throw Error('Catalog unavailable');
  return data;
 }
}));
