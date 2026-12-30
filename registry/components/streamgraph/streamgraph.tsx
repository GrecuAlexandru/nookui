"use client";
import { ChartFrame } from "../../foundation/chart";
import {
  band,
  contiguous,
  positive,
  present,
  sum,
  type Point,
  type ChartCurve,
} from "../../foundation/chart-geometry";
import { cartesian, type SeriesProps } from "../../foundation/chart-series";
import s from "../../foundation/chart.module.css";
export type StreamgraphProps = SeriesProps & {
  offset?: "center" | "wiggle" | "stacked" | "percent";
  curve?: ChartCurve;
};
export function Streamgraph({
  series,
  labels,
  axes = "x",
  grid = false,
  tickCount,
  domain,
  formatTick,
  formatLabel,
  offset = "center",
  curve = "smooth",
  ...props
}: StreamgraphProps) {
  return (
    <ChartFrame
      {...props}
      keys={series}
      draw={(plot) => {
        const layers = plot.visible.map((d) =>
          series.find((l) => l.key === d.key)!,
        );
        const values = labels.map((_, i) =>
          layers.map((l) => positive(l.values[i] ?? 0)),
        );
        let baseline = 0;
        const bands = values.map((col, i) => {
          const total = sum(col);
          if (offset === "center") baseline = -total / 2;
          if (offset === "wiggle" && i && total) {
            // Minimize the weighted slope of each ribbon's midpoint.
            let drift = 0;
            col.forEach((v, j) => {
              const delta = v - values[i - 1]![j]!;
              baseline -= ((drift + delta / 2) * v) / total;
              drift += delta;
            });
          }
          let y = baseline;
          return col.map((value) => {
            const lo = y;
            y += offset === "percent" ? value / (total || 1) : value;
            return [lo, y] as const;
          });
        });
        const numbers = bands.flat(2);
        const extent = numbers.reduce<[number, number]>(
          ([low, high], value) => [Math.min(value, low), Math.max(value, high)],
          [Infinity, -Infinity],
        );
        const { guides, x, y, guide, empty, points, lines } = cartesian(
          plot,
          labels,
          series,
          {
            axes,
            grid,
            tickCount,
            domain: domain ?? (axes === "x" || !axes ? extent : undefined),
            formatTick,
            formatLabel,
            numbers,
          },
        );
        const runs = contiguous(labels.length, (i) =>
          lines.some((l) => present(l.values[i])),
        );
        const position = (i: number, j: number, edge: number): Point => [
          x(i),
          y(bands[i]![j]![edge]!),
        ];
        return {
          points,
          empty: empty || !values.some((v) => sum(v) > 0),
          marks: (
            <>
              {guides}
              <g className={s.swell}>
                {lines.map((l, j) => (
                  <g
                    key={l.key}
                    opacity={
                      plot.highlight && plot.highlight !== l.key ? 0.36 : 1
                    }
                  >
                    {runs.map((run) =>
                      run.length === 1 ? (
                        <line
                          key={run[0]}
                          stroke={l.color}
                          strokeWidth={4}
                          x1={x(run[0]!)}
                          x2={x(run[0]!)}
                          y1={position(run[0]!, j, 0)[1]}
                          y2={position(run[0]!, j, 1)[1]}
                        />
                      ) : (
                        <path
                          key={run[0]}
                          d={band(
                            run.map((i) => position(i, j, 1)),
                            run.map((i) => position(i, j, 0)),
                            curve,
                          )}
                          fill={l.color}
                          stroke="var(--nook-surface)"
                          strokeWidth={0.85}
                        />
                      ),
                    )}
                  </g>
                ))}
              </g>
              {guide}
            </>
          ),
        };
      }}
    />
  );
}
