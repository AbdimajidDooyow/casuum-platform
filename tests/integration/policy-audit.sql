-- Verify the live database catalog rather than just the declarations in old migrations.
\set ON_ERROR_STOP on
do $$
declare rel record; permitted_rpc text[];
begin
 for rel in select c.relname,c.relrowsecurity,c.oid from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r'
 loop
   if not rel.relrowsecurity then raise exception 'RLS disabled on %',rel.relname; end if;
   if has_table_privilege('anon',rel.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
      or has_table_privilege('authenticated',rel.oid,'INSERT,UPDATE,DELETE,TRUNCATE') then
     raise exception 'unexpected table privilege on %',rel.relname;
   end if;
 end loop;
 for rel in select c.relname,c.oid from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='private' and c.relkind='r'
 loop
   if has_table_privilege('anon',rel.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
      or has_table_privilege('authenticated',rel.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') then
     raise exception 'unexpected private privilege on %',rel.relname;
   end if;
 end loop;
 select array_agg(p.proname::text order by p.proname) into permitted_rpc
   from pg_proc p where p.pronamespace='public'::regnamespace and p.prosecdef and has_function_privilege('anon',p.oid,'EXECUTE');
 if permitted_rpc is distinct from array['check_api_account','read_invitation','record_invitation_open','respond'] then
   raise exception 'unexpected anonymous RPC allowlist %',permitted_rpc;
 end if;
 if exists(select from pg_proc p where p.pronamespace in ('public'::regnamespace,'private'::regnamespace)
   and p.prosecdef and not exists(select from unnest(p.proconfig) c where c='search_path=""')) then
    raise exception 'security definer search path missing';
 end if;
 if not exists(select from storage.buckets where id='invitation-assets' and not public and file_size_limit=5242880)
    or exists(select from pg_policies where schemaname='storage' and tablename='objects' and
       (roles && array['anon','authenticated','public']::name[]) and
       (policyname<>'view_event_files' or cmd<>'SELECT' or roles<>array['authenticated']::name[])) then
   raise exception 'storage policy or bucket scope changed';
 end if;
 if not exists(select from pg_policies where schemaname='storage' and tablename='objects' and policyname='view_event_files')
    or not exists(select from pg_class where oid='storage.objects'::regclass and relrowsecurity) then
   raise exception 'storage policy missing';
 end if;
end $$;
select schemaname,tablename,policyname,roles,cmd from pg_policies
 where schemaname='public' or (schemaname='storage' and tablename='objects')
 order by schemaname,tablename,policyname;
