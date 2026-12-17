create or replace function public.create_team_invite(e uuid, address text,role_key public.team_role,seats integer)
returns text language plpgsql security definer set search_path='' as $$
declare token text:=encode(extensions.gen_random_bytes(32),'hex');
begin
  perform private.lock_event(e,array['owner']);
  if length(address)>254 or address !~ '^[^ @]+@[^ @]+\.[^ @]+$' or seats not between 0 and 100000 or (role_key<>'inviter' and seats<>0) then raise exception 'invalid_invite'; end if;
  if not exists(select 1 from public.events where id=e and state in ('draft','published')) then raise exception 'event_closed';end if;
  if exists(select 1 from auth.users u join public.events ev on ev.id=e
    left join public.team_members m on m.event_id=e and m.user_id=u.id
    where lower(u.email)=lower(trim(address)) and (ev.owner_id=u.id or m.active)) then raise exception 'already_member';end if;
  update private.team_invites set expires_at=now() where expires_at>now() and event_id=e and email=lower(trim(address)) and accepted_at is null;
  insert into private.team_invites values(extensions.digest(token,'sha256'),e,lower(trim(address)),role_key,seats,now()+interval '7 days',null);
  return token;
end $$;
create or replace function public.join_team(token text) returns uuid language plpgsql security definer set search_path='' as $$
declare invite private.team_invites; e uuid; address text;
begin
  select email into address from auth.users where id=auth.uid() and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<=now());
  select event_id into e from private.team_invites where token_hash=extensions.digest(token,'sha256') and email=lower(address);
  perform 1 from public.events where id=e and owner_id<>auth.uid() and state in ('draft','published') for update;
  if not found then raise exception 'invite_unavailable'; end if;
  select * into invite from private.team_invites where token_hash=extensions.digest(token,'sha256') and email=lower(address) and accepted_at is null and expires_at>now() for update;
  if not found then raise exception 'invite_unavailable'; end if;
  if exists(select 1 from public.team_members where event_id=e and user_id=auth.uid() and active) then raise exception 'already_member'; end if;
  insert into public.team_members values(e,auth.uid(),invite.role,invite.allowance,true)
    on conflict(event_id,user_id) do update set role=excluded.role,allowance=excluded.allowance,active=true;
  perform private.check_capacity(e);
  update private.team_invites set accepted_at=now() where token_hash=invite.token_hash;
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'member_joined');
  return e;
end $$;


create function public.transfer_allowance(e uuid, source_member uuid, target_member uuid, seats integer)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.lock_event(e,array['owner']);
  if source_member=target_member or seats is null or seats<1 or seats>100000 then raise exception 'invalid_transfer';end if;
  update public.team_members set allowance=allowance-seats
    where event_id=e and user_id=source_member and active and role='inviter' and allowance>=seats;
  if not found then raise exception 'invalid_transfer';end if;
  update public.team_members set allowance=allowance+seats
    where event_id=e and user_id=target_member and active and role='inviter';
  if not found then raise exception 'invalid_transfer';end if;
  perform private.check_capacity(e);
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'allowance_transferred');
end $$;

create or replace function public.change_allowance(e uuid, member uuid, seats integer, enabled boolean default true)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.lock_event(e,array['owner']);
  update public.team_members set allowance=case when enabled then seats else allowance end, active=enabled
    where event_id=e and user_id=member;
  if not found then raise exception 'unknown_member';end if;
  if not enabled then
    update private.team_invites i set expires_at=now()
      from auth.users u where u.id=member and i.event_id=e and i.email=lower(u.email)
        and i.accepted_at is null and i.expires_at>now();
  end if;
  perform private.check_capacity(e);
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),case when enabled then 'team_updated' else 'team_access_removed' end);
end $$;

revoke all on function public.transfer_allowance(uuid,uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.transfer_allowance(uuid,uuid,uuid,integer) to authenticated;