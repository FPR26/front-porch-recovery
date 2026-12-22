-- Independent no-charge public promotion. Staff can open the campaign only after acceptance.
begin;
create table public.supporter_promo_campaign(
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 stops_at timestamptz not null
);
insert into public.supporter_promo_campaign(singleton,enabled,stops_at)
 values(true,false,'2027-01-22 00:00 America/Denver');
create table public.supporter_promo_redemptions(
 user_id uuid primary key references auth.users(id) on delete cascade,
 redeemed_at timestamptz not null,
 access_until timestamptz not null check(access_until>redeemed_at)
);
alter table public.supporter_promo_campaign enable row level security;
alter table public.supporter_promo_redemptions enable row level security;
revoke all on public.supporter_promo_campaign,public.supporter_promo_redemptions from public,anon,authenticated;
grant select,update(enabled) on public.supporter_promo_campaign to service_role;

create function public.get_supporter_promo_status()
returns jsonb language sql stable security definer set search_path=pg_catalog,public,pg_temp
as $$
  select jsonb_build_object('open',c.enabled and now()<c.stops_at,'stops_at',c.stops_at,
    'redeemed_at',r.redeemed_at,'access_until',r.access_until)
  from public.supporter_promo_campaign c
  left join public.supporter_promo_redemptions r on r.user_id=auth.uid()
  where c.singleton;
$$;

create function public.redeem_my_supporter_promo(p_code text)
returns jsonb language plpgsql volatile security definer set search_path=pg_catalog,public,pg_temp
as $$
declare caller uuid:=auth.uid(); c public.supporter_promo_campaign%rowtype;
 r public.supporter_promo_redemptions%rowtype; ts timestamptz;
begin
 if caller is null or not exists(select 1 from auth.users u where u.id=caller and u.email_confirmed_at is not null)
 then return jsonb_build_object('status','sign_in_required'); end if;
 if p_code is null or length(p_code)>32 or upper(btrim(p_code))<>'FPR2026'
 then return jsonb_build_object('status','invalid_code'); end if;
 select * into r from public.supporter_promo_redemptions where user_id=caller;
 if found then return jsonb_build_object('status','already_redeemed','access_until',r.access_until);end if;
 -- Serialize pause/cutoff with redemption. Client time, user ID, and entitlement dates are not inputs.
 select * into c from public.supporter_promo_campaign where singleton for share;
 ts:=clock_timestamp();
 if not found or not c.enabled or ts>=c.stops_at then return jsonb_build_object('status','closed');end if;
 insert into public.supporter_promo_redemptions(user_id,redeemed_at,access_until)
 values(caller,ts,(ts at time zone 'America/Denver' + interval '1 year') at time zone 'America/Denver')
 on conflict(user_id) do nothing returning * into r;
 if found then return jsonb_build_object('status','redeemed','access_until',r.access_until);end if;
 select * into r from public.supporter_promo_redemptions where user_id=caller;
 return jsonb_build_object('status','already_redeemed','access_until',r.access_until);
end;
$$;

revoke all on function public.get_supporter_promo_status(),public.redeem_my_supporter_promo(text) from public,anon,authenticated;
grant execute on function public.get_supporter_promo_status() to anon,authenticated;
grant execute on function public.redeem_my_supporter_promo(text) to authenticated;
create or replace function public.supporter_workbook_entitlement()
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp
as $$
declare caller uuid:=auth.uid(); grant_end timestamptz; test_end timestamptz; scheduled boolean; paid_end timestamptz; paid_scheduled boolean; promo_end timestamptz;
begin
  if caller is null then raise exception 'Sign in required.' using errcode='42501';end if;
  select access_until into grant_end from public.supporter_workbook_access
    where user_id=caller and revoked_at is null and access_until>now();
  select access_until,cancel_at_period_end into test_end,scheduled from public.membership_billing
    where user_id=caller and status='active' and access_until>now() and subscription_id is not null;
  select b.access_until,b.cancel_at_period_end into paid_end,paid_scheduled
    from public.membership_live_billing b cross join public.membership_live_settings settings
    where settings.singleton and settings.benefits_enabled and b.user_id=caller and b.status='active'
      and b.access_until>now() and b.subscription_id is not null;
  -- Prefer an independent no-charge grant; ending billing cannot revoke that grant.
  if grant_end is not null then return jsonb_build_object('can_write',true,'access_until',grant_end,'access_source','no_charge','sandbox',false,'cancellation_scheduled',false);end if;
  if paid_end is not null then return jsonb_build_object('can_write',true,'access_until',paid_end,'access_source','paid','sandbox',false,'cancellation_scheduled',coalesce(paid_scheduled,false));end if;
  select r.access_until into promo_end from public.supporter_promo_redemptions r where r.user_id=caller and r.access_until>now();
  if promo_end is not null then return jsonb_build_object('can_write',true,'access_until',promo_end,'access_source','promo','sandbox',false,'cancellation_scheduled',false);end if;
  if test_end is not null then return jsonb_build_object('can_write',true,'access_until',test_end,'access_source','sandbox','sandbox',true,'cancellation_scheduled',coalesce(scheduled,false));end if;
  if coalesce(public.is_admin(),false) then return jsonb_build_object('can_write',true,'access_until',null,'access_source','admin','sandbox',false,'cancellation_scheduled',false);end if;
  return jsonb_build_object('can_write',false,'access_until',null,'access_source','none','sandbox',false,'cancellation_scheduled',false);
end;
$$;

create or replace function public.get_annual_guide_status()
returns jsonb language sql stable security definer set search_path=public,pg_temp
as $$
  with state as (
    select exists(select 1 from storage.objects o join storage.buckets k on k.id=o.bucket_id
      where not k.public and k.id='porch-annual-guide' and o.name='early-sobriety-survival-guide.pdf') as available
  )
  select jsonb_build_object('available',available,'eligible',available and (exists(
    select 1 from public.membership_live_settings s
    join public.membership_live_billing b on b.user_id=auth.uid()
    join auth.users u on u.id=b.user_id
    where s.singleton and s.benefits_enabled and u.email_confirmed_at is not null
      and b.verified_plan='yearly' and b.status='active' and b.customer_id is not null
      and b.subscription_id is not null and b.access_until>now()
  ) or exists (
    select 1 from public.supporter_promo_redemptions p join auth.users u on u.id=p.user_id
    where p.user_id=auth.uid() and p.access_until>now() and u.email_confirmed_at is not null
  ))) from state;
$$;

commit;
