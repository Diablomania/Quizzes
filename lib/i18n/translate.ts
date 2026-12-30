import { LANGUAGES, type Lang } from "./config";
import type { en } from "./en";

type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type Key = keyof typeof en;
export type Dictionary = Record<Key, string | Plural>;
export type Vars = Record<string, string | number>;
export type Translate = (key: Key, vars?: Vars) => string;

/** t("quiz.count", { n: 5 }) → "5 questions". Plural forms are chosen by n. */
export function translator(lang: Lang, dictionary: Dictionary): Translate {
  const rules = new Intl.PluralRules(LANGUAGES[lang].locale);
  return (key, vars = {}) => {
    const entry = dictionary[key];
    const text = typeof entry === "string" ? entry : (entry[rules.select(Number(vars.n))] ?? entry.other);
    return text.replace(/\{(\w+)\}/g, (match, name) => String(vars[name] ?? match));
  };
}
