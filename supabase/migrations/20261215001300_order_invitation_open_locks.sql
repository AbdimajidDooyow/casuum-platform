create or replace function public.record_invitation_open(token text) returns boolean
language plpgsql security definer set search_path='' as $$
declare event_key uuid;
begin
  if token is null or token !~ '^[a-f0-9]{64}$' then return false;end if;
  select g.event_id into event_key from private.guest_keys k
   join public.guests g on g.id=k.guest_id join public.events e on e.id=g.event_id
   where k.invitation_hash=extensions.digest(token,'sha256') and k.opened_at is null
     and k.revoked_at is null and g.revoked_at is null and e.state='published';
  if not found then return false;end if;
  -- Match the event-before-guest-key lock order used by issuance and revocation.
  perform 1 from public.events where id=event_key and state='published' for update;
  if not found then return false;end if;
  update private.guest_keys k set opened_at=now()
    from public.guests g where k.guest_id=g.id and g.event_id=event_key and k.revoked_at is null
      and k.invitation_hash=extensions.digest(token,'sha256') and k.opened_at is null and g.revoked_at is null;
  if not found then return false;end if;
  insert into public.activity(event_id,action) values(event_key,'invitation_opened');
  return true;
end $$;
