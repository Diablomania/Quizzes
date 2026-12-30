"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { explain } from "@/lib/errors";
import { createClient } from "@/lib/supabase";

export type FormState = { error?: string; notice?: string; name?: string; email?: string };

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

  if (!name) return { name, email, error: "Enter your name." };
  if (password.length < MIN_PASSWORD) {
    return { name, email, error: `Use at least ${MIN_PASSWORD} characters in the password.` };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: await callbackUrl() },
  });
  if (error) return { name, email, error: explain(error) };
  if (!data.session) {
    return { notice: `Almost done. Open the link we sent to ${email} to confirm your email.` };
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
  return { notice: `If ${email} has an account, a link to set a new password is on its way.` };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get("password") ?? "");
  if (password.length < MIN_PASSWORD) {
    return { error: `Use at least ${MIN_PASSWORD} characters in the password.` };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: explain(error) };
  return { notice: "Password changed." };
}
