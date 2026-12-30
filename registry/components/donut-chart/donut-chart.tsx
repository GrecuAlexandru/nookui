"use client";
import { ChartFrame, type ChartProps } from "../../foundation/chart";
import {
  clamp,
  numberText,
  percent,
  positive,
  shorten,
  sum,
  type ChartDatum,
} from "../../foundation/chart-geometry";
import s from "../../foundation/chart.module.css";
export type DonutChartProps = ChartProps & {
  data: readonly ChartDatum[];
  thickness?: number;
  gap?: number;
  totalLabel?: string;
  showPercent?: boolean;
  pie?: boolean;
};
export function DonutChart({
  data,
  thickness,
  gap = 2,
  totalLabel = "Total",
  showPercent = false,
  pie = false,
  formatValue = numberText,
  ...props
}: DonutChartProps) {
  const values = data.map((d) => positive(d.value)),
    all = sum(values);
  const keys = data.map((d, i) => ({
    ...d,
    summary: showPercent
      ? percent(values[i]! / (all || 1))
      : formatValue(values[i]!),
  }));
  return (
    <ChartFrame
      {...props}
      formatValue={formatValue}
      keys={keys}
      draw={({ visible, active, highlight, width, height, format }) => {
        const cx = width / 2,
          cy = height / 2,
          radius = Math.max(2, Math.min(cx, cy) - 4);
        const stroke = pie
          ? radius
          : clamp(thickness ?? radius * 0.27, 1, radius * 0.7);
        const r = radius - stroke / 2;
        const amounts = visible.map(
          (d) => values[keys.findIndex((k) => k.key === d.key)]!,
        );
        const total = sum(amounts),
          focus = highlight ?? (active === null ? null : visible[active]?.key);
        let next = 0;
        const segments = visible.map((item, i) => {
          const start = next,
            share = amounts[i]! / (total || 1);
          next += share;
          const mid = (start + share / 2) * 2 * Math.PI;
          return { ...item, start, share, mid, end: next };
        });
        const selected = segments.find((d) => d.key === focus);
        const points = segments.map((item) => ({
          label: item.label,
          x: cx + r * Math.sin(item.mid),
          y: cy - r * Math.cos(item.mid),
          values: [
            {
              label: percent(item.share),
              value: format(item.share * total),
              color: item.color,
            },
          ],
        }));
        const central = selected
          ? showPercent
            ? percent(selected.share)
            : format(selected.share * total)
          : format(total);
        const room = 2 * (radius - stroke) - 8;
        return {
          empty: !total,
          points,
          hit: (x, y) => {
            const dist = Math.hypot(x - cx, y - cy);
            if (dist > radius + 5 || dist < radius - stroke - 5) return null;
            const fraction =
              (Math.atan2(x - cx, cy - y) / (Math.PI * 2) + 1) % 1;
            return segments.findIndex((d) => d.end > fraction);
          },
          marks: (
            <>
              <g className={s.swell}>
                {segments.map(({ key, color, start, share }) => {
                  const pad =
                    share === 1
                      ? 0
                      : Math.min(
                          share * 50,
                          (Math.max(0, gap) * 100) / (2 * Math.PI * r),
                        );
                  return (
                    <circle
                      key={key}
                      r={r}
                      cx={cx}
                      cy={cy}
                      transform={"rotate(-90 " + cx + " " + cy + ")"}
                      stroke={color}
                      fill="none"
                      strokeWidth={stroke + (key === focus && !pie ? 4 : 0)}
                      pathLength={100}
                      strokeDasharray={Math.max(0, share * 100 - pad) + " 100"}
                      strokeDashoffset={-100 * start - pad / 2}
                      opacity={!focus || key === focus ? 1 : 0.45}
                    />
                  );
                })}
              </g>
              {room >= 42 && (
                <>
                  <text x={cx} y={cy - 10} textAnchor="middle">
                    {shorten(selected?.label ?? totalLabel, room)}
                  </text>
                  <text
                    x={cx}
                    y={cy + 9}
                    textAnchor="middle"
                    className={s.total}
                  >
                    {shorten(central, room * 0.8)}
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
