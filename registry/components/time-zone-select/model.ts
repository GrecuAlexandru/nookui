export function zoneOption(timeZone: string, instant: Date) {
  const offset =
    new Intl.DateTimeFormat("en", { timeZone, timeZoneName: "longOffset" })
      .formatToParts(instant)
      .find((part) => part.type === "timeZoneName")?.value ?? "GMT";
  const region = timeZone
    .split("/")
    .slice(0, -1)
    .join(" / ")
    .replaceAll("_", " ");
  const city = timeZone.split("/").at(-1)!.replaceAll("_", " ");
  const utc = offset === "GMT" ? "UTC+00:00" : offset.replace("GMT", "UTC");
  return {
    label: city + " · " + utc,
    value: timeZone,
    description: region,
    city,
    offset: utc,
  };
}
export function timeZones() {
  return ["UTC", ...Intl.supportedValuesOf("timeZone")];
}
