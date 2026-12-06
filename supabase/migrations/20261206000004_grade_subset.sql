-- Adaptive assignments may show only some items of a sort task: grade the items shown (at least 4, or all if fewer).
create or replace function public.eb_grade_sort(p jsonb, r jsonb) returns real language plpgsql immutable as $$
declare n int; shown int := 0; ok int := 0; i int; key text;
begin
  n := jsonb_array_length(p->'items');
  for i in 0..n-1 loop
    key := p->'items'->i->>'id';
    if r->'place' ? key then shown := shown + 1; if r->'place'->>key = p->'items'->i->>'bin' then ok := ok + 1; end if; end if;
  end loop;
  if shown < least(4, n) then return 0; end if;
  return case when ok = shown then 1 else 0.5 * ok / shown end;
end $$;
create or replace function public.eb_grade(p jsonb, qtype text, r jsonb) returns real language plpgsql immutable as $$
declare n int; ok int := 0; i int; total int;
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
    when 'sort' then return eb_grade_sort(p, r);
    when 'seq' then
      n := jsonb_array_length(p->'items');
      if jsonb_typeof(r->'order') <> 'array' or jsonb_array_length(r->'order') <> n then return 0; end if;
      for i in 0..n-1 loop if r->'order'->>i = p->'items'->i->>'id' then ok := ok + 1; end if; end loop;
      return case when ok = n then 1 else 0.5 * ok / n end;
    when 'label' then
      n := jsonb_array_length(p->'targets');
      for i in 0..n-1 loop if r->'place'->>(p->'targets'->i->>'id') = p->'targets'->i->>'label' then ok := ok + 1; end if; end loop;
      return case when ok = n then 1 else 0.5 * ok / n end;
    when 'spot' then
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
revoke execute on function public.eb_grade_sort(jsonb, jsonb), public.eb_grade(jsonb, text, jsonb) from public, anon, authenticated;
