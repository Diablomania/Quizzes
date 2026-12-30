"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { explain } from "@/lib/errors";
import type { Key, Vars } from "@/lib/i18n/translate";
import { createClient } from "@/lib/supabase";

export type FormState = {
  error?: Key;
  notice?: { key: Key; vars?: Vars };
  name?: string;
  email?: string;
};

const MIN_PASSWORD = 8;

function text(form: FormData, field: string) {
  return String(form.get(field) ?? "").trim();
}

/** Where the link in the email brings the person back to. */
async function callbackUrl(next = "") {
  const origin = (await headers()).get("origin");
  return `${origin}/auth/callback${next}`;
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: String(form.get("password") ?? ""),
  });
  if (error) return { email, error: explain(error) };
  redirect("/");
}

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const email = text(form, "email");
  const password = String(form.get("password") ?? "");

  if (!name) return { name, email, error: "error.noName" };
  if (password.length < MIN_PASSWORD) {
    return { name, email, error: "error.shortPassword" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: await callbackUrl() },
  });
  if (error) return { name, email, error: explain(error) };
  if (!data.session) {
    return { notice: { key: "notice.checkEmail", vars: { email } } };
  }
  redirect("/");
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: await callbackUrl("?next=/account"),
  });
  if (error) return { email, error: explain(error) };
  return { notice: { key: "notice.resetSent", vars: { email } } };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  if (password.length < MIN_PASSWORD) {
    return { error: "error.shortPassword" };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: explain(error) };
  return { notice: { key: "notice.passwordChanged" } };
}
