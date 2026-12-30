export type Thresholds = { warning: number; critical: number };
export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(n)));
}
export function normalize({ warning, critical }: Thresholds): Thresholds {
  const low = clamp(Number.isFinite(warning) ? warning : 70, 0, 99);
  return {
    warning: low,
    critical: clamp(Number.isFinite(critical) ? critical : 90, low + 1, 100),
  };
}
export function category(reading: number, limits: Thresholds) {
  if (!Number.isFinite(reading)) return "No reading";
  return reading >= limits.critical
    ? "Critical"
    : reading >= limits.warning
      ? "Warning"
      : "Normal";
}
