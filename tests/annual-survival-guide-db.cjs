const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {PGlite}=require(process.env.FPR_PGLITE_MODULE || '@electric-sql/pglite');
const sql=file=>fs.readFileSync(path.join(__dirname,'../supabase/migrations',file),'utf8');
(async()=>{
 const db=new PGlite();
 const annual='00000000-0000-0000-0000-000000000001',monthly='00000000-0000-0000-0000-000000000002',guest='00000000-0000-0000-0000-000000000003',token='00000000-0000-0000-0000-000000000004';
 await db.exec(`create schema auth;create schema storage;create role anon;create role authenticated;create role service_role;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz);
 create table public.profiles(id uuid primary key references auth.users(id),public_id uuid unique,display_name text,handle text,created_at timestamptz default now());
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create function public.is_admin() returns boolean language sql as $$select false$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit integer,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema auth,storage to authenticated,anon;
 grant select,insert,update,delete on storage.objects to authenticated,anon;
 create policy permissive_fixture on storage.objects for all to authenticated,anon using (true) with check(true);
 insert into auth.users values('${annual}',now()),('${monthly}',now()),('${guest}',now());`);
 for(const f of ['phase12b_supporter_sandbox.sql','phase12c_supporter_workbook.sql','phase12d_workbook_sandbox_access.sql','phase14a_supporter_benefits.sql','phase15a_production_membership.sql','phase21a_annual_survival_guide.sql'])await db.exec(sql(f));
 const as=async(role,id='')=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);if(role)await db.exec('set role '+role);};
 const status=async()=> (await db.query('select public.get_annual_guide_status() value')).rows[0].value;
 assert.deepEqual(await status(),{available:false,eligible:false});
 await db.exec("insert into storage.objects values('porch-annual-guide','early-sobriety-survival-guide.pdf'),('avatars','public-example')");
 const save=(id,plan)=>db.query("select public.save_membership_live_plan_snapshot($1,$2,'sub-verified','active',now()+interval '1 year',false,$3)",[id,token,plan]);
 for(const [id,plan] of [[annual,'yearly'],[monthly,'monthly']]){
  await db.query('select public.claim_membership_live_billing($1,$2)',[id,token]);
  await db.query('update public.membership_live_billing set customer_id=$1 where user_id=$1',[id]);
  await save(id,plan);
 }
 await as('authenticated',annual);assert.deepEqual(await status(),{available:true,eligible:false});
 await as(null);await db.exec('update public.membership_live_settings set benefits_enabled=true');
 for(const [role,id,eligible] of [['anon','',false],['authenticated',guest,false],['authenticated',monthly,false],['authenticated',annual,true]]){
  await as(role,id);assert.deepEqual(await status(),{available:true,eligible});
  const result=await db.query('select bucket_id from storage.objects');assert.deepEqual(result.rows,[{bucket_id:'avatars'}]);
  await assert.rejects(db.query("insert into storage.objects values('porch-annual-guide','other.pdf')"),/row-level security/);
  await assert.rejects(save(annual,'yearly'),/permission denied/);
 }
 await as(null);await db.query("update public.membership_live_billing set access_until=now()-interval '1 hour' where user_id=$1",[annual]);
 await as('authenticated',annual);assert.equal((await status()).eligible,false);
 await as(null);await save(annual,'yearly');
 await db.query('update auth.users set email_confirmed_at=null where id=$1',[annual]);
 await as('authenticated',annual);assert.equal((await status()).eligible,false);
 await as(null);await db.query('update auth.users set email_confirmed_at=now() where id=$1',[annual]);
 await db.query("select public.save_membership_live_snapshot($1,$2,'new-monthly','active',now()+interval '1 month',false)",[annual,token]);
 await as('authenticated',annual);assert.equal((await status()).eligible,false);
 await as(null);await save(annual,'yearly');
 await db.exec("update storage.buckets set public=true where id='porch-annual-guide'");
 await as('authenticated',annual);assert.deepEqual(await status(),{available:false,eligible:false});
 await db.close();console.log('PASS: annual-only verified entitlement and private storage, including closed, expired, unsigned, and legacy snapshot cases');
})().catch(error=>{console.error(error);process.exitCode=1;});
