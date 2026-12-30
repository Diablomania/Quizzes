"use client";

import { useState, useTransition } from "react";
import { deleteUser, updateUser } from "@/actions/users";
import { DeleteButton } from "./delete-button";
import { useT } from "./i18n";
import { LocalDate } from "./local-date";
import { useToast } from "./toast";
import type { UserRow } from "@/lib/types";

export function UserRowForm({ user, isMe }: { user: UserRow; isMe: boolean }) {
  const [name, setName] = useState(user.name);
  const [role, setRole] = useState(user.role);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const t = useT();
  const changed = name.trim() !== user.name || role !== user.role;

  function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await updateUser(user.id, name, role);
        toast(t(result.ok ? "users.saved" : result.error), !result.ok);
      } catch {
        toast(t("error.offline"), true);
      }
    });
  }

  return (
    <li className="px-4 py-4 sm:px-6">
      <form onSubmit={save} className="flex flex-wrap items-center gap-2">
        <input
          className="field flex-1 basis-44"
          aria-label={t("users.name.label", { email: user.email })}
          required
          maxLength={55}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <select
          className="field w-auto"
          aria-label={t("users.role.label", { email: user.email })}
          value={role}
          disabled={isMe}
          onChange={(event) => setRole(event.target.value as UserRow["role"])}
        >
          <option value="user">{t("users.player")}</option>
          <option value="admin">{t("users.admin")}</option>
        </select>
        <button className="btn btn-primary" disabled={!changed || pending}>
          {t(pending ? "users.saving" : "users.save")}
        </button>
        {isMe ? (
          <span className="btn text-muted">{t("users.you")}</span>
        ) : (
          <DeleteButton
            label={t("list.delete.label", { title: user.email })}
            question={t("users.delete.question", { name: user.name })}
            consequence={t("users.delete.text", { email: user.email })}
            done={t("users.deleted")}
            action={() => deleteUser(user.id)}
          />
        )}
      </form>
      <p className="mt-1 text-muted wrap-break-word">
        {t("users.joined", { email: user.email })} <LocalDate value={user.created_at} />
      </p>
    </li>
  );
}
