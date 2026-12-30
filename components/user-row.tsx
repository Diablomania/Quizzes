"use client";

import { useState, useTransition } from "react";
import { deleteUser, updateUser } from "@/actions/users";
import { DeleteButton } from "./delete-button";
import { LocalDate } from "./local-date";
import { useToast } from "./toast";
import type { UserRow } from "@/lib/types";

export function UserRowForm({ user, isMe }: { user: UserRow; isMe: boolean }) {
  const [name, setName] = useState(user.name);
  const [role, setRole] = useState(user.role);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const changed = name.trim() !== user.name || role !== user.role;

  function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await updateUser(user.id, name, role);
        toast(result.ok ? "User saved" : result.error, !result.ok);
      } catch {
        toast("No connection. The change was not saved.", true);
      }
    });
  }

  return (
    <li className="px-4 py-4 sm:px-6">
      <form onSubmit={save} className="flex flex-wrap items-center gap-2">
        <input
          className="field flex-1 basis-44"
          aria-label={`Name of ${user.email}`}
          required
          maxLength={55}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <select
          className="field w-auto"
          aria-label={`Role of ${user.email}`}
          value={role}
          disabled={isMe}
          onChange={(event) => setRole(event.target.value as UserRow["role"])}
        >
          <option value="user">Player</option>
          <option value="admin">Admin</option>
        </select>
        <button className="btn btn-primary" disabled={!changed || pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        {isMe ? (
          <span className="btn text-muted">You</span>
        ) : (
          <DeleteButton
            label={`Delete ${user.email}`}
            question={`Delete ${user.name}?`}
            consequence={`${user.email} will lose access, and their results will be deleted. This cannot be undone.`}
            done="User deleted"
            action={() => deleteUser(user.id)}
          />
        )}
      </form>
      <p className="mt-1 text-muted wrap-break-word">
        {user.email}, joined <LocalDate value={user.created_at} />
      </p>
    </li>
  );
}
