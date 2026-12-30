"use client";
import { ChartFrame, type ChartProps } from "../../foundation/chart";
import {
  present,
  scale,
  shorten,
  type ChartKey,
} from "../../foundation/chart-geometry";
import s from "../../foundation/chart.module.css";
export type SlopeItem = ChartKey & { start: number; end: number };
export type SlopeChartProps = ChartProps & {
  data: readonly SlopeItem[];
  startLabel: string;
  endLabel: string;
  ranks?: boolean;
  grid?: boolean;
  labels?: boolean;
  domain?: readonly [number, number];
};
// Keep the true endpoint at its value. Move only the adjoining label.
function separate(positions: number[], height: number) {
  const rows = positions.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const result: number[] = [];
  let last = 10;
  for (const { y, i } of rows) last = result[i] = Math.max(y, last + 16);
  let next = height + 7;
  for (const { i } of rows.reverse())
    next = result[i] = Math.min(result[i]!, next - 16);
  return result;
}
export function SlopeChart({
  data,
  startLabel,
  endLabel,
  ranks = false,
  grid = true,
  labels = true,
  domain,
  legend = false,
  ...props
}: SlopeChartProps) {
  const items = data.filter((d) => present(d.start) && present(d.end));
  return (
    <ChartFrame
      {...props}
      keys={items}
      legend={legend}
      draw={({ visible, width, height: h, active, highlight, format }) => {
        const series = visible.map((d) => ({
          ...items.find((item) => item.key === d.key)!,
          color: d.color,
        }));
        const height = Math.max(h, series.length * 16 + 34);
        const axis = scale(
          series.flatMap((d) => [d.start, d.end]),
          false,
          4,
          domain,
        );
        const left = labels ? width * 0.38 : 6,
          right = labels ? width * 0.78 : width - 6;
        const position = (key: "start" | "end") =>
          series.map((d) => {
            const order = series.filter((a) => a[key] > d[key]).length;
            const fraction = ranks
              ? series.length > 1
                ? order / (series.length - 1)
                : 0.5
              : 1 - axis.at(d[key]);
            return 28 + fraction * (height - 38);
          });
        const a = position("start"),
          b = position("end");
        const la = separate(a, height),
          lb = separate(b, height);
        const points = series.map(({ label, start, end, color }, i) => ({
          label,
          x: (left + right) / 2,
          y: (a[i]! + b[i]!) / 2,
          values: [
            { label: startLabel, value: format(start), color },
            { label: endLabel, value: format(end), color },
            {
              label: "Change",
              value: (end > start ? "+" : "") + format(end - start),
            },
          ],
        }));
        return {
          points,
          height,
          empty: !series.length,
          hit: (x, y) => {
            let best = Infinity,
              index = 0;
            const t = Math.max(
              0,
              Math.min(1, (x - left) / (right - left || 1)),
            );
            series.forEach((_, i) => {
              const gap = Math.abs(
                y -
                  (x < left
                    ? la[i]!
                    : x > right
                      ? lb[i]!
                      : a[i]! * (1 - t) + b[i]! * t),
              );
              if (gap < best) {
                best = gap;
                index = i;
              }
            });
            return index;
          },
          marks: (
            <>
              <text x={left} y={8} textAnchor={labels ? "end" : "start"}>
                {shorten(startLabel, width * 0.34)}
              </text>
              <text x={right} y={8} textAnchor={labels ? "middle" : "end"}>
                {shorten(endLabel, width * 0.34)}
              </text>
              {grid &&
                [left, right].map((x, i) => (
                  <line
                    key={i}
                    x1={x}
                    x2={x}
                    y1={21}
                    y2={height - 4}
                    className={s.grid}
                  />
                ))}
              {series.map((item, i) => {
                const hot = highlight ? item.key === highlight : active === i;
                const from = format(item.start),
                  to = format(item.end);
                return (
                  <g
                    key={item.key}
                    opacity={hot || (!highlight && active === null) ? 1 : 0.28}
                  >
                    <path
                      className={[s.draw, s.line].join(" ")}
                      d={"M" + left + " " + a[i] + "L" + right + " " + b[i]}
                      stroke={item.color}
                      strokeWidth={hot ? 2.8 : 1.75}
                    />
                    <circle
                      cx={left}
                      cy={a[i]}
                      r={hot ? 4 : 3}
                      fill={item.color}
                    />
                    <circle
                      cx={right}
                      cy={b[i]}
                      r={hot ? 4 : 3}
                      fill={item.color}
                    />
                    {labels && (
                      <>
                        <text
                          className={hot ? s.ink : undefined}
                          transform={
                            "translate(" + (left - 8) + " " + la[i] + ")"
                          }
                          textAnchor="end"
                        >
                          {shorten(
                            item.label,
                            left - 13 - 7 * (from.length + 1),
                          )}{" "}
                          {shorten(from, left * 0.56)}
                        </text>
                        <text
                          className={hot ? s.ink : undefined}
                          transform={
                            "translate(" + (right + 8) + " " + lb[i] + ")"
                          }
                        >
                          {shorten(to, width - right - 9)}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
            </>
          ),
        };
      }}
    />
  );
}
