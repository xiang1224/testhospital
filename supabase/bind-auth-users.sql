-- Run in Supabase SQL Editor after creating Authentication users.
-- Auth email format: <3-digit employee code>@staff.inizio.invalid

begin;

update public.staff_profiles as profile
set auth_user_id = auth_user.id
from auth.users as auth_user
where
  profile.employee_code ~ '^[0-9]{3}$'
  and lower(auth_user.email) = lower(profile.employee_code || '@staff.inizio.invalid')
  and (
    profile.auth_user_id is null
    or profile.auth_user_id <> auth_user.id
  );

-- Optional: review profiles that still need an Auth account or binding.
select
  employee_code,
  unit_code,
  full_name,
  auth_user_id,
  active
from public.staff_profiles
where auth_user_id is null
order by unit_code, employee_code;

commit;
