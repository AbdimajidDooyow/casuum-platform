-- No credentials, user attributes or private records leave the database.
-- Run via supabase db query --linked from the isolated hosted work directory.
select
  (select count(*) from supabase_migrations.schema_migrations) as migration_count,
  (select max(version) from supabase_migrations.schema_migrations) as latest_version,
  exists (
    select from storage.buckets where id = 'invitation-assets' and not public
    and file_size_limit = 5242880
    and allowed_mime_types @> array['image/jpeg','image/png','image/webp']
    and cardinality(allowed_mime_types) = 3
  ) as private_uploads,
  exists (
    select from pg_policies where schemaname = 'storage' and tablename = 'objects'
    and policyname = 'view_event_files' and cmd = 'SELECT' and 'authenticated' = any(roles)
  ) as asset_policy,
  not exists (
    select from pg_tables where schemaname = 'public' and not rowsecurity
  ) as rls_enabled,
  exists (
    select from pg_publication_tables where pubname = 'supabase_realtime'
    and schemaname = 'public' and tablename = 'event_updates'
  ) as realtime_enabled,
  not exists (select from private.billing_sandbox) as no_sandbox,
  not exists (
    select from pg_proc p
      cross join (values ('anon'), ('authenticated'), ('service_role')) as clients(role_name)
    where pronamespace = 'public'::regnamespace
      and proname in ('submit_payment','review_payment','withdraw_receipt','simulate_payment')
      and has_function_privilege(clients.role_name, p.oid, 'EXECUTE')
  ) as checkout_disabled,
  exists (select from public.packages where id='starter' and active and amount_minor=0)
    and not exists (select from public.packages where active and amount_minor>0) as free_only,
  not exists (select from public.packages where id='local-gathering') as no_local_packages,
  not exists (select from auth.users where email like '%@example.test') as no_local_accounts;
