export type QuietInterval = { start: string; end: string };
export const night: QuietInterval = { start: "22:00", end: "07:00" };
export function minutes(time: string, fallback: number) {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return fallback;
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(-2));
}
export function clock(n: number) {
  const t = Math.max(0, Math.min(1439, Math.round(n)));
  return [Math.floor(t / 60), t % 60]
    .map((i) => String(i).padStart(2, "0"))
    .join(":");
}
export function summary(start: number, end: number) {
  if (start === end) return "All day";
  const span = (end - start + 1440) % 1440;
  const h = Math.floor(span / 60),
    m = span % 60;
  return (
    [h && h + "h", m && m + "m"].filter(Boolean).join(" ") +
    (end < start ? " · Next day" : "")
  );
}
export function ranges(start: number, end: number): [number, number][] {
  if (start === end) return [[0, 1440]];
  return start < end
    ? [[start, end]]
    : [
        [0, end],
        [start, 1440],
      ];
}
