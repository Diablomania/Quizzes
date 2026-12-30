import { Suspense } from "react";
import Link from "next/link";
import { T } from "@/components/i18n";
import { LocalDate } from "@/components/local-date";
import { RowsSkeleton } from "@/components/skeleton";
import { getResults } from "@/lib/data";
import { findLevel, formatDuration, percent } from "@/lib/format";
import { pick } from "@/lib/i18n/config";
import { getLang, getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("nav.results");

export default function ResultsPage() {
  return (
    <>
      <h1 className="mb-6 text-4xl">
        <T k="nav.results" />
      </h1>
      <Suspense fallback={<RowsSkeleton />}>
        <Results />
      </Suspense>
    </>
  );
}

async function Results() {
  const [results, lang, t] = await Promise.all([getResults(), getLang(), getT()]);

  if (!results.length) {
    return (
      <div className="sheet px-4 py-8 sm:px-6">
        <p className="mb-5 text-muted">{t("results.empty")}</p>
        <Link href="/" className="btn btn-primary">
          {t("results.choose")}
        </Link>
      </div>
    );
  }

  return (
    <ul className="sheet divide-y divide-line">
      {results.map((result) => {
        const share = percent(result.score, result.maxScore);
        const level = findLevel(result.levels, share);
        const title = pick(result.title, lang);
        const score = t("quiz.score", { score: result.score, max: result.maxScore });
        return (
          <li key={result.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 sm:px-6">
            <div className="min-w-0 flex-1 basis-60">
              <h2 className="text-xl wrap-break-word">{title}</h2>
              <p className="text-muted">
                <LocalDate value={result.finishedAt} />, {formatDuration(result.seconds, t)}
              </p>
            </div>
            <p className="font-condensed text-2xl font-semibold tabular-nums">
              {level ? pick(level.title, lang) : score}
              {share !== null && <span className="ml-3 font-normal text-muted">{share}%</span>}
            </p>
            <Link
              href={`/quizzes/${result.quizId}`}
              className="btn btn-quiet"
              aria-label={t("results.again.label", { title })}
            >
              {t("quiz.again")}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
