-- Optional: a sample quiz, so the site is not empty.
-- SQL Editor → paste → Run (after the migration).

with quiz as (
  insert into public.quizzes (title, subject, about)
  values (
    'JavaScript: arrays and types',
    'JavaScript',
    'Four short questions about things that surprise people in JavaScript.'
  )
  returning id
),
q (n, text) as (
  values
    (1, 'Which of these values are falsy?'),
    (2, 'What does typeof null return?'),
    (3, 'What does [1, 2, 3].at(-1) return?'),
    (4, 'Which methods change the array they are called on?')
),
saved as (
  insert into public.questions (quiz_id, position, text)
  select quiz.id, q.n, q.text from quiz, q
  returning id, position
),
a (question, n, text, score) as (
  values
    (1, 1, '0', 1),            (1, 2, '""', 1),
    (1, 3, '[]', -1),          (1, 4, '"false"', -1),
    (2, 1, '"null"', 0),       (2, 2, '"object"', 1),
    (2, 3, '"undefined"', 0),
    (3, 1, '1', 0),            (3, 2, '3', 1),
    (3, 3, 'undefined', 0),
    (4, 1, 'sort()', 1),       (4, 2, 'map()', -1),
    (4, 3, 'push()', 1),       (4, 4, 'slice()', -1)
)
insert into public.answers (question_id, position, text, score)
select saved.id, a.n, a.text, a.score
from a join saved on saved.position = a.question;
