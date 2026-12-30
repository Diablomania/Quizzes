import { Suspense } from "react";
import { QuizPlayer } from "@/components/quiz-player";
import { RowsSkeleton } from "@/components/skeleton";
import { getQuiz } from "@/lib/data";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("nav.quizzes");

export default function QuizPage({ params }: PageProps<"/quizzes/[id]">) {
  return (
    <Suspense fallback={<RowsSkeleton rows={2} />}>
      <Quiz params={params} />
    </Suspense>
  );
}

async function Quiz({ params }: Pick<PageProps<"/quizzes/[id]">, "params">) {
  const { id } = await params;
  const quiz = await getQuiz(id);
  return <QuizPlayer key={quiz.id} quiz={quiz} />;
}
