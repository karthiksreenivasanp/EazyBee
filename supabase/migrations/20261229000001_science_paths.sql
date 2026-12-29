-- Private Science Lab practice data. Never use these client snapshots to grant school rewards.
create table if not exists public.science_paths (
  student_id uuid not null references public.students(id) on delete cascade,
  slot text not null check (length(slot) between 1 and 90 and slot like 'eb.science.%'),
  revision integer not null check (revision > 0),
  state jsonb not null check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 524288),
  primary key(student_id,slot)
);
alter table public.science_paths enable row level security;
revoke all on public.science_paths from anon,authenticated;
grant select,insert,update on public.science_paths to authenticated;
grant all on public.science_paths to service_role;
drop policy if exists science_self on public.science_paths;
create policy science_self on public.science_paths for all to authenticated
  using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));
