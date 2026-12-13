alter table public.content_pages
  add column content_type text not null default 'handbook'
  check (content_type in ('handbook', 'document', 'robbery'));

alter table public.unit_ranks
  add column description text not null default '';

revoke update on public.unit_ranks from authenticated;
grant update (description) on public.unit_ranks to authenticated;

create policy "Managers can edit rank descriptions"
on public.unit_ranks for update to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

create table public.unit_equipment (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null references public.units (unit_code) on delete cascade,
  item_key text not null,
  category text not null,
  name text not null,
  description text not null default '',
  image_url text,
  display_order integer not null default 0,
  available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (unit_code, item_key),
  unique (id, unit_code)
);

create table public.staff_equipment_assignments (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null,
  staff_profile_id uuid not null,
  equipment_id uuid not null,
  quantity integer not null default 1 check (quantity > 0),
  issued_on date not null default current_date,
  status text not null default 'issued'
    check (status in ('issued', 'returned', 'lost', 'repair')),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (staff_profile_id, equipment_id),
  foreign key (staff_profile_id, unit_code)
    references public.staff_profiles (id, unit_code) on delete cascade,
  foreign key (equipment_id, unit_code)
    references public.unit_equipment (id, unit_code) on delete cascade
);

create index staff_equipment_assignments_profile_idx
  on public.staff_equipment_assignments (staff_profile_id, issued_on desc);
create index unit_equipment_unit_category_idx
  on public.unit_equipment (unit_code, category, display_order);

create trigger unit_equipment_set_updated_at
before update on public.unit_equipment
for each row execute function public.set_updated_at();

create trigger staff_equipment_assignments_set_updated_at
before update on public.staff_equipment_assignments
for each row execute function public.set_updated_at();

alter table public.unit_equipment enable row level security;
alter table public.staff_equipment_assignments enable row level security;

create policy "Unit staff can read their equipment catalog"
on public.unit_equipment for select to authenticated
using (unit_code = (select public.current_unit_code()));

create policy "Managers can manage unit equipment"
on public.unit_equipment for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

create policy "Staff can read their issued equipment"
on public.staff_equipment_assignments for select to authenticated
using (
  staff_profile_id = (select public.current_staff_profile_id())
  or public.is_unit_manager(unit_code)
);

create policy "Managers can manage issued equipment"
on public.staff_equipment_assignments for all to authenticated
using (public.is_unit_manager(unit_code))
with check (public.is_unit_manager(unit_code));

grant select on public.unit_equipment, public.staff_equipment_assignments to authenticated;
grant insert, update, delete on public.unit_equipment, public.staff_equipment_assignments to authenticated;

insert into public.content_pages (
  unit_code, audience, content_type, slug, title, markdown_body,
  updated_on, display_order, published
) values (
  'police', 'staff', 'handbook', 'police-handbook', '警局員工手冊',
  E'## 歡迎加入警局\n\n本手冊由警局管理階層維護，供在職員工閱讀。\n\n- 請由左側「員工手冊」閱讀最新規範與勤務流程。\n- 如需補充或修正內容，請聯絡警局管理階層。\n- 手冊內容更新後會即時同步至員工專區。',
  '2026-12-13', 1, true
)
on conflict (unit_code, audience, slug) do nothing;
