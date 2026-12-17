-- Keep the edition visible at migration time for previously issued invitations.
alter table private.guest_keys add column edition_id uuid references public.invitation_versions(id) on delete restrict;
update private.guest_keys k set edition_id=(
  select v.id from public.guests g join public.invitation_versions v on v.event_id=g.event_id
  where g.id=k.guest_id and v.published order by v.created_at desc,v.id limit 1
);
alter table private.guest_keys alter column edition_id set not null;

create or replace function public.issue_invitation(e uuid,g uuid) returns text language plpgsql security definer set search_path='' as $$
declare token text := encode(extensions.gen_random_bytes(32),'hex'); pass text;
begin
  perform private.lock_guest(e,g);
  if not exists(select 1 from public.events where id=e and state='published') then raise exception 'publish_first'; end if;
  pass := encode(extensions.digest('entry:'||token,'sha256'),'hex');
  insert into private.guest_keys(guest_id,invitation_hash,pass_hash,edition_id)
  values(g,extensions.digest(token,'sha256'),extensions.digest(pass,'sha256'),(select id from public.invitation_versions where event_id=e and published order by created_at desc,id limit 1))
  on conflict(guest_id) do update set invitation_hash=excluded.invitation_hash,pass_hash=excluded.pass_hash,edition_id=excluded.edition_id;
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'link_issued');
  return token;
end $$;
create or replace function public.read_invitation(token text) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('title',e.title,'venue',e.venue,'starts_at',e.starts_at,'timezone',e.timezone,'locale',e.locale,
    'guest',g.name,'permitted',g.permitted,'attending',g.attending,'reply',g.reply,'requested',g.extra_requested,
    'deadline',e.reply_deadline,'edition',(select jsonb_build_object('template',v.template_key,'version',v.template_version,'design',v.design)
      from public.invitation_versions v where v.event_id=e.id and v.published and v.id=k.edition_id),
    'pass',case when g.reply='accepted' then encode(extensions.digest('entry:'||token,'sha256'),'hex') end)
  from private.guest_keys k join public.guests g on g.id=k.guest_id join public.events e on e.id=g.event_id
  where length(token)=64 and k.invitation_hash=extensions.digest(token,'sha256') and g.revoked_at is null and e.state='published'
$$;
