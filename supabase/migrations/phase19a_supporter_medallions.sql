-- Clean artwork is only delivered by the entitlement-checking Edge Function.
begin;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('porch-medallions','porch-medallions',false,5000000,array['application/json'])
on conflict (id) do nothing;
do $$ begin
 if exists (select 1 from storage.buckets where id='porch-medallions' and public)
 then raise exception 'The porch-medallions bucket must be private'; end if;
 if not (select relrowsecurity from pg_class where oid='storage.objects'::regclass)
 then raise exception 'RLS must be enabled for storage.objects'; end if;
end $$;
create policy "Porch medallions are service-only" on storage.objects
 as restrictive for all to anon, authenticated
 using (bucket_id <> 'porch-medallions')
 with check (bucket_id <> 'porch-medallions');
commit;
