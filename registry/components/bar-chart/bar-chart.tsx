"use client";
import { useId } from "react";
import { ChartFrame } from "../../foundation/chart";
import { cartesian, type SeriesProps } from "../../foundation/chart-series";
import { clamp, present, sum } from "../../foundation/chart-geometry";
import { smoothPath } from "../../foundation/smooth";
import s from "../../foundation/chart.module.css";
export type BarChartProps = SeriesProps & {
  stacked?: boolean;
  average?: boolean;
  stripedKeys?: readonly string[];
  maxBarWidth?: number;
  gap?: number;
  radius?: number;
};
export function BarChart({
  series,
  labels,
  axes,
  grid,
  domain,
  formatTick,
  formatLabel,
  tickCount,
  stacked = false,
  average = false,
  stripedKeys = [],
  maxBarWidth = 32,
  gap = 0.28,
  radius = 4,
  legend = series.length > 1,
  ...props
}: BarChartProps) {
  const id = useId();
  return (
    <ChartFrame
      legendMarker="bar"
      {...props}
      keys={series}
      legend={legend}
      draw={(plot) => {
        const visible = series.filter((item) =>
          plot.visible.some((v) => v.key === item.key),
        );
        // Stack gains and losses independently so each bar starts at its own zero.
        const totals = labels.map((_, i) =>
          visible.map((l) => l.values[i]).filter(present),
        );
        const bounds = stacked
          ? totals.flatMap((v) => [
              sum(v.filter((n) => n > 0)),
              sum(v.filter((n) => n < 0)),
            ])
          : undefined;
        const { lines, empty, points, guides, x, y, span, left, right } =
          cartesian(plot, labels, series, {
            axes,
            grid,
            formatTick,
            formatLabel,
            tickCount,
            numbers: bounds,
            zero: true,
            bars: true,
            domain,
          });
        const means = totals.filter((v) => v.length).map(sum);
        const mean = sum(means) / (means.length || 1);
        const count = stacked ? 1 : lines.length;
        const slot = Math.min(
          maxBarWidth,
          ((span / Math.max(1, labels.length)) * (1 - clamp(gap, 0, 0.9))) /
            Math.max(1, count),
        );
        const width = Math.max(0.25, slot - Math.min(2, slot * 0.12));
        return {
          points,
          empty,
          marks: (
            <>
              {!!stripedKeys.length && (
                <defs>
                  {lines.map(
                    ({ key, color }, index) =>
                      stripedKeys.includes(key) && (
                        <pattern
                          key={key}
                          id={id + "-" + index}
                          patternUnits="userSpaceOnUse"
                          width={5}
                          height={5}
                          patternTransform="rotate(36)"
                        >
                          <rect
                            width={5}
                            height={5}
                            fill={color}
                            fillOpacity={0.18}
                          />
                          <path d="M1 0V5" stroke={color} strokeWidth={2.25} />
                        </pattern>
                      ),
                  )}
                </defs>
              )}
              {guides}
              {labels.map((_, i) => {
                let up = 0,
                  down = 0;
                return (
                  <g
                    key={i}
                    opacity={
                      plot.active === null || plot.active === i ? 1 : 0.45
                    }
                  >
                    {lines.map(({ key, values, color }, j) => {
                      const n = values[i];
                      if (!present(n)) return null;
                      const base = stacked ? (n >= 0 ? up : down) : 0;
                      if (n >= 0) up += n;
                      else down += n;
                      const top = Math.min(y(base + n), y(base)),
                        h = Math.abs(y(base + n) - y(base));
                      const start =
                        x(i) +
                        ((stacked ? 0 : j) - (count - 1) / 2) * slot -
                        width / 2;
                      return (
                        <g
                          key={key}
                          transform={
                            "translate(" +
                            start +
                            " " +
                            (h ? top : top - 0.5) +
                            ")"
                          }
                          opacity={
                            plot.highlight && plot.highlight !== key ? 0.36 : 1
                          }
                        >
                          <path
                            className={s.grow}
                            d={smoothPath(
                              width,
                              Math.max(1, h - (stacked && base ? 1 : 0)),
                              radius,
                            )}
                            fill={
                              stripedKeys.includes(key)
                                ? "url(#" + id + "-" + j + ")"
                                : color
                            }
                          />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
              {average && (
                <>
                  <line
                    x1={left}
                    x2={right}
                    y1={y(mean)}
                    y2={y(mean)}
                    className={s.guide}
                  />
                  <text
                    x={right}
                    y={Math.max(8, y(mean) - 9)}
                    textAnchor="end"
                    className={s.ink}
                    paintOrder="stroke"
                    stroke="var(--nook-surface)"
                    strokeWidth={3}
                  >
                    Avg {plot.format(mean)}
                  </text>
                </>
              )}
            </>
          ),
        };
      }}
    />
  );
}
