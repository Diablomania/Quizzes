import type { Metadata } from "next";
import { Suspense } from "react";
import { QuizPlayer } from "@/components/quiz-player";
import { RowsSkeleton } from "@/components/skeleton";
import { getQuiz } from "@/lib/data";

export const metadata: Metadata = { title: "Quiz" };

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
