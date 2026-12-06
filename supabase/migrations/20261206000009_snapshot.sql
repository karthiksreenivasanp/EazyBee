-- One round trip for the app's start-up state (the student's own rows only; lives regenerate first).
create or replace function public.my_snapshot() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); st jsonb;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from students where id = uid) then return null; end if;
  st := get_state();
  return jsonb_build_object(
    'student', (select to_jsonb(s) - 'theta_n' from students s where id = uid) || coalesce(st, '{}'),
    'lessons', coalesce((select jsonb_agg(to_jsonb(l)) from lesson_progress l where student_id = uid), '[]'),
    'chapters', coalesce((select jsonb_agg(to_jsonb(c)) from chapter_progress c where student_id = uid), '[]'),
    'terms', coalesce((select jsonb_agg(to_jsonb(t)) from term_checks t where student_id = uid), '[]'),
    'mastery', coalesce((select jsonb_object_agg(concept_id, p_known) from concept_mastery where student_id = uid), '{}'),
    'memory', coalesce((select jsonb_agg(to_jsonb(m)) from item_memory m where student_id = uid), '[]'),
    'inventory', coalesce((select jsonb_agg(item_id) from inventory where student_id = uid), '[]'),
    'achievements', coalesce((select jsonb_agg(achievement_id) from student_achievements where student_id = uid), '[]'));
end $$;
revoke execute on function public.my_snapshot() from public, anon;
grant execute on function public.my_snapshot() to authenticated;
