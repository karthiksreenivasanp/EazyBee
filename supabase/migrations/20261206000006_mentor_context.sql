-- One round trip for everything the mentor needs (student, lesson, concepts with mastery, open doubts, prerequisites, book passages).
create or replace function public.mentor_context(p_user uuid, p_lesson text, p_concept text, p_query text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'student', (select jsonb_build_object('name', display_name, 'grade', grade, 'interests', interests) from students where id = p_user),
    'lesson', (select jsonb_build_object('id', l.id, 'title', l.title, 'book', l.book_ref, 'chapter', l.chapter_id, 'ch_no', c.no, 'ch_name', c.full_name)
               from lessons l join chapters c on c.id = l.chapter_id where l.id = p_lesson),
    'concepts', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name, 'summary', k.summary,
                  'p', coalesce(m.p_known, 0.2)) order by k.sort)
               from concepts k left join concept_mastery m on m.concept_id = k.id and m.student_id = p_user where k.lesson_id = p_lesson), '[]'),
    'doubts', coalesce((select jsonb_agg(d) from (select id, concept_id, kind, body from student_memory
               where student_id = p_user and not resolved and concept_id in (select id from concepts where lesson_id = p_lesson)
               order by created_at desc limit 5) d), '[]'),
    'prereq', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'name', k.name, 'p', coalesce(m.p_known, 0.2)))
               from concept_edges e join concepts k on k.id = e.src left join concept_mastery m on m.concept_id = k.id and m.student_id = p_user
               where e.dst = p_concept and e.kind = 'prereq'), '[]'),
    'facts', coalesce((select jsonb_agg(f) from kb_search(p_query, (select chapter_id from lessons where id = p_lesson), p_lesson, 5) f), '[]'));
$$;
revoke execute on function public.mentor_context(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.mentor_context(uuid, text, text, text) to service_role;
create index if not exists student_memory_open on public.student_memory (student_id, concept_id) where not resolved;
