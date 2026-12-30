"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** A date in the reader's own time zone, which only the browser knows. */
export function LocalDate({ value }: { value: string }) {
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  return (
    <time dateTime={value}>
      {new Date(value).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: inBrowser ? undefined : "UTC",
      })}
    </time>
  );
}
