create function public.update_event(e uuid,event_title text,kind public.occasion,starts timestamptz,guest_limit integer,location text,zone text,language_code text,deadline timestamptz)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.lock_event(e,array['owner']);
  if not exists(select 1 from pg_catalog.pg_timezone_names where name=zone) or deadline>starts then raise exception 'invalid_schedule'; end if;
  update public.events set title=trim(event_title),occasion=kind,starts_at=starts,capacity=guest_limit,venue=location,timezone=zone,locale=language_code,reply_deadline=deadline where id=e;
  perform private.check_capacity(e);
end $$;

create function public.create_team_invite(e uuid, address text,role_key public.team_role,seats integer)
returns text language plpgsql security definer set search_path='' as $$
declare token text:=encode(extensions.gen_random_bytes(32),'hex');
begin
  perform private.lock_event(e,array['owner']);
  if length(address)>254 or address !~ '^[^ @]+@[^ @]+\.[^ @]+$' or seats not between 0 and 100000 or (role_key<>'inviter' and seats<>0) then raise exception 'invalid_invite'; end if;
  delete from private.team_invites where event_id=e and email=lower(trim(address)) and accepted_at is null;
  insert into private.team_invites values(extensions.digest(token,'sha256'),e,lower(trim(address)),role_key,seats,now()+interval '7 days',null);
  return token;
end $$;
create function public.join_team(token text) returns uuid language plpgsql security definer set search_path='' as $$
declare invite private.team_invites; e uuid; address text;
begin
  select email into address from auth.users where id=auth.uid() and email_confirmed_at is not null;
  select event_id into e from private.team_invites where token_hash=extensions.digest(token,'sha256') and email=lower(address);
  perform 1 from public.events where id=e and owner_id<>auth.uid() for update;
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

create function public.save_edition(e uuid, template text,version integer,settings jsonb,publish boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare edition uuid; field text;
begin
  perform private.lock_event(e,array['owner','co_organizer']);
  if not exists(select 1 from public.events where id=e and state in ('draft','published')) then raise exception 'event_closed'; end if;
  if template !~ '^[a-z][a-z0-9-]{0,60}$' or version<>1 or jsonb_typeof(settings)<>'object' or octet_length(settings::text)>16000 then raise exception 'invalid_design'; end if;
  for field in select jsonb_object_keys(settings) loop
    if field not in ('headline','message','accent','font','showVenue','asset') then raise exception 'invalid_design'; end if;
    if field='showVenue' then
      if jsonb_typeof(settings->field)<>'boolean' then raise exception 'invalid_design'; end if;
    elsif jsonb_typeof(settings->field)<>'string' or length(settings->>field)>1600 then raise exception 'invalid_design'; end if;
  end loop;
  if settings?'accent' and settings->>'accent' !~ '^#[[:xdigit:]]{6}$' then raise exception 'invalid_design'; end if;
  if settings?'font' and settings->>'font' not in ('editorial','sans','classic') then raise exception 'invalid_design'; end if;
  if settings?'asset' and not exists(select 1 from storage.objects where bucket_id='invitation-assets' and name=settings->>'asset' and split_part(name,'/',1)=e::text) then raise exception 'invalid_asset'; end if;
  insert into public.invitation_versions(event_id,template_key,template_version,design,published)
  values(e,template,version,settings,false)
  on conflict(event_id) where not published do update set template_key=excluded.template_key,template_version=excluded.template_version,design=excluded.design
  returning id into edition;
  if publish then
    insert into public.invitation_versions(event_id,template_key,template_version,design,published)
      values(e,template,version,settings,true) returning id into edition;
    update public.events set state='published' where id=e;
    insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'invitation_published');
  end if;
  return edition;
end $$;
create function public.decide_extra(e uuid,g uuid,approve boolean) returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.lock_event(e,array['owner','co_organizer']);
  if approve and exists(select 1 from public.seat_assignments where guest_id=g and event_id=e) then raise exception 'unseat_before_resize'; end if;
  update public.guests set permitted=permitted+case when approve then extra_requested else 0 end,extra_requested=0 where event_id=e and id=g and revoked_at is null and extra_requested>0;
  if not found then raise exception 'request_unavailable'; end if;
  perform private.check_capacity(e);
end $$;
create function public.correct_admission(e uuid,g uuid,seats integer,explanation text,operation uuid)
returns void language plpgsql security definer set search_path='' as $$
declare existing public.admissions;
begin
  perform private.lock_event(e,array['owner']);
  if seats is null or seats<=0 or explanation is null or length(trim(explanation)) not between 1 and 300 then raise exception 'invalid_correction'; end if;
  select * into existing from public.admissions where request_id=operation;
  if found then
    if existing.event_id=e and existing.guest_id=g and existing.operator_id=auth.uid() and existing.quantity=-seats and existing.reason=trim(explanation) then return; end if;
    raise exception 'invalid_correction';
  end if;
  update public.guests set admitted=admitted-seats where id=g and event_id=e and admitted>=seats;
  if not found then raise exception 'invalid_correction'; end if;
  insert into public.admissions values(operation,e,g,auth.uid(),-seats,trim(explanation),now());
end $$;

create function public.gate_lookup(e uuid, query_text text) returns table(guest_id uuid,guest_name text,permitted_count integer,expected integer,already_in integer)
language sql stable security definer set search_path='' as $$
  select id,name,permitted,attending,admitted from public.guests where event_id=e and revoked_at is null and reply='accepted'
    and private.access_role(e) in ('owner','co_organizer','gate') and length(trim(query_text)) between 2 and 150
    and strpos(lower(name),lower(trim(query_text)))>0 order by lower(name),id limit 25
$$;
create function public.event_report(e uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('capacity',ev.capacity,'allocated',private.capacity_used(e),'invited',coalesce(sum(permitted) filter(where revoked_at is null),0),
    'confirmed',coalesce(sum(attending) filter(where revoked_at is null),0),'declined',coalesce(sum(permitted) filter(where revoked_at is null and reply='declined'),0),
    'admitted',coalesce(sum(admitted),0),'expected',coalesce(sum(attending-admitted) filter(where revoked_at is null),0),'remaining',ev.capacity-private.capacity_used(e))
  from public.events ev left join public.guests g on g.event_id=ev.id where ev.id=e and private.access_role(e) in ('owner','co_organizer') group by ev.id
$$;
revoke execute on function public.update_event(uuid,text,public.occasion,timestamptz,integer,text,text,text,timestamptz),public.create_team_invite(uuid,text,public.team_role,integer),public.join_team(text),public.save_edition(uuid,text,integer,jsonb,boolean),public.decide_extra(uuid,uuid,boolean),public.correct_admission(uuid,uuid,integer,text,uuid),public.gate_lookup(uuid,text),public.event_report(uuid) from public,anon,authenticated;
grant execute on function public.update_event(uuid,text,public.occasion,timestamptz,integer,text,text,text,timestamptz),public.create_team_invite(uuid,text,public.team_role,integer),public.join_team(text),public.save_edition(uuid,text,integer,jsonb,boolean),public.decide_extra(uuid,uuid,boolean),public.correct_admission(uuid,uuid,integer,text,uuid),public.gate_lookup(uuid,text),public.event_report(uuid) to authenticated;
