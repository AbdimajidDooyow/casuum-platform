alter table public.seating_tables add column section text not null default '' check(length(section)<=100);

create function public.table_overview(e uuid, term text default '')
returns table(id uuid,name text,section text,seats integer,assigned bigint)
language sql stable security definer set search_path='' as $$
 select st.id,st.name,st.section,st.seats,coalesce(sum(g.permitted),0)
 from public.seating_tables st left join public.seat_assignments a on a.event_id=st.event_id and a.table_id=st.id
 left join public.guests g on g.event_id=a.event_id and g.id=a.guest_id and g.revoked_at is null
 where st.event_id=e and private.access_role(e) in ('owner','co_organizer') and length(term)<=150
   and (term='' or strpos(lower(st.name),lower(term))>0 or strpos(lower(st.section),lower(term))>0)
 group by st.id order by lower(st.section),lower(st.name),st.id limit 200
$$;

create function public.save_seating_table(e uuid,table_name text,seat_count integer,group_label text default '',table_id uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 perform private.lock_event(e,array['owner','co_organizer']);
 if table_id is null then
  insert into public.seating_tables(event_id,name,seats,section)
   values(e,trim(table_name),seat_count,trim(group_label)) returning id into result;
 else
  if seat_count<(select coalesce(sum(g.permitted),0) from public.seat_assignments a
     join public.guests g on g.id=a.guest_id and g.event_id=a.event_id
     where a.event_id=e and a.table_id=table_id and g.revoked_at is null) then raise exception 'table_full';end if;
  update public.seating_tables set name=trim(table_name),seats=seat_count,section=trim(group_label)
   where id=table_id and event_id=e returning id into result;
  if not found then raise exception 'table_unavailable';end if;
 end if;
 insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),case when table_id is null then 'table_created' else 'table_updated' end);
 return result;
end $$;

create or replace function public.add_seating_table(e uuid,table_name text,seat_count integer) returns uuid
language sql security definer set search_path='' as $$select public.save_seating_table(e,table_name,seat_count)$$;

create function public.remove_seating_table(e uuid,table_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform private.lock_event(e,array['owner','co_organizer']);
 delete from public.seating_tables st where st.event_id=e and st.id=table_id
   and not exists(select 1 from public.seat_assignments a where a.event_id=e and a.table_id=st.id);
 if not found then raise exception 'table_in_use';end if;
 insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'table_removed');
end $$;

create or replace function public.assign_table(e uuid,g uuid,t uuid default null) returns void
language plpgsql security definer set search_path='' as $$
declare required integer; available integer; current_table uuid;
begin
 perform private.lock_event(e,array['owner','co_organizer']);
 select permitted into strict required from public.guests where id=g and event_id=e and revoked_at is null;
 select table_id into current_table from public.seat_assignments where guest_id=g and event_id=e;
 if current_table is not distinct from t then return;end if;
 if t is null then
  delete from public.seat_assignments where guest_id=g and event_id=e;
 else
  select st.seats-coalesce(sum(guest.permitted),0) into available
   from public.seating_tables st left join public.seat_assignments a on a.event_id=st.event_id and a.table_id=st.id
   left join public.guests guest on guest.event_id=a.event_id and guest.id=a.guest_id and guest.revoked_at is null
   where st.event_id=e and st.id=t group by st.id;
  if available is null or available<required then raise exception 'table_full';end if;
  insert into public.seat_assignments(guest_id,event_id,table_id) values(g,e,t)
   on conflict(guest_id) do update set table_id=excluded.table_id;
 end if;
 insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),case when t is null then 'guest_unseated' else 'guest_seated' end);
end $$;

create or replace function public.seating_list(e uuid,term text default '',page_start integer default 0)
returns table(guest_id uuid,guest_name text,places integer,table_id uuid,table_name text)
language sql stable security definer set search_path='' as $$
 select g.id,g.name,g.permitted,t.id,t.name from public.guests g
 left join public.seat_assignments a on a.event_id=g.event_id and a.guest_id=g.id
 left join public.seating_tables t on t.id=a.table_id and t.event_id=e
 where g.event_id=e and g.revoked_at is null and private.access_role(e) in ('owner','co_organizer')
 and length(term)<=150 and (term='' or strpos(lower(g.name),lower(term))>0
   or strpos(lower(g.group_name),lower(term))>0 or strpos(lower(t.name),lower(term))>0 or strpos(lower(t.section),lower(term))>0)
 order by lower(g.name),g.id limit 51 offset greatest(0,least(page_start,100000))
$$;

create function public.event_attention(e uuid)
returns table(extra_requests bigint,unseated_groups bigint)
language sql stable security definer set search_path='' as $$
 select count(*) filter(where g.extra_requested>0),count(*) filter(where a.guest_id is null
   and exists(select 1 from public.seating_tables where event_id=e))
 from public.guests g left join public.seat_assignments a on a.guest_id=g.id and a.event_id=g.event_id
 where g.event_id=e and g.revoked_at is null and g.reply<>'declined' and private.access_role(e) in ('owner','co_organizer')
$$;

revoke all on function public.table_overview(uuid,text),public.save_seating_table(uuid,text,integer,text,uuid),
 public.remove_seating_table(uuid,uuid),public.event_attention(uuid) from public,anon,authenticated;
grant execute on function public.table_overview(uuid,text),public.save_seating_table(uuid,text,integer,text,uuid),
 public.remove_seating_table(uuid,uuid),public.event_attention(uuid) to authenticated;
