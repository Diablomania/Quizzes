"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { content } from "@/content";
import { explain } from "@/lib/errors";
import { LANGS, type Text } from "@/lib/i18n/config";
import type { Key } from "@/lib/i18n/translate";
import { createClient } from "@/lib/supabase";
import type { ActionResult, Attempt, AttemptResult, QuizDraft } from "@/lib/types";

// The messages below are keys of the dictionaries in lib/i18n.
const error = (key: Key) => key;

/** A text in one or more languages. Empty translations are dropped. */
const text = (max: number) =>
  z
    .partialRecord(z.enum(LANGS), z.string().trim().max(max, error("error.tooLong")))
    .transform((value) => Object.fromEntries(Object.entries(value).filter(([, v]) => v)) as Text);

const requiredText = (max: number, missing: Key) =>
  text(max).refine((value) => Object.keys(value).length > 0, missing);

const id = z.uuid();
const draft = z.object({
  id,
  title: requiredText(120, "error.quizTitle"),
  subject: text(120),
  about: text(1000),
  levels: z
    .array(
      z.object({
        min: z.number(error("error.levelTitle")).min(0, error("error.levelTitle")).max(100, error("error.levelTitle")),
        title: requiredText(60, "error.levelTitle"),
        text: text(500),
      }),
    )
    .max(12)
    .transform((levels) => levels.sort((a, b) => a.min - b.min)),
  questions: z
    .array(
      z.object({
        id,
        text: requiredText(1000, "error.questionText"),
        answers: z
          .array(
            z.object({
              id,
              text: requiredText(500, "error.answerText"),
              score: z
                .number(error("error.answerScore"))
                .int(error("error.answerScore"))
                .min(-1000, error("error.answerScore"))
                .max(1000, error("error.answerScore")),
            }),
          )
          .min(2, error("error.answerCount"))
          .max(20, error("error.answerCount")),
      }),
    )
    .max(200),
});

// ── For admins. The database refuses these calls from anyone else. ──

export async function saveQuiz(quiz: QuizDraft): Promise<ActionResult> {
  const parsed = draft.safeParse(quiz);
  if (!parsed.success) {
    const message = parsed.error.issues[0].message;
    return { ok: false, error: message.startsWith("error.") ? (message as Key) : "error.unknown" };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_quiz", { quiz: parsed.data });
  if (error) return { ok: false, error: explain(error) };
  return { ok: true, data: undefined };
}

/** Adds the quizzes from the content folder that are not on the site yet. */
export async function importQuizzes(): Promise<ActionResult<number>> {
  const supabase = await createClient();
  const { data: existing, error } = await supabase.from("quizzes").select("id");
  if (error) return { ok: false, error: explain(error) };

  const known = new Set(existing.map((quiz) => quiz.id));
  const missing = content.filter((quiz) => !known.has(quiz.id));

  // The list shows the newest quiz first, so the first one is added last.
  for (const quiz of missing.toReversed()) {
    const withIds: QuizDraft = {
      ...quiz,
      questions: quiz.questions.map((question) => ({
        id: crypto.randomUUID(),
        text: question.text,
        answers: question.answers.map((answer) => ({ id: crypto.randomUUID(), ...answer })),
      })),
    };
    const { error } = await supabase.rpc("save_quiz", { quiz: withIds });
    if (error) return { ok: false, error: explain(error) };
  }
  refresh();
  return { ok: true, data: missing.length };
}

export async function deleteQuiz(quizId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("quizzes").delete().eq("id", quizId).select("id");
  if (error) return { ok: false, error: explain(error) };
  if (!data.length) return { ok: false, error: "error.alreadyDeleted" };
  refresh();
  return { ok: true, data: undefined };
}

// ── For players ──

export async function startAttempt(quizId: string): Promise<ActionResult<Attempt>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_attempt", { p_quiz_id: quizId });
  if (error?.code === "P0002") return { ok: false, error: "error.noQuestions" };
  if (error) return { ok: false, error: explain(error) };
  return { ok: true, data };
}

export async function finishAttempt(
  attemptId: string,
  answerIds: string[],
): Promise<ActionResult<AttemptResult>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finish_attempt", {
    p_attempt_id: attemptId,
    p_answer_ids: answerIds,
  });
  if (error?.code === "P0002") return { ok: false, error: "error.replaced" };
  if (error) return { ok: false, error: explain(error) };
  return { ok: true, data };
}
