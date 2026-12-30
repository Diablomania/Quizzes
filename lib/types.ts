export type Profile = { id: string; name: string; isAdmin: boolean };

export type QuizSummary = {
  id: string;
  title: string;
  subject: string;
  about: string;
  question_count: number;
  best_score: number | null;
  best_max_score: number | null;
};

/** What a player sees: no scores. */
export type PlayQuestion = {
  id: string;
  text: string;
  answers: { id: string; text: string }[];
};

export type Attempt = { attemptId: string; questions: PlayQuestion[] };
export type AttemptResult = { score: number; maxScore: number; seconds: number };

/** What an admin edits. */
export type QuizDraft = {
  id: string;
  title: string;
  subject: string;
  about: string;
  questions: {
    id: string;
    text: string;
    answers: { id: string; text: string; score: number }[];
  }[];
};

export type ResultRow = AttemptResult & {
  id: string;
  quizId: string;
  title: string;
  finishedAt: string;
};

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  created_at: string;
};

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
