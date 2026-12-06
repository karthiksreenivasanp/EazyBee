-- EazyBee server logic. All writes to currency, lives, progress and mastery go through these functions.

-- ───────── helpers ─────────
create or replace function public.eb_uid() returns uuid language sql stable as $$ select auth.uid() $$;

create or replace function public.eb_new_code() returns text language plpgsql volatile as $$
declare a text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; s text := ''; b bytea := extensions.gen_random_bytes(8); i int;
begin
  for i in 0..7 loop s := s || substr(a, (get_byte(b, i) % 32) + 1, 1); end loop;
  return 'BEE-' || substr(s, 1, 4) || '-' || substr(s, 5, 4);
end $$;

-- Lives refill by one every 30 minutes (computed lazily, server time)
create or replace function public.eb_regen(p_student uuid) returns void language plpgsql security definer set search_path = public as $$
declare s record; add int;
begin
  select lives, lives_at into s from students where id = p_student for update;
  if not found then return; end if;
  if s.lives >= 5 then update students set lives_at = now() where id = p_student and lives_at < now() - interval '30 minutes'; return; end if;
  add := floor(extract(epoch from (now() - s.lives_at)) / 1800)::int;
  if add > 0 then
    update students set lives = least(5, lives + add), lives_at = case when lives + add >= 5 then now() else lives_at + make_interval(mins => 30 * add) end where id = p_student;
  end if;
end $$;

-- Pots ledger: idempotent by (student, reason, ref); balance can never go negative (check constraint)
create or replace function public.eb_pots(p_student uuid, p_delta int, p_reason text, p_ref text) returns int
language plpgsql security definer set search_path = public as $$
declare bal int;
begin
  if p_delta = 0 then return 0; end if;
  if exists (select 1 from pots_ledger where student_id = p_student and reason = p_reason and ref = p_ref) then return 0; end if;
  update students set pots = pots + p_delta, updated_at = now() where id = p_student returning pots into bal;
  insert into pots_ledger (student_id, delta, reason, ref, balance_after) values (p_student, p_delta, p_reason, p_ref, bal);
  return p_delta;
end $$;

-- ───────── accounts ─────────
create or replace function public.ensure_student(p_profile jsonb) returns public.students
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); em text; code text; r students; tries int := 0;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into r from students where id = uid;
  if found then return r; end if;
  if exists (select 1 from guardians where id = uid) then raise exception 'this account is a grown-up account'; end if;
  select email into em from auth.users where id = uid;
  if em ~* '^bee-[0-9a-z]{4}-[0-9a-z]{4}@students\.eazybee\.app$' then code := upper(split_part(em, '@', 1)); end if;
  loop
    if code is null or exists (select 1 from students where student_code = code) then code := eb_new_code(); end if;
    begin
      insert into students (id, student_code, display_name, grade, bee, interests, lang)
      values (uid, code, coalesce(nullif(trim(left(p_profile->>'name', 24)), ''), 'Bee'),
              least(12, greatest(1, coalesce((p_profile->>'grade')::int, 6))),
              coalesce(left(p_profile->>'bee', 12), 'pip'),
              coalesce((select array_agg(left(x, 20)) from (select jsonb_array_elements_text(coalesce(p_profile->'interests', '[]')) x limit 5) q), '{}'),
              case when p_profile->>'lang' ~ '^[a-z]{2}-IN$' then p_profile->>'lang' else 'en-IN' end)
      returning * into r;
      return r;
    exception when unique_violation then tries := tries + 1; code := null; if tries > 5 then raise; end if; end;
  end loop;
end $$;

create or replace function public.ensure_guardian(p_name text) returns public.guardians
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r guardians;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if exists (select 1 from students where id = uid) then raise exception 'this account is a student account'; end if;
  insert into guardians (id, display_name) values (uid, coalesce(nullif(trim(left(p_name, 40)), ''), 'Grown-up'))
  on conflict (id) do update set display_name = guardians.display_name returning * into r;
  return r;
end $$;

create or replace function public.get_state() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  perform eb_regen(uid);
  return (select to_jsonb(s) - 'theta_n' from students s where id = uid);
end $$;

