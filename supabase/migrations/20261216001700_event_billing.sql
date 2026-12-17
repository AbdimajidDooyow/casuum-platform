-- Event and payment terms are snapshots. A catalog edit only affects future purchases.
alter table public.packages
  add column revision integer not null default 1 check (revision > 0),
  add column seating boolean not null default true,
  add column bulk_import boolean not null default true;

alter table public.events
  add column package_name text,
  add column package_source text not null default 'starter' check (package_source in ('starter','manual','simulated')),
  add column seating boolean not null default true,
  add column bulk_import boolean not null default true;
update public.events e set package_name=p.name,
  package_source=case when e.package_id='starter' then 'starter' else 'manual' end
  from public.packages p where p.id=e.package_id;
alter table public.events alter column package_name set not null;

create function private.initial_event_terms() returns trigger
language plpgsql set search_path='' as $$
begin
  select name,guest_limit,seating,bulk_import into strict
    new.package_name,new.entitlement_limit,new.seating,new.bulk_import
    from public.packages where id='starter' and active and amount_minor=0 for share;
  return new;
end $$;
create trigger starter_terms before insert on public.events
  for each row execute function private.initial_event_terms();

-- Keep the existing single-guest entry point and duplicate checks. Only multi-row writes need import.
alter function public.import_guests(uuid,jsonb) set schema private;
revoke all on function private.import_guests(uuid,jsonb) from public,anon,authenticated,service_role;
create function public.import_guests(e uuid, entries jsonb) returns integer
language plpgsql security definer set search_path='' as $$
begin
  if jsonb_array_length(entries)>1 and not exists(
    select from public.events where id=e and bulk_import and private.access_role(e) in ('owner','co_organizer','inviter')
  ) then raise exception 'import_unavailable'; end if;
  return private.import_guests(e, entries);
end $$;

-- Table creation has two RPC paths. Both must pass the same entitlement check.
create function private.require_seating() returns trigger language plpgsql set search_path='' as $$
begin
  if not exists(select from public.events where id=new.event_id and seating) then
    raise exception 'seating_unavailable';
  end if;
  return new;
end $$;
create trigger seating_terms before insert or update on public.seating_tables
  for each row execute function private.require_seating();
create trigger assignment_terms before insert or update on public.seat_assignments
  for each row execute function private.require_seating();

alter table public.payments
  drop constraint payments_status_check, drop constraint payments_check,
  add column provider text not null default 'manual',
  add column request_id uuid not null default gen_random_uuid() unique,
  add column package_name text,
  add column package_revision integer not null default 1,
  add column seating boolean not null default true,
  add column bulk_import boolean not null default true,
  add constraint payment_outcome check (
    ((status='pending') = (reviewed_at is null)) and
    ((provider='manual' and status in ('pending','approved','rejected')
      and ((status='pending') = (reviewed_by is null)) and reviewed_by is distinct from submitted_by)
      or (provider='simulated' and status in ('pending','successful','failed','canceled') and reviewed_by is null))
  );
update public.payments p set package_name=k.name from public.packages k where k.id=p.package_id;
alter table public.payments alter column package_name set not null;
create index event_payment_history on public.payments(event_id,created_at desc,id);
create index payment_frequency on public.payments(submitted_by,created_at desc);

-- Append-only per-payment transaction history. The payment contains the frozen amount and currency.
create table public.payment_transactions (
  id bigint generated always as identity primary key,
  payment_id uuid not null references public.payments(id) on delete restrict,
  status text not null check(status in ('pending','approved','rejected','successful','failed','canceled')),
  actor_id uuid references auth.users,
  created_at timestamptz not null default clock_timestamp(),
  unique(payment_id,status)
);
create unique index one_final_payment on public.payment_transactions(payment_id) where status<>'pending';
alter table public.payment_transactions enable row level security;
revoke all on public.payment_transactions from public,anon,authenticated,service_role;
grant select on public.payment_transactions to authenticated;
create policy visible_payment_transactions on public.payment_transactions for select to authenticated
  using (exists(select from public.payments p where p.id=payment_id));
insert into public.payment_transactions(payment_id,status,actor_id,created_at)
  select id,'pending',submitted_by,created_at from public.payments;
