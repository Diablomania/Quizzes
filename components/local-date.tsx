"use client";

import { useSyncExternalStore } from "react";
import { LANGUAGES } from "@/lib/i18n/config";
import { useLang } from "./i18n";

const never = () => () => {};

/** A date in the reader's own time zone, which only the browser knows. */
export function LocalDate({ value }: { value: string }) {
  const lang = useLang();
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  return (
    <time dateTime={value}>
      {new Date(value).toLocaleDateString(LANGUAGES[lang].locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: inBrowser ? undefined : "UTC",
      })}
    </time>
  );
}