-- ───────── grading (server re-checks every objective answer) ─────────
create or replace function public.eb_grade(p jsonb, qtype text, r jsonb) returns real language plpgsql immutable as $$
declare n int; ok int := 0; i int; k text; v text; total int;
begin
  case qtype
    when 'mcq', 'pic', 'ar' then return case when (r->>'choice')::int = (p->>'a')::int then 1 else 0 end;
    when 'tf' then return case when (r->>'value')::boolean = (p->>'a')::boolean then 1 else 0 end;
    when 'fill' then return case when r->>'value' = p->>'a' then 1 else 0 end;
    when 'order' then
      n := jsonb_array_length(p->'steps');
      if jsonb_typeof(r->'order') <> 'array' or jsonb_array_length(r->'order') <> n then return 0; end if;
      for i in 0..n-1 loop if r->'order'->>i = p->'steps'->>i then ok := ok + 1; end if; end loop;
      return case when ok = n then 1 else 0.5 * ok / n end;
    when 'match' then
      n := jsonb_array_length(p->'pairs');
      for i in 0..n-1 loop if r->'pairs'->>(p->'pairs'->i->>0) = p->'pairs'->i->>1 then ok := ok + 1; end if; end loop;
      return case when ok = n then 1 else 0.5 * ok / n end;
    when 'case' then
      n := jsonb_array_length(p->'parts');
      for i in 0..n-1 loop if (r->'choices'->>i)::int = (p->'parts'->i->>'a')::int then ok := ok + 1; end if; end loop;
      return ok::real / n;
    when 'sort' then  -- drag items into bins
      n := jsonb_array_length(p->'items');
      for i in 0..n-1 loop if r->'place'->>(p->'items'->i->>'id') = p->'items'->i->>'bin' then ok := ok + 1; end if; end loop;
      return case when ok = n then 1 else 0.5 * ok / n end;
    when 'seq' then  -- drag cards into the right order
      n := jsonb_array_length(p->'items');
      if jsonb_typeof(r->'order') <> 'array' or jsonb_array_length(r->'order') <> n then return 0; end if;
      for i in 0..n-1 loop if r->'order'->>i = p->'items'->i->>'id' then ok := ok + 1; end if; end loop;
      return case when ok = n then 1 else 0.5 * ok / n end;
    when 'label' then -- drag labels onto parts of a picture
      n := jsonb_array_length(p->'targets');
      for i in 0..n-1 loop if r->'place'->>(p->'targets'->i->>'id') = p->'targets'->i->>'label' then ok := ok + 1; end if; end loop;
      return case when ok = n then 1 else 0.5 * ok / n end;
    when 'spot' then  -- tap every correct object in a picture
      total := jsonb_array_length(p->'targets');
      select count(*) filter (where x in (select jsonb_array_elements_text(p->'targets'))),
             count(*) filter (where x not in (select jsonb_array_elements_text(p->'targets')))
        into ok, n from (select distinct jsonb_array_elements_text(coalesce(r->'tapped', '[]')) x) q;
      return greatest(0, (ok - n))::real / total;
    when 'card', 'check', 'voice' then return case when (r->>'ok')::boolean then 1 else 0 end;
    else return 0;
  end case;
exception when others then return 0;
end $$;

-- Guess probability by question type (used by BKT): chance of answering right without knowing
create or replace function public.eb_guess(qtype text, p jsonb) returns real language sql immutable as $$
  select case qtype
    when 'mcq' then 1.0 / greatest(2, jsonb_array_length(p->'o'))
    when 'pic' then 1.0 / greatest(2, jsonb_array_length(p->'o'))
    when 'fill' then 1.0 / greatest(2, jsonb_array_length(p->'o'))
    when 'tf' then 0.5 when 'ar' then 0.25 when 'case' then 0.15
    when 'order' then 0.05 when 'match' then 0.1 when 'seq' then 0.05 when 'sort' then 0.08 when 'label' then 0.08 when 'spot' then 0.1
    else 0.1 end::real
$$;

