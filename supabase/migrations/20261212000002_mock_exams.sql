-- Mock exams (half-yearly and annual, by school pattern; scopes in content/index.mjs). The app builds the paper from the
-- chapters in scope (public/models.js examPaper). Exam answers count for mastery and ability like any other answer, but
-- cost no lives and earn no Pots one by one (submit_attempts only charges and pays the modes it lists). Finishing an exam
-- needs at least 15 answers; the best score per exam is kept and a pass (60%) pays 40 Pots once per exam.
alter table public.sessions drop constraint sessions_kind_check;
alter table public.sessions add constraint sessions_kind_check
  check (kind in ('lesson_quiz','boss','term','recall','practice','assign','class','story','cards','placement','game','exam'));

create table public.exam_checks (
  student_id uuid not null references public.students(id) on delete cascade, exam text not null,
  best real not null default 0, updated_at timestamptz not null default now(), primary key (student_id, exam));
alter table public.exam_checks enable row level security;
create policy read_own_or_child on public.exam_checks for select using (student_id = (select auth.uid()) or public.is_guardian_of(student_id));
revoke all on public.exam_checks from anon;
revoke insert, update, delete on public.exam_checks from authenticated;
grant select on public.exam_checks to authenticated;
grant select, insert, update, delete on public.exam_checks to service_role;

