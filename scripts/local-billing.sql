-- Only scripts/local.mjs runs this on the verified local Compose database.
begin;
insert into private.billing_sandbox(cluster_id)
  select system_identifier from pg_control_system() on conflict do nothing;
set local request.jwt.claim.role = 'service_role';
select private.require_sandbox();
grant execute on function public.submit_payment(uuid,text,text,integer),
  public.review_payment(uuid,boolean), public.withdraw_receipt(uuid,uuid) to authenticated;
grant execute on function public.simulate_payment(uuid,uuid,text,integer,uuid,text) to service_role;
commit;
