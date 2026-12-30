"use client";
import { useControl } from "../../foundation/use-control";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import "../../foundation/tokens.css";
import { Slider, type SliderProps } from "../../primitives/slider/slider";
import { RollingValue } from "../../foundation/rolling-value";
import { useMemo, type CSSProperties } from "react";
import { histogram } from "./bins";
import m from "./range-histogram-slider.module.css";
export { histogram } from "./bins";
type Range = [number, number];
export type RangeHistogramSliderProps = Omit<
  SliderProps,
  | "value"
  | "defaultValue"
  | "onChange"
  | "onValueCommit"
  | "inverted"
  | "orientation"
> & {
  value?: Range;
  defaultValue?: Range;
  onChange?: (v: Range) => void;
  onCommit?: (v: Range) => void;
  data: readonly number[];
  bins?: number;
  snapToBins?: boolean;
  height?: number;
  showCount?: boolean;
};
export function RangeHistogramSlider({
  data,
  bins = 32,
  snapToBins = false,
  step = 1,
  height = 56,
  showCount,
  value,
  defaultValue,
  onChange,
  onCommit,
  ref,
  label,
  min,
  max,
  size = "md",
  showValue = true,
  hideLabel,
  formatValue = String,
  dir = "ltr",
  className,
  style,
  ...props
}: RangeHistogramSliderProps) {
  const extent = useMemo(
    () =>
      data.reduce<Range>(
        (a, x) =>
          Number.isFinite(x) ? [Math.min(a[0], x), Math.max(a[1], x)] : a,
        [Infinity, -Infinity],
      ),
    [data],
  );
  const lo = min ?? (Number.isFinite(extent[0]) ? extent[0] : 0),
    hi = Math.max(
      lo + Number.EPSILON * Math.max(1, Math.abs(lo)),
      max ?? (extent[1] > lo ? extent[1] : lo + 1),
    );
  const counts = useMemo(
      () => histogram(data, lo, hi, bins),
      [data, lo, hi, bins],
    ),
    peak = Math.max(1, ...counts);
  const [range, set, node] = useControl<Range, HTMLSpanElement>(
    value,
    defaultValue ?? [lo, hi],
    ref,
  );
  const [a, b] = range;
  return (
    <div className={ui.stack} data-size={size} dir={dir}>
      <div className={s.header}>
        {!hideLabel && <span>{label}</span>}
        {showValue && (
          <span className={s.count} dir="ltr">
            <RollingValue value={a} text={formatValue(a)} /> –{" "}
            <RollingValue value={b} text={formatValue(b)} />
          </span>
        )}
      </div>
      <div
        className={m.distribution}
        style={
          { "--histogram-height": Math.max(0, height) + "px" } as CSSProperties
        }
      >
        <div
          className={m.bins}
          aria-hidden

          data-disabled={props.disabled}
        >
          {counts.map((c, i) => {
            const percent = (value: number) =>
              Math.max(
                0,
                Math.min(
                  100,
                  100 * (((value - lo) / (hi - lo)) * counts.length - i),
                ),
              );
            const left = dir === "rtl" ? 100 - percent(b) : percent(a),
              right = dir === "rtl" ? percent(a) : 100 - percent(b);
            return (
              <span
                key={i}
                style={{
                  height: (c ? Math.max(5, (100 * c) / peak) : 0) + "%",
                }}
              >
                <i
                  style={{
                    clipPath: "inset(0 " + right + "% 0 " + left + "%)",
                  }}
                />
              </span>
            );
          })}
        </div>
        <Slider
          {...props}
          style={style}
          className={[m.hit, className].join(" ")}
          dir={dir}
          label={label}
          size={size}
          hideLabel
          formatValue={formatValue}
          showValue={showValue === "floating" ? "floating" : false}
          min={lo}
          max={hi}
          step={snapToBins ? (hi - lo) / counts.length : step}
          value={range}
          ref={node}
          onChange={(v) => {
            const pair: Range = [v[0]!, v[1]!];
            set(pair);
            onChange?.(pair);
          }}
          onValueCommit={(v) => onCommit?.([v[0]!, v[1]!])}
        />
      </div>
      {showCount && (
        <span className={s.sub} role="status">
          {data.filter((n) => n >= a && n <= b).length} of {data.length}{" "}
          selected
        </span>
      )}
    </div>
  );
}
