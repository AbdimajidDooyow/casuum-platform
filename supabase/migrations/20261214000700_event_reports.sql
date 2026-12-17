-- Event summaries use separate aggregates so joining admissions cannot multiply guest counts.
create function public.attendance_breakdown(e uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare inviters jsonb; replies jsonb; arrivals jsonb;
begin
 if coalesce(private.access_role(e),'') not in ('owner','co_organizer') then raise exception 'access_denied';end if;
 select coalesce(jsonb_agg(to_jsonb(r) order by invited desc,name),'[]') into inviters from (
   select coalesce(p.display_name,'') as name,g.inviter_id,sum(g.permitted) filter(where g.revoked_at is null) as invited,
   coalesce(sum(g.attending) filter(where g.revoked_at is null),0) as confirmed,sum(g.admitted) as admitted
   from public.guests g left join public.profiles p on p.id=g.inviter_id where g.event_id=e group by g.inviter_id,p.display_name
 ) r;
 select coalesce(jsonb_agg(to_jsonb(r) order by day),'[]') into replies from (
   select (g.replied_at at time zone ev.timezone)::date as day,count(*) as replies,sum(g.attending) as confirmed
   from public.guests g join public.events ev on ev.id=g.event_id where g.event_id=e and g.replied_at is not null and g.revoked_at is null
   group by 1 order by 1 desc limit 90
 ) r;
 select coalesce(jsonb_agg(to_jsonb(r) order by day),'[]') into arrivals from (
   select (a.created_at at time zone ev.timezone)::date as day,sum(a.quantity) as admitted
   from public.admissions a join public.events ev on ev.id=a.event_id where a.event_id=e group by 1 order by 1 desc limit 90
 ) r;
 return jsonb_build_object('inviters',inviters,'replies',replies,'arrivals',arrivals);
end $$;
create function public.seating_list(e uuid,term text default '',page_start integer default 0) returns table(
 guest_id uuid,guest_name text,places integer,table_id uuid,table_name text
) language sql stable security definer set search_path='' as $$
 select g.id,g.name,g.permitted,t.id,t.name from public.guests g
 left join public.seat_assignments a on a.event_id=g.event_id and a.guest_id=g.id
 left join public.seating_tables t on t.id=a.table_id
 where g.event_id=e and g.revoked_at is null and private.access_role(e) in ('owner','co_organizer')
 and length(term)<=150 and (term='' or strpos(lower(g.name),lower(term))>0 or strpos(lower(t.name),lower(term))>0)
 order by lower(g.name),g.id limit 51 offset greatest(0,least(page_start,100000))
$$;
revoke all on function public.attendance_breakdown(uuid),public.seating_list(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.attendance_breakdown(uuid),public.seating_list(uuid,text,integer) to authenticated;
