"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  ArrowRightIcon,
} from "@hugeicons/core-free-icons";
import { ChartFrame, type ChartProps } from "../../foundation/chart";
import { percent, present } from "../../foundation/chart-geometry";
import { trendDrawing } from "../../foundation/chart-series";
import { RollingValue } from "../../foundation/rolling-value";
import s from "../../foundation/chart.module.css";
import type { ReactNode } from "react";
export type MetricCardProps = ChartProps & {
  value: number | null;
  previous?: number;
  context?: ReactNode;
  trend?: readonly (number | null)[];
  labels?: readonly string[];
  change?: "absolute" | "percent";
  favorable?: "increase" | "decrease" | "neutral";
  formatChange?: (delta: number, previous: number) => string;
};
export function MetricCard({
  value,
  previous,
  context,
  trend = [],
  labels,
  change = "percent",
  favorable = "increase",
  formatChange,
  size = "md",
  height,
  ...props
}: MetricCardProps) {
  const delta = present(previous) && present(value) ? value - previous : 0;
  const good = favorable === "increase" ? delta > 0 : delta < 0;
  const color =
    delta === 0 || favorable === "neutral"
      ? "var(--nook-muted)"
      : good
        ? "var(--nook-success)"
        : "var(--nook-danger)";
  const line = { key: "trend", label: props.label, values: trend };
  return (
    <ChartFrame
      {...props}
      size={size}
      legend={false}
      keys={[line]}
      height={height ?? { sm: 32, md: 42, lg: 56 }[size]}
      draw={(plot) => {
        const drawing = trend.some(present)
          ? trendDrawing(
              plot,
              trend.map((_, i) => labels?.[i] ?? String(i + 1)),
              [line],
              { area: true, axes: false, grid: false },
            )
          : {};
        const diff = present(previous)
          ? (formatChange?.(delta, previous) ??
            (delta > 0 ? "+" : "") +
              (change === "percent" && previous !== 0
                ? percent(delta / Math.abs(previous))
                : plot.format(delta)))
          : null;
        return {
          ...drawing,
          empty: !present(value),
          top: (
            <div className={s.row}>
              <div className={s.readout}>
                {present(value) && (
                  <strong>
                    <RollingValue value={value} text={plot.format(value)} />
                  </strong>
                )}
              </div>
              {diff !== null && (
                <span
                  className={s.change}
                  key={Math.sign(delta)}
                  style={{ color }}
                >
                  <HugeiconsIcon
                    icon={
                      delta > 0
                        ? ArrowUpRightIcon
                        : delta < 0
                          ? ArrowDownRightIcon
                          : ArrowRightIcon
                    }
                    size={15}
                    strokeWidth={1.8}
                    aria-hidden
                  />
                  <RollingValue value={delta} text={diff} />
                </span>
              )}
            </div>
          ),
          bottom: context && <div className={s.muted}>{context}</div>,
        };
      }}
    />
  );
}
