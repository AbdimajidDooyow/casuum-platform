-- Run only on the local Casuum stack. All changes, including feature switches, roll back.
\set ON_ERROR_STOP on
begin;
set local lock_timeout='5s';
do $$
declare
  reviewer uuid; buyer uuid; e uuid; receipt uuid; current_revision integer;
  request_key uuid:=gen_random_uuid();
  batch jsonb:='[{"name":"Group one","seats":1},{"name":"Group two","seats":1}]';
begin
  select a.id into strict reviewer from private.administrators a join auth.users u on u.id=a.id
    where u.email like 'admin-%@example.test' limit 1;
  select id into strict buyer from auth.users where email like 'owner-%@example.test' limit 1;
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',reviewer)::text,true);
  select revision into current_revision from public.packages where id='starter';
  perform public.configure_package('starter','Starter',30,0,'USD',true,false,false,current_revision);
  perform public.configure_package('boundary-'||request_key,'Add tools',30,1099,'USD',true,true,true,0);
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',buyer)::text,true);
  e:=public.create_event('Billing boundary','other',now()+interval '1 day',10);
  if exists(select from public.events where id=e and (seating or bulk_import)) then raise exception 'wrong starter'; end if;
  perform public.import_guests(e,'[{"name":"Just one","seats":1}]');
  begin
    perform public.import_guests(e,batch);
    raise exception 'import allowed';
  exception when others then if sqlerrm<>'import_unavailable' then raise; end if; end;
  begin
    perform public.add_seating_table(e,'Test',5);
    raise exception 'table allowed';
  exception when others then if sqlerrm<>'seating_unavailable' then raise; end if; end;
  begin
    perform public.save_seating_table(e,'Test',5);
    raise exception 'alternate table path allowed';
  exception when others then if sqlerrm<>'seating_unavailable' then raise; end if; end;
  receipt:=public.submit_payment(e,'boundary-'||request_key,request_key::text,1);
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',reviewer)::text,true);
  perform public.review_payment(receipt,true);
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',buyer)::text,true);
  perform public.import_guests(e,batch);
  perform public.add_seating_table(e,'Test',5);
  if not exists(select from public.events where id=e and seating and bulk_import and entitlement_limit=30 and capacity=10)
    then raise exception 'feature-only upgrade failed'; end if;
  raise notice 'PASS: locked tools, alternate RPC, single entry and feature-only activation';

  perform public.save_edition(e,'garden-letter',1,'{}',true);
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',reviewer)::text,true);
  perform public.set_template_available('garden-letter',false);
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',buyer)::text,true);
  begin
    perform public.save_edition(e,'garden-letter',1,'{}',true);
    raise exception 'paused template accepted';
  exception when others then if sqlerrm<>'template_unavailable' then raise; end if; end;
  if not exists(select from public.invitation_versions where event_id=e and published and template_key='garden-letter')
    then raise exception 'published invitation changed'; end if;
  perform set_config('request.jwt.claims',jsonb_build_object('role','authenticated','sub',reviewer)::text,true);
  perform public.set_template_available('garden-letter',true);
  raise notice 'PASS: template pause, published edition preservation and resume';

  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  perform private.require_sandbox();
  update private.billing_sandbox set cluster_id=-1;
  begin
    perform public.simulate_payment(e,buyer,'local-gathering',1,request_key,'successful');
    raise exception 'foreign cluster simulated a payment';
  exception when others then if sqlerrm<>'simulation_disabled' then raise; end if; end;
  if exists(select from public.payments where request_id=request_key) then raise exception 'unexpected payment'; end if;
  raise notice 'PASS: even service-role simulation fails without the local cluster binding';
end $$;
rollback;
