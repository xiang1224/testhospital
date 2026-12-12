-- INIZIO EMS and Police data schema for Supabase.

create table public.units (
  unit_code text primary key check (unit_code in ('ems', 'police')),
  name text not null
);

create table public.unit_ranks (
  unit_code text not null references public.units (unit_code) on delete cascade,
  rank_name text not null,
  sort_order integer not null,
  can_view_all_staff boolean not null default false,
  can_manage_staff_data boolean not null default false,
  primary key (unit_code, rank_name),
  unique (unit_code, sort_order)
);

create table public.staff_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  unit_code text not null references public.units (unit_code),
  employee_code text not null,
  full_name text not null,
  rank_name text not null,
  gender text,
  hired_on date,
  photo_url text,
  promotion_note text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (unit_code, employee_code),
  unique (id, unit_code),
  foreign key (unit_code, rank_name)
    references public.unit_ranks (unit_code, rank_name)
);

comment on column public.staff_profiles.auth_user_id is
  'Linked Supabase Auth user. Never store passwords or password hashes in this table.';

create table public.staff_certifications (
  id uuid primary key default gen_random_uuid(),
  staff_profile_id uuid not null references public.staff_profiles (id) on delete cascade,
  name text not null,
  acquired_on date,
  note text not null default '',
  icon text,
  created_at timestamptz not null default now()
);

create table public.staff_history (
  id uuid primary key default gen_random_uuid(),
  staff_profile_id uuid not null references public.staff_profiles (id) on delete cascade,
  happened_on date not null,
  event_type text not null,
  description text not null,
  created_at timestamptz not null default now()
);

create table public.promotion_criteria (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null,
  target_rank text not null,
  criterion_key text not null,
  description text not null,
  display_order integer not null default 0,
  unique (unit_code, target_rank, criterion_key),
  unique (id, unit_code),
  foreign key (unit_code, target_rank)
    references public.unit_ranks (unit_code, rank_name) on delete cascade
);

create table public.staff_promotion_progress (
  staff_profile_id uuid not null,
  unit_code text not null,
  target_rank text not null,
  criterion_key text not null,
  completed boolean not null default false,
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (staff_profile_id, target_rank, criterion_key),
  foreign key (staff_profile_id, unit_code)
    references public.staff_profiles (id, unit_code) on delete cascade,
  foreign key (unit_code, target_rank, criterion_key)
    references public.promotion_criteria (unit_code, target_rank, criterion_key) on delete cascade
);

