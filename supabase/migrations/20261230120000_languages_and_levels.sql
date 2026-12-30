-- Quizzes in several languages, and result levels ("You are B2", "You are a senior").
-- Run once after the first migration. Existing quizzes keep their text as English.
--
-- A translated text is an object with one entry per language:
--   {"en": "Start", "uk": "Почати", "de": "Starten", "ru": "Начать"}
-- The site falls back to another language when one is missing.

begin;

drop function public.list_quizzes();
drop function public.save_quiz(jsonb);

alter table public.quizzes
  drop constraint quizzes_title_key,
  drop constraint quizzes_title_check,
  drop constraint quizzes_subject_check,
  drop constraint quizzes_about_check,
  alter column subject drop default,
  alter column about drop default;
alter table public.questions drop constraint questions_text_check;
alter table public.answers drop constraint answers_text_check;

alter table public.quizzes
  alter column title   type jsonb using jsonb_build_object('en', title),
  alter column subject type jsonb using case when subject = '' then '{}' else jsonb_build_object('en', subject) end,
  alter column about   type jsonb using case when about = '' then '{}' else jsonb_build_object('en', about) end,
  alter column subject set default '{}',
  alter column about   set default '{}',
  -- [{"min": 40, "title": {…}, "text": {…}}, …]: the level for results from 40% up.
  add column levels jsonb not null default '[]',
  add constraint quizzes_title_check   check (jsonb_typeof(title) = 'object' and title <> '{}'),
  add constraint quizzes_subject_check check (jsonb_typeof(subject) = 'object'),
  add constraint quizzes_about_check   check (jsonb_typeof(about) = 'object'),
  add constraint quizzes_levels_check  check (jsonb_typeof(levels) = 'array');

alter table public.questions
  alter column text type jsonb using jsonb_build_object('en', text),
  add constraint questions_text_check check (jsonb_typeof(text) = 'object' and text <> '{}');

alter table public.answers
  alter column text type jsonb using jsonb_build_object('en', text),
  add constraint answers_text_check check (jsonb_typeof(text) = 'object' and text <> '{}');

-- start_attempt() needs no change: it passes the texts on in all languages,
-- so a player can switch the language in the middle of a quiz.

create function public.list_quizzes()
returns table (
  id uuid, title jsonb, subject jsonb, about jsonb, levels jsonb,
  question_count int, best_score int, best_max_score int
)
language sql stable security definer set search_path = ''
as $$
  select q.id, q.title, q.subject, q.about, q.levels, c.n, best.score, best.max_score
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

-- The argument has a new name on purpose: a site and a database of different
-- versions refuse to save instead of mixing up the formats.
create function public.save_quiz(quiz jsonb) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  v_id uuid := (quiz ->> 'id')::uuid;
begin
  -- clock_timestamp(): quizzes saved in one go still keep their order.
  insert into public.quizzes (id, title, subject, about, levels, created_at)
  values (
    v_id,
    quiz -> 'title',
    coalesce(quiz -> 'subject', '{}'),
    coalesce(quiz -> 'about', '{}'),
    coalesce(quiz -> 'levels', '[]'),
    clock_timestamp()
  )
  on conflict (id) do update
    set title = excluded.title, subject = excluded.subject, about = excluded.about,
        levels = excluded.levels, updated_at = now();

  delete from public.questions q
  where q.quiz_id = v_id
    and not exists (
      select 1 from jsonb_array_elements(quiz -> 'questions') e
      where (e ->> 'id')::uuid = q.id
    );

  insert into public.questions (id, quiz_id, position, text)
  select (e.item ->> 'id')::uuid, v_id, e.n, e.item -> 'text'
  from jsonb_array_elements(quiz -> 'questions') with ordinality as e (item, n)
  on conflict (id) do update
    set position = excluded.position, text = excluded.text
    where questions.quiz_id = v_id;

  delete from public.answers a
  using public.questions q
  where a.question_id = q.id
    and q.quiz_id = v_id
    and not exists (
      select 1
      from jsonb_array_elements(quiz -> 'questions') qe,
           jsonb_array_elements(qe -> 'answers') ae
      where (ae ->> 'id')::uuid = a.id
    );

  insert into public.answers (id, question_id, position, text, score)
  select (ae.item ->> 'id')::uuid, (qe ->> 'id')::uuid, ae.n,
         ae.item -> 'text', (ae.item ->> 'score')::int
  from jsonb_array_elements(quiz -> 'questions') qe,
       jsonb_array_elements(qe -> 'answers') with ordinality as ae (item, n)
  on conflict (id) do update
    set position = excluded.position, text = excluded.text, score = excluded.score
    where answers.question_id = excluded.question_id;
end;
$$;

revoke execute on function public.list_quizzes(), public.save_quiz(jsonb) from public, anon, authenticated;
grant execute on function public.list_quizzes(), public.save_quiz(jsonb) to authenticated;

commit;
