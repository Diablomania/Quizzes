import type { Lang } from "./config";
import { de } from "./de";
import { en } from "./en";
import { ru } from "./ru";
import type { Dictionary } from "./translate";
import { uk } from "./uk";

export const dictionaries: Record<Lang, Dictionary> = { en, uk, de, ru };
