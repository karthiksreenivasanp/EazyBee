-- EazyBee core schema: content, knowledge graph, students, guardians, learning state, Pots, store, lives, releases.
-- Every table has RLS on. Currency/lives/ability columns can only change through SECURITY DEFINER functions.

create extension if not exists pgcrypto with schema extensions;

-- ───────────────────────── content (public read, admin write) ─────────────────────────
create table public.subjects (id text primary key, name text not null, sort int not null default 0);
create table public.chapters (
  id text primary key, subject_id text not null references public.subjects(id), term smallint not null,
  no smallint not null, name text not null, full_name text not null, art text, sort int not null default 0);
create table public.lessons (
  id text primary key, chapter_id text not null references public.chapters(id) on delete cascade,
  no smallint not null, title text not null, book_ref text, art text, sort int not null default 0);
create table public.concepts (
  id text primary key, lesson_id text not null references public.lessons(id) on delete cascade,
  name text not null, summary text not null, sort int not null default 0);
create table public.concept_edges (
  src text not null references public.concepts(id) on delete cascade,
  dst text not null references public.concepts(id) on delete cascade,
  kind text not null check (kind in ('prereq','related')),
  primary key (src, dst, kind), check (src <> dst));
create index on public.concept_edges (dst);
create table public.items (
  id text primary key, lesson_id text references public.lessons(id) on delete cascade,
  chapter_id text references public.chapters(id) on delete cascade,
  concept_id text references public.concepts(id) on delete set null,
  kind text not null check (kind in ('quiz','card','boss','check','assign','generated')),
  qtype text not null, payload jsonb not null,
  difficulty real not null default 0, n_answers int not null default 0,
  marks smallint not null default 1, status text not null default 'live' check (status in ('live','review','retired')),
  source text not null default 'authored', created_at timestamptz not null default now());
create index on public.items (concept_id); create index on public.items (lesson_id);
create table public.content_meta (key text primary key, version int not null, updated_at timestamptz not null default now(), bundle jsonb not null);
-- Server-only knowledge base (NCERT text is used for grounding, never shown to students)
create table public.kb_chunks (
  id bigserial primary key, chapter_id text, lesson_id text, concept_id text, src text not null, body text not null,
  tsv tsvector generated always as (to_tsvector('english', body)) stored);
create index kb_chunks_tsv on public.kb_chunks using gin (tsv);
create index on public.kb_chunks (chapter_id);

