"use client";
import { Fragment, useId } from "react";
import {
  band,
  contiguous,
  path,
  present,
  scale,
  shorten,
  tickText,
  type ChartCurve,
  type ChartSeries,
  type Point,
} from "./chart-geometry";
import type { Plot, ChartProps } from "./chart";
import s from "./chart.module.css";

export type Axes = {
  axes?: boolean | "x" | "y";
  grid?: boolean | "dotted" | "dashed" | "solid";
  tickCount?: number;
  formatTick?: (value: number) => string;
  formatLabel?: (label: string, index: number) => string;
  domain?: readonly [number, number];
};
export type SeriesProps = ChartProps &
  Axes & {
    labels: readonly string[];
    series: readonly ChartSeries[];
  };
export type Trends = {
  curve?: ChartCurve;
  area?: boolean | "fade";
  dots?: boolean | "end";
  strokeWidth?: number;
  zero?: boolean;
};
export function cartesian(
  plot: Plot,
  labels: readonly string[],
  series: readonly ChartSeries[],
  options: Axes & { numbers?: number[]; zero?: boolean; bars?: boolean },
) {
  const { width, height, visible, active, format } = plot;
  const {
    axes = true,
    grid = "dotted",
    tickCount = height > 155 ? 4 : 3,
    formatTick = tickText,
    formatLabel = (x) => x,
    bars = false,
  } = options;
  const lines = visible.map((item) => ({
    ...series.find((line) => line.key === item.key)!,
    color: item.color,
  }));
  const count = labels.length;
  const numbers = lines.flatMap((line) =>
    line.values.slice(0, count).filter(present),
  );
  const axis = scale(
    options.numbers ?? numbers,
    !!options.zero,
    tickCount,
    options.domain,
  );
  const horizontal = axes === true || axes === "x",
    vertical = axes === true || axes === "y";
  const left = vertical
    ? Math.min(
        width * 0.26,
        Math.max(...axis.ticks.map((n) => formatTick(n).length * 7)) + 10,
      )
    : 5;
  const right = Math.max(left, width - (axes && !bars ? 8 : 5));
  const top = axes ? 9 : 5,
    bottom = Math.max(top, height - (horizontal ? 24 : axes ? 9 : 5));
  const span = right - left;
  const x = (i: number) =>
    left +
    span * (bars ? (i + 0.5) / count : count > 1 ? i / (count - 1) : 0.5);
  const y = (n: number) => bottom - axis.at(n) * (bottom - top);
  const maxLabels = Math.max(2, Math.floor(span / (bars ? 33 : 68)));
  const shown = Math.min(count, maxLabels);
  const points = labels.map((label, i) => ({
    label,
    x: x(i),
    y: y(lines.find((l) => present(l.values[i]))?.values[i] ?? 0),
    values: lines.map(({ label, values, color, formatValue = format }) => ({
      label,
      color,
      value: present(values[i]) ? formatValue(values[i]) : "—",
    })),
  }));
  const guides = (
    <>
      {axis.ticks.map((n, i) => (
        <g key={i}>
          {vertical && (
            <text x={left - 7} y={y(n)} textAnchor="end">
              {shorten(formatTick(n), left - 7)}
            </text>
          )}
          {grid && (
            <line
              className={s.grid}
              x1={left}
              x2={right}
              y1={y(n)}
              y2={y(n)}
              data-grid={
                n === 0 || grid === "solid"
                  ? "solid"
                  : grid === "dashed"
                    ? "dashed"
                    : "dotted"
              }
            />
          )}
        </g>
      ))}
      {horizontal &&
        Array.from({ length: shown }, (_, i) => {
          const index =
            shown === 1 ? 0 : Math.round(((count - 1) * i) / (shown - 1));
          const edge =
            bars && span / count >= 24
              ? "middle"
              : shown > 1 && i === 0
                ? "start"
                : shown > 1 && i === shown - 1
                  ? "end"
                  : "middle";
          const full = formatLabel(labels[index]!, index);
          const label = shorten(
            full,
            (bars ? span / Math.max(1, count) : span / shown) - 3,
          );
          return (
            <text
              key={index}
              textAnchor={edge}
              x={edge === "start" ? left : edge === "end" ? right : x(index)}
              y={height - 7}
            >
              {label}
            </text>
          );
        })}
    </>
  );
  const cursor = active === null ? undefined : points[active];
  const guide = cursor && (
    <g className={s.cursor} transform={"translate(" + cursor.x + " 0)"}>
      <line className={s.probe} y1={top} y2={bottom} />
      <path d={"M-3 " + bottom + "h6"} className={s.foot} />
    </g>
  );
  return {
    left,
    right,
    top,
    bottom,
    lines,
    empty: !numbers.length,
    points,
    guides,
    guide,
    x,
    y,
    axis,
    span,
    cursor,
  };
}
// One paint server per series run. React IDs keep adjacent charts independent.
function FadedArea({
  fill,
  d,
  top,
  base,
  bottom,
}: {
  fill: string;
  d: string;
  top: number;
  base: number;
  bottom: number;
}) {
  const id = useId();
  // Fade both gains and losses towards the same baseline on signed plots.
  const zero = bottom > top ? (base - top) / (bottom - top) : 1;
  return (
    <>
      <defs>
        <linearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          x1={0}
          x2={0}
          y1={top}
          y2={bottom}
        >
          {zero > 0 && <stop stopColor={fill} stopOpacity={0.22} />}
          <stop offset={zero} stopColor={fill} stopOpacity={0.015} />
          {zero < 1 && <stop offset={1} stopColor={fill} stopOpacity={0.22} />}
        </linearGradient>
      </defs>
      <path d={d} fill={"url(#" + id + ")"} />
    </>
  );
}

