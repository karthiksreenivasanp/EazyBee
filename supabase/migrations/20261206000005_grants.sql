-- This project does not auto-expose tables to the Data API, so grants are explicit (RLS still applies on top).
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant select on public.subjects, public.chapters, public.lessons, public.concepts, public.concept_edges, public.items,
  public.content_meta, public.store_items, public.achievements, public.app_releases to anon, authenticated;
grant select on public.students, public.guardians, public.guardian_links, public.sessions, public.attempts, public.concept_mastery,
  public.item_memory, public.lesson_progress, public.chapter_progress, public.term_checks, public.student_memory, public.pots_ledger,
  public.inventory, public.student_achievements to authenticated;
grant update (display_name, grade, bee, interests, lang, settings, updated_at) on public.students to authenticated;
grant update (display_name) on public.guardians to authenticated;
grant insert, update (stability, difficulty, due, last_review, reps, lapses, updated_at) on public.item_memory to authenticated;
grant delete on public.guardian_links to authenticated;
-- server-only helpers for edge functions
create or replace function public.kb_search(p_query text, p_chapter text, p_lesson text, p_k int default 4)
returns table (id bigint, chapter_id text, lesson_id text, concept_id text, src text, body text, score real)
language sql stable security definer set search_path = public as $$
  with q as (select websearch_to_tsquery('english', p_query) tq)
  select k.id, k.chapter_id, k.lesson_id, k.concept_id, k.src, k.body,
         (ts_rank_cd(k.tsv, q.tq) * (case when k.chapter_id = p_chapter then 1.6 else 1 end) + case when k.lesson_id = p_lesson then 0.3 else 0 end)::real as score
  from kb_chunks k, q where k.tsv @@ q.tq or k.lesson_id = p_lesson
  order by score desc limit least(greatest(p_k, 1), 8);
$$;
create or replace function public.ai_count(p_user uuid, p_kind text, p_limit int) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into ai_usage (user_id, day, kind, n) values (p_user, current_date, p_kind, 1)
  on conflict (user_id, day, kind) do update set n = ai_usage.n + 1 returning ai_usage.n into n;
  return n <= p_limit;
end $$;
revoke execute on function public.kb_search(text, text, text, int), public.ai_count(uuid, text, int) from public, anon, authenticated;
grant execute on function public.kb_search(text, text, text, int), public.ai_count(uuid, text, int) to service_role;
