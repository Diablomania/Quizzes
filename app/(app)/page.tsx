import { Suspense } from "react";
import Link from "next/link";
import { deleteQuiz } from "@/actions/quizzes";
import { DeleteButton } from "@/components/delete-button";
import { RowsSkeleton } from "@/components/skeleton";
import { getProfile } from "@/lib/auth";
import { getQuizzes } from "@/lib/data";
import { plural } from "@/lib/format";

export default function QuizzesPage() {
  return (
    <>
      <div className="mb-6 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">Quizzes</h1>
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
      New quiz
    </Link>
  );
}

async function QuizList() {
  const [{ isAdmin }, quizzes] = await Promise.all([getProfile(), getQuizzes()]);

  if (!quizzes.length) {
    return (
      <p className="sheet px-4 py-8 text-muted sm:px-6">
        {isAdmin
          ? "No quizzes yet. Create the first one with the New quiz button."
          : "No quizzes yet. Come back a little later."}
      </p>
    );
  }

  return (
    <ul className="sheet divide-y divide-line">
      {quizzes.map((quiz) => (
        <li key={quiz.id} className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:px-6">
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl wrap-break-word">
              <Link href={`/quizzes/${quiz.id}`} className="hover:text-violet">
                {quiz.title}
              </Link>
            </h2>
            <p className="text-muted">
              {quiz.question_count
                ? `${quiz.subject ? `${quiz.subject}, ` : ""}${plural(quiz.question_count, "question")}`
                : "Hidden from players until it has questions"}
            </p>
            {quiz.about && <p className="mt-1 line-clamp-2 max-w-prose">{quiz.about}</p>}
            {quiz.best_score !== null && (
              <p className="mt-1 font-semibold text-pass">
                Your best: {quiz.best_score} of {quiz.best_max_score}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1 sm:justify-end">
            {quiz.question_count > 0 && (
              <Link href={`/quizzes/${quiz.id}`} className="btn btn-primary mr-1" aria-label={`Take quiz: ${quiz.title}`}>
                Take quiz
              </Link>
            )}
            {isAdmin && (
              <>
                <Link href={`/quizzes/${quiz.id}/edit`} className="btn btn-quiet" aria-label={`Edit ${quiz.title}`}>
                  Edit
                </Link>
                <DeleteButton
                  label={`Delete ${quiz.title}`}
                  question={`Delete “${quiz.title}”?`}
                  consequence="Its questions and everyone's results for it will be deleted too. This cannot be undone."
                  done="Quiz deleted"
                  action={deleteQuiz.bind(null, quiz.id)}
                />
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
