import { Suspense } from "react";
import { T } from "@/components/i18n";
import { QuizEditor } from "@/components/quiz-editor";
import { RowsSkeleton } from "@/components/skeleton";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/data";
import { pageTitle } from "@/lib/i18n/server";
import type { QuizDraft } from "@/lib/types";

export const generateMetadata = pageTitle("edit.newTitle");

export default function NewQuizPage() {
  return (
    <>
      <h1 className="mb-6 text-4xl">
        <T k="edit.newTitle" />
      </h1>
      <Suspense fallback={<RowsSkeleton />}>
        <Editor />
      </Suspense>
    </>
  );
}

async function Editor() {
  await requireAdmin();
  const categories = await getCategories();
  const id = () => crypto.randomUUID();
  const quiz: QuizDraft = {
    id: id(),
    title: {},
    subject: {},
    about: {},
    levels: [],
    questions: [
      {
        id: id(),
        text: {},
        answers: [
          { id: id(), text: {}, score: 1 },
          { id: id(), text: {}, score: -1 },
        ],
      },
    ],
  };
  return <QuizEditor key={quiz.id} quiz={quiz} categories={categories} isNew />;
}
