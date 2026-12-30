export type ChartKey = { key: string; label: string; color?: string };
export type ChartDatum = ChartKey & { value: number };
export type ChartSeries = ChartKey & {
  values: readonly (number | null)[];
  dashed?: boolean;
  /** Override the common line weight for a comparison or target. */
  strokeWidth?: number;
  /** Used for readouts and the accessible data table. Axes keep formatTick. */
  formatValue?: (value: number) => string;
};
export type ChartPalette = "neutral" | "coast" | "orchard" | readonly string[];
const palettes = {
  neutral: [
    "var(--nook-text)",
    "var(--nook-edge)",
    "light-dark(#b6bac1,#555961)",
    "var(--nook-muted)",
    "light-dark(#d0d5df,#464952)",
  ],
  coast: [
    "var(--nook-text)",
    "light-dark(#3e74a8,#78b0e1)",
    "light-dark(#339c90,#58c7b9)",
    "light-dark(#7561a3,#b6a1e5)",
    "light-dark(#8db7ce,#4b829f)",
  ],
  orchard: [
    "var(--nook-text)",
    "light-dark(#996386,#db91bd)",
    "light-dark(#cb8737,#f3b557)",
    "light-dark(#739363,#96c68b)",
    "light-dark(#c57468,#e79b8f)",
  ],
};
export function chartColor(index: number, palette: ChartPalette = "neutral") {
  const list = typeof palette === "string" ? palettes[palette] : palette;
  return list[index % list.length] ?? "var(--nook-text)";
}
export type Point = [number, number];
export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export const present = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
export const positive = (n: number) => (present(n) ? Math.max(n, 0) : 0);
export const sum = (values: readonly number[]) =>
  values.reduce((a, b) => a + b, 0);
export const numberText = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
}).format;
export const tickText = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
}).format;
export const percent = (n: number) =>
  numberText(Math.round(n * 1000) / 10) + "%";
