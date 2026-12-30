type Span = [number, number];
export type PageSelection = {
  spans: Span[];
  text: string;
  total: number;
  error?: string;
};
function merge(input: Span[]): PageSelection {
  const spans: Span[] = [];
  for (const [a, b] of input.sort(([a], [b]) => a - b)) {
    const last = spans.at(-1);
    if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b);
    else spans.push([a, b]);
  }
  return {
    spans,
    text: spans.map(([a, b]) => (a === b ? String(a) : a + "-" + b)).join(", "),
    total: spans.reduce((sum, [a, b]) => sum + b - a + 1, 0),
  };
}
export function parsePages(text: string, count: number): PageSelection {
  const spans: Span[] = [];
  if (!text.trim()) return merge([]);
  const invalid = (error: string) => ({ ...merge([]), error });
  for (const part of text.split(",")) {
    const match = /^(\d+)(?:\s*[-–]\s*(\d+))?$/.exec(part.trim());
    if (!match)
      return invalid("Use page numbers or ranges, separated by commas.");
    const a = Number(match[1]),
      b = Number(match[2] ?? match[1]);
    if (
      !Number.isSafeInteger(a) ||
      !Number.isSafeInteger(b) ||
      a < 1 ||
      b < 1 ||
      a > count ||
      b > count
    )
      return invalid("Choose pages from 1 to " + count + ".");
    if (a > b) return invalid("Start each range with the smaller page number.");
    spans.push([a, b]);
  }
  return merge(spans);
}
export function contains(selection: PageSelection, page: number) {
  return selection.spans.some(([a, b]) => page >= a && page <= b);
}
export function toggle(selection: PageSelection, page: number) {
  if (!contains(selection, page))
    return merge([...selection.spans, [page, page]]);
  const next: Span[] = [];
  for (const [a, b] of selection.spans) {
    if (page < a || page > b) next.push([a, b]);
    else {
      if (a < page) next.push([a, page - 1]);
      if (b > page) next.push([page + 1, b]);
    }
  }
  return merge(next);
}