insert into public.payment_transactions(payment_id,status,actor_id,created_at)
  select id,status,reviewed_by,reviewed_at from public.payments where status<>'pending';

-- No installation is a simulator by default. scripts/local.mjs binds this to the verified local cluster.
create table private.billing_sandbox (cluster_id bigint primary key);
revoke all on private.billing_sandbox from public,anon,authenticated,service_role;
create function private.require_sandbox() returns void language plpgsql set search_path='' as $$
begin
  if auth.role() is distinct from 'service_role' or not exists(
    select from private.billing_sandbox s join pg_catalog.pg_control_system() c on c.system_identifier=s.cluster_id
  ) then raise exception 'simulation_disabled'; end if;
end $$;

drop function public.configure_package(text,text,integer,bigint,text,boolean);
create function public.configure_package(package_key text,label text,limit_count integer,price_minor bigint,
  iso_currency text,enabled boolean,include_seating boolean,include_import boolean,expected_revision integer)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.is_admin() then raise exception 'access_denied'; end if;
  if package_key !~ '^[a-z0-9][a-z0-9-]{0,59}$' or length(trim(label)) not between 1 and 100
    or iso_currency not in ('USD','SOS','EUR','GBP','KES','AED')
    or price_minor not between 0 and 99999999999 or limit_count not between 1 and 100000
    or (package_key='starter' and (price_minor<>0 or not enabled))
    or (package_key<>'starter' and price_minor=0) then raise exception 'invalid_package'; end if;
  if expected_revision=0 then
    insert into public.packages(id,name,guest_limit,amount_minor,currency,active,seating,bulk_import)
      values(package_key,trim(label),limit_count,price_minor,iso_currency,enabled,include_seating,include_import);
  else
    update public.packages set name=trim(label),guest_limit=limit_count,amount_minor=price_minor,
      currency=iso_currency,active=enabled,seating=include_seating,bulk_import=include_import,revision=revision+1
      where id=package_key and revision=expected_revision;
    if not found then raise exception 'stale_package'; end if;
  end if;
  insert into private.admin_history(actor,action,subject)
    values(auth.uid(),'package_updated',package_key||' · '||iso_currency||' '||(price_minor/100.0)::numeric(14,2)||' · '||limit_count);
end $$;

create function private.open_payment(e uuid,buyer uuid,package_key text,quote integer,channel text,
  receipt text,request_key uuid) returns public.payments language plpgsql set search_path='' as $$
declare ev public.events; offer public.packages; result public.payments;
begin
  select * into ev from public.events where id=e and owner_id=buyer for update;
  if not found or not exists(select from auth.users where id=buyer and deleted_at is null
    and (banned_until is null or banned_until<=now())) then raise exception 'access_denied'; end if;
  if channel='simulated' then perform private.require_sandbox(); end if;
  select * into result from public.payments where request_id=request_key;
  if found then
    if result.event_id<>e or result.submitted_by<>buyer or result.package_id is distinct from package_key
      or result.provider<>channel or result.reference<>receipt or result.package_revision is distinct from quote
      then raise exception 'request_conflict'; end if;
    return result;
  end if;
  if ev.state not in ('draft','published') then raise exception 'event_closed'; end if;
  if exists(select from public.payments where event_id=e and status='pending') then
    raise exception 'payment_pending';
  end if;
  if (select count(*) from public.payments where submitted_by=buyer and created_at>now()-interval '1 minute')>=30 then
    raise exception 'please_wait';
  end if;
  select * into offer from public.packages where id=package_key and active and amount_minor>0 for share;
  if not found or (quote is not null and quote<>offer.revision) then raise exception 'stale_package'; end if;
  if offer.guest_limit<ev.entitlement_limit or (offer.guest_limit=ev.entitlement_limit
    and (ev.seating or not offer.seating) and (ev.bulk_import or not offer.bulk_import))
    then raise exception 'already_entitled'; end if;
  insert into public.payments(event_id,package_id,package_name,package_revision,amount_minor,currency,
    guest_limit,seating,bulk_import,provider,reference,submitted_by,request_id)
    values(e,offer.id,offer.name,offer.revision,offer.amount_minor,offer.currency,offer.guest_limit,
      offer.seating or ev.seating,offer.bulk_import or ev.bulk_import,channel,receipt,buyer,request_key)
    returning * into result;
  insert into public.payment_transactions(payment_id,status,actor_id) values(result.id,'pending',buyer);
  return result;
