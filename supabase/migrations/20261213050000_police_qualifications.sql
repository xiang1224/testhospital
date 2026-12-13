alter table public.staff_profiles
  add column if not exists department_qualifications text[] not null default '{}',
  add column if not exists weapon_qualifications text[] not null default '{}',
  add column if not exists vehicle_qualifications uuid[] not null default '{}',
  add column if not exists phone text not null default '',
  add column if not exists discord_id text not null default '';

alter table public.vehicle_catalog
  alter column vehicle_key set default ('vehicle-' || gen_random_uuid()::text);

alter table public.staff_profiles
  drop constraint if exists staff_profiles_employee_code_format;
alter table public.staff_profiles
  add constraint staff_profiles_employee_code_format
  check (employee_code ~ '^[0-9]{3}$') not valid;

drop policy if exists "Unit staff can read all staff profiles" on public.staff_profiles;
create policy "Unit staff can read all staff profiles"
on public.staff_profiles for select to authenticated
using (unit_code = (select public.current_unit_code()));
