"use client";

import { useOptimistic, useTransition } from "react";
import { setLanguage } from "@/actions/language";
import { LANGS, LANGUAGES, type Lang } from "@/lib/i18n/config";
import { useLang, useT } from "./i18n";

/** A native select under a compact label: "DE" in the header, "Deutsch" on the welcome screen. */
export function LanguageMenu({ full = false }: { full?: boolean }) {
  const t = useT();
  const [lang, showLang] = useOptimistic(useLang());
  const [, startTransition] = useTransition();

  function change(next: Lang) {
    startTransition(async () => {
      showLang(next);
      await setLanguage(next);
    });
  }

  return (
    <label className="relative inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-paper px-3 font-semibold text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet">
      <span aria-hidden>{full ? LANGUAGES[lang].name : LANGUAGES[lang].short}</span>
      <svg aria-hidden viewBox="0 0 10 6" className="w-2.5 fill-none stroke-current stroke-2">
        <path d="m1 1 4 4 4-4" />
      </svg>
      <select
        aria-label={t("nav.language")}
        className="absolute inset-0 w-full cursor-pointer text-base opacity-0"
        value={lang}
        onChange={(event) => change(event.target.value as Lang)}
      >
        {LANGS.map((code) => (
          <option key={code} value={code} lang={code}>
            {LANGUAGES[code].name}
          </option>
        ))}
      </select>
    </label>
  );
}
