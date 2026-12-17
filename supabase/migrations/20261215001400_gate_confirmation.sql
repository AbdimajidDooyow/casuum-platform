create function public.gate_pass(e uuid, pass text)
returns table(guest_id uuid,guest_name text,permitted_count integer,expected integer,already_in integer)
language sql stable security definer set search_path='' as $$
 select g.id,g.name,g.permitted,g.attending,g.admitted
 from private.guest_keys k join public.guests g on g.id=k.guest_id join public.events ev on ev.id=g.event_id
 where ev.id=e and ev.state='published' and g.revoked_at is null and k.revoked_at is null and g.reply='accepted'
   and private.access_role(e) in ('owner','co_organizer','gate')
   and pass ~ '^[a-f0-9]{64}$' and k.pass_hash=extensions.digest(pass,'sha256')
$$;

create function public.gate_totals(e uuid) returns table(welcomed bigint,remaining bigint)
language sql stable security definer set search_path='' as $$
 select coalesce(sum(g.admitted),0),coalesce(sum(g.attending-g.admitted) filter(where g.revoked_at is null and g.reply='accepted'),0)
 from public.events ev left join public.guests g on g.event_id=ev.id
 where ev.id=e and private.access_role(e) in ('owner','co_organizer','gate')
 group by ev.id
$$;

create function public.gate_receipt(e uuid, operation uuid) returns integer
language sql stable security definer set search_path='' as $$
 select quantity from public.admissions
 where event_id=e and request_id=operation and operator_id=auth.uid()
   and private.access_role(e) in ('owner','co_organizer','gate')
$$;

create function private.log_admission() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.activity(event_id,actor_id,action)
 values(new.event_id,new.operator_id,case when new.quantity>0 then 'guest_welcomed' else 'admission_corrected' end);
 return new;
end $$;
create trigger log_admission after insert on public.admissions for each row execute function private.log_admission();

revoke all on function public.gate_pass(uuid,text),public.gate_totals(uuid),public.gate_receipt(uuid,uuid) from public,anon,authenticated;
grant execute on function public.gate_pass(uuid,text),public.gate_totals(uuid),public.gate_receipt(uuid,uuid) to authenticated;
