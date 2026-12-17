create function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.administrators a join auth.users u on u.id=a.id where a.id=auth.uid() and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now()))
$$;
create function public.platform_access() returns boolean language sql stable security definer set search_path='' as $$select private.is_admin()$$;
create or replace function private.access_role(e uuid) returns text language sql stable security definer set search_path='' as $$
 select case when ev.owner_id=u.id then 'owner' else
 (select role::text from public.team_members where event_id=e and user_id=u.id and active) end
 from public.events ev,auth.users u where ev.id=e and u.id=auth.uid() and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())
$$;
create function public.event_role(e uuid) returns text language sql stable security definer set search_path='' as $$select private.access_role(e)$$;
create function public.change_event_state(e uuid,new_state public.event_state) returns void language plpgsql security definer set search_path='' as $$
begin
 perform private.lock_event(e,array['owner']);
 if new_state='published' and not exists(select from public.invitation_versions where event_id=e and published) then raise exception 'publish_first';end if;
 update public.events set state=new_state where id=e;
 insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'event_'||new_state::text);
end $$;
create function public.edit_guest(e uuid,g uuid,guest_name text,seats integer,contact_detail text,group_label text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform private.lock_guest(e,g);
 if exists(select from public.seat_assignments a join public.guests guest on guest.id=a.guest_id where a.guest_id=g and guest.permitted<>seats) then raise exception 'unseat_before_resize'; end if;
 update public.guests set name=trim(guest_name),permitted=seats,contact=contact_detail,group_name=group_label where id=g;
 perform private.check_capacity(e);
end $$;
create function public.import_guests(e uuid,entries jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare r text; n integer; 
begin
 r:=private.lock_event(e,array['owner','co_organizer','inviter']);
 if not exists(select from public.events where id=e and state in ('draft','published')) then raise exception 'event_closed'; end if;
 if jsonb_typeof(entries)<>'array' or jsonb_array_length(entries) not between 1 and 100 or octet_length(entries::text)>100000 then raise exception 'invalid_batch';end if;
 if exists(select from jsonb_to_recordset(entries) as x(name text,contact text) group by lower(trim(x.name)),lower(trim(coalesce(contact,''))) having count(*)>1)
 or exists(select from jsonb_to_recordset(entries) as x(name text,contact text) join public.guests g on g.event_id=e and g.revoked_at is null
 and (r<>'inviter' or g.inviter_id=auth.uid()) and lower(g.name)=lower(trim(x.name)) and lower(g.contact)=lower(trim(coalesce(x.contact,'')))) then raise exception 'duplicate_guest';end if;
 insert into public.guests(event_id,inviter_id,name,permitted,contact,group_name)
 select e,case when r='inviter' then auth.uid() end,trim(x.name),x.seats,trim(coalesce(x.contact,'')),trim(coalesce(x.group_name,''))
 from jsonb_to_recordset(entries) as x(name text,seats integer,contact text,group_name text);
 get diagnostics n=row_count;
 perform private.check_capacity(e);
 insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'guests_imported');
 return n;
end $$;
create function public.add_seating_table(e uuid,table_name text,seat_count integer) returns uuid language plpgsql security definer set search_path='' as $$
declare t uuid;begin
 perform private.lock_event(e,array['owner','co_organizer']);
 insert into public.seating_tables(event_id,name,seats) values(e,trim(table_name),seat_count) returning id into t;return t;
end $$;
create function public.assign_table(e uuid,g uuid,t uuid default null) returns void language plpgsql security definer set search_path='' as $$
declare required integer; available integer;begin
 perform private.lock_event(e,array['owner','co_organizer']);
 select permitted into strict required from public.guests where id=g and event_id=e and revoked_at is null;
 delete from public.seat_assignments where guest_id=g and event_id=e;
 if t is null then return;end if;
 select st.seats-coalesce(sum(guest.permitted),0) into available from public.seating_tables st left join public.seat_assignments a on a.table_id=st.id left join public.guests guest on guest.id=a.guest_id where st.event_id=e and st.id=t group by st.id;
 if available is null or available<required then raise exception 'table_full';end if;
 insert into public.seat_assignments values(g,e,t);
end $$;
create function public.submit_payment(e uuid,package_key text,receipt text) returns uuid language plpgsql security definer set search_path='' as $$
declare p public.packages; result uuid;begin
 perform private.lock_event(e,array['owner']);
 select * into strict p from public.packages where id=package_key and active and amount_minor>0;
 if p.guest_limit <= (select entitlement_limit from public.events where id=e) then raise exception 'already_entitled';end if;
 insert into public.payments(event_id,package_id,amount_minor,currency,guest_limit,reference,submitted_by)
 values(e,p.id,p.amount_minor,p.currency,p.guest_limit,upper(trim(receipt)),auth.uid()) returning id into result;
 return result;
end $$;
create function public.review_payment(payment uuid,approve boolean) returns void language plpgsql security definer set search_path='' as $$
declare p public.payments;begin
 if not private.is_admin() or approve is null then raise exception 'access_denied';end if;
 select * into strict p from public.payments where id=payment for update;
 if p.submitted_by=auth.uid() then raise exception 'independent_reviewer_required';end if;
 if p.status=(case when approve then 'approved' else 'rejected' end) then return;end if;
 if p.status<>'pending' then raise exception 'already_reviewed';end if;
 perform 1 from public.events where id=p.event_id for update;
 if approve then
  update public.events set package_id=p.package_id,entitlement_limit=p.guest_limit where id=p.event_id and entitlement_limit<p.guest_limit;
 end if;
 update public.payments set status=case when approve then 'approved' else 'rejected' end,reviewed_by=auth.uid(),reviewed_at=now() where id=p.id;
 insert into public.activity(event_id,actor_id,action) values(p.event_id,auth.uid(),case when approve then 'payment_approved' else 'payment_rejected' end);
end $$;
create policy review_payments on public.payments for select to authenticated using((select public.platform_access()));
create policy review_events on public.events for select to authenticated using((select public.platform_access()));
create policy review_profiles on public.profiles for select to authenticated using((select public.platform_access()));
create policy review_operations on public.activity for select to authenticated using((select public.platform_access()));
create policy review_packages on public.packages for select to authenticated using((select public.platform_access()));

create table private.admin_history(id bigint generated always as identity primary key,actor uuid not null references auth.users,action text not null,subject text not null,created_at timestamptz not null default now());
create function public.configure_package(package_key text,label text,limit_count integer,price_minor bigint,iso_currency text,enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise exception 'access_denied';end if;
 if package_key!~'^[a-z0-9-]{1,60}$' or length(trim(label)) not between 1 and 100 or (package_key='starter' and (price_minor<>0 or not enabled)) then raise exception 'invalid_package';end if;
 insert into public.packages values(package_key,trim(label),limit_count,price_minor,upper(iso_currency),enabled)
 on conflict(id) do update set name=excluded.name,guest_limit=excluded.guest_limit,amount_minor=excluded.amount_minor,currency=excluded.currency,active=excluded.active;
 insert into private.admin_history(actor,action,subject) values(auth.uid(),'package_updated',package_key);
end $$;
create function public.team_roster(e uuid) returns table(member uuid,name text,role public.team_role,allowance integer,used integer,active boolean)
language sql stable security definer set search_path='' as $$
 select m.user_id,p.display_name,m.role,m.allowance,coalesce(sum(case when g.revoked_at is null then g.permitted else g.admitted end),0)::integer,m.active
 from public.team_members m join public.profiles p on p.id=m.user_id left join public.guests g on g.event_id=m.event_id and g.inviter_id=m.user_id
 where m.event_id=e and (private.access_role(e) in ('owner','co_organizer') or (m.user_id=auth.uid() and m.active))
 group by m.user_id,m.event_id,p.display_name order by p.display_name,m.user_id limit 200
$$;
create function public.set_reply_deadline(e uuid,deadline timestamptz default null) returns void language plpgsql security definer set search_path='' as $$
begin
 perform private.lock_event(e,array['owner']);
 update public.events set reply_deadline=deadline where id=e and (deadline is null or deadline<=starts_at);
 if not found then raise exception 'invalid_deadline';end if;
end $$;
do $$
declare p regprocedure;begin
 for p in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in ('platform_access','event_role','change_event_state','edit_guest','import_guests','add_seating_table','assign_table','submit_payment','review_payment','configure_package','team_roster','set_reply_deadline') loop
 execute format('revoke all on function %s from public,anon,authenticated',p);
 execute format('grant execute on function %s to authenticated',p);
 end loop;
end $$;
revoke all on function private.is_admin() from public,anon,authenticated;
