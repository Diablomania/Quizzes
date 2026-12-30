import { Suspense } from "react";
import { T } from "@/components/i18n";
import { QuizEditor } from "@/components/quiz-editor";
import { RowsSkeleton } from "@/components/skeleton";
import { requireAdmin } from "@/lib/auth";
import { getCategories, getQuizDraft } from "@/lib/data";
import { pageTitle } from "@/lib/i18n/server";

export const generateMetadata = pageTitle("edit.title");

export default function EditQuizPage({ params }: PageProps<"/quizzes/[id]/edit">) {
  return (
    <>
      <h1 className="mb-6 text-4xl">
        <T k="edit.title" />
      </h1>
      <Suspense fallback={<RowsSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: Pick<PageProps<"/quizzes/[id]/edit">, "params">) {
  const { id } = await params;
  await requireAdmin();
  const [{ quiz, updatedAt }, categories] = await Promise.all([getQuizDraft(id), getCategories()]);
  // A newer version in the database replaces what the editor remembered.
  return <QuizEditor key={updatedAt} quiz={quiz} categories={categories} />;
}
