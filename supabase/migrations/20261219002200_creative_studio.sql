-- The template registry stays on revision 1. The board has its own format version.
alter table public.invitation_versions
  add column revision integer not null default 1,
  drop constraint invitation_versions_design_check,
  add constraint invitation_versions_design_check check(jsonb_typeof(design)='object' and octet_length(design::text)<=96000);

create or replace function public.save_edition(e uuid, template text,version integer,settings jsonb,publish boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare edition uuid; field text;
begin
  perform private.lock_event(e,array['owner','co_organizer']);
  if not exists(select 1 from public.events where id=e and state in ('draft','published')) then raise exception 'event_closed'; end if;
  if template !~ '^[a-z][a-z0-9-]{0,60}$' or version<>1 or jsonb_typeof(settings)<>'object' or octet_length(settings::text)>96000 then raise exception 'invalid_design'; end if;
  for field in select jsonb_object_keys(settings) loop
    if field='board' then
      if (settings#>'{board,version}') is distinct from '2'::jsonb
        or jsonb_typeof(settings#>'{board,layers}') is distinct from 'array'
        or jsonb_array_length(settings#>'{board,layers}')>80 then raise exception 'invalid_board'; end if;
      continue;
    elsif field='gallery' then
      if jsonb_typeof(settings->field)<>'array' or jsonb_array_length(settings->field)>6
        or exists(select from jsonb_array_elements_text(settings->field) as p(path)
          where not exists(select from storage.objects where bucket_id='invitation-assets'
            and name=p.path and split_part(name,'/',1)=e::text)) then raise exception 'invalid_gallery'; end if;
      continue;
    end if;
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
  on conflict(event_id) where not published do update set template_key=excluded.template_key,template_version=excluded.template_version,design=excluded.design, revision=public.invitation_versions.revision+1
  returning id into edition;
  if publish then
    insert into public.invitation_versions(event_id,template_key,template_version,design,published)
      values(e,template,version,settings,true) returning id into edition;
    update public.events set state='published' where id=e;
    insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'invitation_published');
  end if;
  return edition;
end $$;

-- Compare after acquiring the same event lock used by legacy saves and publishing.
create function public.save_studio(e uuid, template text, settings jsonb, publish boolean, expected integer)
returns integer language plpgsql security definer set search_path='' as $$
declare current_revision integer;
begin
  perform private.lock_event(e,array['owner','co_organizer']);
  select revision into current_revision from public.invitation_versions where event_id=e and not published;
  if coalesce(current_revision,0) is distinct from expected then return -1; end if;
  perform public.save_edition(e,template,1,settings,publish);
  return expected+1;
end $$;
revoke all on function public.save_studio(uuid,text,jsonb,boolean,integer) from public,anon,authenticated,service_role;
grant execute on function public.save_studio(uuid,text,jsonb,boolean,integer) to authenticated;

create or replace function public.read_invitation(token text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('title',e.title,'venue',case when v.design->'showVenue'='false'::jsonb then '' else e.venue end,
   'starts_at',e.starts_at,'timezone',e.timezone,'locale',e.locale,'guest',g.name,'permitted',g.permitted,
   'attending',g.attending,'reply',g.reply,'requested',g.extra_requested,'extra_decision',g.extra_decision,
   'deadline',e.reply_deadline,'has_photo',v.design?'asset',
   'gallery_count',coalesce(jsonb_array_length(v.design->'gallery'),0),
   'edition',jsonb_build_object('template',v.template_key,'version',v.template_version,'design',v.design-'asset'-'gallery'),
   'pass',case when g.reply='accepted' then encode(extensions.digest('entry:'||token,'sha256'),'hex') end)
 from private.guest_keys k
 join public.guests g on g.id=k.guest_id
 join public.events e on e.id=g.event_id
 join public.invitation_versions v on v.id=k.edition_id and v.event_id=e.id and v.published
 where token ~ '^[a-f0-9]{64}$' and k.invitation_hash=extensions.digest(token,'sha256')
   and k.revoked_at is null and g.revoked_at is null and e.state='published'
$$;

create or replace function public.gallery_photo(token text, slot integer) returns text
language plpgsql security definer set search_path='' as $$
declare path text; guest uuid;
begin
  if slot is null or slot not between 0 and 5 or auth.role() is distinct from 'service_role' or token is null or octet_length(token)<>64
    or token !~ '^[a-f0-9]{64}$' then return null; end if;
  select v.design->'gallery'->>slot,g.id into path,guest from private.guest_keys k
  join public.guests g on g.id=k.guest_id join public.events e on e.id=g.event_id
  join public.invitation_versions v on v.id=k.edition_id and v.event_id=e.id and v.published
  where k.invitation_hash=extensions.digest(token,'sha256')
    and k.revoked_at is null and g.revoked_at is null and e.state='published'
    and split_part(v.design->'gallery'->>slot,'/',1)=e.id::text;
  if path is null or not private.take_budget('guest_photo',guest,60,interval '1 minute') then return null; end if;
  return path;
end $$;
revoke all on function public.gallery_photo(text,integer) from public,anon,authenticated,service_role;
grant execute on function public.gallery_photo(text,integer) to service_role;
