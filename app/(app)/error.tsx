"use client";

import { useEffect } from "react";
import { useT } from "@/components/i18n";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => console.error(error), [error]);

  return (
    <div className="py-12">
      <h1 className="text-4xl">{t("page.failed")}</h1>
      <p className="mt-3 mb-6 max-w-prose text-muted">{t("page.failed.text")}</p>
      <button type="button" className="btn btn-primary" onClick={retry}>
        {t("page.retry")}
      </button>
    </div>
  );
}
