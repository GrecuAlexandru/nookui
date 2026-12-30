"use client";
import { useRef, useState } from "react";
import { ChartFrame } from "../../foundation/chart";
import {
  trendDrawing,
  type SeriesProps,
  type Trends,
} from "../../foundation/chart-series";
import { clamp } from "../../foundation/chart-geometry";
import { Button } from "../../primitives/button/button";
import { Slider } from "../../primitives/slider/slider";
import s from "../../foundation/chart.module.css";
export type BrushRange = readonly [number, number];
export type BrushChartProps = SeriesProps &
  Trends & {
    range?: BrushRange;
    defaultRange?: BrushRange;
    onRangeChange?: (range: BrushRange) => void;
    minSpan?: number;
    readOnly?: boolean;
  };
export function BrushChart({
  series,
  labels,
  axes,
  grid,
  domain,
  formatTick,
  formatLabel,
  tickCount,
  curve,
  dots,
  strokeWidth,
  area = true,
  zero,
  range,
  defaultRange,
  onRangeChange,
  minSpan = 1,
  readOnly = false,
  legend = series.length > 1,
  interactive = true,
  ...props
}: BrushChartProps) {
  const last = Math.max(0, labels.length - 1);
  const gap = clamp(Math.round(minSpan), 1, last);
  const [local, set] = useState<BrushRange | undefined>(defaultRange);
  const requested = range ?? local ?? [0, last];
  const start = clamp(Math.round(requested[0]), 0, Math.max(0, last - gap));
  const end = clamp(
    Math.round(requested[1]),
    Math.min(last, start + gap),
    last,
  );
  const drag = useRef<{
    id: number;
    x: number;
    start: number;
    end: number;
  } | null>(null);
  function change(next: BrushRange) {
    if (!interactive || readOnly || (next[0] === start && next[1] === end))
      return;
    set(next);
    onRangeChange?.(next);
  }
  function move(from: number, span: number) {
    const a = clamp(from, 0, last - span);
    change([a, a + span]);
  }
  return (
    <ChartFrame
      legendMarker="line"
      {...props}
      keys={series}
      legend={legend}
      interactive={interactive}
      draw={(plot) => {
        const main = trendDrawing(
          plot,
          labels.slice(start, end + 1),
          series.map((item) => ({
            ...item,
            values: item.values.slice(start, end + 1),
          })),
          {
            axes,
            grid,
            domain,
            formatTick,
            formatLabel,
            tickCount,
            curve,
            dots,
            strokeWidth,
            area,
            zero,
          },
        );
        const overview = trendDrawing(
          { ...plot, height: 48, active: null },
          labels,
          series,
          { axes: false, grid: false, area: true, curve, strokeWidth: 1.2 },
        );
        const x = (i: number) => (i * plot.width) / (last || 1);
        return {
          ...main,
          empty: overview.empty,
          marks: main.empty ? (
            <text x={plot.width / 2} y={plot.height / 2} textAnchor="middle">
              No data in window
            </text>
          ) : (
            main.marks
          ),
          bottom: last > 0 && (
            <>
              <div
                className={s.brush}
                dir="ltr"
                onPointerDownCapture={(e) => {
                  if (
                    !e.isPrimary ||
                    e.button !== 0 ||
                    readOnly ||
                    !interactive ||
                    (e.target as Element).closest('[role="slider"]')
                  )
                    return;
                  const target = e.currentTarget,
                    box = target.getBoundingClientRect(),
                    at = e.clientX - box.left;
                  const from = (box.width * start) / last,
                    to = (box.width * end) / last;
                  if (at < from + 10 || at > to - 10) return;
                  e.preventDefault();
                  e.stopPropagation();
                  target.setPointerCapture(e.pointerId);
                  drag.current = { id: e.pointerId, x: e.clientX, start, end };
                }}
                onPointerMove={(e) => {
                  const current = drag.current;
                  if (current?.id !== e.pointerId) return;
                  const dx = Math.round(
                    (last * (e.clientX - current.x)) /
                      e.currentTarget.getBoundingClientRect().width,
                  );
                  move(current.start + dx, current.end - current.start);
                }}
                onPointerCancel={(e) => {
                  const current = drag.current;
                  if (current?.id === e.pointerId)
                    change([current.start, current.end]);
                }}
                onLostPointerCapture={(e) => {
                  if (drag.current?.id === e.pointerId) drag.current = null;
                }}
                onKeyDownCapture={(e) => {
                  if (
                    e.shiftKey &&
                    (e.key === "ArrowLeft" || e.key === "ArrowRight")
                  ) {
                    e.preventDefault();
                    e.stopPropagation();
                    move(start + (e.key === "ArrowLeft" ? -1 : 1), end - start);
                  }
                }}
              >
                <svg
                  aria-hidden
                  className={s.graph}
                  viewBox={"0 0 " + plot.width + " 48"}
                  width="100%"
                  height={48}
                >
                  {overview.marks}
                  {/* Straight masks meet the handles without the plot's path transition. */}
                  <g fill="var(--nook-surface)" opacity={0.75}>
                    <rect width={x(start)} height={48} />
                    <rect x={x(end)} width={plot.width - x(end)} height={48} />
                  </g>
                </svg>
                <Slider
                  label={props.label + " range"}
                  hideLabel
                  thumb="bar"
                  size={plot.size}
                  disabled={readOnly || !interactive}
                  thumbLabels={["Range start", "Range end"]}
                  min={0}
                  max={last}
                  step={1}
                  minStepsBetweenThumbs={gap}
                  value={[start, end]}
                  formatValue={(i) => labels[i] ?? ""}
                  onChange={(values) => change([values[0]!, values[1]!])}
                />
              </div>
              <div className={s.row}>
                <span className={s.muted}>
                  {labels[start]} – {labels[end]}
                </span>
                {interactive && !readOnly && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!start && end === last}
                    onClick={() => change([0, last])}
                  >
                    Full range
                  </Button>
                )}
              </div>
            </>
          ),
        };
      }}
    />
  );
}
