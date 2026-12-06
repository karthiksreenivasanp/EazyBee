-- Server-side: no graded test answers while lives are 0.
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
    -- no lives left: graded tests stop until a life comes back (time, practice, or the store)
    if coalesce(a->>'mode', '') in ('quiz', 'boss', 'term') and (select lives from students where id = uid) = 0
       and not exists (select 1 from attempts where id = (a->>'id')::uuid) then
      out := out || jsonb_build_object('id', a->>'id', 'error', 'no lives'); continue;
    end if;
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
