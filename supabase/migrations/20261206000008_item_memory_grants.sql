-- Students write their own review schedule (FSRS) with an upsert; RLS still pins every row to auth.uid().
revoke insert, update on public.item_memory from authenticated;
grant insert (student_id, item_id, stability, difficulty, due, last_review, reps, lapses, updated_at) on public.item_memory to authenticated;
grant update (student_id, item_id, stability, difficulty, due, last_review, reps, lapses, updated_at) on public.item_memory to authenticated;
