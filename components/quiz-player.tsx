"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { finishAttempt, startAttempt } from "@/actions/quizzes";
import { formatDuration, percent, plural } from "@/lib/format";
import type { Attempt, AttemptResult, QuizSummary } from "@/lib/types";

/**
 * Taking a quiz needs two requests: one to start and one to finish.
 * Everything in between happens in the browser, so moving around is instant.
 */
export function QuizPlayer({ quiz }: { quiz: QuizSummary }) {
  const [attempt, setAttempt] = useState<(Attempt & { startedAt: number }) | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  // Next.js keeps left pages in memory. A quiz in progress should survive that,
  // a finished one should start fresh next time.
  const finished = useRef(false);
  useEffect(() => {
    finished.current = result !== null;
  }, [result]);
  useLayoutEffect(
    () => () => {
      if (!finished.current) return;
      setAttempt(null);
      setResult(null);
    },
    [],
  );

  function start() {
    setError("");
    startTransition(async () => {
      try {
        const response = await startAttempt(quiz.id);
        if (!response.ok) return setError(response.error);
        setResult(null);
        setAttempt({ ...response.data, startedAt: Date.now() });
      } catch {
        setError("No connection. Check the internet and press Start again.");
      }
    });
  }

  function finish(answerIds: string[]) {
    if (!attempt) return;
    setError("");
    startTransition(async () => {
      try {
        const response = await finishAttempt(attempt.attemptId, answerIds);
        if (!response.ok) return setError(response.error);
        setResult(response.data);
      } catch {
        setError("No connection. Your answers are still here: press Finish again in a moment.");
      }
    });
  }

  const alert = error && (
    <p role="alert" className="mt-4 border-l-4 border-danger bg-white px-4 py-3 text-danger">
      {error}
    </p>
  );

  if (result) {
    return (
      <>
        <Result title={quiz.title} result={result} pending={pending} onRetry={start} />
        {alert}
      </>
    );
  }

  if (attempt) {
    return (
      <>
        <Questions key={attempt.attemptId} title={quiz.title} attempt={attempt} pending={pending} onFinish={finish} />
        {alert}
      </>
    );
  }

  return (
    <>
      <h1 className="text-4xl wrap-break-word sm:text-5xl">{quiz.title}</h1>
      <p className="mt-2 text-muted">
        {quiz.subject && `${quiz.subject}, `}
        {plural(quiz.question_count, "question")}
      </p>
      {quiz.about && <p className="mt-5 max-w-prose whitespace-pre-line">{quiz.about}</p>}
      {quiz.best_score !== null && (
        <p className="mt-5 font-semibold text-pass">
          Your best: {quiz.best_score} of {quiz.best_max_score}
        </p>
      )}
      {quiz.question_count > 0 ? (
        <>
          <button type="button" className="btn btn-primary mt-8 min-w-36" disabled={pending} onClick={start}>
            {pending ? "Starting…" : "Start"}
          </button>
          <p className="mt-3 text-muted">
            The clock starts right away. A question can have more than one right answer, and a wrong one can cost points.
          </p>
        </>
      ) : (
        <p className="mt-8 text-muted">This quiz has no questions yet.</p>
      )}
      {alert}
    </>
  );
}