export function shorten(text: string, width: number) {
  const chars = Array.from(text),
    limit = Math.max(1, Math.floor(width / 7));
  return chars.length <= limit
    ? text
    : chars.slice(0, limit - 1).join("") + "…";
}
export function scale(
  numbers: readonly number[],
  zero: boolean,
  ticks = 4,
  domain?: readonly [number, number],
) {
  let lo = zero ? 0 : Infinity,
    hi = zero ? 0 : -Infinity;
  for (const value of numbers)
    if (present(value)) {
      lo = Math.min(lo, value);
      hi = Math.max(hi, value);
    }
  if (!present(lo)) {
    lo = 0;
    hi = 1;
  }
  if (hi === lo) {
    const pad = Math.abs(hi) * 0.1 || 1;
    if (!zero) lo -= pad;
    hi += pad;
  }
  const raw = (hi - lo) / clamp(Math.round(ticks), 1, 12);
  const base = 10 ** Math.floor(Math.log10(raw));
  const step = base * ([1, 2, 2.5, 5, 10].find((n) => base * n >= raw) ?? 10);
  const fixed = domain && domain[1] > domain[0];
  const min = fixed ? domain[0] : Math.floor(lo / step) * step;
  const max = fixed ? domain[1] : Math.ceil(hi / step) * step;
  const count = clamp(Math.round(fixed ? ticks : (max - min) / step), 1, 12);
  return {
    min,
    max,
    ticks: Array.from({ length: count + 1 }, (_, i) =>
      Number((min + ((max - min) * i) / count).toPrecision(12)),
    ),
    at: (n: number) => clamp((n - min) / (max - min || 1), 0, 1),
  };
}
export type ChartCurve = "smooth" | "linear" | "step";
// Collinear horizontal handles keep every segment inside its samples' bounds.
export function path(points: Point[], curve: ChartCurve = "smooth") {
  return points
    .map(([x, y], i) => {
      if (i === 0) return "M" + x + " " + y;
      const [a, b] = points[i - 1]!,
        m = (x + a) / 2;
      return curve === "linear"
        ? "L" + x + " " + y
        : curve === "step"
          ? "H" + m + "V" + y + "H" + x
          : "C" + m + " " + b + " " + m + " " + y + " " + x + " " + y;
    })
    .join(" ");
}
export function contiguous(count: number, include: (i: number) => boolean) {
  const runs: number[][] = [];
  let run: number[] = [];
  for (let i = 0; i < count; i++) {
    if (!include(i)) {
      run = [];
      continue;
    }
    if (!run.length) runs.push(run);
    run.push(i);
  }
  return runs;
}
export function band(upper: Point[], lower: Point[], curve: ChartCurve) {
  return (
    path(upper, curve) +
    " " +
    path(lower.slice().reverse(), curve).replace(/^M/, "L") +
    " Z"
  );
}
// Hamilton apportionment avoids over-allocating a cell to every small category.
export function allocate(values: readonly number[], units: number) {
  const weights = values.map(positive),
    total = sum(weights);
  const exact = weights.map((v) => (total ? (units * v) / total : 0)),
    counts = exact.map(Math.floor);
  const order = exact
    .map((v, i) => ({ i, part: v - counts[i]! }))
    .sort((a, b) => b.part - a.part);
  if (total)
    for (const { i } of order.slice(0, units - sum(counts))) counts[i]!++;
  return counts;
}
export type Tile = { x: number; y: number; width: number; height: number };
// Recursively bisect the longest side at the closest balanced weight split.
export function tileAreas(values: number[], box: Tile) {
  const boxes = new Map<number, Tile>();
  function split(ids: number[], area: Tile) {
    if (!ids.length) return;
    if (ids.length === 1) {
      boxes.set(ids[0]!, area);
      return;
    }
    const total = sum(ids.map((i) => values[i]!));
    let n = 1,
      weight = values[ids[0]!]!;
    while (n < ids.length - 1) {
      const more = weight + values[ids[n]!]!;
      if (Math.abs(total / 2 - more) >= Math.abs(total / 2 - weight)) break;
      weight = more;
      n++;
    }
    const { width: w, height: h, x, y } = area;
    if (w > h) {
      const a = (w * weight) / total;
      split(ids.slice(0, n), { ...area, width: a });
      split(ids.slice(n), { ...area, x: x + a, width: w - a });
    } else {
      const a = (h * weight) / total;
      split(ids.slice(0, n), { ...area, height: a });
      split(ids.slice(n), { ...area, y: y + a, height: h - a });
    }
  }
  split(
    values
      .map((_, i) => i)
      .filter((i) => positive(values[i]!) > 0)
      .sort((a, b) => values[b]! - values[a]!),
    box,
  );
  return boxes;
}
export function density(
  samples: number[],
  domain: readonly [number, number],
  bandwidth?: number,
  steps = 80,
) {
  const span = domain[1] - domain[0],
    n = samples.length,
    mean = sum(samples) / (n || 1);
  const sd = Math.sqrt(
    sum(samples.map((x) => (x - mean) ** 2)) / Math.max(1, n - 1),
  );
  const h = Math.max(
    span / (steps * 2),
    positive(bandwidth ?? 0) || 1.06 * sd * Math.max(1, n) ** -0.2 || span / 16,
  );
  return Array.from({ length: steps + 1 }, (_, i) => {
    const x = domain[0] + (span * i) / steps;
    return (
      samples.reduce((s, v) => s + Math.exp(-0.5 * ((v - x) / h) ** 2), 0) /
      (Math.sqrt(2 * Math.PI) * h * (n || 1))
    );
  });
}
export function calendarDays(
  days: readonly { date: string; count: number }[],
  weekStartsOn: 0 | 1,
) {
  const one = 86400000,
    map = new Map<number, number>();
  for (const { date, count } of days) {
    const day = Date.parse(date + "T00:00:00Z");
    if (
      Number.isFinite(day) &&
      new Date(day).toISOString().slice(0, 10) === date &&
      present(count)
    )
      map.set(day, positive(count));
  }
  const keys = Array.from(map.keys()).sort((a, b) => a - b);
  const end = keys.at(-1) ?? 0;
  // Bound pathological input. Keep the two most recent calendar years.
  const start = Math.max(keys[0] ?? one, end - 731 * one);
  const lead = (new Date(start).getUTCDay() + 7 - weekStartsOn) % 7;
  return Array.from({ length: (end - start) / one + 1 }, (_, i) => {
    const date = new Date(start + i * one);
    return {
      date,
      key: date.toISOString().slice(0, 10),
      count: map.get(date.getTime()),
      column: Math.floor((lead + i) / 7),
      row: (lead + i) % 7,
    };
  });
}
