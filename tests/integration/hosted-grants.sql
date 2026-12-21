-- Run only through scripts/local.mjs on the local Compose cluster.
-- Apply the hosted grants in a rolled back transaction, including on older development databases.
begin;
set local lock_timeout = '3s';
-- hosted migration
do $$
begin
  if exists (
    select 1 from pg_proc p
    cross join (values ('anon'), ('authenticated'), ('service_role')) as clients(role_name)
    where pronamespace = 'public'::regnamespace
      and proname in ('submit_payment','review_payment','withdraw_receipt','simulate_payment')
      and has_function_privilege(clients.role_name, p.oid, 'EXECUTE')
  ) then raise exception 'Hosted checkout still executable'; end if;
end $$;
rollback;