end $$;

-- Lock the event before the payment on every path. Retrying a terminal result is a read.
create function private.finish_payment(payment uuid,channel text,outcome text,reviewer uuid)
returns text language plpgsql set search_path='' as $$
declare p public.payments; event_key uuid;
begin
  if channel='simulated' then perform private.require_sandbox(); end if;
  select event_id into strict event_key from public.payments where id=payment and provider=channel;
  perform 1 from public.events where id=event_key for update;
  select * into strict p from public.payments where id=payment for update;
  if reviewer=p.submitted_by then raise exception 'independent_reviewer_required'; end if;
  if p.status=outcome then return outcome; end if;
  if p.status<>'pending' then raise exception 'already_reviewed'; end if;
  if outcome in ('approved','successful') then
    update public.events set package_id=p.package_id,package_name=p.package_name,package_source=p.provider,
      entitlement_limit=p.guest_limit,seating=p.seating,bulk_import=p.bulk_import
      where id=event_key and owner_id=p.submitted_by and state in ('draft','published')
        and (entitlement_limit<p.guest_limit or (entitlement_limit=p.guest_limit
          and ((p.seating and not seating) or (p.bulk_import and not bulk_import))));
    if not found then raise exception 'upgrade_unavailable'; end if;
  end if;
  update public.payments set status=outcome,reviewed_by=reviewer,reviewed_at=clock_timestamp() where id=payment;
  insert into public.payment_transactions(payment_id,status,actor_id) values(payment,outcome,reviewer);
  if reviewer is not null then
    insert into private.admin_history(actor,action,subject) values(reviewer,'payment_'||outcome,p.id::text);
  end if;
  insert into public.activity(event_id,actor_id,action) values(event_key,reviewer,'payment_'||outcome);
  return outcome;
end $$;

drop function public.submit_payment(uuid,text,text);
create function public.submit_payment(e uuid,package_key text,receipt text,quote integer default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare payment public.payments; ref text:=upper(trim(receipt));
begin
  if ref is null or ref !~ '^[A-Z0-9][A-Z0-9._-]{2,99}$' or ref like 'SIM-%' then
    raise exception 'invalid_reference';
  end if;
  payment:=private.open_payment(e,auth.uid(),package_key,quote,'manual',ref,gen_random_uuid());
  return payment.id;
end $$;
create or replace function public.review_payment(payment uuid,approve boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not private.is_admin() or approve is null then raise exception 'access_denied'; end if;
  perform private.finish_payment(payment,'manual',case when approve then 'approved' else 'rejected' end,auth.uid());
end $$;

-- Provider result only. The service key stays on the server. Amounts and privileges never come from a form.
create function public.simulate_payment(e uuid,buyer uuid,package_key text,quote integer,request_key uuid,outcome text)
returns text language plpgsql security definer set search_path='' as $$
declare p public.payments;
begin
  perform private.require_sandbox();
  if quote is null or outcome is null or outcome not in ('pending','successful','failed','canceled')
     then raise exception 'invalid_result'; end if;
  p:=private.open_payment(e,buyer,package_key,quote,'simulated','SIM-'||upper(request_key::text),request_key);
  if outcome='pending' then return p.status; end if;
  return private.finish_payment(p.id,'simulated',outcome,null);
end $$;

revoke all on function private.initial_event_terms(),private.require_seating(),private.require_sandbox(),
  private.open_payment(uuid,uuid,text,integer,text,text,uuid),private.finish_payment(uuid,text,text,uuid)
  from public,anon,authenticated,service_role;
revoke all on function public.simulate_payment(uuid,uuid,text,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.simulate_payment(uuid,uuid,text,integer,uuid,text) to service_role;
revoke all on function public.import_guests(uuid,jsonb),public.submit_payment(uuid,text,text,integer),
  public.configure_package(text,text,integer,bigint,text,boolean,boolean,boolean,integer)
  from public,anon,authenticated,service_role;
grant execute on function public.import_guests(uuid,jsonb),public.submit_payment(uuid,text,text,integer),
  public.configure_package(text,text,integer,bigint,text,boolean,boolean,boolean,integer)
  to authenticated;
