import { Suspense } from "react";
import Link from "next/link";
import { T } from "@/components/i18n";
import { ImportButton } from "@/components/import-button";
import { QuizList, type QuizCard } from "@/components/quiz-list";
import { RowsSkeleton } from "@/components/skeleton";
import { content } from "@/content";
import { getProfile } from "@/lib/auth";
import { getQuizzes } from "@/lib/data";
import { findLevel, percent } from "@/lib/format";
import { DEFAULT_LANG, pick, type Lang } from "@/lib/i18n/config";
import { getLang, getT, pageTitle } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/translate";
import type { QuizSummary } from "@/lib/types";

export const generateMetadata = pageTitle("nav.quizzes");

export default function QuizzesPage() {
  return (
    <>
      <div className="mb-6 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">
          <T k="nav.quizzes" />
        </h1>
        <Suspense>
          <NewQuizLink />
        </Suspense>
      </div>
      <Suspense fallback={<RowsSkeleton />}>
        <Quizzes />
      </Suspense>
    </>
  );
}

async function NewQuizLink() {
  const { isAdmin } = await getProfile();
  if (!isAdmin) return null;
  return (
    <Link href="/quizzes/new" className="btn btn-outline">
      <T k="list.new" />
    </Link>
  );
}

async function Quizzes() {
  const [{ isAdmin }, quizzes, lang, t] = await Promise.all([getProfile(), getQuizzes(), getLang(), getT()]);

  const known = new Set(quizzes.map((quiz) => quiz.id));
  const missing = isAdmin ? content.filter((quiz) => !known.has(quiz.id)).length : 0;

  if (!quizzes.length) {
    return (
      <div className="sheet space-y-5 px-4 py-8 sm:px-6">
        <p className="text-muted">{t(isAdmin ? "list.emptyAdmin" : "list.empty")}</p>
        {missing > 0 && <ImportButton count={missing} primary />}
      </div>
    );
  }

  const cards = quizzes.map((quiz) => toCard(quiz, lang, t));

  return (
    <>
      <QuizList quizzes={cards} isAdmin={isAdmin} />
      {missing > 0 && (
        <div className="mt-10">
          <ImportButton count={missing} primary={false} />
        </div>
      )}
    </>
  );
}

/** Only the texts in the current language go to the browser. */
function toCard(quiz: QuizSummary, lang: Lang, t: Translate): QuizCard {
  const taken = quiz.best_score !== null;
  return {
    id: quiz.id,
    title: pick(quiz.title, lang),
    about: pick(quiz.about, lang),
    category: pick(quiz.subject, lang) || t("list.other"),
    categoryKey: pick(quiz.subject, DEFAULT_LANG),
    questions: quiz.question_count,
    best: taken ? bestResult(quiz, lang, t) : null,
    share: taken ? percent(quiz.best_score ?? 0, quiz.best_max_score ?? 0) : null,
  };
}

/** "B2, 74%" for a quiz with levels, "7 of 10" for one without. */
function bestResult(quiz: QuizSummary, lang: Lang, t: Translate) {
  const [score, max] = [quiz.best_score ?? 0, quiz.best_max_score ?? 0];
  const share = percent(score, max);
  const level = findLevel(quiz.levels, share);
  return level ? `${pick(level.title, lang)}, ${share}%` : t("quiz.score", { score, max });
}
