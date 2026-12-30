import type { Metadata } from "next";
import { Suspense } from "react";
import { QuizEditor } from "@/components/quiz-editor";
import { RowsSkeleton } from "@/components/skeleton";
import { requireAdmin } from "@/lib/auth";
import { getQuizDraft } from "@/lib/data";

export const metadata: Metadata = { title: "Edit quiz" };

export default function EditQuizPage({ params }: PageProps<"/quizzes/[id]/edit">) {
  return (
    <>
      <h1 className="mb-6 text-4xl">Edit quiz</h1>
      <Suspense fallback={<RowsSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: Pick<PageProps<"/quizzes/[id]/edit">, "params">) {
  const { id } = await params;
  await requireAdmin();
  const { quiz, updatedAt } = await getQuizDraft(id);
  // A newer version in the database replaces what the editor remembered.
  return <QuizEditor key={updatedAt} quiz={quiz} />;
}
