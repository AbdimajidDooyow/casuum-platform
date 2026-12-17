alter table private.guest_keys add column opened_at timestamptz;
alter table public.guests add column extra_decision text check(extra_decision in ('approved','declined'));

create function private.clear_invitation_opened() returns trigger language plpgsql set search_path='' as $$
begin
  if old.invitation_hash is distinct from new.invitation_hash then new.opened_at:=null;end if;
  return new;
end $$;
create trigger clear_invitation_opened before update of invitation_hash on private.guest_keys
for each row execute function private.clear_invitation_opened();

create function public.record_invitation_open(token text) returns boolean
language plpgsql security definer set search_path='' as $$
declare event_key uuid;
begin
  if token is null or token !~ '^[a-f0-9]{64}$' then return false;end if;
  update private.guest_keys k set opened_at=now()
    from public.guests g join public.events e on e.id=g.event_id
    where k.guest_id=g.id and k.invitation_hash=extensions.digest(token,'sha256')
      and k.opened_at is null and g.revoked_at is null and e.state='published'
    returning g.event_id into event_key;
  if found then
    insert into public.activity(event_id,action) values(event_key,'invitation_opened');
  end if;
  return event_key is not null;
end $$;

create or replace function public.read_invitation(token text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('title',e.title,'venue',case when v.design->'showVenue'='false'::jsonb then '' else e.venue end,
   'starts_at',e.starts_at,'timezone',e.timezone,'locale',e.locale,'guest',g.name,'permitted',g.permitted,
   'attending',g.attending,'reply',g.reply,'requested',g.extra_requested,'extra_decision',g.extra_decision,
   'deadline',e.reply_deadline,'has_photo',v.design?'asset',
   'edition',jsonb_build_object('template',v.template_key,'version',v.template_version,'design',v.design-'asset'),
   'pass',case when g.reply='accepted' then encode(extensions.digest('entry:'||token,'sha256'),'hex') end)
 from private.guest_keys k
 join public.guests g on g.id=k.guest_id
 join public.events e on e.id=g.event_id
 join public.invitation_versions v on v.id=k.edition_id and v.event_id=e.id and v.published
 where token ~ '^[a-f0-9]{64}$' and k.invitation_hash=extensions.digest(token,'sha256')
   and k.revoked_at is null and g.revoked_at is null and e.state='published'
$$;

create function public.invitation_photo(token text) returns text
language sql stable security definer set search_path='' as $$
 select v.design->>'asset' from private.guest_keys k
 join public.guests g on g.id=k.guest_id join public.events e on e.id=g.event_id
 join public.invitation_versions v on v.id=k.edition_id and v.event_id=e.id and v.published
 where token ~ '^[a-f0-9]{64}$' and k.invitation_hash=extensions.digest(token,'sha256')
   and k.revoked_at is null and g.revoked_at is null and e.state='published'
   and split_part(v.design->>'asset','/',1)=e.id::text
$$;

create or replace function public.respond(token text, attending_count integer, extra integer default 0)
returns void language plpgsql security definer set search_path='' as $$
declare e uuid; g uuid;
begin
  if token is null or token !~ '^[a-f0-9]{64}$' or extra is null or extra not between 0 and 100
    or attending_count is null or attending_count<0 then raise exception 'reply_unavailable';end if;
  select guest.event_id,guest.id into e,g from private.guest_keys k join public.guests guest on guest.id=k.guest_id
    where k.invitation_hash=extensions.digest(token,'sha256');
  perform 1 from public.events where id=e and state='published' and (reply_deadline is null or reply_deadline>=now()) for update;
  if not found then raise exception 'reply_unavailable';end if;
  update public.guests set reply=case when attending_count>0 then 'accepted'::public.reply else 'declined'::public.reply end,
    attending=attending_count,extra_requested=extra,replied_at=now(),
    extra_decision=case when extra>0 or attending_count=0 then null else extra_decision end
    where id=g and revoked_at is null and attending_count between admitted and permitted and (attending_count>0 or extra=0)
      and exists(select 1 from private.guest_keys where guest_id=g and invitation_hash=extensions.digest(token,'sha256') and revoked_at is null);
  if not found then raise exception 'reply_unavailable';end if;
end $$;

create function public.review_extra_request(e uuid,g uuid,approve boolean,expected_count integer)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform private.lock_event(e,array['owner','co_organizer']);
  if approve is null or not exists(select 1 from public.events where id=e and state='published') then raise exception 'request_unavailable';end if;
  if approve and exists(select 1 from public.seat_assignments where event_id=e and guest_id=g) then raise exception 'unseat_before_resize';end if;
  update public.guests set permitted=permitted+case when approve then extra_requested else 0 end,
    extra_requested=0, extra_decision=case when approve then 'approved' else 'declined' end
    where event_id=e and id=g and revoked_at is null and extra_requested>0
      and (expected_count is null or expected_count=extra_requested);
  if not found then raise exception 'request_unavailable';end if;
  perform private.check_capacity(e);
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),case when approve then 'extra_places_approved' else 'extra_places_declined' end);
end $$;

create or replace function public.decide_extra(e uuid,g uuid,approve boolean) returns void
language sql security definer set search_path='' as $$
 select public.review_extra_request(e,g,approve,null)
$$;

create function public.guest_reply_summary(e uuid) returns table(coming bigint,declined bigint,awaiting bigint,requests bigint)
language sql stable security invoker set search_path='' as $$
 select coalesce(sum(attending) filter(where reply='accepted'),0),
   coalesce(sum(permitted) filter(where reply='declined'),0),
   coalesce(sum(permitted) filter(where reply='pending'),0),
   count(*) filter(where extra_requested>0)
 from public.guests where event_id=e and revoked_at is null
$$;

revoke all on function public.record_invitation_open(text),public.invitation_photo(text),
  public.review_extra_request(uuid,uuid,boolean,integer),public.guest_reply_summary(uuid) from public,anon,authenticated;
grant execute on function public.record_invitation_open(text) to anon,authenticated;
grant execute on function public.invitation_photo(text) to service_role;
grant execute on function public.review_extra_request(uuid,uuid,boolean,integer),public.guest_reply_summary(uuid) to authenticated;
create or replace function public.guest_list(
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
      when k.opened_at is not null then 'opened' when k.issued_at is null then 'unknown'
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


