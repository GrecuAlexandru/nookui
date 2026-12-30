export type Dimensions = { width: number; height: number; ratio?: number };
export function dimensionLimit(max: number) {
  return Number.isFinite(max)
    ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(1, Math.floor(max)))
    : 99999;
}
function pixels(n: number, limit: number) {
  return Math.max(1, Math.min(limit, Math.round(Number.isFinite(n) ? n : 1)));
}
export function normalizeDimensions(
  value: Dimensions,
  max: number,
): Dimensions {
  const limit = dimensionLimit(max);
  const { ratio } = value;
  // Limit a locked rectangle as a pair, without re-rounding valid edits.
  if (
    ratio &&
    ratio > 0 &&
    Number.isFinite(ratio) &&
    (value.width > limit || value.height > limit)
  ) {
    return resize(value, ratio >= 1 ? "width" : "height", limit, limit);
  }
  return {
    width: pixels(value.width, limit),
    height: pixels(value.height, limit),
    ...(ratio && ratio > 0 && Number.isFinite(ratio) ? { ratio } : {}),
  };
}
export function resize(
  value: Dimensions,
  edge: "width" | "height",
  n: number,
  max: number,
): Dimensions {
  const limit = dimensionLimit(max);
  const ratio = value.ratio;
  const amount = pixels(n, limit);
  if (!ratio) return { ...value, [edge]: amount };
  const width = edge === "width" ? amount : amount * ratio;
  const height = edge === "height" ? amount : amount / ratio;
  if (width > limit)
    return { width: limit, height: pixels(limit / ratio, limit), ratio };
  if (height > limit)
    return { width: pixels(limit * ratio, limit), height: limit, ratio };
  return { width: pixels(width, limit), height: pixels(height, limit), ratio };
}
// A locked ratio survives rounding to integer pixels. Prefer small exact pairs.
export function proportion(
  width: number,
  height: number,
  ratio = width / height,
) {
  const magnitude = ratio < 1 ? 1 / ratio : ratio;
  const pair = (a: number, b: number) =>
    ratio < 1 ? b + "∶" + a : a + "∶" + b;
  for (let n = 1; n <= 99 && magnitude * n < 100; n++) {
    const m = Math.round(magnitude * n);
    if (Math.abs(magnitude * n - m) < 1e-9) return pair(m, n);
  }
  return pair(Number(magnitude.toPrecision(4)), 1);
}
