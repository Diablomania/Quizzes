/** To add a language: add it here, add a dictionary next to en.ts, and list it in dictionaries.ts. */
export const LANGUAGES = {
  en: { name: "English", short: "EN", locale: "en-GB" },
  uk: { name: "Українська", short: "УКР", locale: "uk-UA" },
  de: { name: "Deutsch", short: "DE", locale: "de-DE" },
  ru: { name: "Русский", short: "РУС", locale: "ru-RU" },
} as const;

export type Lang = keyof typeof LANGUAGES;
export const LANGS = Object.keys(LANGUAGES) as Lang[];
export const DEFAULT_LANG: Lang = "en";
export const LANG_COOKIE = "lang";

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && Object.hasOwn(LANGUAGES, value);
}

/** The best match for an Accept-Language header such as "de-DE,de;q=0.9,en;q=0.8". */
export function detectLang(header: string | null): Lang {
  const wanted = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.slice(0, 2).toLowerCase(), weight: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.weight - a.weight)
    .map((item) => item.lang);
  return wanted.find(isLang) ?? DEFAULT_LANG;
}

/** A text written in one or more languages. */
export type Text = Partial<Record<Lang, string>>;

/** The text in the given language, or in the closest one that exists. */
export function pick(text: Text | null | undefined, lang: Lang): string {
  if (!text) return "";
  return text[lang] || text[DEFAULT_LANG] || LANGS.map((l) => text[l]).find(Boolean) || "";
}
