begin;
create or replace function public.admin_member_identity(p_public_ids uuid[] default '{}', p_user_ids uuid[] default '{}')
returns table(public_id uuid, email text)
language plpgsql stable security definer set search_path=public,pg_temp
as $$
begin
 if auth.uid() is null or not coalesce(public.is_admin(),false) then
  raise exception 'Admin required.' using errcode='42501';
 end if;
 if coalesce(cardinality(p_public_ids),0)>500 or coalesce(cardinality(p_user_ids),0)>500 then
  raise exception 'Too many members.' using errcode='22023';
 end if;
 return query select p.public_id,u.email::text from public.profiles p
 join auth.users u on u.id=p.id
 where p.public_id=any(p_public_ids) or p.id=any(p_user_ids);
end;
$$;
revoke all on function public.admin_member_identity(uuid[],uuid[]) from public,anon,authenticated;
grant execute on function public.admin_member_identity(uuid[],uuid[]) to authenticated;
commit;
