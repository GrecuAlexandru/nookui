"use client";
import { ChartFrame, type ChartProps } from "../../foundation/chart";
import { trendDrawing, type Trends } from "../../foundation/chart-series";
import { numberText, present } from "../../foundation/chart-geometry";
import { RollingValue } from "../../foundation/rolling-value";
export type SparklineProps = ChartProps &
  Trends & {
    data: readonly (number | null)[];
    labels?: readonly string[];
    showValue?: boolean;
    lineColor?: string;
  };
export function Sparkline({
  data,
  labels,
  area = true,
  dots,
  strokeWidth,
  curve,
  zero,
  lineColor,
  showValue = true,
  size = "md",
  height,
  header,
  formatValue = numberText,
  ...props
}: SparklineProps) {
  const value = data.findLast(present);
  const line = {
    key: "trend",
    label: props.label,
    color: lineColor,
    values: data,
  };
  return (
    <ChartFrame
      {...props}
      size={size}
      keys={[line]}
      height={height ?? { sm: 36, md: 52, lg: 68 }[size]}
      header={
        header ??
        (present(value) && showValue && !props.loading && !props.error ? (
          <b>
            <RollingValue value={value} text={formatValue(value)} />
          </b>
        ) : null)
      }
      formatValue={formatValue}
      legend={false}
      draw={(plot) =>
        trendDrawing(
          plot,
          data.map((_, i) => labels?.[i] ?? String(i + 1)),
          [line],
          { area, dots, strokeWidth, curve, zero, axes: false, grid: false },
        )
      }
    />
  );
}
