export type PhoneCountry = {
  iso: string;
  name: string;
  dial: string;
  groups: readonly number[];
  trunk?: string;
  lengths?: readonly number[];
};
export const phoneCountries: PhoneCountry[] = [
  { iso: "US", name: "United States", dial: "1", groups: [3, 3, 4] },
  { iso: "CA", name: "Canada", dial: "1", groups: [3, 3, 4] },
  {
    iso: "GB",
    name: "United Kingdom",
    dial: "44",
    groups: [4, 4, 2],
    trunk: "0",
  },
  { iso: "AU", name: "Australia", dial: "61", groups: [3, 3, 3], trunk: "0" },
  { iso: "RO", name: "Romania", dial: "40", groups: [3, 3, 3], trunk: "0" },
  {
    iso: "DE",
    name: "Germany",
    dial: "49",
    groups: [3, 4, 4],
    trunk: "0",
    lengths: [10, 11],
  },
  {
    iso: "FR",
    name: "France",
    dial: "33",
    groups: [1, 2, 2, 2, 2],
    trunk: "0",
  },
  { iso: "IT", name: "Italy", dial: "39", groups: [3, 3, 4], lengths: [9, 10] },
  { iso: "ES", name: "Spain", dial: "34", groups: [3, 3, 3] },
  { iso: "PT", name: "Portugal", dial: "351", groups: [3, 3, 3] },
  { iso: "NL", name: "Netherlands", dial: "31", groups: [1, 4, 4], trunk: "0" },
  { iso: "IE", name: "Ireland", dial: "353", groups: [2, 3, 4], trunk: "0" },
  {
    iso: "CH",
    name: "Switzerland",
    dial: "41",
    groups: [2, 3, 2, 2],
    trunk: "0",
  },
  { iso: "PL", name: "Poland", dial: "48", groups: [3, 3, 3] },
  { iso: "SE", name: "Sweden", dial: "46", groups: [2, 3, 2, 2], trunk: "0" },
  { iso: "NO", name: "Norway", dial: "47", groups: [3, 2, 3] },
  { iso: "DK", name: "Denmark", dial: "45", groups: [2, 2, 2, 2] },
  { iso: "IN", name: "India", dial: "91", groups: [5, 5], trunk: "0" },
  {
    iso: "JP",
    name: "Japan",
    dial: "81",
    groups: [2, 4, 4],
    trunk: "0",
    lengths: [9, 10],
  },
  { iso: "CN", name: "China", dial: "86", groups: [3, 4, 4] },
  {
    iso: "BR",
    name: "Brazil",
    dial: "55",
    groups: [2, 5, 4],
    trunk: "0",
    lengths: [10, 11],
  },
  { iso: "MX", name: "Mexico", dial: "52", groups: [3, 3, 4] },
  {
    iso: "NZ",
    name: "New Zealand",
    dial: "64",
    groups: [2, 3, 4],
    trunk: "0",
    lengths: [8, 9, 10],
  },
  {
    iso: "ZA",
    name: "South Africa",
    dial: "27",
    groups: [2, 3, 4],
    trunk: "0",
  },
  { iso: "SG", name: "Singapore", dial: "65", groups: [4, 4] },
  {
    iso: "AE",
    name: "United Arab Emirates",
    dial: "971",
    groups: [2, 3, 4],
    trunk: "0",
  },
  {
    iso: "KR",
    name: "South Korea",
    dial: "82",
    groups: [2, 4, 4],
    trunk: "0",
    lengths: [9, 10],
  },
  { iso: "TR", name: "Türkiye", dial: "90", groups: [3, 3, 2, 2], trunk: "0" },
  {
    iso: "AT",
    name: "Austria",
    dial: "43",
    groups: [3, 4, 4],
    trunk: "0",
    lengths: [9, 10, 11],
  },
  {
    iso: "BE",
    name: "Belgium",
    dial: "32",
    groups: [3, 2, 2, 2],
    trunk: "0",
    lengths: [8, 9],
  },
  { iso: "UA", name: "Ukraine", dial: "380", groups: [2, 3, 2, 2], trunk: "0" },
];
export function nationalDigits(text: string, c: PhoneCountry) {
  const digits = text.replace(/\D/g, "");
  return c.trunk && digits.startsWith(c.trunk)
    ? digits.slice(c.trunk.length)
    : digits;
}
export function formatNational(digits: string, c: PhoneCountry) {
  let start = 0;
  const parts = c.groups.map((n) => {
    const part = digits.slice(start, start + n);
    start += n;
    return part;
  });
  return [...parts, digits.slice(start)].filter(Boolean).join(" ");
}
export function parsePhoneNumber(
  text: string,
  countries: readonly PhoneCountry[] = phoneCountries,
  preferred?: string,
) {
  const international = /^\s*(\+|00)/.test(text),
    digits = text.trim().replace(/^00/, "").replace(/\D/g, "");
  const defaultEntry =
    countries.find((c) => c.iso === preferred) ??
    countries[0] ??
    phoneCountries[0]!;
  const matches = international
    ? countries
        .filter((c) => digits.startsWith(c.dial))
        .sort((a, b) => b.dial.length - a.dial.length)
    : [];
  const country =
    matches.find((c) => c.iso === preferred && c.dial === matches[0]?.dial) ??
    matches[0] ??
    defaultEntry;
  const national = nationalDigits(
      digits.slice(matches.length ? country.dial.length : 0),
      country,
    ),
    lengths = country.lengths ?? [country.groups.reduce((a, b) => a + b, 0)];
  const status = !text.trim()
    ? "empty"
    : international && !matches.length
      ? "unknown"
      : lengths.includes(national.length)
        ? "valid"
        : national.length > Math.max(...lengths)
          ? "too-long"
          : "incomplete";
  return {
    country,
    national,
    status,
    valid: status === "valid",
    value:
      international && !matches.length
        ? "+" + digits
        : national
          ? "+" + country.dial + national
          : "",
    formatted: formatNational(national, country),
  };
}