-- ───────── answers → mastery (BKT), ability/difficulty (Elo-Rasch), Pots, lives ─────────
create or replace function public.submit_attempts(p_attempts jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); a jsonb; it record; st record; sc real; ok boolean; trusted boolean; g real; s_slip real := 0.1; t_learn real := 0.15;
  pk real; post_c real; post_w real; post real; pexp real; ks real; ki real; pserv real; out jsonb := '[]'; earned int; lost int; ins int; day text; cap int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if jsonb_array_length(p_attempts) > 100 then raise exception 'too many attempts in one call'; end if;
  perform eb_regen(uid);
  for a in select * from jsonb_array_elements(p_attempts) loop
    earned := 0; lost := 0;
    select * into it from items where id = a->>'item_id';
    if not found then out := out || jsonb_build_object('id', a->>'id', 'error', 'unknown item'); continue; end if;
    if a->>'session_id' is not null then
      insert into sessions (id, student_id, kind, ref) values ((a->>'session_id')::uuid, uid, coalesce(a->>'session_kind', 'practice'), a->>'session_ref')
      on conflict (id) do nothing;
      if not exists (select 1 from sessions where id = (a->>'session_id')::uuid and student_id = uid) then raise exception 'session belongs to someone else'; end if;
    end if;
    sc := eb_grade(it.payload, it.qtype, coalesce(a->'response', '{}'));
    ok := sc >= 0.999; trusted := it.qtype not in ('card', 'check', 'voice');
    select theta, theta_n, lives into st from students where id = uid for update;
    -- predicted probability before this answer (stored to measure how good the recommendations are)
    select coalesce(cm.p_known, 0.2) into pk from (select 1) d left join concept_mastery cm on cm.student_id = uid and cm.concept_id = it.concept_id;
    g := eb_guess(it.qtype, it.payload);
    pserv := 1 / (1 + exp(-(ln(greatest(0.01, least(0.99, pk * (1 - s_slip) + (1 - pk) * g)) / (1 - greatest(0.01, least(0.99, pk * (1 - s_slip) + (1 - pk) * g)))) + 0.5 * (st.theta - it.difficulty))));
    insert into attempts (id, student_id, session_id, item_id, concept_id, mode, response, score, correct, trusted, hints, ms, p_pred, p_server, client_at)
    values ((a->>'id')::uuid, uid, (a->>'session_id')::uuid, it.id, it.concept_id, coalesce(a->>'mode', 'practice'), coalesce(a->'response', '{}'), sc, ok, trusted,
            least(10, coalesce((a->>'hints')::int, 0)), least(3600000, greatest(0, coalesce((a->>'ms')::int, 0))),
            nullif(a->>'p_pred', '')::real, pserv, least(now(), coalesce((a->>'client_at')::timestamptz, now())))
    on conflict (id) do nothing;
    get diagnostics ins = row_count;
    if ins = 0 then out := out || jsonb_build_object('id', a->>'id', 'dup', true); continue; end if;
    -- BKT (hints and very fast answers count as weaker evidence by raising the guess rate)
    if coalesce((a->>'hints')::int, 0) > 0 then g := least(0.6, g + 0.3); end if;
    if coalesce((a->>'ms')::int, 99999) < 1200 then g := least(0.6, g + 0.1); end if;
    if it.concept_id is not null then
      post_c := pk * (1 - s_slip) / (pk * (1 - s_slip) + (1 - pk) * g);
      post_w := pk * s_slip / (pk * s_slip + (1 - pk) * (1 - g));
      post := sc * post_c + (1 - sc) * post_w;
      post := post + (1 - post) * t_learn;
      insert into concept_mastery (student_id, concept_id, p_known, n, n_correct, last_at) values (uid, it.concept_id, post, 1, case when ok then 1 else 0 end, now())
      on conflict (student_id, concept_id) do update set p_known = excluded.p_known, n = concept_mastery.n + 1, n_correct = concept_mastery.n_correct + excluded.n_correct, last_at = now();
    end if;
    -- Elo-style Rasch update of ability (student) and difficulty (item), only for answers the server can check
    if trusted then
      pexp := 1 / (1 + exp(-(st.theta - it.difficulty)));
      ks := greatest(0.08, 0.4 / (1 + 0.05 * st.theta_n)); ki := greatest(0.05, 0.4 / (1 + 0.05 * it.n_answers));
      update students set theta = theta + ks * (sc - pexp), theta_n = theta_n + 1 where id = uid;
      update items set difficulty = difficulty - ki * (sc - pexp), n_answers = n_answers + 1 where id = it.id;
    end if;
    -- Pots: 1 per correct checked answer, once per item per day, at most 60 a day
    day := to_char(timezone('Asia/Kolkata', now()), 'YYYY-MM-DD');
    if ok and trusted and coalesce(a->>'mode', '') in ('quiz', 'boss', 'term', 'practice', 'recall', 'assign', 'placement') then
      select count(*) into cap from pots_ledger where student_id = uid and reason = 'correct' and created_at > now() - interval '24 hours';
      if cap < 60 then earned := eb_pots(uid, 1, 'correct', it.id || ':' || day); end if;
    end if;
    -- Lives: a wrong checked answer in a quiz, boss or term test costs one life (explanation is shown first in the app)
    if not ok and trusted and coalesce(a->>'mode', '') in ('quiz', 'boss', 'term') then
      update students set lives = greatest(0, lives - 1), lives_at = case when lives = 5 then now() else lives_at end where id = uid and lives > 0;
      get diagnostics ins = row_count; lost := ins;
    end if;
    out := out || jsonb_build_object('id', a->>'id', 'score', sc, 'correct', ok, 'earned', earned, 'lost', lost);
  end loop;
  return jsonb_build_object('results', out, 'state', (select to_jsonb(s) - 'theta_n' from students s where id = uid));
