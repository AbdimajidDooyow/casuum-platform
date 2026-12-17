create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
revoke create on schema public from public, anon, authenticated;
-- Supabase installations can grant table and function access by default.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, public;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;
alter default privileges for role postgres revoke execute on functions from public;

create type public.event_state as enum ('draft','published','completed','canceled','archived');
create type public.team_role as enum ('co_organizer','inviter','gate');
create type public.reply as enum ('pending','accepted','declined');
create type public.occasion as enum ('wedding','engagement','birthday','graduation','dinner','corporate','conference','other');

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default '' check (length(display_name) <= 120),
  locale text not null default 'so' check (locale in ('en','so'))
);
create function private.create_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,display_name,locale) values
    (new.id,left(coalesce(new.raw_user_meta_data->>'display_name',''),120),
     case when new.raw_user_meta_data->>'locale' = 'en' then 'en' else 'so' end);
  return new;
end $$;
create trigger casuum_profile after insert on auth.users for each row execute function private.create_profile();
insert into public.profiles(id) select id from auth.users on conflict do nothing;
create table private.administrators (id uuid primary key references auth.users on delete cascade);
create table public.packages (
  id text primary key, name text not null, guest_limit integer not null check(guest_limit between 1 and 100000),
  amount_minor bigint not null check(amount_minor >= 0), currency text not null check(currency ~ '^[A-Z]{3}$'),
  active boolean not null default true
);
-- A free entitlement is available on all installations. Paid prices require configuration.
insert into public.packages values ('starter','Starter',30,0,'USD',true);
create table public.events (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users on delete restrict,
  title text not null check(length(trim(title)) between 1 and 150), occasion public.occasion not null,
  starts_at timestamptz not null, timezone text not null default 'Africa/Mogadishu',
  venue text not null default '' check(length(venue)<=300), locale text not null check(locale in ('en','so')),
  capacity integer not null check(capacity between 1 and 100000),
  entitlement_limit integer not null check(capacity <= entitlement_limit),
  package_id text not null references public.packages, state public.event_state not null default 'draft',
  reply_deadline timestamptz, created_at timestamptz not null default now()
);
create index events_owner on public.events(owner_id,starts_at,id);
create table public.team_members (
  event_id uuid references public.events on delete restrict, user_id uuid references auth.users on delete restrict,
  role public.team_role not null, allowance integer not null default 0 check(allowance between 0 and 100000),
  active boolean not null default true, primary key(event_id,user_id),
  check(role = 'inviter' or allowance=0)
);
create index team_by_user on public.team_members(user_id,event_id) where active;
create table public.guests (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events on delete restrict,
  inviter_id uuid, name text not null check(length(trim(name)) between 1 and 150),
  contact text not null default '' check(length(contact)<=200), group_name text not null default '' check(length(group_name)<=100),
  permitted integer not null check(permitted between 1 and 100000), admitted integer not null default 0 check(admitted between 0 and permitted),
  reply public.reply not null default 'pending', attending integer not null default 0 check(attending between 0 and permitted),
  extra_requested integer not null default 0 check(extra_requested between 0 and 100),
  revoked_at timestamptz, replied_at timestamptz, created_at timestamptz not null default now(),
  check ((reply='accepted' and attending>=1) or (reply<>'accepted' and attending=0)),
  unique(event_id,id), foreign key(event_id,inviter_id) references public.team_members
);
create index guests_by_event on public.guests(event_id,lower(name),id);
create index guests_by_inviter on public.guests(event_id,inviter_id);
create index guests_by_response on public.guests(event_id,reply,created_at,id);
create table private.guest_keys (
  guest_id uuid primary key references public.guests, invitation_hash bytea not null unique, pass_hash bytea not null unique
);
create table public.admissions (
  request_id uuid primary key, event_id uuid not null, guest_id uuid not null,
  operator_id uuid not null references auth.users on delete restrict,
  quantity integer not null check(quantity<>0), reason text check(length(reason) between 1 and 300),
  created_at timestamptz not null default now(), foreign key(event_id,guest_id) references public.guests(event_id,id),
  check(quantity>0 or reason is not null)
);
create index admissions_event_time on public.admissions(event_id,created_at);
create table public.invitation_versions (
  id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events,
  template_key text not null, template_version integer not null check(template_version>0),
  design jsonb not null check(jsonb_typeof(design)='object' and octet_length(design::text)<=20000),
  published boolean not null default false, created_at timestamptz not null default now()
);
create unique index one_current_draft on public.invitation_versions(event_id) where not published;
create index edition_history on public.invitation_versions(event_id,created_at desc) where published;
create table public.seating_tables (
  id uuid primary key default gen_random_uuid(),event_id uuid not null references public.events,
  name text not null check(length(trim(name)) between 1 and 100), seats integer not null check(seats between 1 and 1000),
  unique(event_id,id), unique(event_id,name)
);
create table public.seat_assignments (
  guest_id uuid primary key,event_id uuid not null,table_id uuid not null,
  foreign key(event_id,guest_id) references public.guests(event_id,id),
  foreign key(event_id,table_id) references public.seating_tables(event_id,id)
);
create index assignments_by_table on public.seat_assignments(table_id);
create table public.payments (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events,
  package_id text not null references public.packages, amount_minor bigint not null check(amount_minor>0),
  currency text not null check(currency ~ '^[A-Z]{3}$'), guest_limit integer not null check(guest_limit>0),
  reference text not null unique check(length(trim(reference)) between 3 and 100), submitted_by uuid not null references auth.users,
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users, reviewed_at timestamptz,created_at timestamptz not null default now(),
  check((status='pending')=(reviewed_by is null) and (reviewed_by is null)=(reviewed_at is null))
);
create index payments_review on public.payments(status,created_at);
create table public.activity (
  id bigint generated always as identity primary key,event_id uuid not null references public.events,
  actor_id uuid references auth.users on delete set null, action text not null, created_at timestamptz not null default now()
);
create index activity_timeline on public.activity(event_id,created_at desc,id);
create table private.team_invites (
  token_hash bytea primary key,event_id uuid not null references public.events,email text not null,
  role public.team_role not null,allowance integer not null check(allowance>=0),
  expires_at timestamptz not null,accepted_at timestamptz
);

