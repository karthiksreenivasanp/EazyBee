-- Shared authored practice items. These never grant school rewards.
create table if not exists public.science_variants (
  id text primary key,
  concept_id text not null,
  lesson_id text not null,
  form text not null check (form in ('guide','apply','scene')),
  difficulty double precision not null check (difficulty between -3 and 3),
  prerequisites jsonb not null check (jsonb_typeof(prerequisites)='array'),
  source text not null,
  review_status text not null,
  prompt jsonb not null check (jsonb_typeof(prompt)='object' and prompt ?& array['q','o','a','why','hint','misconceptions']),
  unique(concept_id,form)
);
alter table public.science_variants enable row level security;
revoke all on public.science_variants from anon, authenticated;
grant select on public.science_variants to authenticated;
grant all on public.science_variants to service_role;
drop policy if exists read_science_variants on public.science_variants;
create policy read_science_variants on public.science_variants for select to authenticated using (true);

-- Keep a single source of truth. The view reads only the caller's own RLS-protected
-- profile slots and cannot turn private practice results into school grades.
create or replace view public.science_concept_progress with (security_invoker=true) as
select p.student_id,p.slot,p.revision,s.key as concept_id,
  s.value->'attempts' as attempts, s.value->'misses' as misses, s.value->'assisted' as hints,
  s.value->>'lastId' as last_item, s.value->'independent' as independent_items,
  s.value->'revisitAt' as revisit_at_ms, s.value->'verified' as delayed_success,
  p.state->'mastery'->s.key as mastery
from public.science_paths p cross join lateral jsonb_each(
  case when jsonb_typeof(p.state->'skills')='object' then p.state->'skills' else '{}'::jsonb end
) s
where p.student_id=(select auth.uid());
revoke all on public.science_concept_progress from anon,authenticated;
grant select on public.science_concept_progress to authenticated;
