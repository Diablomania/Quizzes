import type { Metadata } from "next";
import { Suspense } from "react";
import { QuizEditor } from "@/components/quiz-editor";
import { RowsSkeleton } from "@/components/skeleton";
import { requireAdmin } from "@/lib/auth";
import type { QuizDraft } from "@/lib/types";

export const metadata: Metadata = { title: "New quiz" };

export default function NewQuizPage() {
  return (
    <>
      <h1 className="mb-6 text-4xl">New quiz</h1>
      <Suspense fallback={<RowsSkeleton />}>
        <Editor />
      </Suspense>
    </>
  );
}

async function Editor() {
  await requireAdmin();
  const id = () => crypto.randomUUID();
  const quiz: QuizDraft = {
    id: id(),
    title: "",
    subject: "",
    about: "",
    questions: [
      {
        id: id(),
        text: "",
        answers: [
          { id: id(), text: "", score: 1 },
          { id: id(), text: "", score: 0 },
        ],
      },
    ],
  };
  return <QuizEditor key={quiz.id} quiz={quiz} isNew />;
}
