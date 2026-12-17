alter table private.guest_keys add column issued_at timestamptz, add column revoked_at timestamptz;

create or replace function public.issue_invitation(e uuid,g uuid) returns text language plpgsql security definer set search_path='' as $$
declare token text := encode(extensions.gen_random_bytes(32),'hex'); pass text;
begin
  perform private.lock_guest(e,g);
  if not exists(select 1 from public.events where id=e and state='published') then raise exception 'publish_first'; end if;
  pass := encode(extensions.digest('entry:'||token,'sha256'),'hex');
  insert into private.guest_keys(guest_id,invitation_hash,pass_hash,edition_id,issued_at)
  values(g,extensions.digest(token,'sha256'),extensions.digest(pass,'sha256'),(select id from public.invitation_versions where event_id=e and published order by created_at desc,id limit 1),now())
  on conflict(guest_id) do update set invitation_hash=excluded.invitation_hash,pass_hash=excluded.pass_hash,edition_id=excluded.edition_id,issued_at=excluded.issued_at,revoked_at=null;
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'link_issued');
  return token;
end $$;

create index guests_by_event_recent on public.guests(event_id,created_at desc,id);

create function public.guest_list(
  e uuid, search_term text default '', reply_filter public.reply default null,
  recent_first boolean default false, removed boolean default false, page_start integer default 0
) returns table (
  id uuid, name text, contact text, group_name text, permitted integer, attending integer,
  admitted integer, reply public.reply, extra_requested integer, invitation_status text
)
language sql stable security definer set search_path='' as $$
  with access as (select private.access_role(e) as role)
  select g.id,g.name,g.contact,g.group_name,g.permitted,g.attending,g.admitted,g.reply,g.extra_requested,
    case when g.revoked_at is not null or k.revoked_at is not null then 'revoked'
      when k.guest_id is null then 'unissued'
      when k.issued_at is null then 'unknown'
      else 'issued' end
  from public.guests g
  cross join access a
  left join private.guest_keys k on k.guest_id=g.id
  where g.event_id=e
    and (a.role in ('owner','co_organizer') or (a.role='inviter' and g.inviter_id=auth.uid()))
    and (g.revoked_at is not null)=removed
    and (reply_filter is null or g.reply=reply_filter)
    and length(search_term)<=150
    and (search_term='' or strpos(lower(g.name),lower(search_term))>0
      or strpos(lower(g.contact),lower(search_term))>0 or strpos(lower(g.group_name),lower(search_term))>0)
  order by case when recent_first then g.created_at end desc,
    case when not recent_first then lower(g.name) end, g.id
  limit 26 offset greatest(0,least(page_start,100000))
$$;

create or replace function public.edit_guest(e uuid,g uuid,guest_name text,seats integer,contact_detail text,group_label text)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.lock_guest(e,g);
  if exists (
    select 1 from public.guests current_guest join public.guests other
      on other.event_id=e and other.id<>g and other.revoked_at is null
      and other.inviter_id is not distinct from current_guest.inviter_id
    where current_guest.id=g and lower(other.name)=lower(trim(guest_name))
      and lower(other.contact)=lower(trim(contact_detail))
      and (lower(current_guest.name),lower(current_guest.contact)) <>
          (lower(trim(guest_name)),lower(trim(contact_detail)))
  ) then raise exception 'duplicate_guest'; end if;
  if exists (
    select 1 from public.seat_assignments a join public.guests guest on guest.id=a.guest_id
    where a.guest_id=g and guest.permitted<>seats
  ) then raise exception 'unseat_before_resize'; end if;
  update public.guests set name=trim(guest_name),permitted=seats,contact=trim(contact_detail),group_name=trim(group_label)
    where id=g;
  perform private.check_capacity(e);
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'guest_edited');
end $$;

revoke all on function public.guest_list(uuid,text,public.reply,boolean,boolean,integer) from public,anon,authenticated;
grant execute on function public.guest_list(uuid,text,public.reply,boolean,boolean,integer) to authenticated;
create or replace function public.revoke_invitation_link(e uuid,g uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform private.lock_guest(e,g);
  update private.guest_keys set invitation_hash=extensions.gen_random_bytes(32),
    pass_hash=extensions.gen_random_bytes(32),revoked_at=now()
    where guest_id=g and revoked_at is null;
  if found then
    insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'link_revoked');
  end if;
end $$;
