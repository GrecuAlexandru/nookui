export type FocalPosition = { x: number; y: number };
export function percent(n: number) {
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 50;
}
// Cover the requested crop, then center the point until an image edge meets the frame.
export function crop(point: FocalPosition, source: number, target: number) {
  const width = Math.max(1, source / target),
    height = Math.max(1, target / source);
  const offset = (v: number, scale: number) =>
    Math.max(100 - scale * 100, Math.min(0, 50 - percent(v) * scale));
  return {
    width: width * 100 + "%",
    height: height * 100 + "%",
    left: offset(point.x, width) + "%",
    top: offset(point.y, height) + "%",
  };
}
