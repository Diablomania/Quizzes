"use client";

import { createContext, use, useEffect, useMemo } from "react";
import type { Lang } from "@/lib/i18n/config";
import { translator, type Dictionary, type Key, type Translate, type Vars } from "@/lib/i18n/translate";

const I18nContext = createContext<{ lang: Lang; t: Translate } | null>(null);

export function I18nProvider({
  lang,
  dictionary,
  children,
}: {
  lang: Lang;
  dictionary: Dictionary;
  children: React.ReactNode;
}) {
  const value = useMemo(() => ({ lang, t: translator(lang, dictionary) }), [lang, dictionary]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return <I18nContext value={value}>{children}</I18nContext>;
}

function useI18n() {
  const value = use(I18nContext);
  if (!value) throw new Error("I18nProvider is missing");
  return value;
}

export const useLang = () => useI18n().lang;
export const useT = () => useI18n().t;

/** A translated text inside a page: <T k="nav.results" /> */
export function T({ k, vars }: { k: Key; vars?: Vars }) {
  return useT()(k, vars);
}
