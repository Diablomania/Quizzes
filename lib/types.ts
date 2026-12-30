import type { Text } from "./i18n/config";
import type { Key } from "./i18n/translate";

export type Profile = { id: string; name: string; isAdmin: boolean };

/** The player reached this level if their result is at least `min` percent. */
export type Level = { min: number; title: Text; text: Text };

export type QuizSummary = {
  id: string;
  title: Text;
  subject: Text;
  about: Text;
  levels: Level[];
  question_count: number;
  best_score: number | null;
  best_max_score: number | null;
};

/** What a player sees: no scores. */
export type PlayQuestion = {
  id: string;
  text: Text;
  answers: { id: string; text: Text }[];
};

export type Attempt = { attemptId: string; questions: PlayQuestion[] };
export type AttemptResult = { score: number; maxScore: number; seconds: number };

/** What an admin edits. */
export type QuizDraft = {
  id: string;
  title: Text;
  subject: Text;
  about: Text;
  levels: Level[];
  questions: {
    id: string;
    text: Text;
    answers: { id: string; text: Text; score: number }[];
  }[];
};

/** A ready-made quiz from the content folder. */
export type QuizContent = Omit<QuizDraft, "questions"> & {
  questions: { text: Text; answers: { text: Text; score: number }[] }[];
};

export type ResultRow = AttemptResult & {
  id: string;
  quizId: string;
  title: Text;
  levels: Level[];
  finishedAt: string;
};

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  created_at: string;
};

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: Key };