-- ───────────────────────── people ─────────────────────────
create table public.students (
  id uuid primary key references auth.users(id) on delete cascade,
  student_code text unique not null check (student_code ~ '^BEE-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$'),
  display_name text not null check (char_length(display_name) between 1 and 24),
  grade smallint not null default 6 check (grade between 1 and 12),
  bee text not null default 'pip', interests text[] not null default '{}', lang text not null default 'en-IN',
  settings jsonb not null default '{}',
  pots int not null default 0 check (pots >= 0),
  lives smallint not null default 5 check (lives between 0 and 5),
  lives_at timestamptz not null default now(),
  hints smallint not null default 0 check (hints >= 0),
  shields smallint not null default 0 check (shields >= 0),
  streak int not null default 0, best_streak int not null default 0, last_day date,
  theta real not null default 0, theta_n int not null default 0,
  equipped jsonb not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.guardians (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Grown-up' check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now());
create table public.guardian_links (
  guardian_id uuid not null references public.guardians(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (guardian_id, student_id));
create index on public.guardian_links (student_id);
create table public.link_codes (
  student_id uuid primary key references public.students(id) on delete cascade,
  code_hash text not null, expires_at timestamptz not null);
create table public.link_failures (guardian_id uuid not null, at timestamptz not null default now());
create index on public.link_failures (guardian_id, at);

-- ───────────────────────── learning state ─────────────────────────
create table public.sessions (
  id uuid primary key, student_id uuid not null references public.students(id) on delete cascade,
  kind text not null check (kind in ('lesson_quiz','boss','term','recall','practice','assign','class','story','cards','placement','game')),
  ref text, started_at timestamptz not null default now(), finished_at timestamptz, score real, result jsonb);
create index on public.sessions (student_id, kind, ref);
create table public.attempts (
  id uuid primary key, student_id uuid not null references public.students(id) on delete cascade,
  session_id uuid references public.sessions(id) on delete set null,
  item_id text not null references public.items(id), concept_id text, mode text not null,
  response jsonb not null default '{}', score real not null, correct boolean not null, trusted boolean not null default true,
  hints smallint not null default 0, ms int, p_pred real, p_server real,
  client_at timestamptz not null, created_at timestamptz not null default now());
create index on public.attempts (student_id, created_at desc);
create index on public.attempts (student_id, item_id);
create index on public.attempts (session_id);
create table public.concept_mastery (
  student_id uuid not null references public.students(id) on delete cascade,
  concept_id text not null references public.concepts(id) on delete cascade,
  p_known real not null, n int not null default 0, n_correct int not null default 0, last_at timestamptz not null default now(),
  primary key (student_id, concept_id));
create table public.item_memory ( -- FSRS memory state per student/item (scheduled by the app)
  student_id uuid not null references public.students(id) on delete cascade,
  item_id text not null references public.items(id) on delete cascade,
  stability real not null, difficulty real not null, due timestamptz not null, last_review timestamptz not null,
  reps int not null default 0, lapses int not null default 0, updated_at timestamptz not null default now(),
  primary key (student_id, item_id));
create index on public.item_memory (student_id, due);
create table public.lesson_progress (
  student_id uuid not null references public.students(id) on delete cascade,
  lesson_id text not null references public.lessons(id) on delete cascade,
  stars smallint not null default 0, best real not null default 0,
  class_pos int not null default 0, class_done boolean not null default false, story_done boolean not null default false,
  cards_done boolean not null default false, assign_best real not null default 0,
  updated_at timestamptz not null default now(), primary key (student_id, lesson_id));
create table public.chapter_progress (
  student_id uuid not null references public.students(id) on delete cascade,
  chapter_id text not null references public.chapters(id) on delete cascade,
  boss_best real not null default 0, updated_at timestamptz not null default now(), primary key (student_id, chapter_id));
create table public.term_checks (
  student_id uuid not null references public.students(id) on delete cascade, term smallint not null,
  best real not null default 0, updated_at timestamptz not null default now(), primary key (student_id, term));
create table public.student_memory ( -- the mentor's notes about this learner (short summaries, no raw transcripts)
  id bigserial primary key, student_id uuid not null references public.students(id) on delete cascade,
  concept_id text references public.concepts(id) on delete set null,
  kind text not null check (kind in ('doubt','misconception','explained','understood','note')),
  body text not null check (char_length(body) <= 300), resolved boolean not null default false,
  created_at timestamptz not null default now());
create index on public.student_memory (student_id, concept_id, created_at desc);

-- ───────────────────────── Pots, store, achievements ─────────────────────────
create table public.pots_ledger (
  id bigserial primary key, student_id uuid not null references public.students(id) on delete cascade,
  delta int not null check (delta <> 0), reason text not null, ref text not null,
  balance_after int not null, created_at timestamptz not null default now(),
  unique (student_id, reason, ref));
create index on public.pots_ledger (student_id, created_at desc);
create table public.store_items (
  id text primary key, name text not null, kind text not null check (kind in ('life','lives_full','hints','shield','costume','game')),
  slot text, price int not null check (price > 0), description text not null, art text, payload jsonb not null default '{}',
  active boolean not null default true, sort int not null default 0);
create table public.inventory (
  student_id uuid not null references public.students(id) on delete cascade,
  item_id text not null references public.store_items(id), acquired_at timestamptz not null default now(),
  primary key (student_id, item_id));
create table public.achievements (
  id text primary key, name text not null, description text not null, art text not null, reward int not null default 0, sort int not null default 0);
create table public.student_achievements (
  student_id uuid not null references public.students(id) on delete cascade,
  achievement_id text not null references public.achievements(id), earned_at timestamptz not null default now(),
  primary key (student_id, achievement_id));

-- ───────────────────────── app releases + AI usage ─────────────────────────
create table public.app_releases (
  version_code int primary key, version_name text not null, apk_url text not null, sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  size_bytes bigint not null, notes text not null default '', min_supported int not null default 1,
  published_at timestamptz not null default now(), active boolean not null default true);
create table public.ai_usage (user_id uuid not null, day date not null, kind text not null, n int not null default 0, primary key (user_id, day, kind));

-- ───────────────────────── RLS ─────────────────────────
alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.lessons enable row level security;
alter table public.concepts enable row level security;
alter table public.concept_edges enable row level security;
alter table public.items enable row level security;
alter table public.content_meta enable row level security;
alter table public.kb_chunks enable row level security;
alter table public.students enable row level security;
alter table public.guardians enable row level security;
alter table public.guardian_links enable row level security;
alter table public.link_codes enable row level security;
alter table public.link_failures enable row level security;
alter table public.sessions enable row level security;
alter table public.attempts enable row level security;
alter table public.concept_mastery enable row level security;
alter table public.item_memory enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.chapter_progress enable row level security;
alter table public.term_checks enable row level security;
alter table public.student_memory enable row level security;
alter table public.pots_ledger enable row level security;
alter table public.store_items enable row level security;
alter table public.inventory enable row level security;
alter table public.achievements enable row level security;
alter table public.student_achievements enable row level security;
alter table public.app_releases enable row level security;
alter table public.ai_usage enable row level security;

-- content: anyone (also signed-out, for the first screen) may read; nobody writes through the API
create policy content_read on public.subjects for select using (true);
create policy content_read on public.chapters for select using (true);
create policy content_read on public.lessons for select using (true);
create policy content_read on public.concepts for select using (true);
create policy content_read on public.concept_edges for select using (true);
create policy content_read on public.items for select using (status = 'live');
create policy content_read on public.content_meta for select using (true);
create policy content_read on public.store_items for select using (active);
create policy content_read on public.achievements for select using (true);
create policy content_read on public.app_releases for select using (active);
-- kb_chunks, link_codes, link_failures, ai_usage: no policies → only the service role (edge functions) can use them.

create or replace function public.is_guardian_of(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from guardian_links where guardian_id = (select auth.uid()) and student_id = sid);
$$;

create policy own_or_guardian_read on public.students for select using (id = (select auth.uid()) or public.is_guardian_of(id));
create policy own_update on public.students for update using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy own_read on public.guardians for select using (id = (select auth.uid()));
create policy own_update on public.guardians for update using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy guardian_links_read on public.guardian_links for select using (guardian_id = (select auth.uid()) or student_id = (select auth.uid()));
create policy guardian_links_delete on public.guardian_links for delete using (guardian_id = (select auth.uid()) or student_id = (select auth.uid()));

-- learning tables: the student reads; their linked grown-ups read; writes only via functions (except FSRS memory + class position)
do $$ declare t text; begin
  foreach t in array array['sessions','attempts','concept_mastery','item_memory','lesson_progress','chapter_progress','term_checks','student_memory','pots_ledger','inventory','student_achievements'] loop
    execute format('create policy read_own_or_child on public.%I for select using (student_id = (select auth.uid()) or public.is_guardian_of(student_id))', t);
  end loop; end $$;
create policy own_write on public.item_memory for insert with check (student_id = (select auth.uid()));
create policy own_update on public.item_memory for update using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));

-- column-level privileges: students may edit only profile fields; currency, lives, ability, streak are function-only
revoke insert, update, delete on public.students from anon, authenticated;
grant update (display_name, grade, bee, interests, lang, settings, updated_at) on public.students to authenticated;
revoke insert, update, delete on public.guardians from anon, authenticated;
grant update (display_name) on public.guardians to authenticated;
do $$ declare t text; begin
  foreach t in array array['subjects','chapters','lessons','concepts','concept_edges','items','content_meta','kb_chunks','guardian_links','link_codes','link_failures','sessions','attempts','concept_mastery','lesson_progress','chapter_progress','term_checks','student_memory','pots_ledger','store_items','inventory','achievements','student_achievements','app_releases','ai_usage'] loop
    execute format('revoke insert, update, delete on public.%I from anon, authenticated', t);
  end loop; end $$;
revoke all on public.kb_chunks, public.link_codes, public.link_failures, public.ai_usage from anon, authenticated;
revoke all on public.students, public.guardians, public.sessions, public.attempts, public.concept_mastery, public.item_memory,
  public.lesson_progress, public.chapter_progress, public.term_checks, public.student_memory, public.pots_ledger, public.inventory,
  public.student_achievements, public.guardian_links from anon;
grant insert, update (stability, difficulty, due, last_review, reps, lapses, updated_at) on public.item_memory to authenticated;
grant delete on public.guardian_links to authenticated;
