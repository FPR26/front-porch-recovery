const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm');const {PGlite}=require(process.env.FPR_PGLITE_MODULE || '@electric-sql/pglite');
const root=require('node:path').resolve(__dirname,'..')+require('node:path').sep;
(async()=>{for(const file of ['index.html','admin.html'])for(const m of fs.readFileSync(root+file,'utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
const db=new PGlite();const a='00000000-0000-0000-0000-000000000001',b='00000000-0000-0000-0000-000000000002',c='00000000-0000-0000-0000-000000000003',pa='10000000-0000-0000-0000-000000000001',pb='10000000-0000-0000-0000-000000000002',pc='10000000-0000-0000-0000-000000000003';
await db.exec(`create schema auth;create role anon;create role authenticated;create role service_role;create table auth.users(id uuid primary key,email_confirmed_at timestamptz);create table public.profiles(id uuid primary key references auth.users(id),public_id uuid unique,display_name text,handle text,created_at timestamptz default now());create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function public.is_admin() returns boolean language sql as $$select auth.uid()='${a}'::uuid$$;grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;`);
for(const [id,publicId,name]of [[a,pa,'Admin'],[b,pb,'Member One'],[c,pc,'Member Two']]){await db.query('insert into auth.users values($1,now())',[id]);await db.query('insert into profiles(id,public_id,display_name) values($1,$2,$3)',[id,publicId,name]);}
await db.exec(fs.readFileSync(root+'supabase/migrations/phase12b_supporter_sandbox.sql','utf8'));
await db.exec(fs.readFileSync(root+'supabase/migrations/phase12c_supporter_workbook.sql','utf8'));
await db.exec(fs.readFileSync(root+'supabase/migrations/phase12d_workbook_sandbox_access.sql','utf8'));
await db.exec(fs.readFileSync(root+'supabase/migrations/phase14a_supporter_benefits.sql','utf8'));
await db.exec(fs.readFileSync(root+'supabase/migrations/phase15a_production_membership.sql','utf8'));

await db.exec(fs.readFileSync(root+'supabase/migrations/phase11j_journal_v1.sql','utf8'));
for(const table of ['community_posts','community_comments','community_reactions','recovery_daily_logs','recovery_goals','recovery_daily_reflections','saved_daily_porch','recovery_plans','recovery_toolbox_pins','recovery_support_items','recovery_support_checkins','recovery_wins','recovery_weekly_reviews','porch_stories'])await db.exec('create table public.'+table+'(id uuid primary key)');
await db.exec(fs.readFileSync(root+'supabase/migrations/phase18a_section_maintenance.sql','utf8'));
await db.exec(fs.readFileSync(root+'supabase/migrations/phase18b_workbook_trial.sql','utf8'));
await db.exec(fs.readFileSync(root+'supabase/migrations/phase19a_founding_supporters.sql','utf8'));
const as=async id=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated');};
const offer=async()=>(await db.query('select get_supporter_founding_offer() v')).rows[0].v;
const claim=async()=>(await db.query('select claim_my_founding_supporter_year() v')).rows[0].v;
await as(b);assert.equal((await offer()).enrollment_open,false);await assert.rejects(claim(),/closed/);await assert.rejects(db.query('select admin_set_supporter_founding_offer(true)'),/Admin/);
await as(a);await db.query('select admin_set_supporter_founding_offer(true)');await as(b);const first=await claim();assert.equal(Date.parse(first.access_until)-Date.parse(first.claimed_at),365*86400000);assert.equal((await claim()).access_until,first.access_until);
assert.equal((await db.query('select get_my_supporter_benefits() v')).rows[0].v.can_write,true);assert.equal((await db.query('select get_my_supporter_workbook() v')).rows[0].v.can_write,true);assert.equal((await offer()).claim_count,null);
await assert.rejects(db.query('select * from supporter_founding_claims'),/permission denied/);await assert.rejects(db.query('update supporter_founding_settings set enrollment_open=false'),/permission denied/);
await as(a);assert.equal((await offer()).claim_count,1);await db.query('select admin_set_supporter_founding_offer(false)');await as(b);assert.equal((await claim()).access_until,first.access_until);assert.equal((await db.query('select get_my_supporter_benefits() v')).rows[0].v.can_write,true);
await as(c);assert.equal((await offer()).claimed_at,null);await assert.rejects(claim(),/closed/);
await as(a);await db.query('select admin_set_supporter_founding_offer(true)');await db.query("select admin_set_section_maintenance('supporter',true,'Paused',0)");await as(c);await assert.rejects(claim(),/maintenance/);
await as(a);await db.query("select admin_set_section_maintenance('supporter',false,'Open',1)");await db.exec('reset role');await db.query('update auth.users set email_confirmed_at=null where id=$1',[c]);await as(c);await assert.rejects(claim(),/Confirm your email/);
await as(a);await db.query('select admin_set_supporter_access($1,0)',[pb]);await as(b);await claim();assert.equal((await db.query('select get_my_supporter_benefits() v')).rows[0].v.can_write,false); // Repeat claim cannot undo revocation.
await db.exec('reset role');assert.equal((await db.query('select count(*) n from supporter_founding_claims')).rows[0].n,1);assert.deepEqual((await db.query('select checkout_enabled,benefits_enabled from membership_live_settings')).rows[0],{checkout_enabled:false,benefits_enabled:false});
await db.query("select set_config('request.jwt.claim.sub','',false)");await db.exec('set role anon');assert.equal((await offer()).claimed_at,null);await assert.rejects(claim(),/permission denied/);await assert.rejects(db.query('select admin_set_supporter_founding_offer(true)'),/permission denied/);
await db.close();console.log('PASS founding enrollment: closed defaults, admin control, confirmed opt-in, 365-day once-only claim, full benefits, close preserves claims, revocation cannot be bypassed, private records, maintenance and billing gates.');
})().catch(e=>{console.error(e);process.exitCode=1});

