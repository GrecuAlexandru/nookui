"use client";
import { ChartFrame } from "../../foundation/chart";
import {
  trendDrawing,
  type SeriesProps,
  type Trends,
} from "../../foundation/chart-series";
export type LineChartProps = SeriesProps & Trends;
export function LineChart({
  series,
  labels,
  axes,
  grid,
  domain,
  formatTick,
  formatLabel,
  tickCount,
  curve,
  dots = "end",
  strokeWidth,
  area,
  zero,
  legend = series.length > 1,
  ...props
}: LineChartProps) {
  return (
    <ChartFrame
      legendMarker="line"
      {...props}
      keys={series}
      legend={legend}
      draw={(plot) =>
        trendDrawing(plot, labels, series, {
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
        })
      }
    />
  );
}
