"use client";

import { useLayoutEffect, useRef, useTransition } from "react";
import { useToast } from "./toast";
import type { ActionResult } from "@/lib/types";

/** A delete button that asks first. */
export function DeleteButton({
  label,
  question,
  consequence,
  done,
  action,
}: {
  label: string;
  question: string;
  consequence: string;
  done: string;
  action: () => Promise<ActionResult>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const toast = useToast();

  // Next.js keeps left pages in memory: don't come back to an open dialog.
  useLayoutEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  function confirm() {
    startTransition(async () => {
      try {
        const result = await action();
        toast(result.ok ? done : result.error, !result.ok);
      } catch {
        toast("No connection. Nothing was deleted.", true);
      }
      dialog.current?.close();
    });
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-quiet text-danger"
        aria-label={label}
        onClick={() => dialog.current?.showModal()}
      >
        Delete
      </button>
      <dialog
        ref={dialog}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-md bg-white p-6 text-ink backdrop:bg-ink/50"
      >
        <h2 className="text-2xl wrap-break-word">{question}</h2>
        <p className="mt-2 mb-6 text-muted">{consequence}</p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-quiet" onClick={() => dialog.current?.close()}>
            Keep it
          </button>
          <button type="button" className="btn btn-danger" disabled={pending} onClick={confirm}>
            {pending ? "Deleting…" : "Delete"}
          </button>
        </div>
      </dialog>
    </>
  );
}
