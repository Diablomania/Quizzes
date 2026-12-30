"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveQuiz } from "@/actions/quizzes";
import { useToast } from "./toast";
import type { QuizDraft } from "@/lib/types";

// While typing, a score can be an unfinished "-", so the editor keeps it as text.
type Answer = { id: string; text: string; score: string };
type Question = { id: string; text: string; answers: Answer[] };
type Draft = Omit<QuizDraft, "questions"> & { questions: Question[] };

const newAnswer = (score = "0"): Answer => ({ id: crypto.randomUUID(), text: "", score });

function toDraft(quiz: QuizDraft): Draft {
  return {
    ...quiz,
    questions: quiz.questions.map((question) => ({
      ...question,
      answers: question.answers.map((answer) => ({ ...answer, score: String(answer.score) })),
    })),
  };
}

function toQuiz(draft: Draft): QuizDraft {
  return {
    ...draft,
    questions: draft.questions.map((question) => ({
      ...question,
      answers: question.answers.map((answer) => ({ ...answer, score: Number(answer.score) })),
    })),
  };
}

/** The whole quiz is edited in the browser and saved with one button. */
export function QuizEditor({ quiz, isNew = false }: { quiz: QuizDraft; isNew?: boolean }) {
  const [draft, setDraft] = useState(() => toDraft(quiz));
  const [saved, setSaved] = useState(draft);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  const changed = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  useEffect(() => {
    if (!changed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  const set = (change: Partial<Draft>) => setDraft((current) => ({ ...current, ...change }));

  const setQuestions = (change: (questions: Question[]) => Question[]) =>
    setDraft((current) => ({ ...current, questions: change(current.questions) }));

  const setQuestion = (id: string, change: (question: Question) => Question) =>
    setQuestions((all) => all.map((question) => (question.id === id ? change(question) : question)));

  const move = (from: number, to: number) =>
    setQuestions((all) => {
      const next = [...all];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      try {
        const result = await saveQuiz(toQuiz(draft));
        if (!result.ok) return setError(result.error);
        setSaved(draft);
        toast(isNew ? "Quiz created" : "Quiz saved");
        if (isNew) router.replace(`/quizzes/${draft.id}/edit`);
      } catch {
        setError("No connection. Your changes are still here: press Save again in a moment.");
      }
    });
  }

  return (
    <form onSubmit={save}>
      <div className="sheet grid gap-5 px-4 py-6 sm:grid-cols-2 sm:px-6">
        <label className="space-y-1.5">
          <span className="font-semibold">Title</span>
          <input
            className="field"
            required
            maxLength={120}
            value={draft.title}
            onChange={(event) => set({ title: event.target.value })}
          />
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold">Subject</span>
          <input
            className="field"
            maxLength={120}
            placeholder="JavaScript"
            value={draft.subject}
            onChange={(event) => set({ subject: event.target.value })}
          />
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="font-semibold">About</span>
          <textarea
            className="field field-sizing-content"
            rows={2}
            maxLength={1000}
            value={draft.about}
            onChange={(event) => set({ about: event.target.value })}
          />
        </label>
      </div>

      <h2 className="mt-10 text-3xl">Questions</h2>
      <p className="mt-1 mb-5 max-w-prose text-muted">
        A player gets the sum of the scores of every answer they mark. Give right answers a positive score and wrong
        ones 0 or less: with a negative score, marking everything no longer pays off.
      </p>

      <ol className="space-y-5">
        {draft.questions.map((question, index) => (
          <li key={question.id} className="sheet px-4 py-5 sm:px-6">
            <div className="mb-2 flex flex-wrap items-center justify-between">
              <h3 className="text-xl">Question {index + 1}</h3>
              <div className="-mr-3 flex">
                <button
                  type="button"
                  className="btn btn-quiet"
                  disabled={index === 0}
                  aria-label={`Move question ${index + 1} up`}
                  onClick={() => move(index, index - 1)}
                >
                  Up
                </button>
                <button
                  type="button"
                  className="btn btn-quiet"
                  disabled={index === draft.questions.length - 1}
                  aria-label={`Move question ${index + 1} down`}
                  onClick={() => move(index, index + 1)}
                >
                  Down
                </button>
                <button
                  type="button"
                  className="btn btn-quiet text-danger"
                  aria-label={`Remove question ${index + 1}`}
                  onClick={() => setQuestions((all) => all.filter((item) => item.id !== question.id))}
                >
                  Remove
                </button>
              </div>
            </div>
            <textarea
              className="field field-sizing-content"
              aria-label={`Text of question ${index + 1}`}
              placeholder="What do you want to ask?"
              rows={1}
              required
              maxLength={1000}
              value={question.text}
              onChange={(event) => setQuestion(question.id, (item) => ({ ...item, text: event.target.value }))}
            />
            <AnswerFields
              answers={question.answers}
              onChange={(answers) => setQuestion(question.id, (item) => ({ ...item, answers }))}
            />
          </li>
        ))}
      </ol>

      <button
        type="button"
        className="btn btn-outline mt-5"
        onClick={() =>
          setQuestions((all) => [
            ...all,
            { id: crypto.randomUUID(), text: "", answers: [newAnswer("1"), newAnswer()] },
          ])
        }
      >
        Add a question
      </button>

      <div className="sticky bottom-0 -mx-4 mt-8 border-t border-line bg-white px-4 py-3 sm:mx-0 sm:border-x sm:px-6">
        {error && (
          <p role="alert" className="mb-2 font-semibold text-danger">
            {error}
          </p>
        )}
        <div className="flex items-center gap-2">
          <button className="btn btn-primary min-w-24" disabled={pending || !changed}>
            {pending ? "Saving…" : "Save"}
          </button>
          {!isNew && (
            <Link href={`/quizzes/${draft.id}`} className="btn btn-quiet">
              Try it
            </Link>
          )}
          <span className="ml-auto text-muted">{changed ? "Unsaved changes" : isNew ? "" : "All changes saved"}</span>
        </div>
      </div>
    </form>
  );
}

function AnswerFields({ answers, onChange }: { answers: Answer[]; onChange: (answers: Answer[]) => void }) {
  const change = (id: string, part: Partial<Answer>) =>
    onChange(answers.map((answer) => (answer.id === id ? { ...answer, ...part } : answer)));

  return (
    <fieldset className="mt-5">
      <div className="mb-1.5 flex gap-2 font-semibold" aria-hidden>
        <span className="flex-1">Answers</span>
        <span className="w-20">Score</span>
        <span className="w-11" />
      </div>
      <ul className="space-y-2">
        {answers.map((answer, index) => (
          <li key={answer.id} className="flex gap-2">
            <input
              className="field min-w-0 flex-1"
              aria-label={`Answer ${index + 1}`}
              required
              maxLength={500}
              value={answer.text}
              onChange={(event) => change(answer.id, { text: event.target.value })}
            />
            <input
              type="number"
              className={`field w-20! font-semibold tabular-nums ${Number(answer.score) > 0 ? "text-pass" : ""}`}
              aria-label={`Score of answer ${index + 1}`}
              required
              min={-1000}
              max={1000}
              step={1}
              value={answer.score}
              onChange={(event) => change(answer.id, { score: event.target.value })}
            />
            <button
              type="button"
              className="btn btn-quiet w-11 px-0 text-2xl"
              aria-label={`Remove answer ${index + 1}`}
              disabled={answers.length <= 2}
              onClick={() => onChange(answers.filter((item) => item.id !== answer.id))}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn btn-quiet mt-2 -ml-3"
        disabled={answers.length >= 20}
        onClick={() => onChange([...answers, newAnswer()])}
      >
        Add an answer
      </button>
    </fieldset>
  );
}
