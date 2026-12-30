export function currencyFormat(
  locale: string,
  currency: string,
  digits?: number,
) {
  const format = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    ...(digits == null
      ? {}
      : { minimumFractionDigits: digits, maximumFractionDigits: digits }),
  });
  const parts = format.formatToParts(12345.6),
    decimal =
      new Intl.NumberFormat(locale)
        .formatToParts(1.1)
        .find((p) => p.type === "decimal")?.value ?? ".";
  return {
    format,
    decimal,
    digits: format.resolvedOptions().maximumFractionDigits ?? 2,
    symbol: parts.find((p) => p.type === "currency")?.value ?? currency,
  };
}
export function parseAmount(text: string, locale: string) {
  const parts = new Intl.NumberFormat(locale).formatToParts(-123456789.6),
    group = parts.find((p) => p.type === "group")?.value,
    minus = parts.find((p) => p.type === "minusSign")?.value ?? "-",
    decimal = parts.find((p) => p.type === "decimal")?.value ?? ".";
  let raw = text
    .trim()
    .replace(/[\u061c\u200e\u200f]/g, "")
    .replace(minus, "-");
  const digits = new Intl.NumberFormat(locale, { useGrouping: false });
  for (let i = 0; i < 10; i++)
    raw = raw.replaceAll(digits.format(i), String(i));
  // Verify separators before removing them. Treating "1,23" as 123 silently
  // changes an amount pasted from another locale. India uses e.g. 1,23,456.
  if (group && /\s/.test(group)) raw = raw.replace(/[ \u00a0\u202f]/g, group);
  if (group && raw.includes(group)) {
    const sizes = parts
      .filter((p) => p.type === "integer")
      .map((p) => Array.from(p.value).length);
    const integer = raw.split(decimal)[0]!;
    const blocks = integer.replace(/^[+-]/, "").split(group);
    const last = sizes.at(-1)!;
    const middle = sizes.at(-2) ?? last;
    if (
      raw.slice(integer.length).includes(group) ||
      blocks.some(
        (part, i) =>
          !/^\d+$/.test(part) ||
          (i === 0
            ? part.length > middle
            : part.length !== (i === blocks.length - 1 ? last : middle)),
      )
    )
      return null;
    raw = raw.replaceAll(group, "");
  }
  if (decimal !== "." && raw.includes(".")) return null;
  raw = raw.replace(decimal, ".");
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}
