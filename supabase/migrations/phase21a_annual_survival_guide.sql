-- A private download for verified annual paid members. Does not open checkout.
begin;
alter table public.membership_live_billing add column verified_plan text
  check (verified_plan in ('monthly','yearly'));
-- An old runtime (or rollback) must never leave a stale annual marker.
create or replace function public.save_membership_live_snapshot(
  p_user_id uuid, p_token uuid, p_subscription_id text, p_status text,
  p_access_until timestamptz, p_cancel_at_period_end boolean
) returns void language plpgsql security definer set search_path=public,pg_temp
as $$
begin
  update public.membership_live_billing set subscription_id=p_subscription_id,
    status=p_status, access_until=p_access_until, cancel_at_period_end=p_cancel_at_period_end,
    verified_plan=null, updated_at=now()
  where user_id=p_user_id and lock_token=p_token and lock_until>now();
  if not found then raise exception 'Billing lock expired.'; end if;
end;
$$;
create function public.save_membership_live_plan_snapshot(
  p_user_id uuid, p_token uuid, p_subscription_id text, p_status text,
  p_access_until timestamptz, p_cancel_at_period_end boolean, p_verified_plan text
) returns void language plpgsql security definer set search_path=public,pg_temp
as $$
begin
  perform public.save_membership_live_snapshot(p_user_id,p_token,p_subscription_id,p_status,p_access_until,p_cancel_at_period_end);
  if p_status='active' and p_subscription_id is not null and p_access_until>now() then
    update public.membership_live_billing set verified_plan=p_verified_plan where user_id=p_user_id;
  end if;
end;
$$;
revoke all on function public.save_membership_live_plan_snapshot(uuid,uuid,text,text,timestamptz,boolean,text) from public,anon,authenticated;
grant execute on function public.save_membership_live_plan_snapshot(uuid,uuid,text,text,timestamptz,boolean,text) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('porch-annual-guide','porch-annual-guide',false,15000000,array['application/pdf']);
do $$ begin
 if not (select relrowsecurity from pg_class where oid='storage.objects'::regclass)
 then raise exception 'Storage RLS required'; end if;
end $$;
create policy "Annual guide is service-only" on storage.objects
 as restrictive for all to anon,authenticated
 using (bucket_id <> 'porch-annual-guide')
 with check (bucket_id <> 'porch-annual-guide');

create function public.get_annual_guide_status()
returns jsonb language sql stable security definer set search_path=public,pg_temp
as $$
  with state as (
    select exists(select 1 from storage.objects o join storage.buckets k on k.id=o.bucket_id
      where not k.public and k.id='porch-annual-guide' and o.name='early-sobriety-survival-guide.pdf') as available
  )
  select jsonb_build_object('available',available,'eligible',available and exists(
    select 1 from public.membership_live_settings s
    join public.membership_live_billing b on b.user_id=auth.uid()
    join auth.users u on u.id=b.user_id
    where s.singleton and s.benefits_enabled and u.email_confirmed_at is not null
      and b.verified_plan='yearly' and b.status='active' and b.customer_id is not null
      and b.subscription_id is not null and b.access_until>now()
  )) from state;
$$;
revoke all on function public.get_annual_guide_status() from public,anon,authenticated;
grant execute on function public.get_annual_guide_status() to anon,authenticated;
commit;
