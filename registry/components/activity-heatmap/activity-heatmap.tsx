"use client";
import { memo, useMemo, useState } from "react";
import { ChartFrame, ChartRows, type ChartProps } from "../../foundation/chart";
import {
  calendarDays,
  chartColor,
  clamp,
  numberText,
  present,
  shorten,
  sum,
} from "../../foundation/chart-geometry";
import { smoothPath } from "../../foundation/smooth";
import { SegmentedControl } from "../../primitives/segmented-control/segmented-control";
import localStyle from "./activity-heatmap.module.css";
import s from "../../foundation/chart.module.css";
export type ActivityHeatmapProps = Omit<ChartProps, "palette"> & {
  palette?: ChartProps["palette"] | "accent";
  overflow?: "auto" | "fit" | "scroll";
  cellSize?: number;
  shape?: "smooth" | "circle" | "square";
  animate?: boolean;
  days: readonly { date: string; count: number }[];
  /** Offer these calendar years in order. Omit to show the entire range. */
  years?: readonly number[];
  year?: number;
  defaultYear?: number;
  onYearChange?: (year: number) => void;
  weekStartsOn?: 0 | 1;
  locale?: string;
  thresholds?: readonly number[];
  gap?: number;
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (date: string | null) => void;
  axes?: boolean;
  unit?: string;
};
export function ActivityHeatmap({
  days,
  years,
  year,
  defaultYear,
  onYearChange,
  weekStartsOn = 0,
  locale = "en-US",
  thresholds,
  gap = 2,
  palette,
  overflow = "auto",
  cellSize,
  shape = "smooth",
  animate = true,
  value,
  defaultValue = null,
  onChange,
  axes = true,
  unit = "activities",
  size = "md",
  height,
  legend = true,
  interactive = true,
  ...props
}: ActivityHeatmapProps) {
  const [local, set] = useState(defaultValue);
  const selected = value === undefined ? local : value;
  const [localYear, setYear] = useState(defaultYear);
  const choices = [...new Set(years)];
  const requested = year ?? localYear;
  const activeYear =
    requested != null && choices.includes(requested)
      ? requested
      : choices.length
        ? Math.max(...choices)
        : undefined;
  const records = useMemo(() => {
    const date = (style: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...style }).format;
    const month = date({ month: "short" }),
      day = date({ dateStyle: "medium" }),
      week = date({ weekday: "short" });
    // Select before filling gaps so the range limit never drops older years.
    const visible =
      activeYear == null
        ? days
        : days.filter((d) => Number(d.date.slice(0, 4)) === activeYear);
    return calendarDays(visible, weekStartsOn).map((d) => ({
      ...d,
      month: month(d.date),
      label: day(d.date),
      weekday: week(d.date),
    }));
  }, [days, activeYear, weekStartsOn, locale]);
  const formatValue = props.formatValue ?? numberText;
  const readings = useMemo(
    () =>
      records.map((d) => ({
        label: d.label,
        values: [
          { label: unit, value: present(d.count) ? formatValue(d.count) : "—" },
        ],
      })),
    [records, unit, formatValue],
  );
  const rows = useMemo(() => <ChartRows points={readings} />, [readings]);
  const columns = (records.at(-1)?.column ?? 0) + 1;
  const top = axes ? 19 : 1;
  // The frame, legend and grid share the same upper bound. Let each week
  // shrink with the container, without stretching individual days into strips.
  const pitch =
    cellSize != null
      ? clamp(cellSize, 6, 48)
      : height
        ? Math.max(1, (height - top - 1) / 7)
        : { sm: 14, md: 18, lg: 22 }[size];
  const plotWidth = (axes ? 28 : 0) + 2 + columns * pitch;
  const padding = props.variant === "plain" ? "0px" : "2 * var(--pad)";
  const counts = records.map((d) => d.count).filter(present);
  const maximum = Math.max(1, ...counts);
  const bins = thresholds?.slice().sort((a, b) => a - b) ?? [
    maximum * 0.25,
    maximum * 0.5,
    maximum * 0.75,
  ];
  const accent =
    palette === "accent" ? "var(--nook-highlight)" : chartColor(0, palette);
  const scaleWidth = 12 * (bins.length + 2);
  const color = (level: number) =>
    level === 0
      ? "var(--nook-tint)"
      : "color-mix(in srgb, " +
        accent +
        " " +
        (100 * level) / (bins.length + 1) +
        "%, var(--nook-tint))";
  const cells = records.map((day) => ({
    column: day.column,
    row: day.row,
    fill: present(day.count)
      ? color(day.count ? 1 + bins.filter((n) => day.count! > n).length : 0)
      : null,
  }));
  const step = (i: number, key: string) =>
    i +
    (key === "ArrowUp"
      ? -1
      : key === "ArrowDown"
        ? 1
        : key === "ArrowRight"
          ? 7
          : -7);
  function choose(key: string | null) {
    set(key);
    onChange?.(key);
  }
  return (
    <ChartFrame
      width={
        records.length
          ? `calc(${Math.max(180, plotWidth)}px + ${padding})`
          : undefined
      }
      {...props}
      header={
        choices.length > 1 ? (
          <>
            {props.header}
            <SegmentedControl
              className={localStyle.years}
              size="sm"
              label={props.label + " year"}
              options={choices.map((n) => ({
                value: String(n),
                label: String(n),
              }))}
              value={String(activeYear)}
              disabled={!interactive}
              onChange={(next) => {
                const n = Number(next);
                if (year === undefined) setYear(n);
                if (selected != null) choose(null);
                onYearChange?.(n);
              }}
            />
          </>
        ) : (
          props.header
        )
      }
      className={[
        localStyle.calendar,
        !animate && localStyle.still,
        props.className,
      ]
        .filter(Boolean)
        .join(" ")}
      minPlotWidth={
        overflow === "fit"
          ? 0
          : overflow === "scroll" || cellSize != null
            ? plotWidth
            : Math.min(plotWidth, (axes ? 28 : 0) + 2 + columns * 12)
      }
      style={{ marginInline: "auto", ...props.style }}
      size={size}
      height={height}
      interactive={interactive}
      draw={({ width, active, format }) => {
        const left = axes && width > 165 ? 28 : 0;
        const edge = Math.max(
          0.1,
          Math.min(pitch, (width - left - 2) / columns),
        );
        const start = Math.max(0, (width - left - 2 - columns * edge) / 2);
        const chosen = records.find((d) => d.key === selected);
        const cell = Math.max(0.4, edge - clamp(gap, 0, edge * 0.28));
        const cellPath =
          shape === "circle"
            ? `M0 ${cell / 2}a${cell / 2} ${cell / 2} 0 1 0 ${cell} 0a${cell / 2} ${cell / 2} 0 1 0 -${cell} 0Z`
            : smoothPath(cell, cell, shape === "square" ? 0 : "scaled");
        const x = (column: number) => start + left + 1 + column * edge;
        const y = (row: number) => top + row * edge;
        const points = records.map((d, i) => ({
          ...readings[i]!,
          x: x(d.column) + cell / 2,
          y: y(d.row) + cell / 2,
          activate: () => choose(d.key === selected ? null : d.key),
        }));
        let last = -100;
        return {
          points,
          rows,
          step,
          empty: !counts.length,
          height: y(7) + 1,
          escape: () => choose(null),
          hit: (px, py) => {
            const column = Math.floor((px - x(0)) / edge),
              row = Math.floor((py - top) / edge);
            if (column < 0 || column >= columns || row < 0 || row >= 7)
              return null;
            const index = column * 7 + row - (records[0]?.row ?? 0);
            return index >= 0 && index < records.length ? index : null;
          },
          top: (
            <div className={s.row}>
              <span className={s.muted} role="status">
                {chosen
                  ? chosen.key +
                    " · " +
                    (present(chosen.count) ? format(chosen.count) : "—")
                  : numberText(sum(counts))}{" "}
                {unit}
              </span>
              {legend && !chosen && (
                <span className={s.scale}>
                  Less
                  <svg
                    aria-hidden
                    width={scaleWidth}
                    height={10}
                    viewBox={`0 0 ${scaleWidth} 10`}
                  >
                    {Array.from({ length: bins.length + 2 }, (_, i) => (
                      <path
                        key={i}
                        d={smoothPath(10, 10, "scaled")}
                        transform={"translate(" + i * 12 + " 0)"}
                        fill={color(i)}
                      />
                    ))}
                  </svg>
                  More
                </span>
              )}
            </div>
          ),
          marks: (
            <>
              {axes &&
                records.map((d, i) => {
                  if (
                    (i &&
                      (d.row !== 0 ||
                        d.month === records[Math.max(0, i - 7)]?.month)) ||
                    x(d.column) - last < 26 ||
                    width - x(d.column) < 24
                  )
                    return null;
                  last = x(d.column);
                  return (
                    <text key={d.key} x={last} y={7}>
                      {shorten(d.month, 28)}
                    </text>
                  );
                })}
              {left > 0 &&
                edge >= 8 &&
                [1, 3, 5].map((i) => (
                  <text x={start} key={i} y={y(i) + cell / 2}>
                    {shorten(
                      records.find((d) => d.row === i)?.weekday ?? "",
                      26,
                    )}
                  </text>
                ))}
              <Cells
                cells={cells}
                path={cellPath}
                left={x(0)}
                top={top}
                edge={edge}
              />
              {[chosen, active == null ? undefined : records[active]].map(
                (day, i) =>
                  day && (
                    <path
                      key={i}
                      d={cellPath}
                      transform={`translate(${x(day.column)} ${y(day.row)})`}
                      fill="none"
                      stroke="var(--nook-focus)"
                      strokeWidth={1.8}
                    />
                  ),
              )}
            </>
          ),
        };
      }}
    />
  );
}

// A pointer move only changes the outline, even with two years of days.
const Cells = memo(function Cells({
  cells,
  path,
  left,
  top,
  edge,
}: {
  cells: { column: number; row: number; fill: string | null }[];
  path: string;
  left: number;
  top: number;
  edge: number;
}) {
  return (
    <g>
      {cells.map(({ column, row, fill }, i) => (
        <path
          key={i}
          transform={`translate(${left + column * edge} ${top + row * edge})`}
          d={path}
          fill={fill ?? "transparent"}
          stroke={fill ? "none" : "var(--nook-border)"}
          strokeWidth={0.7}
        />
      ))}
    </g>
  );
});
