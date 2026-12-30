"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { finishAttempt, startAttempt } from "@/actions/quizzes";
import { findLevel, formatDuration, percent } from "@/lib/format";
import { pick } from "@/lib/i18n/config";
import type { Key } from "@/lib/i18n/translate";
import type { Attempt, AttemptResult, Level, QuizSummary } from "@/lib/types";
import { useLang, useT } from "./i18n";

/**
 * Taking a quiz needs two requests: one to start and one to finish.
 * Everything in between happens in the browser, so moving around is instant,
 * and the language can be changed in the middle of a quiz.
 */
export function QuizPlayer({ quiz }: { quiz: QuizSummary }) {
  const lang = useLang();
  const t = useT();
  const [attempt, setAttempt] = useState<(Attempt & { startedAt: number }) | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [error, setError] = useState<Key | null>(null);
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
    setError(null);
    startTransition(async () => {
      try {
        const response = await startAttempt(quiz.id);
        if (!response.ok) return setError(response.error);
        setResult(null);
        setAttempt({ ...response.data, startedAt: Date.now() });
      } catch {
        setError("error.offlineStart");
      }
    });
  }

  function finish(answerIds: string[]) {
    if (!attempt) return;
    setError(null);
    startTransition(async () => {
      try {
        const response = await finishAttempt(attempt.attemptId, answerIds);
        if (!response.ok) return setError(response.error);
        setResult(response.data);
      } catch {
        setError("error.offlineFinish");
      }
    });
  }

  const title = pick(quiz.title, lang);
  const subject = pick(quiz.subject, lang);
  const about = pick(quiz.about, lang);

  const alert = error && (
    <p role="alert" className="mt-4 border-l-4 border-danger bg-paper px-4 py-3 text-danger">
      {t(error)}
    </p>
  );

  if (result) {
    return (
      <>
        <Result title={title} levels={quiz.levels} result={result} pending={pending} onRetry={start} />
        {alert}
      </>
    );
  }

  if (attempt) {
    return (
      <>
        <Questions key={attempt.attemptId} title={title} attempt={attempt} pending={pending} onFinish={finish} />
        {alert}
      </>
    );
  }

  return (
    <>
      <h1 className="text-4xl wrap-break-word sm:text-5xl">{title}</h1>
      <p className="mt-2 text-muted">
        {subject && `${subject}, `}
        {t("list.count", { n: quiz.question_count })}
      </p>
      {about && <p className="mt-5 max-w-prose whitespace-pre-line">{about}</p>}
      {quiz.question_count > 0 ? (
        <>
          <button type="button" className="btn btn-primary mt-8 min-w-36" disabled={pending} onClick={start}>
            {t(pending ? "quiz.starting" : "quiz.start")}
          </button>
          <p className="mt-3 max-w-prose text-muted">{t("quiz.startNote")}</p>
        </>
      ) : (
        <p className="mt-8 text-muted">{t("error.noQuestions")}</p>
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
  const lang = useLang();
  const t = useT();
  const { questions } = attempt;
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [askedAboutGaps, setAskedAboutGaps] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  const question = questions[index];
  const [first, ...rest] = pick(question.text, lang).split("\n");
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
      <nav aria-label={t("quiz.questions")} className="mb-4 flex flex-wrap gap-1.5">
        {questions.map((item, i) => (
          <button
            key={item.id}
            type="button"
            aria-current={i === index ? "step" : undefined}
            aria-label={t(isAnswered(i) ? "quiz.answered" : "quiz.notAnswered", { n: i + 1 })}
            onClick={() => go(i)}
            className={`h-9 min-w-9 rounded-full border-2 px-2 font-condensed font-semibold tabular-nums transition-colors ${
              isAnswered(i) ? "border-pencil bg-pencil text-paper" : "border-line bg-paper text-violet hover:border-violet"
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
          {first}
          {/* Lines after the first are code or a passage, so they are set as text. */}
          {rest.length > 0 && <span className="mt-3 block font-sans text-lg font-normal">{rest.join("\n")}</span>}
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
                  className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-violet font-condensed font-semibold text-violet transition-colors peer-checked:border-pencil peer-checked:bg-pencil peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet"
                >
                  {i + 1}
                </span>
                <span className="min-w-0 pt-0.5 wrap-break-word whitespace-pre-line">{pick(answer.text, lang)}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {askedAboutGaps && gaps.length > 0 && (
        <p role="alert" className="mt-4 border-l-4 border-violet bg-paper px-4 py-3">
          {t("quiz.gaps", { n: gaps.length })}{" "}
          {otherGap !== undefined && (
            <button type="button" className="link" onClick={() => go(otherGap)}>
              {t("quiz.goTo", { number: otherGap + 1 })}
            </button>
          )}
        </p>
      )}

      <div className="mt-5 flex items-center gap-2">
        <button type="button" className="btn btn-outline" disabled={index === 0} onClick={() => go(index - 1)}>
          {t("quiz.back")}
        </button>
        {!isLast && (
          <button type="button" className="btn btn-primary min-w-28" onClick={() => go(index + 1)}>
            {t("quiz.next")}
          </button>
        )}
        <button
          type="button"
          className={`btn ${isLast ? "btn-primary min-w-28" : "btn-quiet ml-auto"}`}
          disabled={pending}
          onClick={finish}
        >
          {t(pending ? "quiz.counting" : "quiz.finish")}
        </button>
      </div>
      <p className="mt-4 hidden text-muted sm:block pointer-coarse:hidden">
        {t("quiz.keys")}
      </p>
    </div>
  );
}

function Timer({ startedAt }: { startedAt: number }) {
  const t = useT();
  const [seconds, setSeconds] = useState(0);

  // Counts from the start time, so a sleeping tab never falls behind.
  useEffect(() => {
    const tick = () => setSeconds(Math.floor((Date.now() - startedAt) / 1000));
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [startedAt]);

  return (
    <p role="timer" aria-label={t("quiz.time")} className="font-condensed text-2xl font-semibold whitespace-nowrap tabular-nums">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </p>
  );
}

function Result({
  title,
  levels,
  result,
  pending,
  onRetry,
}: {
  title: string;
  levels: Level[];
  result: AttemptResult;
  pending: boolean;
  onRetry: () => void;
}) {
  const lang = useLang();
  const t = useT();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const share = percent(result.score, result.maxScore);
  const level = findLevel(levels, share);
  const numbers = { score: result.score, max: result.maxScore, time: formatDuration(result.seconds, t) };

  return (
    <div>
      <p className="text-muted wrap-break-word">{title}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-1 text-5xl wrap-break-word outline-none sm:text-7xl">
        {level ? pick(level.title, lang) : t("quiz.score", numbers)}
      </h1>
      {level && <p className="mt-4 max-w-prose text-xl">{pick(level.text, lang)}</p>}
      <p className={`mt-4 ${level ? "text-muted" : "text-xl"}`}>
        {share === null ? t("quiz.scoreLineNoPercent", numbers) : t("quiz.scoreLine", { ...numbers, percent: share })}
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" disabled={pending} onClick={onRetry}>
          {t(pending ? "quiz.starting" : "quiz.again")}
        </button>
        <Link href="/" className="btn btn-outline">
          {t("quiz.all")}
        </Link>
        <Link href="/results" className="btn btn-quiet">
          {t("nav.results")}
        </Link>
      </div>
    </div>
  );
}
