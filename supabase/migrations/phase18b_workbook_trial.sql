-- Phase 18B: one explicit seven-day workbook trial per account. No billing changes.
-- Journal displays these same owner-only answers; no copies or duplicated records.
begin;
create table public.supporter_workbook_trials (
 user_id uuid primary key references auth.users(id) on delete cascade,
 started_at timestamptz not null default clock_timestamp(), ends_at timestamptz not null,
 check (ends_at = started_at + interval '168 hours')
);
alter table public.supporter_workbook_trials enable row level security;
revoke all on public.supporter_workbook_trials from public,anon,authenticated;
create trigger supporter_trial_maintenance before insert or update on public.supporter_workbook_trials
 for each statement execute function public.guard_section_maintenance_write('supporter');
-- Workbook-only overlay; does not grant the card collection or change billing state.
create function public.supporter_workbook_trial_entitlement()
returns jsonb language plpgsql volatile security definer set search_path=public,pg_temp as $$
declare entitlement jsonb; trial public.supporter_workbook_trials; current_time_utc timestamptz:=clock_timestamp();
begin
 if auth.uid() is null then raise exception 'Sign in required.' using errcode='42501';end if;
 entitlement:=public.supporter_workbook_entitlement();
 select * into trial from public.supporter_workbook_trials where user_id=auth.uid();
 entitlement:=entitlement || jsonb_build_object('trial_available',trial.user_id is null and not (entitlement->>'can_write')::boolean,
 'trial_started_at',trial.started_at,'trial_ends_at',trial.ends_at,'server_now',current_time_utc);
 if not (entitlement->>'can_write')::boolean and trial.ends_at>current_time_utc then
 entitlement:=entitlement || jsonb_build_object('can_write',true,'access_source','trial','access_until',trial.ends_at);end if;
 return entitlement;
end;$$;
revoke all on function public.supporter_workbook_trial_entitlement() from public,anon,authenticated;
create or replace function public.get_my_supporter_workbook()
returns jsonb language plpgsql volatile security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then raise exception 'Sign in required.' using errcode='42501';end if;
 return public.supporter_workbook_trial_entitlement() || jsonb_build_object('entries',
 coalesce((select jsonb_agg(jsonb_build_object('reflection_number',w.reflection_number,'answers',w.answers,
 'completed',w.completed,'version',w.version,'updated_at',w.updated_at) order by w.reflection_number)
 from public.supporter_workbook_answers w where w.user_id=auth.uid()),'[]'::jsonb));
end;$$;
create function public.start_my_supporter_workbook_trial()
returns jsonb language plpgsql volatile security definer set search_path=public,pg_temp as $$
declare caller uuid:=auth.uid(); trial_start timestamptz;
begin
 if caller is null then raise exception 'Sign in required.' using errcode='42501';end if;
 if not exists(select 1 from auth.users where id=caller and email_confirmed_at is not null) then
 raise exception 'Confirm your email before starting a trial.' using errcode='42501';end if;
 perform 1 from public.section_maintenance where section_key='supporter' for share;
 if not public.section_is_available('supporter') and not coalesce(public.is_admin(),false) then
 raise exception 'This section is under maintenance. Your trial has not started.' using errcode='55000';end if;
 if not (public.supporter_workbook_entitlement()->>'can_write')::boolean then
 trial_start:=clock_timestamp();
 insert into public.supporter_workbook_trials(user_id,started_at,ends_at) values(caller,trial_start,trial_start+interval '168 hours')
 on conflict(user_id) do nothing;end if;
 return public.get_my_supporter_workbook();
end;$$;
revoke all on function public.start_my_supporter_workbook_trial() from public,anon,authenticated;
grant execute on function public.start_my_supporter_workbook_trial() to authenticated;
create or replace function public.save_my_supporter_reflection(p_reflection integer,p_answers text[],p_completed boolean,p_version integer)
returns integer language plpgsql security definer set search_path=public,pg_temp
as $$
declare caller uuid:=auth.uid(); next_version integer;
begin
  if caller is null then raise exception 'Sign in required.' using errcode='42501';end if;
  -- Serialize access revocation and billing snapshot changes against this save.
  perform 1 from public.supporter_workbook_access where user_id=caller for update;
  perform 1 from public.membership_billing where user_id=caller for update;
  perform 1 from public.membership_live_billing where user_id=caller for update;
  perform 1 from public.supporter_workbook_trials where user_id=caller for update;
  if not (public.supporter_workbook_trial_entitlement()->>'can_write')::boolean then
    raise exception 'Workbook access is not active. Your saved answers remain available to you.' using errcode='42501';
  end if;
  if p_reflection is null or p_reflection not between 1 and 7 or p_version is null or p_version<0 or p_completed is null
    or p_answers is null or array_ndims(p_answers) is distinct from 1 or array_lower(p_answers,1) is distinct from 1
    or cardinality(p_answers)<>3 or array_position(p_answers,null) is not null
    or exists(select 1 from unnest(p_answers) a where char_length(a)>2000)
    or (p_completed and exists(select 1 from unnest(p_answers) a where btrim(a)='')) then
    raise exception 'Use three answers of up to 2,000 characters. Complete all three before marking this reflection complete.' using errcode='22023';
  end if;
  if p_version=0 then
    insert into public.supporter_workbook_answers(user_id,reflection_number,answers,completed)
      values(caller,p_reflection,p_answers,p_completed) on conflict do nothing returning version into next_version;
  else
    update public.supporter_workbook_answers set answers=p_answers,completed=p_completed,
      version=nextval('public.supporter_workbook_version_seq'),updated_at=now() where user_id=caller and reflection_number=p_reflection and version=p_version
      returning version into next_version;
  end if;
  if next_version is null then raise exception 'This reflection changed in another tab. Reload it before saving.' using errcode='40001';end if;
  return next_version;
end;
$$;

revoke all on function public.get_my_supporter_workbook(),public.save_my_supporter_reflection(integer,text[],boolean,integer) from public,anon,authenticated;
grant execute on function public.get_my_supporter_workbook(),public.save_my_supporter_reflection(integer,text[],boolean,integer) to authenticated;
commit;
-- Confirm payments stay closed; no identities or answers are returned here.
select checkout_enabled,benefits_enabled from public.membership_live_settings where singleton;