end $$;

-- ───────── streak + achievements ─────────
create or replace function public.eb_streak(p_student uuid, p_day date) returns boolean
language plpgsql security definer set search_path = public as $$
declare s record; up boolean := false;
begin
  if p_day is null or abs(p_day - (timezone('Asia/Kolkata', now()))::date) > 1 then p_day := (timezone('Asia/Kolkata', now()))::date; end if;
  select streak, last_day, shields into s from students where id = p_student for update;
  if s.last_day = p_day then return false; end if;
  if s.last_day = p_day - 1 then update students set streak = streak + 1 where id = p_student; up := true;
  elsif s.last_day = p_day - 2 and s.shields > 0 then update students set streak = streak + 1, shields = shields - 1 where id = p_student; up := true;
  else update students set streak = 1 where id = p_student; up := true; end if;
  update students set last_day = p_day, best_streak = greatest(best_streak, streak) where id = p_student;
  return up;
end $$;

create or replace function public.eb_achievements(p_student uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare got jsonb := '[]'; a record; ok boolean; s record;
begin
  select * into s from students where id = p_student;
  for a in select * from achievements where id not in (select achievement_id from student_achievements where student_id = p_student) loop
    ok := case a.id
      when 'first_lesson' then exists (select 1 from lesson_progress where student_id = p_student and stars > 0)
      when 'five_lessons' then (select count(*) from lesson_progress where student_id = p_student and stars > 0) >= 5
      when 'perfect_quiz' then exists (select 1 from lesson_progress where student_id = p_student and stars = 3)
      when 'first_boss' then exists (select 1 from chapter_progress where student_id = p_student and boss_best >= 0.6)
      when 'streak_3' then s.best_streak >= 3
      when 'streak_7' then s.best_streak >= 7
      when 'recall_20' then (select count(*) from attempts where student_id = p_student and mode = 'recall') >= 20
      when 'voice_10' then (select count(*) from attempts where student_id = p_student and response ? 'voice') >= 10
      when 'assign_5' then (select count(*) from lesson_progress where student_id = p_student and assign_best >= 0.6) >= 5
      when 'curious_5' then (select count(*) from student_memory where student_id = p_student and kind = 'doubt') >= 5
      when 'term_1' then exists (select 1 from term_checks where student_id = p_student and term = 1 and best >= 0.6)
      when 'mastery_10' then (select count(*) from concept_mastery where student_id = p_student and p_known >= 0.85) >= 10
      else false end;
    if ok then
      insert into student_achievements (student_id, achievement_id) values (p_student, a.id) on conflict do nothing;
      if a.reward > 0 then perform eb_pots(p_student, a.reward, 'achievement', a.id); end if;
      got := got || jsonb_build_object('id', a.id, 'name', a.name, 'art', a.art, 'reward', a.reward);
    end if;
  end loop;
  return got;
end $$;

-- ───────── finishing a learning session (score is recomputed from the server's own grading) ─────────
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

-- Saves where the student is inside a class (resume later, on any device)
create or replace function public.save_class_pos(p_lesson text, p_pos int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from lessons where id = p_lesson) then raise exception 'unknown lesson'; end if;
  insert into lesson_progress (student_id, lesson_id, class_pos) values (auth.uid(), p_lesson, greatest(0, least(500, p_pos)))
  on conflict (student_id, lesson_id) do update set class_pos = excluded.class_pos, updated_at = now();
end $$;

-- ───────── Dino game: Pots from honey pots collected (capped; a run can only pay out once) ─────────
create or replace function public.game_reward(p_run uuid, p_collected int, p_ms int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); today int; pay int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select coalesce(sum(delta), 0) into today from pots_ledger where student_id = uid and reason = 'game' and created_at > now() - interval '24 hours';
  pay := least(greatest(p_collected, 0), greatest(p_ms, 0) / 2000, 5, 20 - today);
  if pay > 0 then pay := eb_pots(uid, pay, 'game', p_run::text); else pay := 0; end if;
  return jsonb_build_object('earned', pay, 'state', get_state());
end $$;

-- ───────── store ─────────
create or replace function public.buy_item(p_item text, p_idem uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); it store_items; s students;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if exists (select 1 from pots_ledger where student_id = uid and reason = 'buy' and ref = p_idem::text) then return jsonb_build_object('dup', true, 'state', get_state()); end if;
  select * into it from store_items where id = p_item and active; if not found then raise exception 'unknown item'; end if;
  perform eb_regen(uid);
  select * into s from students where id = uid for update;
  if s.pots < it.price then raise exception 'not enough pots'; end if;
  case it.kind
    when 'life' then if s.lives >= 5 then raise exception 'lives already full'; end if; update students set lives = lives + 1 where id = uid;
    when 'lives_full' then if s.lives >= 5 then raise exception 'lives already full'; end if; update students set lives = 5, lives_at = now() where id = uid;
    when 'hints' then if s.hints >= 30 then raise exception 'you already have plenty of hints'; end if; update students set hints = hints + coalesce((it.payload->>'n')::int, 3) where id = uid;
    when 'shield' then if s.shields >= 2 then raise exception 'you can hold 2 streak shields'; end if; update students set shields = shields + 1 where id = uid;
    else
      if exists (select 1 from inventory where student_id = uid and item_id = it.id) then raise exception 'already owned'; end if;
      insert into inventory (student_id, item_id) values (uid, it.id);
  end case;
  perform eb_pots(uid, -it.price, 'buy', p_idem::text);
  return jsonb_build_object('ok', true, 'item', it.id, 'state', get_state());
end $$;

create or replace function public.equip_item(p_slot text, p_item text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if p_slot not in ('head', 'face', 'neck', 'back', 'game') then raise exception 'bad slot'; end if;
  if p_item is not null and not exists (select 1 from inventory i join store_items s on s.id = i.item_id where i.student_id = uid and i.item_id = p_item and s.slot = p_slot) then
    raise exception 'not owned'; end if;
  update students set equipped = case when p_item is null then equipped - p_slot else equipped || jsonb_build_object(p_slot, p_item) end, updated_at = now() where id = uid;
  return get_state();
end $$;

create or replace function public.use_hint() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  update students set hints = hints - 1 where id = auth.uid() and hints > 0;
  if not found then raise exception 'no hints left'; end if;
  return get_state();
end $$;

-- ───────── grown-up ↔ child linking ─────────
create or replace function public.create_link_code() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); code text;
begin
  if not exists (select 1 from students where id = uid) then raise exception 'only students can make a link code'; end if;
  code := lpad(((get_byte(extensions.gen_random_bytes(4), 0) * 65536 + get_byte(extensions.gen_random_bytes(4), 1) * 256 + get_byte(extensions.gen_random_bytes(4), 2)) % 1000000)::text, 6, '0');
  insert into link_codes (student_id, code_hash, expires_at) values (uid, encode(extensions.digest(code || uid::text, 'sha256'), 'hex'), now() + interval '15 minutes')
  on conflict (student_id) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at;
  return jsonb_build_object('code', code, 'expires_at', now() + interval '15 minutes');
end $$;

create or replace function public.link_child(p_student_code text, p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); sid uuid; lc link_codes;
begin
  if not exists (select 1 from guardians where id = uid) then raise exception 'sign in as a grown-up first'; end if;
  if (select count(*) from link_failures where guardian_id = uid and at > now() - interval '15 minutes') >= 5 then
    raise exception 'too many tries, wait 15 minutes'; end if;
  select id into sid from students where student_code = upper(trim(p_student_code));
  if sid is not null then select * into lc from link_codes where student_id = sid; end if;
  if sid is null or lc.student_id is null or lc.expires_at < now() or lc.code_hash <> encode(extensions.digest(trim(p_code) || sid::text, 'sha256'), 'hex') then
    insert into link_failures (guardian_id) values (uid);
    raise exception 'Student ID or code is not right (codes last 15 minutes)';
  end if;
  insert into guardian_links (guardian_id, student_id) values (uid, sid) on conflict do nothing;
  delete from link_codes where student_id = sid;
  return (select jsonb_build_object('id', id, 'name', display_name, 'code', student_code) from students where id = sid);
end $$;

-- Learning report for a linked grown-up (or the student themself)
create or replace function public.child_report(p_student uuid) returns jsonb
language plpgsql security definer stable set search_path = public as $$
declare r jsonb;
begin
  if p_student <> auth.uid() and not is_guardian_of(p_student) then raise exception 'not allowed'; end if;
  select jsonb_build_object(
    'student', (select jsonb_build_object('name', display_name, 'code', student_code, 'grade', grade, 'bee', bee, 'streak', streak, 'best_streak', best_streak,
                 'pots', pots, 'lives', lives, 'last_day', last_day, 'created_at', created_at) from students where id = p_student),
    'lessons', coalesce((select jsonb_agg(jsonb_build_object('lesson', l.id, 'title', l.title, 'chapter', l.chapter_id, 'stars', lp.stars, 'best', round(lp.best::numeric, 2),
                 'class', lp.class_done, 'story', lp.story_done, 'cards', lp.cards_done, 'assign', round(lp.assign_best::numeric, 2)) order by l.sort)
                 from lesson_progress lp join lessons l on l.id = lp.lesson_id where lp.student_id = p_student), '[]'),
    'bosses', coalesce((select jsonb_object_agg(chapter_id, round(boss_best::numeric, 2)) from chapter_progress where student_id = p_student), '{}'),
    'mastery', coalesce((select jsonb_agg(jsonb_build_object('concept', c.id, 'name', c.name, 'lesson', c.lesson_id, 'p', round(m.p_known::numeric, 2), 'n', m.n, 'right', m.n_correct) order by c.sort)
                 from concept_mastery m join concepts c on c.id = m.concept_id where m.student_id = p_student), '[]'),
    'recent', coalesce((select jsonb_agg(x) from (select jsonb_build_object('at', a.created_at, 'mode', a.mode, 'correct', a.correct, 'q', coalesce(i.payload->>'q', i.payload->>'A', i.payload->>'prompt', i.payload->>'passage'), 'concept', a.concept_id) x
                 from attempts a join items i on i.id = a.item_id where a.student_id = p_student order by a.created_at desc limit 25) q), '[]'),
    'days', coalesce((select jsonb_object_agg(d, n) from (select to_char(timezone('Asia/Kolkata', created_at), 'YYYY-MM-DD') d, count(*) n from attempts
                 where student_id = p_student and created_at > now() - interval '14 days' group by 1) q), '{}'),
    'calibration', (select jsonb_build_object('n', count(*), 'brier', round(avg(power(coalesce(p_pred, p_server) - case when correct then 1 else 0 end, 2))::numeric, 3),
                 'accuracy', round(avg(case when correct then 1 else 0 end)::numeric, 2), 'predicted', round(avg(coalesce(p_pred, p_server))::numeric, 2))
                 from (select * from attempts where student_id = p_student and trusted order by created_at desc limit 300) z),
    'doubts', coalesce((select jsonb_agg(jsonb_build_object('concept', concept_id, 'kind', kind, 'text', body, 'resolved', resolved, 'at', created_at) order by created_at desc)
                 from (select * from student_memory where student_id = p_student and kind in ('doubt', 'misconception') order by created_at desc limit 12) m), '[]'),
    'achievements', coalesce((select jsonb_agg(achievement_id) from student_achievements where student_id = p_student), '[]')
  ) into r;
  return r;
end $$;

create or replace function public.my_children() returns jsonb language sql security definer stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.display_name, 'code', s.student_code, 'bee', s.bee, 'streak', s.streak, 'last_day', s.last_day) order by l.created_at), '[]')
  from guardian_links l join students s on s.id = l.student_id where l.guardian_id = auth.uid();
$$;

-- ───────── privileges on functions ─────────
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.ensure_student(jsonb), public.ensure_guardian(text), public.get_state(), public.submit_attempts(jsonb),
  public.finish_session(uuid, text, text, date, jsonb), public.save_class_pos(text, int), public.game_reward(uuid, int, int),
  public.buy_item(text, uuid), public.equip_item(text, text), public.use_hint(), public.create_link_code(), public.link_child(text, text),
  public.child_report(uuid), public.my_children(), public.is_guardian_of(uuid) to authenticated;

-- realtime: the app listens to its own rows (RLS applies to realtime too)
alter publication supabase_realtime add table public.students, public.lesson_progress, public.inventory, public.student_achievements;
