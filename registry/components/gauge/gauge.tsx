"use client";
import { ChartFrame, type ChartProps } from "../../foundation/chart";
import {
  chartColor,
  clamp,
  present,
  shorten,
  numberText,
} from "../../foundation/chart-geometry";
import s from "../../foundation/chart.module.css";
import { RollingValue } from "../../foundation/rolling-value";
type Threshold = {
  from: number;
  label: string;
  color?: string;
  tone?: "neutral" | "success" | "warning" | "danger";
};
export type GaugeProps = ChartProps & {
  value: number | null;
  min?: number;
  max?: number;
  target?: number;
  targetLabel?: string;
  thresholds?: readonly Threshold[];
  ticks?: number;
  sweep?: number;
  strokeWidth?: number;
  showLimits?: boolean;
  formatLimit?: (value: number) => string;
};
export function Gauge({
  value,
  min = 0,
  max = 100,
  target,
  targetLabel = "Target",
  thresholds = [],
  ticks = 20,
  sweep = 260,
  strokeWidth = 11,
  showLimits = true,
  formatLimit = numberText,
  size = "md",
  height,
  interactive = false,
  ...props
}: GaugeProps) {
  const level = thresholds
    .filter((t) => present(value) && value >= t.from)
    .sort((a, b) => b.from - a.from)[0];
  const tone = level?.tone ?? "neutral";
  const fill =
    level?.color ??
    (tone === "neutral"
      ? chartColor(0, props.palette)
      : tone === "warning"
        ? "var(--nook-status-warning)"
        : "var(--nook-" + tone + ")");
  const amount = present(value) ? value : min;
  const bounded = clamp(amount, min, max);
  const fraction = (n: number) => clamp((n - min) / (max - min || 1), 0, 1);
  const ratio = fraction(amount),
    arc = clamp(sweep, 180, 300),
    n = clamp(Math.round(ticks), 0, 100);
  return (
    <ChartFrame
      {...props}
      size={size}
      interactive={interactive}
      height={height ?? { sm: 112, md: 138, lg: 166 }[size]}
      draw={({ width, height, format }) => {
        const cx = width / 2;
        const below = Math.sin(((arc - 180) * Math.PI) / 360);
        const margin = Math.max(10, Math.min(20, strokeWidth / 2 + 3));
        const r = Math.max(
          1,
          Math.min(
            cx - margin,
            (height - margin * 2 - (showLimits ? 16 : 1)) / (1 + below),
          ),
        );
        const cy = r + margin,
          start = 270 - arc / 2,
          stroke = clamp(strokeWidth, 2, r * 0.33);
        const turn = (f: number) =>
          "rotate(" + (start + arc * f) + " " + cx + " " + cy + ")";
        const range = arc / 3.6;
        const mark = (f: number, color: string, long: boolean) => (
          <line
            x1={cx + r - stroke / 2 - (long ? 3 : 0)}
            x2={cx + r + stroke / 2 + (long ? 3 : 0)}
            y1={cy}
            y2={cy}
            stroke={color}
            strokeWidth={long ? 2 : 1}
            transform={turn(f)}
          />
        );
        const text = format(amount);
        const y = cy - (arc === 180 ? 0.27 : 0.06) * r;
        return {
          empty: !present(value) || max <= min,
          marks: (
            <>
              <g
                fill="none"
                strokeLinecap="round"
                strokeWidth={stroke}
                transform={turn(0)}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  pathLength={100}
                  stroke="var(--nook-tint)"
                  strokeDasharray={range + " 100"}
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  pathLength={100}
                  opacity={ratio ? 1 : 0}
                  className={s.arc}
                  stroke={fill}
                  strokeDasharray={range * ratio + " 100"}
                />
              </g>
              {n > 0 &&
                Array.from({ length: n + 1 }, (_, i) => (
                  <line
                    key={i}
                    x1={cx + r - stroke / 2 - 5}
                    x2={cx + r - stroke / 2 - (i % 5 === 0 ? 10 : 7)}
                    y1={cy}
                    y2={cy}
                    stroke="var(--nook-edge)"
                    transform={turn(i / n)}
                  />
                ))}
              {present(target) && (
                <>
                  {mark(fraction(target), "var(--nook-surface)", true)}
                  <circle
                    cx={cx + r}
                    cy={cy}
                    r={stroke * 0.33}
                    transform={turn(fraction(target))}
                    fill="var(--nook-text)"
                    stroke="var(--nook-surface)"
                    strokeWidth={1.5}
                  />
                </>
              )}
              <text
                x={cx}
                y={y}
                textAnchor="middle"
                className={s.total}
                style={{
                  fontSize: clamp(
                    (r * 2.15) / Math.max(4, text.length),
                    10,
                    24,
                  ),
                }}
              >
                {shorten(text, r * 1.65)}
              </text>
              {showLimits &&
                width > 100 &&
                [min, max].map((v, i) => (
                  <text
                    key={i}
                    x={clamp(
                      cx +
                        (i ? 1 : -1) *
                          r *
                          Math.cos(((arc - 180) * Math.PI) / 360),
                      17,
                      width - 17,
                    )}
                    y={cy + r * below + margin + 9}
                    textAnchor="middle"
                  >
                    {shorten(formatLimit(v), Math.min(34, width * 0.2))}
                  </text>
                ))}
            </>
          ),
          bottom: (
            <div className={s.center}>
              <span
                role="meter"
                aria-label={props.label}
                aria-valuenow={bounded}
                aria-valuemin={min}
                aria-valuemax={max}
                aria-valuetext={text + (level ? " " + level.label : "")}
                className={s.sr}
              >
                {text}
              </span>
              {level && (
                <b key={level.label} className={s.change}>
                  {level.label}
                </b>
              )}
              {present(target) && (
                <span className={s.muted}>
                  {targetLabel}{" "}
                  <RollingValue value={target} text={format(target)} />
                </span>
              )}
            </div>
          ),
        };
      }}
    />
  );
}
