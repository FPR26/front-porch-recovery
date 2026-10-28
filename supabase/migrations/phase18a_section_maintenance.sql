-- Section maintenance. Additive; all sections start AVAILABLE.
-- Apply once after the existing Phase 11/12/15 migrations. No historical migration replay.
begin;
create table public.section_maintenance (
 section_key text primary key,
 enabled boolean not null default false,
 message text not null default 'This section is under maintenance. Please check back soon.' check(char_length(message) between 1 and 500),
 version integer not null default 0 check(version>=0),
 updated_at timestamptz not null default now()
);
alter table public.section_maintenance enable row level security;
revoke all on public.section_maintenance from public,anon,authenticated;
insert into public.section_maintenance(section_key) values
 ('checkin'),('history'),('journal'),('weekly'),('milestones'),('progress'),('today'),('myrecovery'),('resources'),('recoveryplan'),('meetings'),('porch'),('books'),('shop'),('supporter'),('toolbox'),('daily'),('music'),('stories'),('about');
create table public.section_maintenance_history (
 id bigint generated always as identity primary key,
 section_key text not null references public.section_maintenance(section_key),
 enabled boolean not null,message text not null,version integer not null,
 changed_by uuid not null,changed_at timestamptz not null default now()
);
alter table public.section_maintenance_history enable row level security;
revoke all on public.section_maintenance_history from public,anon,authenticated;
create or replace function public.get_section_maintenance()
returns table(section_key text,enabled boolean,message text,version integer,updated_at timestamptz)
language sql stable security definer set search_path=public,pg_temp as $$
 select s.section_key,s.enabled,s.message,s.version,s.updated_at from public.section_maintenance s order by s.section_key;
$$;
revoke all on function public.get_section_maintenance() from public;
grant execute on function public.get_section_maintenance() to anon,authenticated,service_role;
create or replace function public.admin_set_section_maintenance(p_section text,p_enabled boolean,p_message text,p_version integer)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare current_row public.section_maintenance;clean_message text;
begin
 if auth.uid() is null or not coalesce(public.is_admin(),false) then raise exception 'Admin required.' using errcode='42501';end if;
 if p_enabled is null or p_version is null then raise exception 'Choose a section status.' using errcode='22023';end if;
 clean_message:=btrim(coalesce(p_message,''));
 if char_length(clean_message) not between 1 and 500 then raise exception 'Use a maintenance message of 1 to 500 characters.' using errcode='22023';end if;
 select * into current_row from public.section_maintenance where section_key=p_section for update;
 if not found then raise exception 'Unknown section. Essential pages cannot be closed.' using errcode='22023';end if;
 if current_row.version<>p_version then raise exception 'This setting changed. Reload before saving.' using errcode='40001';end if;
 update public.section_maintenance set enabled=p_enabled,message=clean_message,version=version+1,updated_at=now() where section_key=p_section;
 insert into public.section_maintenance_history(section_key,enabled,message,version,changed_by) values(p_section,p_enabled,clean_message,current_row.version+1,auth.uid());
end;
$$;
revoke all on function public.admin_set_section_maintenance(text,boolean,text,integer) from public,anon;
grant execute on function public.admin_set_section_maintenance(text,boolean,text,integer) to authenticated;
create or replace function public.section_is_available(p_section text)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select not coalesce((select enabled from public.section_maintenance where section_key=p_section),false);
$$;
revoke all on function public.section_is_available(text) from public;
grant execute on function public.section_is_available(text) to anon,authenticated,service_role;
create or replace function public.guard_section_maintenance_write()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare closed boolean;
begin
 if coalesce(public.is_admin(),false) then return null;end if;
 -- The row lock makes a confirmed maintenance switch wait for in-flight writes.
 select enabled into closed from public.section_maintenance where section_key=tg_argv[0] for share;
 if closed then raise exception 'This section is under maintenance. Please try again later.' using errcode='55000';end if;
 return null;
end;
$$;
revoke all on function public.guard_section_maintenance_write() from public,anon,authenticated;
-- BEFORE STATEMENT does not replace row values, RLS, ownership or existing RPC checks.
-- Deletes remain available for account cleanup and privacy; no data is removed by a switch.
do $$declare item text[];begin
 foreach item slice 1 in array array[
  ['community_posts','community'],['community_comments','community'],['community_reactions','community'],
  ['recovery_daily_logs','myrecovery'],['recovery_goals','myrecovery'],
  ['recovery_daily_reflections','daily'],['saved_daily_porch','daily'],
  ['recovery_plans','recoveryplan'],['recovery_toolbox_pins','toolbox'],
  ['recovery_support_items','meetings'],['recovery_support_checkins','meetings'],
  ['recovery_wins','milestones'],['recovery_weekly_reviews','weekly'],
  ['recovery_journal_entries','journal'],['supporter_workbook_answers','supporter'],['porch_stories','stories']
 ] loop
  execute format('create trigger section_maintenance_write before insert or update on public.%I for each statement execute function public.guard_section_maintenance_write(%L)',item[1],item[2]);
 end loop;
end$$;
-- Community is a maintenance section, but privacy controls and reports stay usable.
insert into public.section_maintenance(section_key) values('community');
commit;
