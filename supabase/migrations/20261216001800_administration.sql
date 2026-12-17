-- The platform directory, work queues and audit details are only visible to active administrators.
drop function public.admin_people(text,integer);
create function public.admin_people(term text,page_start integer)
returns table(id uuid,name text,email text,suspended boolean,protected boolean,joined timestamptz)
language sql stable security definer set search_path='' as $$
  select p.id,p.display_name,u.email::text,coalesce(u.banned_until>now(),false),
    exists(select from private.administrators a where a.id=p.id),u.created_at
  from public.profiles p join auth.users u on u.id=p.id
  where (select private.is_admin()) and u.deleted_at is null and length(term)<=150
    and (strpos(lower(p.display_name),lower(term))>0 or strpos(lower(u.email),lower(term))>0 or p.id::text=term)
  order by u.created_at desc,p.id limit 31 offset greatest(0,least(page_start,100000))
$$;

create function public.admin_events(term text,page_start integer)
returns table(id uuid,title text,state public.event_state,host text,starts_at timestamptz,zone text,
  capacity integer,package_name text,guest_limit integer)
language sql stable security definer set search_path='' as $$
  select e.id,e.title,e.state,coalesce(nullif(p.display_name,''),u.email::text),e.starts_at,e.timezone,
    e.capacity,e.package_name,e.entitlement_limit
  from public.events e join public.profiles p on p.id=e.owner_id join auth.users u on u.id=p.id
  where (select private.is_admin()) and length(term)<=150 and
    (strpos(lower(e.title),lower(term))>0 or strpos(lower(u.email),lower(term))>0 or e.id::text=term)
  order by e.created_at desc,e.id limit 31 offset greatest(0,least(page_start,100000))
$$;
create index admin_events_recent on public.events(created_at desc,id);
create index support_open on public.support_requests(created_at) where response is null;
create function public.admin_support(open_only boolean,page_start integer)
returns table(id uuid,requester text,email text,message text,response text,created_at timestamptz)
language sql stable security definer set search_path='' as $$
  select r.id,p.display_name,u.email::text,r.message,r.response,r.created_at
  from public.support_requests r join public.profiles p on p.id=r.user_id join auth.users u on u.id=r.user_id
  where (select private.is_admin()) and (not open_only or r.response is null)
  order by r.created_at desc,r.id limit 31 offset greatest(0,least(page_start,100000))
$$;
drop function public.admin_history_page(integer);
create function public.admin_history_page(page_start integer)
returns table(action text,subject text,at_time timestamptz,record_id bigint,actor_id uuid,actor text)
language sql stable security definer set search_path='' as $$
  select h.action,h.subject,h.created_at,h.id,h.actor,coalesce(nullif(p.display_name,''),h.actor::text)
  from private.admin_history h left join public.profiles p on p.id=h.actor
  where (select private.is_admin()) order by h.id desc limit 31 offset greatest(0,least(100000,page_start))
$$;
create function public.admin_queue() returns table(receipts bigint,requests bigint)
language sql stable security definer set search_path='' as $$
  select (select count(*) from public.payments where provider='manual' and status='pending'),
    (select count(*) from public.support_requests where response is null)
  where private.is_admin()
$$;

create function public.admin_restore_event(e uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not private.is_admin() then raise exception 'access_denied'; end if;
  update public.events set state='draft' where id=e and state='archived';
  if not found then raise exception 'event_unavailable'; end if;
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'event_draft');
  insert into private.admin_history(actor,action,subject) values(auth.uid(),'event_restored',e::text);
end $$;

-- Allow an owner to withdraw a mistaken reference, without ever approving their own receipt.
alter table public.payments drop constraint payment_outcome,
  add constraint payment_outcome check (
    ((status='pending') = (reviewed_at is null)) and
    ((provider='manual' and status in ('pending','approved','rejected','canceled')
      and ((status in ('pending','canceled')) = (reviewed_by is null)) and reviewed_by is distinct from submitted_by)
      or (provider='simulated' and status in ('pending','successful','failed','canceled') and reviewed_by is null))
  );
create function public.withdraw_receipt(e uuid,payment uuid) returns void
language plpgsql security definer set search_path='' as $$
declare r public.payments;
begin
  perform private.lock_event(e,array['owner']);
  select * into strict r from public.payments where id=payment and event_id=e and submitted_by=auth.uid()
    and provider='manual' for update;
  if r.status='canceled' then return; end if;
  if r.status<>'pending' then raise exception 'already_reviewed'; end if;
  update public.payments set status='canceled',reviewed_at=clock_timestamp() where id=payment;
  insert into public.payment_transactions(payment_id,status,actor_id) values(payment,'canceled',auth.uid());
  insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'receipt_withdrawn');
end $$;
revoke all on function public.admin_people(text,integer),public.admin_events(text,integer),
  public.admin_support(boolean,integer),public.admin_history_page(integer),public.admin_queue(),
  public.admin_restore_event(uuid),public.withdraw_receipt(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function public.admin_people(text,integer),public.admin_events(text,integer),
  public.admin_support(boolean,integer),public.admin_history_page(integer),public.admin_queue(),
  public.admin_restore_event(uuid),public.withdraw_receipt(uuid,uuid) to authenticated;
