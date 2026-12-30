export type WeekPatternValue = { a: readonly number[]; b: readonly number[] };
export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export function weekdays(input: readonly number[]) {
  return days.map((_, i) => i + 1).filter((d) => input.includes(d));
}
export function encodeWeek(input: readonly number[]) {
  return days.map((_, i) => (input.includes(i + 1) ? "1" : "0")).join("");
}
// Date-only arithmetic has no dependency on the host's local time zone or DST.
export function previewDates(monday?: string) {
  if (!monday || !/^\d{4}-\d{2}-\d{2}$/.test(monday)) return;
  const first = new Date(monday + "T00:00:00Z");
  if (first.getUTCDay() !== 1 || first.toISOString().slice(0, 10) !== monday)
    return;
  return Array.from(
    { length: 14 },
    (_, i) => new Date(first.getTime() + i * 86400000),
  );
}
