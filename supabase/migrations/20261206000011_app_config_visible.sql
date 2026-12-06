-- Config rows stay readable when switched off, so "off" also reaches open apps live (Realtime only sends rows the reader can see).
-- The app itself applies only active rows inside their time window.
drop policy if exists app_config_read on public.app_config;
create policy app_config_read on public.app_config for select using (true);
insert into public.eb_migrations (name) values ('20261206000011_app_config_visible.sql') on conflict do nothing;
