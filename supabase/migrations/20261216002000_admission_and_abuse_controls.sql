-- Keep only a digest of the scanned pass in the receipt. Manual admissions and earlier
-- receipts keep a null digest and can still be retried against the original guest.
create table private.admission_pass_receipts (
  operation uuid primary key references public.admissions(request_id) on delete restrict,
  digest bytea not null check(octet_length(digest)=32)
);
revoke all on private.admission_pass_receipts from public,anon,authenticated,service_role;

create or replace function public.welcome_guest(e uuid,g uuid,pass text,seats integer,operation uuid)
returns integer language plpgsql security definer set search_path='' as $$
declare selected_guest uuid; previous public.admissions; scanned_digest bytea; original_digest bytea;
begin
  if (g is null)=(pass is null) or seats is null or seats not between 1 and 100000 or operation is null
    or (pass is not null and (octet_length(pass)<>64 or pass !~ '^[a-f0-9]{64}$')) then
    raise exception 'invalid_admission';
  end if;
  perform private.lock_event(e,array['owner','co_organizer','gate']);
  if pass is not null then
    scanned_digest:=extensions.digest(pass,'sha256');
    select guest.id into selected_guest from private.guest_keys k join public.guests guest on guest.id=k.guest_id
      where guest.event_id=e and k.pass_hash=scanned_digest and k.revoked_at is null;
  else
    selected_guest:=g;
  end if;

  select * into previous from public.admissions where request_id=operation;
  if found then
    select digest into original_digest from private.admission_pass_receipts where admission_pass_receipts.operation=previous.request_id;
    if previous.event_id<>e or previous.operator_id<>auth.uid() or previous.quantity<>seats
      or (original_digest is not null and original_digest is distinct from scanned_digest)
      or (original_digest is null and previous.guest_id is distinct from selected_guest) then
      raise exception 'invalid_admission';
    end if;
    return previous.quantity;
  end if;

  update public.guests set admitted=admitted+seats where id=selected_guest and event_id=e and revoked_at is null
    and reply='accepted' and seats<=attending-admitted and exists(select 1 from public.events where id=e and state='published');
  if not found then raise exception 'admission_unavailable'; end if;
  insert into public.admissions(request_id,event_id,guest_id,operator_id,quantity)
    values(operation,e,selected_guest,auth.uid(),seats);
  if scanned_digest is not null then
    insert into private.admission_pass_receipts values(operation,scanned_digest);
  end if;
  return seats;
end $$;

-- Use the activity insert to signal the same admission change once.
drop trigger admission_update on public.admissions;

-- Bounded table with one row per rate-limited account or guest and operation.
create table private.request_budgets(
  scope text not null check(scope in ('create_event','upload_photo','team_invite','guest_photo')),
  subject uuid not null,
  window_start timestamptz not null,
  used integer not null check(used>0),
  primary key(scope,subject)
);
revoke all on private.request_budgets from public,anon,authenticated,service_role;

create function private.take_budget(bucket text,key uuid,ceiling integer,period interval) returns boolean
language plpgsql set search_path='' as $$
declare stamp timestamptz:=clock_timestamp();
begin
  insert into private.request_budgets as b(scope,subject,window_start,used) values(bucket,key,stamp,1)
  on conflict(scope,subject) do update
    set used=case when b.window_start<=stamp-period then 1 else b.used+1 end,
      window_start=case when b.window_start<=stamp-period then stamp else b.window_start end
    where b.window_start<=stamp-period or b.used<ceiling;
  return found;
end $$;

create function private.reserve_event_creation() returns trigger
language plpgsql set search_path='' as $$
begin
  if auth.uid() is not null and not private.take_budget('create_event',auth.uid(),60,interval '1 minute') then
    raise exception 'please_wait';
  end if;
  return new;
end $$;
create trigger rate_event_creation before insert on public.events
  for each row execute function private.reserve_event_creation();

create function private.reserve_team_invite() returns trigger
language plpgsql set search_path='' as $$
begin
  if not private.take_budget('team_invite',new.event_id,120,interval '1 minute') then
    raise exception 'please_wait';
  end if;
  return new;
end $$;
create trigger rate_team_invite before insert on private.team_invites
  for each row execute function private.reserve_team_invite();
create index pending_team_invite_by_email on private.team_invites(event_id,email) where accepted_at is null;

-- Reserve quota before decoding. The caller receives no broader Storage privileges.
create function public.reserve_photo_upload(e uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if not coalesce(private.access_role(e) in ('owner','co_organizer'),false) or not exists (
    select from public.events where id=e and state in ('draft','published')
  ) then return false; end if;
  return private.take_budget('upload_photo',auth.uid(),12,interval '10 minutes');
end $$;

create or replace function public.invitation_photo(token text) returns text
language plpgsql security definer set search_path='' as $$
declare path text; guest uuid;
begin
  if auth.role() is distinct from 'service_role' or token is null or octet_length(token)<>64
    or token !~ '^[a-f0-9]{64}$' then return null; end if;
  select v.design->>'asset',g.id into path,guest from private.guest_keys k
  join public.guests g on g.id=k.guest_id join public.events e on e.id=g.event_id
  join public.invitation_versions v on v.id=k.edition_id and v.event_id=e.id and v.published
  where k.invitation_hash=extensions.digest(token,'sha256')
    and k.revoked_at is null and g.revoked_at is null and e.state='published'
    and split_part(v.design->>'asset','/',1)=e.id::text;
  if path is null or not private.take_budget('guest_photo',guest,60,interval '1 minute') then return null; end if;
  return path;
end $$;

revoke all on function private.take_budget(text,uuid,integer,interval),private.reserve_event_creation(),
  private.reserve_team_invite() from public,anon,authenticated,service_role;
revoke all on function public.reserve_photo_upload(uuid),public.invitation_photo(text)
  from public,anon,authenticated,service_role;
grant execute on function public.reserve_photo_upload(uuid) to authenticated;
grant execute on function public.invitation_photo(text) to service_role;


create or replace function private.open_payment(e uuid,buyer uuid,package_key text,quote integer,channel text,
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
  -- Different events owned by the same buyer must share the same abuse limit.
  perform pg_advisory_xact_lock(hashtextextended('casuum-purchase:'||buyer::text,0));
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
