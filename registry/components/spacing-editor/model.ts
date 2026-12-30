export const edges = ["top", "right", "bottom", "left"] as const;
export type Edge = (typeof edges)[number];
export type Spacing = Record<Edge, number>;
export type LinkMode = "all" | "pairs" | "separate";
export function pixels(n: number) {
  return Number.isFinite(n) ? Math.max(0, Math.min(256, Math.round(n))) : 0;
}
export function normalize(value: Spacing): Spacing {
  return {
    top: pixels(value.top),
    right: pixels(value.right),
    bottom: pixels(value.bottom),
    left: pixels(value.left),
  };
}
export function edit(
  current: Spacing,
  mode: LinkMode,
  edge: Edge,
  value: number,
): Spacing {
  const n = pixels(value);
  if (mode === "all") return { top: n, right: n, bottom: n, left: n };
  if (mode === "separate") return { ...current, [edge]: n };
  return edge === "top" || edge === "bottom"
    ? { ...current, top: n, bottom: n }
    : { ...current, left: n, right: n };
}
export function shorthand({ top, right, bottom, left }: Spacing) {
  const count = right !== left ? 4 : top !== bottom ? 3 : top !== right ? 2 : 1;
  return [top, right, bottom, left]
    .slice(0, count)
    .map((n) => n + "px")
    .join(" ");
}