create function private.access_role(e uuid) returns text language sql stable security definer set search_path='' as $$
  select case when owner_id=(select auth.uid()) then 'owner' else
    (select role::text from public.team_members where event_id=e and user_id=(select auth.uid()) and active) end
  from public.events where id=e
$$;
revoke all on function private.access_role(uuid) from public,anon;
grant usage on schema private to authenticated;
grant execute on function private.access_role(uuid) to authenticated;
do $$
declare name text;
begin
  foreach name in array array['profiles','packages','events','team_members','guests','admissions','invitation_versions','seating_tables','seat_assignments','payments','activity'] loop
    execute format('alter table public.%I enable row level security',name);
    execute format('revoke all on public.%I from anon,authenticated,public',name);
    execute format('grant select on public.%I to authenticated',name);
  end loop;
end $$;
revoke all on all tables in schema private from public,anon,authenticated;
create policy own_profile on public.profiles for select to authenticated using(id=(select auth.uid()));
grant update(display_name,locale) on public.profiles to authenticated;
create policy edit_profile on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy available_packages on public.packages for select to authenticated using(active);
create policy visible_events on public.events for select to authenticated using(private.access_role(id) is not null);
create policy visible_team on public.team_members for select to authenticated using(user_id=(select auth.uid()) or private.access_role(event_id) in ('owner','co_organizer'));
create policy visible_guests on public.guests for select to authenticated using(private.access_role(event_id) in ('owner','co_organizer') or (private.access_role(event_id)='inviter' and inviter_id=(select auth.uid())));
create policy visible_admissions on public.admissions for select to authenticated using(private.access_role(event_id) in ('owner','co_organizer'));
create policy visible_design on public.invitation_versions for select to authenticated using(private.access_role(event_id) in ('owner','co_organizer'));
create policy visible_seating on public.seating_tables for select to authenticated using(private.access_role(event_id) in ('owner','co_organizer'));
create policy visible_assignments on public.seat_assignments for select to authenticated using(private.access_role(event_id) in ('owner','co_organizer'));
create policy visible_payments on public.payments for select to authenticated using(private.access_role(event_id)='owner');
create policy visible_activity on public.activity for select to authenticated using(private.access_role(event_id) in ('owner','co_organizer'));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('invitation-assets','invitation-assets',false,5242880,array['image/jpeg','image/png','image/webp']);
create function private.can_design_asset(path text) returns boolean language sql stable security definer set search_path='' as $$
  select case when split_part(path,'/',1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  then private.access_role(split_part(path,'/',1)::uuid) in ('owner','co_organizer') else false end
$$;
revoke all on function private.can_design_asset(text) from public,anon;
grant execute on function private.can_design_asset(text) to authenticated;
create policy view_event_files on storage.objects for select to authenticated using(bucket_id='invitation-assets' and private.can_design_asset(name));
-- Uploads go through a trusted image decoder before being stored. Clients cannot write objects directly.
