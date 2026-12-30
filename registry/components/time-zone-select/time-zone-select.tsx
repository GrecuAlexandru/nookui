"use client";
import { useMemo, useState } from "react";
import { Select, type SelectProps } from "../../primitives/select/select";
import { timeZones, zoneOption } from "./model";
export { timeZones, zoneOption };
export type TimeZoneSelectProps = Omit<
  Extract<SelectProps, { multiple?: false }>,
  "options" | "multiple"
> & {
  instant?: Date;
  zones?: readonly string[];
  preferred?: readonly string[];
  disabledZones?: readonly string[];
  formatLabel?: (option: ReturnType<typeof zoneOption>) => string;
};
const all = timeZones();
const none: string[] = [];
export function TimeZoneSelect({
  zones = all,
  instant,
  preferred = none,
  disabledZones = none,
  formatLabel,
  label = "Time zone",
  placeholder = "Find a city",
  style,
  ...props
}: TimeZoneSelectProps) {
  const [now] = useState(() => new Date());
  const timestamp = (instant ?? now).getTime();
  const options = useMemo(() => {
    const date = new Date(timestamp);
    const first = new Set(preferred.filter((z) => zones.includes(z)));
    return Array.from(new Set([...first, ...zones]), (zone) => {
      const option = zoneOption(zone, date);
      return {
        ...option,
        disabled: disabledZones.includes(zone),
        label: formatLabel?.(option) ?? option.label,
      };
    });
  }, [zones, preferred, disabledZones, formatLabel, timestamp]);
  return (
    <Select
      label={label}
      placeholder={placeholder}
      searchable
      clearable
      {...props}
      style={{ width: "min(100%, var(--nook-zone-width, 294px))", ...style }}
      options={options}
    />
  );
}
