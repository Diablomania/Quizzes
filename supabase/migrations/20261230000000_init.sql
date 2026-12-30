-- Quizzes: tables, access rules and functions.
-- Run once in a new Supabase project: Dashboard → SQL Editor → paste → Run.
-- The whole file is one transaction: either everything is created or nothing.

begin;

-- ───────────────────────── Tables ─────────────────────────

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 55),
  role       text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table public.quizzes (
  id         uuid primary key default gen_random_uuid(),
  title      text not null unique check (char_length(title) between 1 and 120),
  subject    text not null default '' check (char_length(subject) <= 120),
  about      text not null default '' check (char_length(about) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.questions (
  id       uuid primary key default gen_random_uuid(),
  quiz_id  uuid not null references public.quizzes (id) on delete cascade,
  position int  not null,
  text     text not null check (char_length(text) between 1 and 1000)
);

create table public.answers (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  position    int  not null,
  text        text not null check (char_length(text) between 1 and 500),
  score       int  not null default 0 check (score between -1000 and 1000)
);

-- One row per attempt. finished_at is null while the quiz is in progress.
create table public.results (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  quiz_id     uuid not null references public.quizzes (id) on delete cascade,
  started_at  timestamptz not null default now(),
  finished_at timestamptz,
  score       int,
  max_score   int,
  seconds     int
);

create index questions_quiz_id_idx   on public.questions (quiz_id);
create index answers_question_id_idx on public.answers (question_id);
create index results_user_id_idx     on public.results (user_id, finished_at desc);
create index results_quiz_id_idx     on public.results (quiz_id);

-- ─────────────────────── Helpers ───────────────────────
-- The "private" schema is not reachable through the Supabase API.

create schema private;
grant usage on schema private to authenticated;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Every new account gets a profile. The very first one becomes the admin.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  -- Two simultaneous sign-ups must not both see an empty table.
  perform pg_advisory_xact_lock(hashtext('quizzes:first-admin'));

  insert into public.profiles (id, name, role)
  values (
    new.id,
    left(coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(new.email, '@', 1), ''),
      'User'
    ), 55),
    case when exists (select 1 from public.profiles) then 'user' else 'admin' end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ─────────────────── Who can read and write ───────────────────
-- Supabase no longer exposes new tables automatically, so every right is explicit.

alter table public.profiles  enable row level security;
alter table public.quizzes   enable row level security;
alter table public.questions enable row level security;
alter table public.answers   enable row level security;
alter table public.results   enable row level security;

revoke all on public.profiles, public.quizzes, public.questions, public.answers, public.results
  from anon, authenticated;

grant select on public.profiles, public.results to authenticated;
grant select, insert, update, delete
  on public.quizzes, public.questions, public.answers to authenticated;

create policy "own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "own results" on public.results
  for select to authenticated using (user_id = (select auth.uid()));

create policy "everyone signed in reads quizzes" on public.quizzes
  for select to authenticated using (true);
create policy "admins add quizzes" on public.quizzes
  for insert to authenticated with check ((select private.is_admin()));
create policy "admins edit quizzes" on public.quizzes
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete quizzes" on public.quizzes
  for delete to authenticated using ((select private.is_admin()));

-- Questions and answer scores are admin-only. Players get the questions from
-- start_attempt(), which leaves the scores out.
create policy "admins manage questions" on public.questions
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins manage answers" on public.answers
  for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- ─────────────────────── Quizzes ───────────────────────

-- The quiz list in one query: number of questions and the player's best result.
-- Quizzes without questions are visible to admins only.
create function public.list_quizzes()
returns table (
  id uuid, title text, subject text, about text,
  question_count int, best_score int, best_max_score int
)
language sql stable security definer set search_path = ''
as $$
  select q.id, q.title, q.subject, q.about, c.n, best.score, best.max_score
  from public.quizzes q
  cross join lateral (
    select count(*)::int as n from public.questions where quiz_id = q.id
  ) c
  left join lateral (
    select r.score, r.max_score
    from public.results r
    where r.quiz_id = q.id
      and r.user_id = (select auth.uid())
      and r.finished_at is not null
    order by r.score::numeric / greatest(r.max_score, 1) desc, r.seconds
    limit 1
  ) best on true
  where c.n > 0 or (select private.is_admin())
  order by q.created_at desc;
$$;

-- Saves a quiz with all its questions and answers in one transaction.
-- Runs with the caller's rights, so the policies above let only admins through.
create function public.save_quiz(p_quiz jsonb) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  v_id uuid := (p_quiz ->> 'id')::uuid;
begin
  insert into public.quizzes (id, title, subject, about)
  values (
    v_id,
    trim(p_quiz ->> 'title'),
    trim(coalesce(p_quiz ->> 'subject', '')),
    trim(coalesce(p_quiz ->> 'about', ''))
  )
  on conflict (id) do update
    set title = excluded.title, subject = excluded.subject,
        about = excluded.about, updated_at = now();

  delete from public.questions q
  where q.quiz_id = v_id
    and not exists (
      select 1 from jsonb_array_elements(p_quiz -> 'questions') e
      where (e ->> 'id')::uuid = q.id
    );

  insert into public.questions (id, quiz_id, position, text)
  select (e.item ->> 'id')::uuid, v_id, e.n, trim(e.item ->> 'text')
  from jsonb_array_elements(p_quiz -> 'questions') with ordinality as e (item, n)
  on conflict (id) do update
    set position = excluded.position, text = excluded.text
    where questions.quiz_id = v_id;

  delete from public.answers a
  using public.questions q
  where a.question_id = q.id
    and q.quiz_id = v_id
    and not exists (
      select 1
      from jsonb_array_elements(p_quiz -> 'questions') qe,
           jsonb_array_elements(qe -> 'answers') ae
      where (ae ->> 'id')::uuid = a.id
    );

  insert into public.answers (id, question_id, position, text, score)
  select (ae.item ->> 'id')::uuid, (qe ->> 'id')::uuid, ae.n,
         trim(ae.item ->> 'text'), (ae.item ->> 'score')::int
  from jsonb_array_elements(p_quiz -> 'questions') qe,
       jsonb_array_elements(qe -> 'answers') with ordinality as ae (item, n)
  on conflict (id) do update
    set position = excluded.position, text = excluded.text, score = excluded.score
    where answers.question_id = excluded.question_id;
end;
$$;

-- ─────────────────────── Taking a quiz ───────────────────────

-- Starts the clock and returns the questions without scores.
create function public.start_attempt(p_quiz_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_user      uuid := auth.uid();
  v_attempt   uuid;
  v_questions jsonb;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select jsonb_agg(
           jsonb_build_object(
             'id', q.id,
             'text', q.text,
             'answers', coalesce((
               select jsonb_agg(jsonb_build_object('id', a.id, 'text', a.text) order by a.position)
               from public.answers a where a.question_id = q.id
             ), '[]'::jsonb)
           ) order by q.position
         )
    into v_questions
  from public.questions q
  where q.quiz_id = p_quiz_id;

  if v_questions is null then
    raise exception 'quiz has no questions' using errcode = 'P0002';
  end if;

  -- Only the latest unfinished attempt is kept.
  delete from public.results
  where user_id = v_user and quiz_id = p_quiz_id and finished_at is null;

  insert into public.results (user_id, quiz_id)
  values (v_user, p_quiz_id)
  returning id into v_attempt;

  return jsonb_build_object('attemptId', v_attempt, 'questions', v_questions);
end;
$$;

-- Counts the score and the time on the server, so neither can be faked.
-- Safe to repeat: a second call returns the result that is already saved.
create function public.finish_attempt(p_attempt_id uuid, p_answer_ids uuid[]) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_result public.results;
begin
  select * into v_result
  from public.results
  where id = p_attempt_id and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'attempt not found' using errcode = 'P0002';
  end if;

  if v_result.finished_at is null then
    update public.results r
    set finished_at = now(),
        seconds     = round(extract(epoch from now() - r.started_at))::int,
        score       = t.score,
        max_score   = t.max_score
    from (
      select coalesce(sum(a.score) filter (where a.id = any (p_answer_ids)), 0)::int as score,
             coalesce(sum(greatest(a.score, 0)), 0)::int                             as max_score
      from public.answers a
      join public.questions q on q.id = a.question_id
      where q.quiz_id = v_result.quiz_id
    ) t
    where r.id = v_result.id
    returning r.* into v_result;
  end if;

  return jsonb_build_object(
    'score', v_result.score,
    'maxScore', v_result.max_score,
    'seconds', v_result.seconds
  );
end;
$$;

-- ─────────────────────── User management ───────────────────────

create function public.list_users()
returns table (id uuid, name text, email text, role text, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.name, u.email::text, p.role, p.created_at
  from public.profiles p
  join auth.users u on u.id = p.id
  where (select private.is_admin())
  order by p.created_at desc;
$$;

create function public.update_user(p_user_id uuid, p_name text, p_role text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  -- An admin cannot lock themselves out, so there is always at least one.
  if p_user_id = auth.uid() and p_role <> 'admin' then
    raise exception 'cannot change own role' using errcode = 'P0001';
  end if;
  update public.profiles set name = trim(p_name), role = p_role where id = p_user_id;
end;
$$;

create function public.delete_user(p_user_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'cannot delete yourself' using errcode = 'P0001';
  end if;
  -- The profile and results go with the account (on delete cascade).
  delete from auth.users where id = p_user_id;
end;
$$;

-- ─────────────────── Who can call the functions ───────────────────

revoke execute on function
  private.is_admin(),
  private.handle_new_user(),
  public.list_quizzes(),
  public.save_quiz(jsonb),
  public.start_attempt(uuid),
  public.finish_attempt(uuid, uuid[]),
  public.list_users(),
  public.update_user(uuid, text, text),
  public.delete_user(uuid)
from public, anon, authenticated;

grant execute on function
  private.is_admin(),
  public.list_quizzes(),
  public.save_quiz(jsonb),
  public.start_attempt(uuid),
  public.finish_attempt(uuid, uuid[]),
  public.list_users(),
  public.update_user(uuid, text, text),
  public.delete_user(uuid)
to authenticated;

commit;
