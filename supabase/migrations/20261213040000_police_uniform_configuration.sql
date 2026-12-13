alter table public.outfit_catalog
  alter column outfit_key set default ('uniform-' || gen_random_uuid()::text);
