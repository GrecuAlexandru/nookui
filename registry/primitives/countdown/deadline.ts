import { parseAbsolute, parseDateTime, toZoned } from "@internationalized/date";

export const lengths = { days: 86400, hours: 3600, minutes: 60, seconds: 1 };
export type CountdownUnit = keyof typeof lengths;
export const allUnits = Object.keys(lengths) as CountdownUnit[];

export function deadline(target: Date | string | number, zone = "UTC") {
  if (typeof target !== "string") return new Date(target).getTime();
  const iso = target.trim().replace(" ", "T");
  try {
    if (/(Z|[+-]\d\d:\d\d)$/.test(iso))
      return parseAbsolute(iso, "UTC").toDate().getTime();
    return toZoned(parseDateTime(iso), zone, "reject").toDate().getTime();
  } catch {
    return NaN;
  }
}
// Omitted intermediate units roll into the next displayed unit.
export function splitTime(
  milliseconds: number,
  units: readonly CountdownUnit[],
) {
  const shown = allUnits.filter((u) => units.includes(u));
  if (!shown.length) shown.push(...allUnits);
  const quantum = lengths[shown.at(-1)!];
  let seconds =
    Math.ceil(Math.max(0, milliseconds) / (quantum * 1000)) * quantum;
  return shown.map((unit) => {
    const value = Math.floor(seconds / lengths[unit]);
    seconds -= value * lengths[unit];
    return { unit, value };
  });
}
