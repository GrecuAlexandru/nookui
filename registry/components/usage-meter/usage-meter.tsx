"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, AlertCircleIcon } from "@hugeicons/core-free-icons";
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
import { RollingValue } from "../../foundation/rolling-value";
import s from "../../foundation/chart.module.css";
export type UsageMeterProps = ChartProps & {
  segments: readonly ChartDatum[];
  limit: number;
  warnAt?: number;
  divisions?: number;
  remainingLabel?: string;
  overLabel?: string;
};
export function UsageMeter({
  segments,
  limit,
  warnAt = 0.9,
  divisions = 0,
  remainingLabel = "remaining",
  overLabel = "over limit",
  size = "md",
  height,
  formatValue = numberText,
  ...props
}: UsageMeterProps) {
  const amounts = segments.map((d) => positive(d.value)),
    total = sum(amounts),
    over = total > limit,
    ratio = total / (limit || 1);
  const warning = ratio >= warnAt;
  const keys = segments.map((d, i) => ({
    ...d,
    summary: formatValue(amounts[i]!),
  }));
  return (
    <ChartFrame
      {...props}
      formatValue={formatValue}
      keys={keys}
      retainMutedPlot
      size={size}
      height={height ?? { sm: 9, md: 12, lg: 16 }[size]}
      draw={({
        entries,
        visible,
        active,
        highlight,
        width,
        height,
        format,
      }) => {
        const capacity = Math.max(total, limit, 1e-10);
        const points = visible.map((item) => {
          const i = entries.indexOf(item);
          return {
            x:
              ((sum(amounts.slice(0, i)) + amounts[i]! / 2) / capacity) * width,
            y: height,
            label: item.label,
            values: [
              {
                label: percent(amounts[i]! / (limit || 1)),
                color: item.color,
                value: format(amounts[i]!),
              },
            ],
          };
        });
        const n = clamp(Math.round(divisions), 0, 200);
        const spans = n
          ? allocate([...amounts, Math.max(0, limit - total)], n).map(
              (v) => (width * v) / n,
            )
          : amounts.map((v) => (v * width) / capacity);
        return {
          empty: !segments.length || limit <= 0,
          points,
          hit: (x) => {
            let end = 0;
            const i = entries.findIndex((_, i) => (end += spans[i]!) > x);
            const index = i < 0 ? -1 : visible.indexOf(entries[i]!);
            return index < 0 ? null : index;
          },
          top: (
            <div className={s.row}>
              <span className={s.readout}>
                <b>
                  <RollingValue value={total} text={format(total)} />
                </b>
                <span className={s.muted}>/ {format(limit)}</span>
              </span>
              <span
                className={s.change}
                style={{
                  color: over ? "var(--nook-danger)" : "var(--nook-text)",
                }}
              >
                {(warning || over) && (
                  <HugeiconsIcon
                    icon={over ? AlertCircleIcon : Alert02Icon}
                    color={over ? "currentColor" : "var(--nook-status-warning)"}
                    aria-hidden
                    size={16}
                  />
                )}
                {percent(ratio)}
              </span>
            </div>
          ),
          marks: (
            <g className={s.draw}>
              <path
                fill="var(--nook-tint)"
                d={smoothPath(width, height, "scaled")}
              />
              {entries.map((item, i) => {
                const start = sum(spans.slice(0, i)),
                  w = spans[i]!;
                const selected = highlight
                  ? item.key === highlight
                  : active === null || visible[active] === item;
                return (
                  <path
                    key={item.key}
                    fill={item.color}
                    opacity={
                      visible.includes(item) ? (selected ? 1 : 0.4) : 0.08
                    }
                    transform={"translate(" + start + " 0)"}
                    d={smoothPath(
                      Math.max(
                        0,
                        w -
                          (i < entries.length - 1 ? Math.min(2, w * 0.12) : 0),
                      ),
                      height,
                      "scaled",
                    )}
                  />
                );
              })}
              {n > 1 &&
                Array.from({ length: n - 1 }, (_, i) => (
                  <line
                    key={i}
                    x1={((i + 1) * width) / n}
                    x2={((i + 1) * width) / n}
                    y2={height}
                    stroke="var(--nook-surface)"
                    strokeWidth={Math.min(2, (width / n) * 0.2)}
                  />
                ))}
            </g>
          ),
          bottom: (
            <div
              className={s.muted}
              style={{ color: over ? "var(--nook-danger)" : undefined }}
            >
              <span
                role="meter"
                aria-label={props.label}
                aria-valuemin={0}
                aria-valuemax={limit}
                aria-valuenow={Math.min(total, limit)}
                aria-valuetext={format(total) + " / " + format(limit)}
                className={s.sr}
              />
              {format(Math.abs(limit - total))}{" "}
              {over ? overLabel : remainingLabel}
            </div>
          ),
        };
      }}
    />
  );
}