create table public.unit_departments (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null references public.units (unit_code) on delete cascade,
  name text not null,
  icon text,
  description text not null default '',
  display_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (unit_code, name)
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null references public.units (unit_code) on delete cascade,
  published_on date not null default current_date,
  title text not null,
  important boolean not null default false,
  display_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.content_pages (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null references public.units (unit_code) on delete cascade,
  audience text not null check (audience in ('public', 'staff')),
  slug text not null,
  title text not null,
  markdown_body text not null default '',
  updated_on date,
  display_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (unit_code, audience, slug)
);

create table public.vehicle_catalog (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null references public.units (unit_code) on delete cascade,
  vehicle_key text not null,
  name text not null,
  code text,
  vehicle_type text,
  min_rank text,
  required_certification text,
  icon text,
  image_url text,
  note text not null default '',
  display_order integer not null default 0,
  unique (unit_code, vehicle_key),
  unique (id, unit_code),
  foreign key (unit_code, min_rank)
    references public.unit_ranks (unit_code, rank_name)
);

create table public.outfit_catalog (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null references public.units (unit_code) on delete cascade,
  outfit_key text not null,
  gender text,
  name text not null,
  min_rank text,
  description text not null default '',
  image_url text,
  details jsonb not null default '{}'::jsonb,
  display_order integer not null default 0,
  unique (unit_code, outfit_key),
  unique (id, unit_code),
  foreign key (unit_code, min_rank)
    references public.unit_ranks (unit_code, rank_name)
);

create table public.staff_outfit_preferences (
  staff_profile_id uuid primary key,
  unit_code text not null,
  outfit_id uuid not null,
  updated_at timestamptz not null default now(),
  foreign key (staff_profile_id, unit_code)
    references public.staff_profiles (id, unit_code) on delete cascade,
  foreign key (outfit_id, unit_code)
    references public.outfit_catalog (id, unit_code) on delete cascade
);

create table public.unit_settings (
  unit_code text not null references public.units (unit_code) on delete cascade,
  setting_key text not null,
  setting_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (unit_code, setting_key)
);

create index staff_profiles_auth_user_id_idx on public.staff_profiles (auth_user_id);
create index staff_profiles_unit_rank_idx on public.staff_profiles (unit_code, rank_name);
create index staff_certifications_profile_idx on public.staff_certifications (staff_profile_id);
create index staff_history_profile_date_idx on public.staff_history (staff_profile_id, happened_on desc);
create index staff_promotion_progress_unit_idx on public.staff_promotion_progress (unit_code, staff_profile_id);
create index content_pages_visibility_idx on public.content_pages (unit_code, audience, published, display_order);
create index announcements_visibility_idx on public.announcements (unit_code, published, published_on desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger staff_profiles_set_updated_at
before update on public.staff_profiles
for each row execute function public.set_updated_at();

create trigger unit_departments_set_updated_at
before update on public.unit_departments
for each row execute function public.set_updated_at();

create trigger announcements_set_updated_at
before update on public.announcements
for each row execute function public.set_updated_at();

create trigger content_pages_set_updated_at
before update on public.content_pages
for each row execute function public.set_updated_at();

create trigger staff_promotion_progress_set_updated_at
before update on public.staff_promotion_progress
for each row execute function public.set_updated_at();

create trigger staff_outfit_preferences_set_updated_at
before update on public.staff_outfit_preferences
for each row execute function public.set_updated_at();

create trigger unit_settings_set_updated_at
before update on public.unit_settings
for each row execute function public.set_updated_at();

create or replace function public.current_staff_profile_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select profile.id
  from public.staff_profiles as profile
  where profile.auth_user_id = (select auth.uid())
    and profile.active
  limit 1
$$;

create or replace function public.current_unit_code()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select profile.unit_code
  from public.staff_profiles as profile
  where profile.auth_user_id = (select auth.uid())
    and profile.active
  limit 1
$$;

create or replace function public.is_unit_manager(target_unit_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_profiles as profile
    join public.unit_ranks as rank
      on rank.unit_code = profile.unit_code
     and rank.rank_name = profile.rank_name
    where profile.auth_user_id = (select auth.uid())
      and profile.active
      and profile.unit_code = target_unit_code
       and rank.can_manage_staff_data
  )
$$;

create or replace function public.can_view_unit_staff(target_unit_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_profiles as profile
    join public.unit_ranks as rank
       on rank.unit_code = profile.unit_code
      and rank.rank_name = profile.rank_name
    where profile.auth_user_id = (select auth.uid())
       and profile.active
       and profile.unit_code = target_unit_code
       and rank.can_view_all_staff
  )
$$;

create or replace function public.can_read_staff_profile(target_staff_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_profiles as target
    where target.id = target_staff_profile_id
      and target.auth_user_id = (select auth.uid())
      and target.active
  ) or exists (
    select 1
    from public.staff_profiles as target
    where target.id = target_staff_profile_id
      and public.can_view_unit_staff(target.unit_code)
  )
$$;

create or replace function public.can_manage_staff_profile(target_staff_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_profiles as target
    where target.id = target_staff_profile_id
      and public.is_unit_manager(target.unit_code)
  )
$$;

revoke all on function public.set_updated_at() from public;
revoke all on function public.current_staff_profile_id() from public;
revoke all on function public.current_unit_code() from public;
revoke all on function public.is_unit_manager(text) from public;
revoke all on function public.can_view_unit_staff(text) from public;
revoke all on function public.can_read_staff_profile(uuid) from public;
revoke all on function public.can_manage_staff_profile(uuid) from public;
grant execute on function public.current_staff_profile_id() to anon, authenticated;
grant execute on function public.current_unit_code() to anon, authenticated;
grant execute on function public.is_unit_manager(text) to anon, authenticated;
grant execute on function public.can_view_unit_staff(text) to anon, authenticated;
grant execute on function public.can_read_staff_profile(uuid) to authenticated;
grant execute on function public.can_manage_staff_profile(uuid) to authenticated;

alter table public.units enable row level security;
alter table public.unit_ranks enable row level security;
alter table public.staff_profiles enable row level security;
alter table public.staff_certifications enable row level security;
alter table public.staff_history enable row level security;
alter table public.promotion_criteria enable row level security;
alter table public.staff_promotion_progress enable row level security;
alter table public.unit_departments enable row level security;
alter table public.announcements enable row level security;
alter table public.content_pages enable row level security;
alter table public.vehicle_catalog enable row level security;
alter table public.outfit_catalog enable row level security;
alter table public.staff_outfit_preferences enable row level security;
alter table public.unit_settings enable row level security;

create policy "Units are readable"
on public.units for select to anon, authenticated
using (true);

create policy "Ranks are readable"
on public.unit_ranks for select to anon, authenticated
using (true);

create policy "Staff can read their own profile or managers can read their unit"
on public.staff_profiles for select to authenticated
using (auth_user_id = (select auth.uid()) or public.can_view_unit_staff(unit_code));

create policy "Managers can manage unit staff profiles"
on public.staff_profiles for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

create policy "Staff can read their own certifications"
on public.staff_certifications for select to authenticated
using (public.can_read_staff_profile(staff_profile_id));

create policy "Managers can manage certifications"
on public.staff_certifications for all to authenticated
using (public.can_manage_staff_profile(staff_profile_id))
with check (public.can_manage_staff_profile(staff_profile_id));

create policy "Staff can read their own history"
on public.staff_history for select to authenticated
using (public.can_read_staff_profile(staff_profile_id));

create policy "Managers can manage history"
on public.staff_history for all to authenticated
using (public.can_manage_staff_profile(staff_profile_id))
with check (public.can_manage_staff_profile(staff_profile_id));

create policy "Staff can read their unit promotion criteria"
on public.promotion_criteria for select to authenticated
using (unit_code = (select public.current_unit_code()));

create policy "Managers can manage promotion criteria"
on public.promotion_criteria for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

create policy "Staff can read their own promotion progress or staff viewers can read their unit"
on public.staff_promotion_progress for select to authenticated
using (
  staff_profile_id = (select public.current_staff_profile_id())
  or public.can_view_unit_staff(unit_code)
);

create policy "Managers can manage promotion progress"
on public.staff_promotion_progress for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

create policy "Published departments are public"
on public.unit_departments for select to anon, authenticated
using (published or public.is_unit_manager(unit_code));

create policy "Managers can manage departments"
on public.unit_departments for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

create policy "Published announcements are public"
on public.announcements for select to anon, authenticated
using (published or public.is_unit_manager(unit_code));

create policy "Managers can manage announcements"
on public.announcements for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

create policy "Public pages and unit staff pages are readable"
on public.content_pages for select to anon, authenticated
using (
  (audience = 'public' and published)
  or (
    audience = 'staff'
    and published
    and unit_code = (select public.current_unit_code())
  )
  or public.is_unit_manager(unit_code)
);

create policy "Managers can manage content pages"
on public.content_pages for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

create policy "Unit staff can read vehicle catalog"
on public.vehicle_catalog for select to authenticated
using (unit_code = (select public.current_unit_code()));

create policy "Managers can manage vehicle catalog"
on public.vehicle_catalog for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

create policy "Unit staff can read outfit catalog"
on public.outfit_catalog for select to authenticated
using (unit_code = (select public.current_unit_code()));

create policy "Managers can manage outfit catalog"
on public.outfit_catalog for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

create policy "Staff can read their own outfit preference or managers can read their unit"
on public.staff_outfit_preferences for select to authenticated
using (
  staff_profile_id = (select public.current_staff_profile_id())
  or public.is_unit_manager(unit_code)
);

create policy "Staff can manage their own outfit preference"
on public.staff_outfit_preferences for all to authenticated
using (
  staff_profile_id = (select public.current_staff_profile_id())
  or public.is_unit_manager(unit_code)
)
with check (
  staff_profile_id = (select public.current_staff_profile_id())
  or public.is_unit_manager(unit_code)
);

create policy "Unit settings are readable by the public or unit staff"
on public.unit_settings for select to anon, authenticated
using (
  setting_key = 'join_url'
  or unit_code = (select public.current_unit_code())
);

create policy "Managers can manage unit settings"
on public.unit_settings for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

grant usage on schema public to anon, authenticated;
grant select on public.units, public.unit_ranks to anon, authenticated;
grant select on public.unit_departments, public.announcements, public.content_pages,
  public.unit_settings to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

insert into public.units (unit_code, name) values
  ('ems', 'INIZIO 醫護局'),
  ('police', 'INIZIO 警局');

insert into public.unit_ranks (
  unit_code, rank_name, sort_order, can_view_all_staff, can_manage_staff_data
) values
  ('ems', '救護員', 1, false, false),
  ('ems', '住院醫師', 2, false, false),
  ('ems', '主治醫師', 3, false, false),
  ('ems', '資深主治醫師', 4, false, false),
  ('ems', '主任', 5, true, false),
  ('ems', '副院長', 6, true, true),
  ('ems', '院長', 7, true, true),
  ('police', '實習警員 Cadet', 1, false, false),
  ('police', '單人實習 Solo Cadet', 2, false, false),
  ('police', '一級警員 Police Officer I', 3, false, false),
  ('police', '二級警員 Police Officer II', 4, false, false),
  ('police', '三級警員 Police Officer III', 5, false, false),
  ('police', '警長 Sergeant', 6, false, false),
  ('police', '警督 Lieutenant', 7, false, false),
  ('police', '警監 Captain', 8, true, true),
  ('police', '副總警監 Deputy Chief', 9, true, true),
  ('police', '總警監 Chief of Police', 10, true, true);
