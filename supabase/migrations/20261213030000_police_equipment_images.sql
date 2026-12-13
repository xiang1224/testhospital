alter table public.unit_equipment
  alter column item_key set default ('equipment-' || gen_random_uuid()::text);

insert into storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
) values (
  'police-equipment',
  'police-equipment',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Police staff can view police equipment images"
on storage.objects for select to authenticated
using (
  bucket_id = 'police-equipment'
  and (select public.current_unit_code()) = 'police'
);

create policy "Police managers can upload police equipment images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'police-equipment'
  and public.is_unit_manager('police')
);

create policy "Police managers can update police equipment images"
on storage.objects for update to authenticated
using (
  bucket_id = 'police-equipment'
  and public.is_unit_manager('police')
)
with check (
  bucket_id = 'police-equipment'
  and public.is_unit_manager('police')
);

create policy "Police managers can delete police equipment images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'police-equipment'
  and public.is_unit_manager('police')
);
