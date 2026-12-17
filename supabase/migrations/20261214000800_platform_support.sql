create table public.template_availability (
 template_key text primary key check(template_key ~ '^[a-z][a-z0-9-]{0,60}$'),
 enabled boolean not null
);
alter table public.template_availability enable row level security;
revoke all on public.template_availability from public,anon,authenticated;
grant select on public.template_availability to authenticated;
create policy template_catalog on public.template_availability for select to authenticated using(true);
create function private.check_template() returns trigger language plpgsql set search_path='' as $$
begin
 if exists(select 1 from public.template_availability where template_key=new.template_key and not enabled) then raise exception 'template_unavailable';end if;
 return new;
end $$;
create trigger check_template before insert or update on public.invitation_versions for each row execute function private.check_template();
create function public.set_template_available(template text,enabled_value boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise exception 'access_denied';end if;
 insert into public.template_availability values(template,enabled_value) on conflict(template_key) do update set enabled=excluded.enabled;
 insert into private.admin_history(actor,action,subject) values(auth.uid(),case when enabled_value then 'template_enabled' else 'template_paused' end,template);
end $$;
create table public.support_requests (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users on delete restrict,
 message text not null check(length(trim(message)) between 1 and 1200),
 response text check(length(trim(response)) between 1 and 1600),
 created_at timestamptz not null default now(),answered_at timestamptz,answered_by uuid references auth.users,
 check((answered_at is null)=(response is null) and (answered_by is null)=(response is null))
);
create index support_by_user on public.support_requests(user_id,created_at desc);
alter table public.support_requests enable row level security;
revoke all on public.support_requests from public,anon,authenticated;
grant select on public.support_requests to authenticated;
create policy support_access on public.support_requests for select to authenticated using(user_id=(select auth.uid()) or (select public.platform_access()));
create function public.request_help(body text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.profiles where id=auth.uid() for update;
 if not found or exists(select 1 from public.support_requests where user_id=auth.uid() and created_at>now()-interval '1 minute') then raise exception 'request_unavailable';end if;
 insert into public.support_requests(user_id,message) values(auth.uid(),trim(body));
end $$;
create function public.answer_help(ticket uuid,answer text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise exception 'access_denied';end if;
 update public.support_requests set response=trim(answer),answered_at=now(),answered_by=auth.uid() where id=ticket and response is null;
 if not found then raise exception 'request_unavailable';end if;
 insert into private.admin_history(actor,action,subject) values(auth.uid(),'support_answered',ticket::text);
end $$;
create function public.admin_history_page(page_start integer) returns table(action text,subject text,at_time timestamptz)
language sql stable security definer set search_path='' as $$
 select h.action,h.subject,h.created_at from private.admin_history h where private.is_admin() order by h.id desc limit 31 offset greatest(0,least(100000,page_start))
$$;
create function public.admin_archive_event(e uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise exception 'access_denied';end if;
 update public.events set state='archived' where id=e;
 if not found then raise exception 'event_unavailable';end if;
 insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'event_archived');
 insert into private.admin_history(actor,action,subject) values(auth.uid(),'event_archived',e::text);
end $$;
revoke all on function public.set_template_available(text,boolean),public.request_help(text),public.answer_help(uuid,text),public.admin_history_page(integer),public.admin_archive_event(uuid) from public,anon,authenticated;
grant execute on function public.set_template_available(text,boolean),public.request_help(text),public.answer_help(uuid,text),public.admin_history_page(integer),public.admin_archive_event(uuid) to authenticated;
