create function private.lock_event(e uuid, roles text[]) returns text
language plpgsql security definer set search_path='' as $$
declare r text;
begin
  if auth.uid() is null or not coalesce(private.access_role(e)=any(roles),false) then raise exception 'access_denied'; end if;
  perform 1 from public.events where id=e for update;
  r := private.access_role(e);
  if not coalesce(r=any(roles),false) then raise exception 'access_denied'; end if;
  return r;
end $$;

-- A revoked group keeps seats already admitted. A revoked inviter keeps existing guest commitments.
create function private.capacity_used(e uuid) returns integer language sql stable set search_path='' as $$
  with usage as (
    select inviter_id,sum(case when revoked_at is null then permitted else admitted end)::integer used
    from public.guests where event_id=e group by inviter_id
  )
  select coalesce((select used from usage where inviter_id is null),0) + coalesce((
    select sum(greatest(case when m.active then m.allowance else 0 end,coalesce(u.used,0)))::integer
    from public.team_members m left join usage u on u.inviter_id=m.user_id where m.event_id=e
  ),0)
$$;
create function private.check_capacity(e uuid) returns void language plpgsql set search_path='' as $$
begin
  if private.capacity_used(e) > (select capacity from public.events where id=e) then raise exception 'guest_list_full'; end if;
  if exists(select 1 from public.team_members m where m.event_id=e and m.active and m.role='inviter'
    and m.allowance < (select coalesce(sum(case when revoked_at is null then permitted else admitted end),0)
    from public.guests g where g.event_id=e and g.inviter_id=m.user_id)) then raise exception 'allowance_full'; end if;
end $$;
create function public.create_event(event_title text, kind public.occasion, starts timestamptz, guest_limit integer,
  language_code text default 'so', location text default '', zone text default 'Africa/Mogadishu')
returns uuid language plpgsql security definer set search_path='' as $$
declare e uuid; max_guests integer;
begin
  if auth.uid() is null then raise exception 'access_denied'; end if;
  select p.guest_limit into strict max_guests from public.packages p where p.id='starter' and p.active and p.amount_minor=0;
  if not exists(select 1 from pg_catalog.pg_timezone_names where name=zone) then raise exception 'invalid_timezone'; end if;
  insert into public.events(owner_id,title,occasion,starts_at,capacity,entitlement_limit,package_id,locale,venue,timezone)
  values(auth.uid(),trim(event_title),kind,starts,guest_limit,max_guests,'starter',language_code,location,zone) returning id into e;
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'event_created');
  return e;
end $$;

create function public.change_allowance(e uuid, member uuid, seats integer, enabled boolean default true)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.lock_event(e,array['owner']);
  update public.team_members set allowance=seats, active=enabled where event_id=e and user_id=member;
  if not found then raise exception 'unknown_member'; end if;
  perform private.check_capacity(e);
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'team_updated');
end $$;
create function public.add_guest(e uuid, guest_name text, seats integer, contact_detail text default '', group_label text default '')
returns uuid language plpgsql security definer set search_path='' as $$
declare r text; g uuid;
begin
  r := private.lock_event(e,array['owner','co_organizer','inviter']);
  if not exists(select 1 from public.events where id=e and state in ('draft','published')) then raise exception 'event_closed'; end if;
  insert into public.guests(event_id,inviter_id,name,permitted,contact,group_name) values
    (e,case when r='inviter' then auth.uid() end,trim(guest_name),seats,contact_detail,group_label) returning id into g;
  perform private.check_capacity(e);
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'guest_added');
  return g;
end $$;
create function private.lock_guest(e uuid,g uuid) returns void language plpgsql set search_path='' as $$
declare r text;
begin
  r := private.lock_event(e,array['owner','co_organizer','inviter']);
  perform 1 from public.guests where event_id=e and id=g and revoked_at is null
    and (r<>'inviter' or inviter_id=auth.uid()) for update;
  if not found then raise exception 'guest_unavailable'; end if;
end $$;
create function public.revoke_guest(e uuid,g uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.lock_guest(e,g);
  update public.guests set revoked_at=now() where id=g;
  delete from private.guest_keys where guest_id=g;
  delete from public.seat_assignments where guest_id=g;
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'guest_revoked');
end $$;
create function public.issue_invitation(e uuid,g uuid) returns text language plpgsql security definer set search_path='' as $$
declare token text := encode(extensions.gen_random_bytes(32),'hex'); pass text;
begin
  perform private.lock_guest(e,g);
  if not exists(select 1 from public.events where id=e and state='published') then raise exception 'publish_first'; end if;
  pass := encode(extensions.digest('entry:'||token,'sha256'),'hex');
  insert into private.guest_keys(guest_id,invitation_hash,pass_hash)
  values(g,extensions.digest(token,'sha256'),extensions.digest(pass,'sha256'))
  on conflict(guest_id) do update set invitation_hash=excluded.invitation_hash,pass_hash=excluded.pass_hash;
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'link_issued');
  return token;
