import "server-only";
import { notFound } from "next/navigation";
import { DEFAULT_LANG, pick, type Text } from "./i18n/config";
import { createClient } from "./supabase";
import type { QuizDraft, QuizSummary, ResultRow, UserRow } from "./types";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function getQuizzes(): Promise<QuizSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_quizzes");
  if (error) throw new Error(error.message);
  return data;
}

export async function getQuiz(id: string): Promise<QuizSummary> {
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_quizzes").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  return data as QuizSummary;
}

/** The whole quiz with scores, and when it was last saved. Admins only. */
export async function getQuizDraft(id: string): Promise<{ quiz: QuizDraft; updatedAt: string }> {
  if (!UUID.test(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quizzes")
    .select("id, title, subject, about, levels, updated_at, questions(id, text, answers(id, text, score))")
    .eq("id", id)
    .order("position", { referencedTable: "questions" })
    .order("position", { referencedTable: "questions.answers" })
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  const { updated_at, ...quiz } = data;
  return { quiz, updatedAt: updated_at };
}

/** Every category that is in use, the best translated ones first. */
export async function getCategories(): Promise<Text[]> {
  const subjects = (await getQuizzes()).map((quiz) => quiz.subject).filter((subject) => pick(subject, DEFAULT_LANG));
  const languages = (text: Text) => Object.values(text).filter(Boolean).length;
  const unique = new Map<string, Text>();
  for (const subject of subjects.sort((a, b) => languages(b) - languages(a))) {
    const key = pick(subject, DEFAULT_LANG);
    if (!unique.has(key)) unique.set(key, subject);
  }
  return [...unique.values()];
}

export async function getResults(): Promise<ResultRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("results")
    .select("id, quiz_id, score, max_score, seconds, finished_at, quizzes(title, levels)")
    .not("finished_at", "is", null)
    .order("finished_at", { ascending: false })
    .limit(200)
    .overrideTypes<
      {
        id: string;
        quiz_id: string;
        score: number;
        max_score: number;
        seconds: number;
        finished_at: string;
        quizzes: Pick<ResultRow, "title" | "levels">;
      }[],
      { merge: false }
    >();
  if (error) throw new Error(error.message);
  return data.map((row) => ({
    id: row.id,
    quizId: row.quiz_id,
    title: row.quizzes.title,
    levels: row.quizzes.levels,
    score: row.score,
    maxScore: row.max_score,
    seconds: row.seconds,
    finishedAt: row.finished_at,
  }));
}

export async function getUsers(): Promise<UserRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("list_users");
  if (error) throw new Error(error.message);
  return data;
}
