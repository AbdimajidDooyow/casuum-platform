create extension if not exists pg_trgm with schema extensions;
create index guest_search_trgm on public.guests using gin
  (lower(name || ' ' || contact || ' ' || group_name) extensions.gin_trgm_ops);
create index gate_search_trgm on public.guests using gin (lower(name) extensions.gin_trgm_ops)
  where revoked_at is null and reply='accepted';
create index active_extra_requests on public.guests(event_id,replied_at desc)
  where revoked_at is null and extra_requested>0;
create index guests_event_export on public.guests(event_id,id) where revoked_at is null;

create function private.substring_pattern(term text) returns text
language sql immutable strict set search_path='' as $$
  select '%'||replace(replace(replace(lower(term),chr(92),chr(92)||chr(92)),'%',chr(92)||'%'),'_',chr(92)||'_')||'%'
$$;
revoke all on function private.substring_pattern(text) from public,anon,authenticated,service_role;

create or replace function public.guest_list(
  e uuid, search_term text default '', reply_filter public.reply default null,
  recent_first boolean default false, removed boolean default false, page_start integer default 0
) returns table (
  id uuid, name text, contact text, group_name text, permitted integer, attending integer,
  admitted integer, reply public.reply, extra_requested integer, invitation_status text
)
language plpgsql stable security definer set search_path='' as $$
declare access text:=private.access_role(e);
begin
  if access is null or access not in ('owner','co_organizer','inviter')
    or search_term is null or length(search_term)>150 or removed is null then return; end if;
  -- Sort clauses are constants. Search text, role and pagination are parameters.
  return query execute format($query$
    select page.id,page.name,page.contact,page.group_name,page.permitted,page.attending,page.admitted,page.reply,page.extra_requested,
      case when page.revoked_at is not null or k.revoked_at is not null then 'revoked'
        when k.guest_id is null then 'unissued'
        when k.opened_at is not null then 'opened' when k.issued_at is null then 'unknown'
        else 'issued' end
    from (
      select g.* from public.guests g where g.event_id=$1
        and ($2<>'inviter' or g.inviter_id=auth.uid())
        and (g.revoked_at is not null)=$3
        and ($4 is null or g.reply=$4)
        and ($5='' or (lower(g.name || ' ' || g.contact || ' ' || g.group_name) like $6 and (
          strpos(lower(g.name),$5)>0 or strpos(lower(g.contact),$5)>0 or strpos(lower(g.group_name),$5)>0)))
      order by %1$s limit 26 offset $7
    ) page
    left join private.guest_keys k on k.guest_id=page.id
    order by %2$s
  $query$,case when recent_first then 'g.created_at desc,g.id' else 'lower(g.name),g.id' end,
    case when recent_first then 'page.created_at desc,page.id' else 'lower(page.name),page.id' end)
  using e,access,removed,reply_filter,lower(search_term),private.substring_pattern(search_term),
    greatest(0,least(coalesce(page_start,0),100000));
end $$;

create or replace function public.gate_lookup(e uuid, query_text text)
returns table(guest_id uuid,guest_name text,permitted_count integer,expected integer,already_in integer)
language sql stable security definer set search_path='' as $$
  select g.id,g.name,g.permitted,g.attending,g.admitted from public.guests g
  where g.event_id=e and g.revoked_at is null and g.reply='accepted'
    and (select private.access_role(e)) in ('owner','co_organizer','gate')
    and length(trim(query_text)) between 2 and 150
    and lower(g.name) like private.substring_pattern(trim(query_text))
  order by lower(g.name),g.id limit 25
$$;

-- Calculate reserved seats and allowance violations from a single grouped guest scan.
create function private.capacity_summary(e uuid) returns table(used bigint,over_allowance boolean)
language sql stable set search_path='' as $$
  with guest_usage as (
    select inviter_id,sum(case when revoked_at is null then permitted else admitted end) as seats
    from public.guests where event_id=e group by inviter_id
  )
  select coalesce((select seats from guest_usage where inviter_id is null),0)
      + coalesce(sum(greatest(case when m.active then m.allowance else 0 end,coalesce(u.seats,0))),0)::bigint,
    coalesce(bool_or(m.active and m.role='inviter' and m.allowance<coalesce(u.seats,0)),false)
  from public.team_members m left join guest_usage u on u.inviter_id=m.user_id where m.event_id=e
$$;
revoke all on function private.capacity_summary(uuid) from public,anon,authenticated,service_role;
create or replace function private.capacity_used(e uuid) returns integer
language sql stable set search_path='' as $$select used::integer from private.capacity_summary(e)$$;
create or replace function private.check_capacity(e uuid) returns void language plpgsql set search_path='' as $$
declare used_seats bigint; over_allowance boolean;
begin
  select s.used,s.over_allowance into used_seats,over_allowance from private.capacity_summary(e) s;
  if used_seats>(select capacity from public.events where id=e) then raise exception 'guest_list_full'; end if;
  if over_allowance then raise exception 'allowance_full'; end if;
end $$;

create or replace function public.event_report(e uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare available integer; allocated integer; totals jsonb;
begin
  if not coalesce(private.access_role(e) in ('owner','co_organizer'),false) then return null; end if;
  select capacity into available from public.events where id=e;
  allocated:=private.capacity_used(e);
  select jsonb_build_object('capacity',available,'allocated',allocated,'remaining',available-allocated,
    'invited',coalesce(sum(permitted) filter(where revoked_at is null),0),
    'confirmed',coalesce(sum(attending) filter(where revoked_at is null),0),
    'declined',coalesce(sum(permitted) filter(where revoked_at is null and reply='declined'),0),
    'admitted',coalesce(sum(admitted),0),
    'expected',coalesce(sum(attending-admitted) filter(where revoked_at is null),0))
  into totals from public.guests where event_id=e;
  return totals;
end $$;


-- The event book is scoped to events the account can open, including for admins.
create function public.my_events(page_start integer default 0)
returns table(id uuid,title text,occasion public.occasion,state public.event_state,starts_at timestamptz,timezone text)
language sql stable security definer set search_path='' as $$
  with account as (
    select id from auth.users where id=auth.uid() and deleted_at is null
      and (banned_until is null or banned_until<=now())
  ), available as (
    select e.id,e.title,e.occasion,e.state,e.starts_at,e.timezone from public.events e
      join account u on e.owner_id=u.id
    union all
    select e.id,e.title,e.occasion,e.state,e.starts_at,e.timezone from public.team_members m
      join account u on m.user_id=u.id join public.events e on e.id=m.event_id
      where m.active and e.owner_id<>u.id
  )
  select * from available order by starts_at desc,id
  limit 21 offset greatest(0,least(coalesce(page_start,0),199980))
$$;
revoke all on function public.my_events(integer) from public,anon,authenticated,service_role;
grant execute on function public.my_events(integer) to authenticated;
