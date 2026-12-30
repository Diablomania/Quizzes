"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "@/lib/theme";
import { useT } from "./i18n";

const isDark = () => document.documentElement.dataset.theme === "dark";

function subscribe(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

export function ThemeSwitch() {
  const t = useT();
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function toggle() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Storage can be blocked: the choice then lasts until the page is closed.
    }
  }

  // The look depends on the page theme, not on React, so it is right from the first paint.
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={t("nav.dark")}
      title={t("nav.dark")}
      onClick={toggle}
      className="flex min-h-11 items-center"
    >
      <span className="flex h-7 w-13 items-center rounded-full border border-line bg-wash p-0.5 transition-colors dark:bg-brand">
        <span className="grid size-5.5 place-items-center rounded-full bg-paper text-violet shadow-sm transition-transform dark:translate-x-6">
          <svg aria-hidden viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-2 dark:hidden">
            <circle cx="12" cy="12" r="4.5" />
            <path
              strokeLinecap="round"
              d="M12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M4.6 19.4l1.7-1.7M17.7 6.3l1.7-1.7"
            />
          </svg>
          <svg aria-hidden viewBox="0 0 24 24" className="hidden size-4 fill-current dark:block">
            <path d="M20.5 14.6A8.8 8.8 0 0 1 9.4 3.5a8.8 8.8 0 1 0 11.1 11.1Z" />
          </svg>
        </span>
      </span>
    </button>
  );
}
