export function offsets(
  keys: readonly string[],
  measured: ReadonlyMap<string, number>,
  estimate: number,
) {
  const result = [0];
  for (const key of keys)
    result.push(result.at(-1)! + (measured.get(key) ?? estimate));
  return result;
}
export function indexAt(starts: readonly number[], y: number) {
  let lo = 0,
    hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >>> 1;
    if (starts[mid]! <= y) lo = mid;
    else hi = mid - 1;
  }
  return Math.max(0, Math.min(lo, starts.length - 2));
}
export function windowFor(
  starts: readonly number[],
  top: number,
  height: number,
  overscan: number,
) {
  return [
    Math.max(0, indexAt(starts, top) - overscan),
    Math.min(starts.length - 1, indexAt(starts, top + height) + overscan + 1),
  ] as const;
}
