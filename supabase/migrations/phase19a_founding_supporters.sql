-- Founding supporter enrollment: opt-in, 365 days, no billing changes.
begin;
create table public.supporter_founding_settings (
 singleton boolean primary key default true check(singleton),
 enrollment_open boolean not null default false,
 updated_at timestamptz not null default now()
);
insert into public.supporter_founding_settings(singleton) values(true);
create table public.supporter_founding_claims (
 user_id uuid primary key references auth.users(id) on delete cascade,
 claimed_at timestamptz not null,
 access_until timestamptz not null,
 check(access_until=claimed_at+interval '365 days')
);
alter table public.supporter_founding_settings enable row level security;
alter table public.supporter_founding_claims enable row level security;
revoke all on public.supporter_founding_settings,public.supporter_founding_claims from public,anon,authenticated;

create function public.get_supporter_founding_offer()
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare claim public.supporter_founding_claims;
begin
 select * into claim from public.supporter_founding_claims where user_id=auth.uid();
 return (select jsonb_build_object('enrollment_open',enrollment_open,'claimed_at',claim.claimed_at,'access_until',claim.access_until,
 'claim_count',case when coalesce(public.is_admin(),false) then (select count(*) from public.supporter_founding_claims) else null end)
 from public.supporter_founding_settings where singleton);
end;$$;
create function public.admin_set_supporter_founding_offer(p_open boolean)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not coalesce(public.is_admin(),false) then raise exception 'Admin required.' using errcode='42501';end if;
 if p_open is null then raise exception 'Choose open or closed.' using errcode='22023';end if;
 update public.supporter_founding_settings set enrollment_open=p_open,updated_at=now() where singleton;
 return public.get_supporter_founding_offer();
end;$$;
create function public.claim_my_founding_supporter_year()
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare caller uuid:=auth.uid(); started timestamptz; granted_end timestamptz; existing_claim public.supporter_founding_claims;
begin
 if caller is null then raise exception 'Sign in required.' using errcode='42501';end if;
 -- Per-member lock prevents simultaneous claims or races with admin grants.
 perform 1 from public.profiles where id=caller for update;
 if not exists(select 1 from auth.users where id=caller and email_confirmed_at is not null) then
 raise exception 'Confirm your email before claiming your year.' using errcode='42501';end if;
 select * into existing_claim from public.supporter_founding_claims where user_id=caller;
 if found then return public.get_supporter_founding_offer();end if;
 -- Lock makes closing enrollment atomic relative to a claim.
 perform 1 from public.supporter_founding_settings where singleton for share;
 if not exists(select 1 from public.supporter_founding_settings where singleton and enrollment_open) then
 raise exception 'Founding enrollment is closed.' using errcode='55000';end if;
 perform 1 from public.section_maintenance where section_key='supporter' for share;
 if not public.section_is_available('supporter') and not coalesce(public.is_admin(),false) then
 raise exception 'This section is under maintenance. Your year has not started.' using errcode='55000';end if;
 started:=now();
 insert into public.supporter_founding_claims(user_id,claimed_at,access_until) values(caller,started,started+interval '365 days');
 insert into public.supporter_workbook_access(user_id,access_until,granted_at,granted_by)
 values(caller,started+interval '365 days',started,null)
 on conflict(user_id) do update set
 access_until=case when supporter_workbook_access.revoked_at is null then greatest(supporter_workbook_access.access_until,excluded.access_until) else excluded.access_until end,
 granted_at=excluded.granted_at,granted_by=null,revoked_at=null,revoked_by=null
 returning access_until into granted_end;
 insert into public.supporter_access_history(user_id,actor_id,action,access_until) values(caller,caller,'grant',granted_end);
 return public.get_supporter_founding_offer();
end;$$;
revoke all on function public.get_supporter_founding_offer(),public.admin_set_supporter_founding_offer(boolean),public.claim_my_founding_supporter_year() from public,anon,authenticated;
grant execute on function public.get_supporter_founding_offer() to anon,authenticated;
grant execute on function public.admin_set_supporter_founding_offer(boolean),public.claim_my_founding_supporter_year() to authenticated;
commit;
-- Enrollment starts closed. Opening it is a separate admin action; payments stay closed.
select checkout_enabled,benefits_enabled from public.membership_live_settings where singleton;
