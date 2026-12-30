import { Suspense } from "react";
import Link from "next/link";
import { deleteQuiz } from "@/actions/quizzes";
import { DeleteButton } from "@/components/delete-button";
import { T } from "@/components/i18n";
import { ImportButton } from "@/components/import-button";
import { RowsSkeleton } from "@/components/skeleton";
import { content } from "@/content";
import { getProfile } from "@/lib/auth";
import { getQuizzes } from "@/lib/data";
import { findLevel, percent } from "@/lib/format";
import { pick, type Lang } from "@/lib/i18n/config";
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
        <QuizList />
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

async function QuizList() {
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

  const groups = Map.groupBy(quizzes, (quiz) => pick(quiz.subject, lang) || t("list.other"));

  return (
    <div className="space-y-10">
      {[...groups].map(([subject, items]) => (
        <section key={subject}>
          <h2 className="mb-3 text-2xl text-muted">{subject}</h2>
          <ul className="sheet divide-y divide-line">
            {items.map((quiz) => (
              <QuizRow key={quiz.id} quiz={quiz} isAdmin={isAdmin} lang={lang} t={t} />
            ))}
          </ul>
        </section>
      ))}
      {missing > 0 && <ImportButton count={missing} primary={false} />}
    </div>
  );
}

function QuizRow({ quiz, isAdmin, lang, t }: { quiz: QuizSummary; isAdmin: boolean; lang: Lang; t: Translate }) {
  const title = pick(quiz.title, lang);
  const about = pick(quiz.about, lang);
  return (
    <li className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:px-6">
      <div className="min-w-0 flex-1">
        <h3 className="text-2xl wrap-break-word">
          <Link href={`/quizzes/${quiz.id}`} className="hover:text-violet">
            {title}
          </Link>
        </h3>
        {about && <p className="mt-1 line-clamp-2 max-w-prose">{about}</p>}
        <p className="mt-1 text-muted">
          {quiz.question_count ? t("list.count", { n: quiz.question_count }) : t("list.hidden")}
        </p>
        {quiz.best_score !== null && (
          <p className="mt-1 font-semibold text-pass">{t("list.best", { score: bestResult(quiz, lang, t) })}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1 sm:justify-end">
        {quiz.question_count > 0 && (
          <Link
            href={`/quizzes/${quiz.id}`}
            className="btn btn-primary mr-1"
            aria-label={t("list.take.label", { title })}
          >
            {t("list.take")}
          </Link>
        )}
        {isAdmin && (
          <>
            <Link
              href={`/quizzes/${quiz.id}/edit`}
              className="btn btn-quiet max-sm:px-2"
              aria-label={t("list.edit.label", { title })}
            >
              {t("list.edit")}
            </Link>
            <DeleteButton
              label={t("list.delete.label", { title })}
              question={t("list.delete.question", { title })}
              consequence={t("list.delete.text")}
              done={t("list.deleted")}
              action={deleteQuiz.bind(null, quiz.id)}
            />
          </>
        )}
      </div>
    </li>
  );
}

/** "B2, 74%" for a quiz with levels, "7 of 10" for one without. */
function bestResult(quiz: QuizSummary, lang: Lang, t: Translate) {
  const [score, max] = [quiz.best_score ?? 0, quiz.best_max_score ?? 0];
  const share = percent(score, max);
  const level = findLevel(quiz.levels, share);
  return level ? `${pick(level.title, lang)}, ${share}%` : t("quiz.score", { score, max });
}
