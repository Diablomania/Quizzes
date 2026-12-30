"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { explain } from "@/lib/errors";
import { createClient } from "@/lib/supabase";
import type { ActionResult, Attempt, AttemptResult, QuizDraft } from "@/lib/types";

const id = z.uuid();
const draft = z.object({
  id,
  title: z.string().trim().min(1, "Give the quiz a title.").max(120, "The title is too long."),
  subject: z.string().trim().max(120, "The subject is too long."),
  about: z.string().trim().max(1000, "The description is too long."),
  questions: z
    .array(
      z.object({
        id,
        text: z.string().trim().min(1, "Every question needs text.").max(1000, "A question is too long."),
        answers: z
          .array(
            z.object({
              id,
              text: z.string().trim().min(1, "Every answer needs text.").max(500, "An answer is too long."),
              score: z.number("Every answer needs a score.").int("Scores are whole numbers.").min(-1000).max(1000),
            }),
          )
          .min(2, "Every question needs at least two answers.")
          .max(20, "A question can have up to 20 answers."),
      }),
    )
    .max(200, "A quiz can have up to 200 questions."),
});

// ── For admins. The database refuses these calls from anyone else. ──

export async function saveQuiz(quiz: QuizDraft): Promise<ActionResult> {
  const parsed = draft.safeParse(quiz);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_quiz", { p_quiz: parsed.data });
  if (error?.code === "23505") {
    return { ok: false, error: "Another quiz already has this title. Choose a different one." };
  }
  if (error) return { ok: false, error: explain(error) };
  return { ok: true, data: undefined };
}

export async function deleteQuiz(quizId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("quizzes").delete().eq("id", quizId).select("id");
  if (error) return { ok: false, error: explain(error) };
  if (!data.length) return { ok: false, error: "This quiz is already deleted." };
  refresh();
  return { ok: true, data: undefined };
}

// ── For players ──

export async function startAttempt(quizId: string): Promise<ActionResult<Attempt>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_attempt", { p_quiz_id: quizId });
  if (error?.code === "P0002") return { ok: false, error: "This quiz has no questions yet." };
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
  if (error?.code === "P0002") {
    return { ok: false, error: "You started this quiz again in another tab. Finish it there." };
  }
  if (error) return { ok: false, error: explain(error) };
  return { ok: true, data };
}