create or replace function public.finish_session(p_id uuid, p_kind text, p_ref text, p_local_day date, p_extra jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); sc real; n int; earned int := 0; prev record; stars int; old_stars int := 0; life int := 0; up boolean; ach jsonb; lesson text; ch text;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from students where id = uid) then raise exception 'no student'; end if;
  insert into sessions (id, student_id, kind, ref) values (p_id, uid, p_kind, p_ref) on conflict (id) do nothing;
  if not exists (select 1 from sessions where id = p_id and student_id = uid) then raise exception 'session belongs to someone else'; end if;
  if exists (select 1 from sessions where id = p_id and finished_at is not null) then
    return jsonb_build_object('dup', true, 'state', get_state());
  end if;
  perform eb_regen(uid);
  select count(*), coalesce(sum(a.score * i.marks) / nullif(sum(i.marks), 0), 0) into n, sc
    from attempts a join items i on i.id = a.item_id where a.session_id = p_id and a.student_id = uid;
  if p_kind = 'lesson_quiz' then
    if not exists (select 1 from lessons where id = p_ref) then raise exception 'unknown lesson'; end if;
    if n < 3 then raise exception 'quiz not finished'; end if;
    stars := case when sc >= 1 then 3 when sc >= 0.75 then 2 when sc >= 0.6 then 1 else 0 end;
    select lp.stars into old_stars from lesson_progress lp where student_id = uid and lesson_id = p_ref;
    old_stars := coalesce(old_stars, 0);
    insert into lesson_progress (student_id, lesson_id, stars, best) values (uid, p_ref, stars, sc)
    on conflict (student_id, lesson_id) do update set stars = greatest(lesson_progress.stars, excluded.stars), best = greatest(lesson_progress.best, excluded.best), updated_at = now();
    if stars >= 1 then earned := earned + eb_pots(uid, 10, 'lesson_quiz', p_ref || ':' || p_local_day); end if;
    for n in old_stars + 1 .. stars loop earned := earned + eb_pots(uid, 5, 'new_star', p_ref || ':' || n); end loop;
  elsif p_kind = 'boss' then
    if not exists (select 1 from chapters where id = p_ref) then raise exception 'unknown chapter'; end if;
    insert into chapter_progress (student_id, chapter_id, boss_best) values (uid, p_ref, sc)
    on conflict (student_id, chapter_id) do update set boss_best = greatest(chapter_progress.boss_best, excluded.boss_best), updated_at = now();
    if sc >= 0.6 then earned := earned + eb_pots(uid, 25, 'boss_pass', p_ref); end if;
  elsif p_kind = 'term' then
    insert into term_checks (student_id, term, best) values (uid, p_ref::smallint, sc)
    on conflict (student_id, term) do update set best = greatest(term_checks.best, excluded.best), updated_at = now();
    if sc >= 0.6 then earned := earned + eb_pots(uid, 50, 'term_pass', p_ref); end if;
  elsif p_kind = 'exam' then
    if p_ref is null or not p_ref in ('half-delhi', 'annual-delhi', 'half-kv', 'annual-kv') -- exam ids, as in content/index.mjs
    then raise exception 'unknown exam'; end if;
    if n < 15 then raise exception 'exam not finished'; end if;
    insert into exam_checks (student_id, exam, best) values (uid, p_ref, sc)
    on conflict (student_id, exam) do update set best = greatest(exam_checks.best, excluded.best), updated_at = now();
    if sc >= 0.6 then earned := earned + eb_pots(uid, 40, 'exam_pass', p_ref); end if;
  elsif p_kind in ('recall', 'practice', 'cards') then
    if n >= 3 then
      earned := earned + eb_pots(uid, 5, p_kind, floor(extract(epoch from now()) / 14400)::text);
      if earned > 0 then update students set lives = least(5, lives + 1) where id = uid and lives < 5; get diagnostics life = row_count; end if;
    end if;
    if p_kind = 'cards' and p_ref is not null and exists (select 1 from lessons where id = p_ref) then
      insert into lesson_progress (student_id, lesson_id, cards_done) values (uid, p_ref, true)
      on conflict (student_id, lesson_id) do update set cards_done = true, updated_at = now();
    end if;
  elsif p_kind = 'assign' then
    select l.id into lesson from lessons l where l.id = p_ref; if lesson is null then raise exception 'unknown lesson'; end if;
    insert into lesson_progress (student_id, lesson_id, assign_best) values (uid, p_ref, sc)
    on conflict (student_id, lesson_id) do update set assign_best = greatest(lesson_progress.assign_best, excluded.assign_best), updated_at = now();
    if sc >= 0.6 then earned := earned + eb_pots(uid, 8, 'assign', p_ref || ':' || p_local_day); end if;
  elsif p_kind in ('class', 'story') then
    if not exists (select 1 from lessons where id = p_ref) then raise exception 'unknown lesson'; end if;
    insert into lesson_progress (student_id, lesson_id, class_done, story_done, class_pos)
      values (uid, p_ref, p_kind = 'class', p_kind = 'story', coalesce((p_extra->>'pos')::int, 0))
    on conflict (student_id, lesson_id) do update set class_done = lesson_progress.class_done or excluded.class_done,
      story_done = lesson_progress.story_done or excluded.story_done, updated_at = now();
    earned := earned + eb_pots(uid, case when p_kind = 'class' then 5 else 3 end, p_kind, p_ref);
    sc := 1;
  elsif p_kind = 'placement' then
    earned := earned + eb_pots(uid, 10, 'placement', 'once');
  else raise exception 'unknown session kind %', p_kind; end if;
  update sessions set finished_at = now(), score = sc, kind = p_kind, ref = p_ref where id = p_id;
  up := eb_streak(uid, p_local_day);
  ach := eb_achievements(uid);
  return jsonb_build_object('score', sc, 'answers', n, 'earned', earned, 'life_back', life, 'streak_up', up, 'achievements', ach, 'state', get_state());
end $$;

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
    'exams', coalesce((select jsonb_agg(to_jsonb(e)) from exam_checks e where student_id = uid), '[]'),
    'mastery', coalesce((select jsonb_object_agg(concept_id, p_known) from concept_mastery where student_id = uid), '{}'),
    'memory', coalesce((select jsonb_agg(to_jsonb(m)) from item_memory m where student_id = uid), '[]'),
    'inventory', coalesce((select jsonb_agg(item_id) from inventory where student_id = uid), '[]'),
    'achievements', coalesce((select jsonb_agg(achievement_id) from student_achievements where student_id = uid), '[]'));
end $$;
revoke execute on function public.my_snapshot() from public, anon;
grant execute on function public.my_snapshot() to authenticated;
