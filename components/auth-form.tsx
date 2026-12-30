"use client";

import { useActionState } from "react";
import type { FormState } from "@/actions/auth";
import type { Key } from "@/lib/i18n/translate";
import { useT } from "./i18n";

type Field = "name" | "email" | "password" | "new-password";

/** One form for log in, sign up, password reset and password change. */
export function AuthForm({
  action,
  fields,
  submit,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: Field[];
  submit: Key;
}) {
  const t = useT();
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="space-y-5">
      {state.error && (
        <p role="alert" className="border-l-4 border-danger bg-paper px-4 py-3 text-danger">
          {t(state.error)}
        </p>
      )}
      {state.notice && (
        <p role="status" className="border-l-4 border-pass bg-paper px-4 py-3 text-pass">
          {t(state.notice.key, state.notice.vars)}
        </p>
      )}
      {fields.includes("name") && (
        <label className="block space-y-1.5">
          <span className="font-semibold">{t("auth.name")}</span>
          <input name="name" className="field" required maxLength={55} autoComplete="name" defaultValue={state.name} />
        </label>
      )}
      {fields.includes("email") && (
        <label className="block space-y-1.5">
          <span className="font-semibold">{t("auth.email")}</span>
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
          <span className="font-semibold">{t("auth.password")}</span>
          <input name="password" type="password" className="field" required autoComplete="current-password" />
        </label>
      )}
      {fields.includes("new-password") && (
        <label className="block space-y-1.5">
          <span className="font-semibold">
            {t("auth.password")} <span className="font-normal text-muted">{t("auth.passwordHint")}</span>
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
        {pending ? t("auth.wait") : t(submit)}
      </button>
    </form>
  );
}
