create table private.reply_history (
 id bigint generated always as identity primary key,
 event_id uuid not null,
 guest_id uuid not null,
 reply public.reply not null check(reply in ('accepted','declined')),
 created_at timestamptz not null,
 foreign key(event_id,guest_id) references public.guests(event_id,id) on delete restrict
);
create index replies_event_time on private.reply_history(event_id,created_at);

-- Older records carry only the most recent response for each invitation.
insert into private.reply_history(event_id,guest_id,reply,created_at)
 select event_id,id,reply,replied_at from public.guests where replied_at is not null and reply in ('accepted','declined');

create function private.log_guest_reply() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into private.reply_history(event_id,guest_id,reply,created_at) values(new.event_id,new.id,new.reply,new.replied_at);
 return new;
end $$;
create trigger log_guest_reply after update of replied_at on public.guests
for each row when (new.replied_at is not null and new.replied_at is distinct from old.replied_at
  and (new.reply,new.attending,new.extra_requested) is distinct from (old.reply,old.attending,old.extra_requested))
execute function private.log_guest_reply();

create or replace function public.attendance_breakdown(e uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare inviters jsonb; replies jsonb; arrivals jsonb; zone text;
begin
 if coalesce(private.access_role(e),'') not in ('owner','co_organizer') then raise exception 'access_denied';end if;
 select timezone into strict zone from public.events where id=e;
 select coalesce(jsonb_agg(to_jsonb(r) order by invited desc,name,inviter_id),'[]') into inviters from (
   select coalesce(p.display_name,'') as name,g.inviter_id,coalesce(sum(g.permitted) filter(where g.revoked_at is null),0) as invited,
   coalesce(sum(g.attending) filter(where g.revoked_at is null),0) as confirmed,sum(g.admitted) as admitted
   from public.guests g left join public.profiles p on p.id=g.inviter_id where g.event_id=e group by g.inviter_id,p.display_name
 ) r;
 select coalesce(jsonb_agg(to_jsonb(r) order by day),'[]') into replies from (
   select (h.created_at at time zone zone)::date as day,count(*) as replies,
     count(*) filter(where h.reply='accepted') as accepted,count(*) filter(where h.reply='declined') as declined
   from private.reply_history h where h.event_id=e group by 1 order by 1 desc limit 90
 ) r;
 select coalesce(jsonb_agg(to_jsonb(r) order by day),'[]') into arrivals from (
   select (a.created_at at time zone zone)::date as day,sum(a.quantity) as admitted,
     coalesce(sum(a.quantity) filter(where a.quantity>0),0) as welcomed,
     coalesce(-sum(a.quantity) filter(where a.quantity<0),0) as corrected
   from public.admissions a where a.event_id=e group by 1 order by 1 desc limit 90
 ) r;
 return jsonb_build_object('inviters',inviters,'replies',replies,'arrivals',arrivals);
end $$;

create function public.event_report_snapshot(e uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('stats',public.event_report(e),'details',public.attendance_breakdown(e))
$$;

revoke all on function public.event_report_snapshot(uuid) from public,anon,authenticated;
grant execute on function public.event_report_snapshot(uuid) to authenticated;
