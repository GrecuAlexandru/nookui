export type Priority = { impact: number; effort: number };
function score(n: number) {
  return Number.isFinite(n) ? Math.min(5, Math.max(1, Math.round(n))) : 3;
}
export function normalize({ impact, effort }: Priority): Priority {
  return { impact: score(impact), effort: score(effort) };
}
export function step(
  { impact, effort }: Priority,
  key: string,
): Priority | undefined {
  switch (key) {
    case "ArrowUp":
      return normalize({ impact: impact + 1, effort });
    case "ArrowDown":
      return normalize({ impact: impact - 1, effort });
    case "ArrowRight":
      return normalize({ impact, effort: effort + 1 });
    case "ArrowLeft":
      return normalize({ impact, effort: effort - 1 });
    case "Home":
      return { impact, effort: 1 };
    case "End":
      return { impact, effort: 5 };
  }
}
