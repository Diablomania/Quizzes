export function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return minutes ? `${minutes} min ${seconds % 60} s` : `${seconds} s`;
}

export function percent(score: number, maxScore: number) {
  if (maxScore <= 0) return null;
  return Math.max(0, Math.round((score / maxScore) * 100));
}

export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}
