"use client";

import { useT } from "./i18n";

/** Placeholder rows shown for the moment it takes to load a list. */
export function RowsSkeleton({ rows = 4 }: { rows?: number }) {
  const t = useT();
  return (
    <div className="sheet divide-y divide-line" role="status" aria-label={t("page.loading")}>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="px-4 py-6 motion-safe:animate-pulse sm:px-6">
          <div className="h-5 w-2/5 rounded bg-line/60" />
          <div className="mt-3 h-4 w-3/5 rounded bg-line/35" />
        </div>
      ))}
    </div>
  );
}
