import type { Translate } from "./i18n/translate";
import type { Level } from "./types";

export function formatDuration(seconds: number, t: Translate) {
  const m = Math.floor(seconds / 60);
  return m ? t("time.minutes", { m, s: seconds % 60 }) : t("time.seconds", { s: seconds });
}

/** null when the quiz has no points to win. */
export function percent(score: number, maxScore: number) {
  if (maxScore <= 0) return null;
  return Math.max(0, Math.round((score / maxScore) * 100));
}

export function findLevel(levels: Level[], share: number | null) {
  if (share === null) return undefined;
  return levels.filter((level) => level.min <= share).sort((a, b) => b.min - a.min)[0];
}
