create function public.admin_account_status(subject_id uuid, suspend boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() or subject_id=auth.uid() or exists(select from private.administrators where id=subject_id) then raise exception 'access_denied';end if;
 update auth.users set banned_until=case when suspend then now()+interval '100 years' else null end where id=subject_id and deleted_at is null;
 if not found then raise exception 'account_unavailable';end if;
 insert into private.admin_history(actor,action,subject) values(auth.uid(),case when suspend then 'account_suspended' else 'account_restored' end,subject_id::text);
end $$;
create function public.admin_people(term text,page_start integer) returns table(id uuid,name text,suspended boolean,protected boolean)
language sql stable security definer set search_path='' as $$
 select p.id,p.display_name,coalesce(u.banned_until>now(),false),exists(select from private.administrators a where a.id=p.id)
 from public.profiles p join auth.users u on u.id=p.id where private.is_admin() and u.deleted_at is null and length(term)<=150
 and strpos(lower(p.display_name),lower(term))>0 order by lower(p.display_name),p.id limit 31 offset greatest(0,least(page_start,100000))
$$;
create function public.check_api_account() returns void language plpgsql stable security definer set search_path='' as $$
begin
 if auth.role()='authenticated' and not exists(select from auth.users where id=auth.uid() and deleted_at is null and (banned_until is null or banned_until<=now())) then
 raise insufficient_privilege using message='account_unavailable';
 end if;
end $$;

revoke all on function public.check_api_account() from public;
grant execute on function public.check_api_account() to authenticated,anon,service_role;
do $$
begin
 if exists(select from pg_roles r,unnest(r.rolconfig) as c where r.rolname='authenticator' and c like 'pgrst.db_pre_request=%' and c<>'pgrst.db_pre_request=public.check_api_account') then raise exception 'existing_pre_request_hook_requires_integration';end if;
end $$;
alter role authenticator set pgrst.db_pre_request='public.check_api_account';
notify pgrst,'reload config';
create table public.event_updates(event_id uuid primary key references public.events on delete cascade,updated_at timestamptz not null default now());
alter table public.event_updates enable row level security;
revoke all on public.event_updates from public,anon,authenticated;
grant select on public.event_updates to authenticated;
create policy member_updates on public.event_updates for select to authenticated using(private.access_role(event_id) is not null);
create function private.event_changed() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.event_updates(event_id) values(new.event_id) on conflict(event_id) do update set updated_at=clock_timestamp();
 return new;
end $$;
create trigger admission_update after insert on public.admissions for each row execute function private.event_changed();
create trigger guest_update after update of reply,extra_requested on public.guests for each row execute function private.event_changed();
create trigger activity_update after insert on public.activity for each row execute function private.event_changed();
alter publication supabase_realtime add table public.event_updates;
create table private.reply_limits(guest_id uuid primary key references public.guests on delete cascade,started timestamptz not null,total integer not null);
create function private.limit_replies() returns trigger language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 insert into private.reply_limits values(new.id,now(),1)
 on conflict(guest_id) do update set started=case when reply_limits.started<now()-interval '1 minute' then now() else reply_limits.started end,
 total=case when reply_limits.started<now()-interval '1 minute' then 1 else reply_limits.total+1 end returning total into n;
 if n>15 then raise exception 'please_wait';end if;
 return new;
end $$;
create trigger limit_guest_replies before update of replied_at on public.guests for each row execute function private.limit_replies();
revoke all on function public.admin_account_status(uuid,boolean),public.admin_people(text,integer) from public,anon,authenticated;
grant execute on function public.admin_account_status(uuid,boolean),public.admin_people(text,integer) to authenticated;
