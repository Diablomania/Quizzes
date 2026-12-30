"use client";

import { useActionState } from "react";
import type { FormState } from "@/actions/auth";

type Field = "name" | "email" | "password" | "new-password";

/** One form for log in, sign up, password reset and password change. */
export function AuthForm({
  action,
  fields,
  submit,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: Field[];
  submit: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <p role="alert" className="border-l-4 border-danger bg-white px-4 py-3 text-danger">
          {state.error}
        </p>
      )}
      {state.notice && (
        <p role="status" className="border-l-4 border-pass bg-white px-4 py-3 text-pass">
          {state.notice}
        </p>
      )}
      {fields.includes("name") && (
        <label className="block space-y-1.5">
          <span className="font-semibold">Name</span>
          <input name="name" className="field" required maxLength={55} autoComplete="name" defaultValue={state.name} />
        </label>
      )}
      {fields.includes("email") && (
        <label className="block space-y-1.5">
          <span className="font-semibold">Email</span>
          <input
            name="email"
            type="email"
            className="field"
            required
            autoComplete="email"
            defaultValue={state.email}
          />
        </label>
      )}
      {fields.includes("password") && (
        <label className="block space-y-1.5">
          <span className="font-semibold">Password</span>
          <input name="password" type="password" className="field" required autoComplete="current-password" />
        </label>
      )}
      {fields.includes("new-password") && (
        <label className="block space-y-1.5">
          <span className="font-semibold">
            Password <span className="font-normal text-muted">(at least 8 characters)</span>
          </span>
          <input
            name="password"
            type="password"
            className="field"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
          />
        </label>
      )}
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? "One moment…" : submit}
      </button>
    </form>
  );
}
