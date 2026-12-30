export function histogram(
  data: readonly number[],
  min: number,
  max: number,
  bins = 32,
) {
  const n = Number.isFinite(bins)
    ? Math.max(1, Math.min(240, Math.round(bins)))
    : 32;
  const result = Array<number>(n).fill(0);
  for (const x of data) {
    if (!Number.isFinite(x) || x < min || x > max) continue;
    const i = Math.min(n - 1, Math.floor(((x - min) / (max - min || 1)) * n));
    result[i] = result[i]! + 1;
  }
  return result;
}
