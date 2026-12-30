import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LocalDate } from "@/components/local-date";
import { RowsSkeleton } from "@/components/skeleton";
import { getResults } from "@/lib/data";
import { formatDuration, percent } from "@/lib/format";

export const metadata: Metadata = { title: "My results" };

export default function ResultsPage() {
  return (
    <>
      <h1 className="mb-6 text-4xl">My results</h1>
      <Suspense fallback={<RowsSkeleton />}>
        <Results />
      </Suspense>
    </>
  );
}

async function Results() {
  const results = await getResults();

  if (!results.length) {
    return (
      <div className="sheet px-4 py-8 sm:px-6">
        <p className="mb-5 text-muted">You haven&apos;t finished a quiz yet. Your scores will be listed here.</p>
        <Link href="/" className="btn btn-primary">
          Choose a quiz
        </Link>
      </div>
    );
  }

  return (
    <ul className="sheet divide-y divide-line">
      {results.map((result) => {
        const share = percent(result.score, result.maxScore);
        return (
          <li key={result.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 sm:px-6">
            <div className="min-w-0 flex-1 basis-60">
              <h2 className="text-xl wrap-break-word">{result.title}</h2>
              <p className="text-muted">
                <LocalDate value={result.finishedAt} />, {formatDuration(result.seconds)}
              </p>
            </div>
            <p className="font-condensed text-2xl font-semibold tabular-nums">
              {result.score} of {result.maxScore}
              {share !== null && <span className="ml-3 font-normal text-muted">{share}%</span>}
            </p>
            <Link
              href={`/quizzes/${result.quizId}`}
              className="btn btn-quiet"
              aria-label={`Take ${result.title} again`}
            >
              Take again
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