export function trendDrawing(
  plot: Plot,
  labels: readonly string[],
  series: readonly ChartSeries[],
  options: Trends & Axes,
) {
  const { active, highlight } = plot;
  const { curve = "smooth", area, dots, strokeWidth = 2 } = options;
  const { lines, empty, points, guides, guide, x, y, axis, bottom, top } =
    cartesian(plot, labels, series, options);
  const base = axis.min < 0 ? y(0) : bottom;
  return {
    empty,
    points,
    marks: (
      <>
        {guides}
        {guide}
        {lines.map(
          ({
            key,
            color,
            values,
            dashed,
            strokeWidth: weight = strokeWidth,
          }) => (
            <g
              key={key}
              className={s.draw}
              opacity={!highlight || highlight === key ? 1 : 0.32}
            >
              {contiguous(labels.length, (i) => present(values[i])).map(
                (run) => {
                  const coords = run.map<Point>((i) => [x(i), y(values[i]!)]);
                  const fillPath = area
                    ? band(
                        coords,
                        coords.map(([x]) => [x, base]),
                        curve,
                      )
                    : "";
                  const end = run.at(-1) === labels.length - 1;
                  return (
                    <Fragment key={run[0]}>
                      {area === "fade" ? (
                        <FadedArea
                          fill={color}
                          d={fillPath}
                          top={top}
                          base={base}
                          bottom={bottom}
                        />
                      ) : (
                        area && (
                          <path d={fillPath} fill={color} fillOpacity={0.095} />
                        )
                      )}
                      <path
                        d={path(coords, curve)}
                        stroke={color}
                        className={s.line}
                        strokeWidth={weight}
                        strokeDasharray={dashed ? "4 4" : undefined}
                      />
                      {(dots || run.length === 1) &&
                        coords.map(([cx, cy], i) => {
                          if (run[i] === active) return null;
                          if (
                            dots === "end" &&
                            run.length > 1 &&
                            (!end || i !== run.length - 1)
                          )
                            return null;
                          return (
                            <circle
                              className={s.point}
                              key={i}
                              cx={cx}
                              cy={cy}
                              r={dots === "end" ? 3.6 : 3}
                              fill={color}
                            />
                          );
                        })}
                    </Fragment>
                  );
                },
              )}
              {active !== null && points[active] && present(values[active]) && (
                <g>
                  <circle
                    className={s.cursor}
                    cx={x(active)}
                    cy={y(values[active])}
                    r={7.5}
                    fill={color}
                    fillOpacity={0.15}
                  />
                  <circle
                    className={[s.point, s.cursor].join(" ")}
                    cx={x(active)}
                    cy={y(values[active])}
                    r={4.25}
                    fill={color}
                  />
                </g>
              )}
            </g>
          ),
        )}
      </>
    ),
  };
}
