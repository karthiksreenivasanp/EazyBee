-- Mentor knowledge search, take two. A question rarely repeats every word of the passage that answers it, so any
-- word may match; each matching word counts by how rare it is across the knowledge base (rare words like "seed" or
-- "pole" say more than common ones like "plant"). The same chapter and lesson only nudge the order. When nothing
-- matches, the lesson's own notes are returned so the mentor still has context.
create or replace function public.kb_search(p_query text, p_chapter text, p_lesson text, p_k int default 4)
returns table (id bigint, chapter_id text, lesson_id text, concept_id text, src text, body text, score real)
language sql stable security definer set search_path = public as $$
  with n as (select greatest(count(*), 1)::float total from kb_chunks),
  terms as (
    select x.t, ln(n.total / greatest(1, (select count(*) from kb_chunks c where c.tsv @@ quote_literal(x.t)::tsquery))) + 0.1 as w
    from (select distinct unnest(tsvector_to_array(to_tsvector('english', coalesce(p_query, '')))) t) x, n
  ),
  hits as (
    select k.id, k.chapter_id, k.lesson_id, k.concept_id, k.src, k.body,
           (select sum(w) from terms where k.tsv @@ quote_literal(terms.t)::tsquery)
             * (case when k.chapter_id = p_chapter then 1.25 else 1 end)
             + (case when k.lesson_id = p_lesson then 0.2 else 0 end) as s
    from kb_chunks k
    where exists (select 1 from terms where k.tsv @@ quote_literal(terms.t)::tsquery)
  ),
  fallback as (
    select k.id, k.chapter_id, k.lesson_id, k.concept_id, k.src, k.body, 0::float as s
    from kb_chunks k where k.lesson_id = p_lesson and not exists (select 1 from hits)
  )
  select id, chapter_id, lesson_id, concept_id, src, body, s::real
  from (select * from hits union all select * from fallback) r
  order by s desc, id limit least(greatest(p_k, 1), 8);
$$;
revoke execute on function public.kb_search(text, text, text, int) from public, anon, authenticated;
grant execute on function public.kb_search(text, text, text, int) to service_role;
