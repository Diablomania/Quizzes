import "server-only";
import { cache } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DEFAULT_LANG, isLang, LANG_COOKIE, type Lang } from "./config";
import { dictionaries } from "./dictionaries";
import { translator, type Key } from "./translate";

/** proxy.ts sets the cookie on the first visit, the language menu changes it. */
export const getLang = cache(async (): Promise<Lang> => {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(value) ? value : DEFAULT_LANG;
});

export const getT = cache(async () => {
  const lang = await getLang();
  return translator(lang, dictionaries[lang]);
});

/** export const generateMetadata = pageTitle("nav.results"); */
export function pageTitle(key: Key) {
  return async (): Promise<Metadata> => ({ title: (await getT())(key) });
}