end $$;
create function public.read_invitation(token text) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('title',e.title,'venue',e.venue,'starts_at',e.starts_at,'timezone',e.timezone,'locale',e.locale,
    'guest',g.name,'permitted',g.permitted,'attending',g.attending,'reply',g.reply,'requested',g.extra_requested,
    'deadline',e.reply_deadline,'edition',(select jsonb_build_object('template',v.template_key,'version',v.template_version,'design',v.design)
      from public.invitation_versions v where v.event_id=e.id and v.published order by v.created_at desc,v.id limit 1),
    'pass',case when g.reply='accepted' then encode(extensions.digest('entry:'||token,'sha256'),'hex') end)
  from private.guest_keys k join public.guests g on g.id=k.guest_id join public.events e on e.id=g.event_id
  where length(token)=64 and k.invitation_hash=extensions.digest(token,'sha256') and g.revoked_at is null and e.state='published'
$$;
create function public.respond(token text, attending_count integer, extra integer default 0)
returns void language plpgsql security definer set search_path='' as $$
declare e uuid; g uuid;
begin
  select guest.event_id,guest.id into e,g from private.guest_keys k join public.guests guest on guest.id=k.guest_id
  where length(token)=64 and k.invitation_hash=extensions.digest(token,'sha256');
  perform 1 from public.events where id=e and state='published' and (reply_deadline is null or reply_deadline>=now()) for update;
  if not found then raise exception 'reply_unavailable'; end if;
  update public.guests set reply=case when attending_count>0 then 'accepted'::public.reply else 'declined'::public.reply end,
    attending=attending_count, extra_requested=extra,replied_at=now()
  where id=g and revoked_at is null and attending_count between admitted and permitted and (attending_count>0 or extra=0)
    and exists(select 1 from private.guest_keys where guest_id=g and invitation_hash=extensions.digest(token,'sha256'));
  if not found then raise exception 'reply_unavailable'; end if;
end $$;
create function public.welcome_guest(e uuid,g uuid,pass text,seats integer,operation uuid)
returns integer language plpgsql security definer set search_path='' as $$
declare selected_guest uuid; previous public.admissions; total integer;
begin
  perform private.lock_event(e,array['owner','co_organizer','gate']);
  if (g is null)=(pass is null) or seats is null or seats < 1 or operation is null then raise exception 'invalid_admission'; end if;
  if pass is not null then
    select guest.id into selected_guest from private.guest_keys k join public.guests guest on guest.id=k.guest_id
      where guest.event_id=e and length(pass)=64 and k.pass_hash=extensions.digest(pass,'sha256');
  else selected_guest := g; end if;
  select * into previous from public.admissions where request_id=operation;
  if found then
    if previous.event_id<>e or previous.guest_id is distinct from selected_guest or previous.operator_id<>auth.uid() or previous.quantity<>seats
    then raise exception 'invalid_admission'; end if;
    return previous.quantity;
  end if;
  update public.guests set admitted=admitted+seats where id=selected_guest and event_id=e and revoked_at is null
    and reply='accepted' and seats<=attending-admitted and exists(select 1 from public.events where id=e and state='published')
    returning admitted into total;
  if total is null then raise exception 'admission_unavailable'; end if;
  insert into public.admissions(request_id,event_id,guest_id,operator_id,quantity) values(operation,e,selected_guest,auth.uid(),seats);
  return seats;
end $$;
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.access_role(uuid),private.can_design_asset(text) to authenticated;
revoke execute on function public.create_event(text,public.occasion,timestamptz,integer,text,text,text),public.change_allowance(uuid,uuid,integer,boolean),public.add_guest(uuid,text,integer,text,text),public.revoke_guest(uuid,uuid),public.issue_invitation(uuid,uuid),public.welcome_guest(uuid,uuid,text,integer,uuid),public.read_invitation(text),public.respond(text,integer,integer) from public,anon,authenticated;
grant execute on function public.create_event(text,public.occasion,timestamptz,integer,text,text,text),public.change_allowance(uuid,uuid,integer,boolean),public.add_guest(uuid,text,integer,text,text),public.revoke_guest(uuid,uuid),public.issue_invitation(uuid,uuid),public.welcome_guest(uuid,uuid,text,integer,uuid) to authenticated;
grant execute on function public.read_invitation(text),public.respond(text,integer,integer) to anon,authenticated;
