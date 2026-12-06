-- Live remote config: seasonal themes, banners and announcements change in every open app without an app update.
create table if not exists public.app_config (
  key text primary key,
  value jsonb not null default '{}',
  active boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.app_config enable row level security;
drop policy if exists app_config_read on public.app_config;
create policy app_config_read on public.app_config for select
  using (active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
grant select on public.app_config to anon, authenticated;
grant select, insert, update, delete on public.app_config to service_role;
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'app_config') then
    alter publication supabase_realtime add table public.app_config;
  end if;
end $$;
insert into public.app_config (key, value, active) values
  ('season', '{"id": "none"}', false),
  ('announcement', '{"title": "", "text": ""}', false)
on conflict (key) do nothing;
-- applied-migrations log used by scripts/migrate.mjs (service role only)
create table if not exists public.eb_migrations (name text primary key, applied_at timestamptz not null default now());
alter table public.eb_migrations enable row level security;
revoke all on public.eb_migrations from anon, authenticated;
insert into public.eb_migrations (name) values
  ('20261206000001_core.sql'), ('20261206000002_functions.sql'), ('20261206000003_seed_store.sql'), ('20261206000004_grade_subset.sql'),
  ('20261206000005_grants.sql'), ('20261206000006_mentor_context.sql'), ('20261206000007_no_lives_guard.sql'), ('20261206000008_item_memory_grants.sql'),
  ('20261206000009_snapshot.sql'), ('20261206000010_app_config.sql')
on conflict do nothing;
