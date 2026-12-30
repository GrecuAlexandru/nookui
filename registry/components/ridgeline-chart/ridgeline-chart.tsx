"use client";
import { useMemo } from "react";
import { ChartFrame, type ChartProps } from "../../foundation/chart";
import {
  band,
  clamp,
  density,
  numberText,
  present,
  scale,
  shorten,
  tickText,
  type ChartSeries,
  type Point,
} from "../../foundation/chart-geometry";
import s from "../../foundation/chart.module.css";
export type RidgelineChartProps = ChartProps & {
  series: readonly ChartSeries[];
  bandwidth?: number;
  overlap?: number;
  domain?: readonly [number, number];
  axes?: boolean;
  grid?: boolean;
  labels?: boolean;
  formatTick?: (n: number) => string;
  normalize?: "each" | "shared";
};
export function RidgelineChart({
  series,
  domain,
  bandwidth,
  overlap = 1.6,
  axes = true,
  grid = true,
  labels = true,
  normalize = "shared",
  formatTick = tickText,
  legend = false,
  ...props
}: RidgelineChartProps) {
  const { curves, axis, max } = useMemo(() => {
    const entries = series
      .map((line) => ({
        ...line,
        samples: line.values.filter(present).sort((a, b) => a - b),
      }))
      .filter((l) => l.samples.length);
    const axis = scale(
      entries.flatMap((l) => l.samples),
      false,
      4,
      domain,
    );
    const curves = entries.map((line) => {
      const samples = line.samples;
      const points = density(samples, [axis.min, axis.max], bandwidth);
      return {
        ...line,
        points,
        peak: Math.max(...points),
        median:
          (samples[Math.floor(samples.length / 2)]! +
            samples[Math.floor((samples.length - 1) / 2)]!) /
          2,
      };
    });
    return { curves, axis, max: Math.max(0, ...curves.map((c) => c.peak)) };
  }, [series, domain, bandwidth]);
  return (
    <ChartFrame
      {...props}
      keys={curves}
      legend={legend}
      draw={({ visible, active, highlight, format, width, height: h }) => {
        const n = visible.length,
          k = clamp(overlap, 0.5, 3.5);
        const height = Math.max(h, n * 23 + 40);
        const left = labels ? Math.min(70, width * 0.26) : 10,
          right = width - 15,
          bottom = height - (axes ? 24 : 5);
        const row = (bottom - 6) / (Math.max(0, n - 1) + k);
        const x = (value: number) => left + axis.at(value) * (right - left);
        const y = (i: number) => bottom - row * (n - 1 - i);
        const rows = visible.map((d) => ({
          ...curves.find((c) => c.key === d.key)!,
          color: d.color,
        }));
        const points = rows.map(({ label, median, samples, color }, i) => ({
          label,
          x: x(median),
          y: y(i) - 8,
          values: [
            { color, label: "Median", value: format(median) },
            { label: "Samples", value: numberText(samples.length) },
          ],
        }));
        return {
          height,
          empty: !n,
          points,
          hit: (_, py) => n - 1 - Math.floor((bottom - py) / row),
          step: (i, key) =>
            i + (key === "ArrowUp" || key === "ArrowLeft" ? -1 : 1),
          marks: (
            <>
              {axis.ticks.map((v, i) => (
                <g key={i}>
                  {grid && (
                    <line
                      className={s.grid}
                      x1={x(v)}
                      x2={x(v)}
                      y1={5}
                      y2={bottom}
                      strokeDasharray="2 3"
                    />
                  )}
                  {axes && (
                    <text x={x(v)} y={height - 7} textAnchor="middle">
                      {shorten(
                        formatTick(v),
                        Math.min(30, (right - left) / (axis.ticks.length - 1)),
                      )}
                    </text>
                  )}
                </g>
              ))}
              {rows.map(({ key, label, color, points, peak }, i) => {
                const hot = highlight ? key === highlight : active === i;
                const coords = points.map<Point>((v, j) => [
                  left + ((right - left) * j) / (points.length - 1),
                  y(i) -
                    (row * k * v) /
                      ((normalize === "shared" ? max : peak) || 1),
                ]);
                return (
                  <g
                    key={key}
                    opacity={hot || (!highlight && active === null) ? 1 : 0.48}
                  >
                    {labels && (
                      <text
                        x={0}
                        transform={"translate(0 " + (y(i) - 6) + ")"}
                        className={hot ? s.ink : undefined}
                      >
                        {shorten(label, left - 6)}
                      </text>
                    )}
                    <path
                      className={s.grow}
                      d={band(
                        coords,
                        coords.map(([x]) => [x, y(i)]),
                        "smooth",
                      )}
                      fill={
                        "color-mix(in srgb, " +
                        color +
                        (hot ? " 45%" : " 20%") +
                        ", var(--nook-surface))"
                      }
                      stroke={color}
                      strokeLinejoin="round"
                      strokeWidth={1.4}
                    />
                  </g>
                );
              })}
              {/* Overlapping distributions must not cover an earlier median. */}
              {rows.map(({ key, color, median }, i) => {
                const hot = highlight ? key === highlight : active === i;
                return (
                  <circle
                    key={key}
                    cx={x(median)}
                    cy={y(i)}
                    r={hot ? 3.5 : 2.5}
                    opacity={hot || (!highlight && active === null) ? 1 : 0.48}
                    fill={color}
                  />
                );
              })}
            </>
          ),
        };
      }}
    />
  );
}