function Questions({
  title,
  attempt,
  pending,
  onFinish,
}: {
  title: string;
  attempt: Attempt & { startedAt: number };
  pending: boolean;
  onFinish: (answerIds: string[]) => void;
}) {
  const { questions } = attempt;
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [askedAboutGaps, setAskedAboutGaps] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const isAnswered = (i: number) => questions[i].answers.some((answer) => picked.has(answer.id));
  const gaps = questions.map((_, i) => i).filter((i) => !isAnswered(i));
  const otherGap = gaps.find((i) => i !== index);

  function go(to: number) {
    if (to < 0 || to >= questions.length) return;
    setIndex(to);
    setAskedAboutGaps(false);
  }

  function toggle(answerId: string) {
    setPicked((current) => {
      const next = new Set(current);
      if (!next.delete(answerId)) next.add(answerId);
      return next;
    });
  }

  function finish() {
    if (gaps.length && !askedAboutGaps) return setAskedAboutGaps(true);
    onFinish([...picked]);
  }

  // Moving to another question reads it out and scrolls it into view.
  useEffect(() => {
    heading.current?.focus();
  }, [index]);

  // Number keys mark answers, arrows move between questions.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.key === "ArrowRight") return go(index + 1);
      if (event.key === "ArrowLeft") return go(index - 1);
      const answer = /^[1-9]$/.test(event.key) && question.answers[Number(event.key) - 1];
      if (answer) toggle(answer.id);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Reloading the page would lose the answers, so the browser asks first.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h1 className="min-w-0 truncate text-xl">{title}</h1>
        <Timer startedAt={attempt.startedAt} />
      </div>

      {/* The answer sheet: one mark per question, filled in once it is answered. */}
      <nav aria-label="Questions" className="mb-4 flex flex-wrap gap-1.5">
        {questions.map((item, i) => (
          <button
            key={item.id}
            type="button"
            aria-current={i === index ? "step" : undefined}
            aria-label={`Question ${i + 1}, ${isAnswered(i) ? "answered" : "not answered"}`}
            onClick={() => go(i)}
            className={`h-9 min-w-9 rounded-full border-2 px-2 font-condensed font-semibold tabular-nums transition-colors ${
              isAnswered(i) ? "border-pencil bg-pencil text-white" : "border-line bg-white text-violet hover:border-violet"
            } ${i === index ? "outline-2 outline-offset-2 outline-violet" : ""}`}
          >
            {i + 1}
          </button>
        ))}
      </nav>

      <section className="sheet">
        <h2
          ref={heading}
          tabIndex={-1}
          className="px-4 pt-6 pb-5 text-2xl whitespace-pre-line wrap-break-word outline-none sm:px-6 sm:text-3xl"
        >
          {question.text}
        </h2>
        <ul className="divide-y divide-line border-t border-line">
          {question.answers.map((answer, i) => (
            <li key={answer.id}>
              <label className="flex cursor-pointer items-start gap-4 px-4 py-3.5 hover:bg-wash has-focus-visible:bg-wash sm:px-6">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={picked.has(answer.id)}
                  onChange={() => toggle(answer.id)}
                />
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-violet font-condensed font-semibold text-violet transition-colors peer-checked:border-pencil peer-checked:bg-pencil peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet"
                >
                  {i + 1}
                </span>
                <span className="min-w-0 pt-0.5 wrap-break-word whitespace-pre-line">{answer.text}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {askedAboutGaps && gaps.length > 0 && (
        <p role="alert" className="mt-4 border-l-4 border-violet bg-white px-4 py-3">
          {plural(gaps.length, "question")} without an answer. Press Finish again to finish anyway
          {otherGap !== undefined && (
            <>
              , or{" "}
              <button type="button" className="link" onClick={() => go(otherGap)}>
                go to question {otherGap + 1}
              </button>
            </>
          )}
          .
        </p>
      )}

      <div className="mt-5 flex items-center gap-2">
        <button type="button" className="btn btn-outline" disabled={index === 0} onClick={() => go(index - 1)}>
          Back
        </button>
        {!isLast && (
          <button type="button" className="btn btn-primary min-w-28" onClick={() => go(index + 1)}>
            Next
          </button>
        )}
        <button
          type="button"
          className={`btn ${isLast ? "btn-primary min-w-28" : "btn-quiet ml-auto"}`}
          disabled={pending}
          onClick={finish}
        >
          {pending ? "Counting…" : "Finish"}
        </button>
      </div>
      <p className="mt-4 hidden text-muted sm:block pointer-coarse:hidden">
        Keys 1 to 9 mark answers, the left and right arrows change the question.
      </p>
    </div>
  );
}

function Timer({ startedAt }: { startedAt: number }) {
  const [seconds, setSeconds] = useState(0);

  // Counts from the start time, so a sleeping tab never falls behind.
  useEffect(() => {
    const tick = () => setSeconds(Math.floor((Date.now() - startedAt) / 1000));
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [startedAt]);

  return (
    <p role="timer" aria-label="Time" className="font-condensed text-2xl font-semibold whitespace-nowrap tabular-nums">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </p>
  );
}

function Result({
  title,
  result,
  pending,
  onRetry,
}: {
  title: string;
  result: AttemptResult;
  pending: boolean;
  onRetry: () => void;
}) {
  const share = percent(result.score, result.maxScore);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <div>
      <p className="text-muted wrap-break-word">{title}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-1 text-6xl outline-none sm:text-8xl">
        {result.score} of {result.maxScore}
      </h1>
      <p className="mt-4 text-xl">
        {share !== null && `${share}% in `}
        {formatDuration(result.seconds)}
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" disabled={pending} onClick={onRetry}>
          {pending ? "Starting…" : "Take again"}
        </button>
        <Link href="/" className="btn btn-outline">
          All quizzes
        </Link>
        <Link href="/results" className="btn btn-quiet">
          My results
        </Link>
      </div>
    </div>
  );
}
