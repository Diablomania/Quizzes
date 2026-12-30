"use client";

import { useTransition } from "react";
import { importQuizzes } from "@/actions/quizzes";
import { useT } from "./i18n";
import { useToast } from "./toast";

/** Adds the ready-made quizzes that come with the site. Shown to admins while some are missing. */
export function ImportButton({ count, primary }: { count: number; primary: boolean }) {
  const t = useT();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  function run() {
    startTransition(async () => {
      try {
        const result = await importQuizzes();
        toast(result.ok ? t("list.imported", { n: result.data }) : t(result.error), !result.ok);
      } catch {
        toast(t("error.offline"), true);
      }
    });
  }

  return (
    <button type="button" className={`btn ${primary ? "btn-primary" : "btn-outline"}`} disabled={pending} onClick={run}>
      {pending ? t("list.importing") : t("list.import", { n: count })}
    </button>
  );
}
