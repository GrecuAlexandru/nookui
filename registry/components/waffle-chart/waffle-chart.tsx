"use client";
import { ChartFrame, type ChartProps } from "../../foundation/chart";
import {
  allocate,
  clamp,
  numberText,
  percent,
  positive,
  sum,
  type ChartDatum,
} from "../../foundation/chart-geometry";
import { smoothPath } from "../../foundation/smooth";
import s from "../../foundation/chart.module.css";
export type WaffleChartProps = ChartProps & {
  data: readonly ChartDatum[];
  rows?: number;
  columns?: number;
  shape?: "square" | "circle";
  showPercent?: boolean;
  gap?: number;
};
export function WaffleChart({
  data,
  rows = 10,
  columns = 10,
  shape = "square",
  gap = 2,
  showPercent = false,
  formatValue = numberText,
  ...props
}: WaffleChartProps) {
  const values = data.map((item) => positive(item.value)),
    whole = sum(values);
  const keys = data.map((item, i) => ({
    ...item,
    summary: showPercent
      ? percent(values[i]! / (whole || 1))
      : formatValue(values[i]!),
  }));
  const nx = clamp(Math.round(columns), 1, 50),
    ny = clamp(Math.round(rows), 1, 50);
  return (
    <ChartFrame
      {...props}
      keys={keys}
      formatValue={formatValue}
      draw={({ visible, width, height, active, highlight, format }) => {
        const amounts = visible.map(
          (item) => values[keys.findIndex((d) => d.key === item.key)]!,
        );
        const count = allocate(amounts, nx * ny);
        const total = sum(amounts);
        const cells = count.flatMap((n, i) => Array<number>(n).fill(i));
        const unit = Math.min(width / nx, height / ny),
          space = clamp(gap, 0, unit * 0.45),
          side = unit - space,
          left = (width - unit * nx) / 2;
        const cellPath =
          shape === "square" ? smoothPath(side, side, "scaled") : undefined;
        const x = (i: number) => left + unit * ((i % nx) + 0.5);
        const y = (i: number) => unit * (ny - 0.5 - Math.floor(i / nx));
        const points = visible.map((item, i) => {
          const cell = Math.max(0, cells.indexOf(i));
          return {
            x: x(cell),
            y: y(cell),
            label: item.label,
            values: [
              {
                color: item.color,
                label: percent(amounts[i]! / (total || 1)),
                value: format(amounts[i]!),
              },
            ],
          };
        });
        return {
          empty: !total,
          points,
          height: ny * unit,
          hit: (px, py) => {
            const a = Math.floor((px - left) / unit),
              b = ny - 1 - Math.floor(py / unit);
            return a >= 0 && a < nx ? (cells[b * nx + a] ?? null) : null;
          },
          marks: (
            <g className={s.grow}>
              {cells.map((i, cell) => {
                const item = visible[i]!,
                  selected = highlight
                    ? item.key === highlight
                    : active === null || active === i;
                const attributes = {
                  fill: item.color,
                  opacity: selected ? 1 : 0.32,
                };
                return shape === "circle" ? (
                  <circle
                    key={cell}
                    {...attributes}
                    cx={x(cell)}
                    cy={y(cell)}
                    r={side / 2}
                  />
                ) : (
                  <path
                    key={cell}
                    {...attributes}
                    transform={
                      "translate(" +
                      (x(cell) - side / 2) +
                      " " +
                      (y(cell) - side / 2) +
                      ")"
                    }
                    d={cellPath}
                  />
                );
              })}
            </g>
          ),
        };
      }}
    />
  );
}
