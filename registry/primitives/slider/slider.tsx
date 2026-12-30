"use client";
export { SliderOverlay } from "../../foundation/slider-overlay";
import { Feedback } from "../../foundation/feedback";
import s from "./slider.module.css";

import "../../foundation/tokens.css";
import { Slider as Base } from "radix-ui";
import { RollingValue } from "../../foundation/rolling-value";
import {
  useId,
  useRef,
  type PointerEvent,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import type { ControlSize } from "../../foundation/field";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
export type SliderProps = Omit<
  ComponentPropsWithRef<typeof Base.Root>,
  "onChange" | "onValueChange" | "children" | "aria-label"
> & {
  label: string;
  hideLabel?: boolean;
  onChange?: (values: number[]) => void;
  size?: ControlSize;
  variant?: "plain" | "soft" | "solid";
  thumb?: "circle" | "rounded" | "bar";
  showValue?: boolean | "floating";
  formatValue?: (n: number) => string;
  marks?: readonly { value: number; label?: ReactNode }[];
  ticks?: boolean;
  error?: string;
  description?: ReactNode;
  thumbLabels?: readonly string[];
};
export function Slider({
  label,
  hideLabel,
  onChange,
  size = "md",
  variant = "plain",
  thumb = "circle",
  showValue: display,
  formatValue = String,
  marks,
  ticks,
  error,
  description,
  thumbLabels,
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  dir = "ltr",
  orientation = "horizontal",
  inverted = false,
  ref,
  className,
  ...props
}: SliderProps) {
  const [values, set, node] = useControl<number[], HTMLSpanElement>(
    value,
    defaultValue ?? [min],
    ref,
  );
  const showValue = display ?? (!hideLabel && orientation !== "vertical");
  const hint = useId(),
    vertical = orientation === "vertical";
  const side = vertical
    ? inverted
      ? "top"
      : "bottom"
    : (dir === "rtl") !== inverted
      ? "right"
      : "left";
  const pointer = useRef<{
    id: number;
    start: number;
    length: number;
    down: number;
  } | null>(null);
  function begin(e: PointerEvent<HTMLSpanElement>) {
    props.onPointerDown?.(e);
    if (e.defaultPrevented || props.disabled || !e.isPrimary || e.button !== 0)
      return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current = {
      id: e.pointerId,
      start: vertical ? rect.top : rect.left,
      length: vertical ? rect.height : rect.width,
      down: vertical ? e.clientY : e.clientX,
    };
    e.currentTarget.dataset.pressed = "";
  }
  function follow(e: PointerEvent<HTMLSpanElement>) {
    props.onPointerMove?.(e);
    const drag = pointer.current,
      root = e.currentTarget;
    const coordinate = vertical ? e.clientY : e.clientX;
    if (!drag || drag.id !== e.pointerId || e.defaultPrevented || !drag.length)
      return;
    if (!root.hasAttribute("data-drag") && Math.abs(coordinate - drag.down) < 1)
      return;
    // Keep Radix in charge of discrete values and min gaps. A single
    // thumb can follow the continuous pointer between ticks until release.
    root.dataset.drag = values.length === 1 ? side : "range";
    const fraction = Math.min(
      1,
      Math.max(0, (coordinate - drag.start) / drag.length),
    );
    const at = side === "top" || side === "left" ? fraction : 1 - fraction;
    root.style.setProperty("--at", at * 100 + "%");
    root.style.setProperty("--offset", String(0.5 - at));
  }
  function release(e: PointerEvent<HTMLSpanElement>) {
    if (pointer.current?.id !== e.pointerId) return;
    pointer.current = null;
    delete e.currentTarget.dataset.drag;
    delete e.currentTarget.dataset.pressed;
    e.currentTarget.style.removeProperty("--at");
    e.currentTarget.style.removeProperty("--offset");
  }
  const percentages = (v: number) => ((v - min) / (max - min)) * 100 + "%";
  const count = step > 0 ? Math.floor((max - min) / step) : 0;
  return (
    <div
      className={s.root}
      data-size={size}
      data-variant={variant}
      data-vertical={vertical}
      data-invalid={!!error}
      dir={dir}
    >
      {(!hideLabel || showValue === true) && (
        <div className={s.heading}>
          {!hideLabel && <span>{label}</span>}
          {showValue === true && (
            <span aria-hidden="true" className={s.readout}>
              {values.map((v, i) => (
                <span key={i} dir="ltr">
                  {i > 0 && " – "}
                  <RollingValue value={v} text={formatValue(v)} />
                </span>
              ))}
            </span>
          )}
        </div>
      )}
      <Base.Root
        {...props}
        className={[s.slider, className].filter(Boolean).join(" ")}
        ref={node}
        onPointerDown={begin}
        onPointerMove={follow}
        onPointerUp={(e) => {
          release(e);
          props.onPointerUp?.(e);
        }}
        onPointerCancel={(e) => {
          release(e);
          props.onPointerCancel?.(e);
        }}
        onLostPointerCapture={(e) => {
          release(e);
          props.onLostPointerCapture?.(e);
        }}
        min={min}
        max={max}
        step={step}
        orientation={orientation}
        dir={dir}
        data-inverted={inverted || undefined}
        inverted={inverted}
        value={values}
        onValueChange={(v) => {
          set(v);
          onChange?.(v);
        }}
      >
        <Base.Track className={s.track}>
          <Base.Range className={s.range} />
          {ticks &&
            count <= 100 &&
            Array.from({ length: count + 1 }, (_, i) => (
              <span
                aria-hidden
                key={i}
                className={s.tick}
                style={{ [side]: percentages(min + i * step) }}
              />
            ))}
          {marks?.map((m) => (
            <span
              aria-hidden
              key={m.value}
              className={s.mark}
              style={{ [side]: percentages(m.value) }}
            >
              {m.label ?? formatValue(m.value)}
            </span>
          ))}
        </Base.Track>
        {values.map((v, i) => (
          <Base.Thumb
            key={i}
            className={s.thumb}
            data-shape={thumb}
            data-edge={
              v < min + (max - min) * 0.36
                ? inverted
                  ? "end"
                  : "start"
                : v > max - (max - min) * 0.32
                  ? inverted
                    ? "start"
                    : "end"
                  : undefined
            }
            aria-label={
              thumbLabels?.[i] ??
              (values.length === 1
                ? label
                : label +
                  " " +
                  (values.length === 2 ? (i ? "maximum" : "minimum") : i + 1))
            }
            aria-valuetext={formatValue(v)}
            aria-invalid={!!error}
            aria-describedby={
              error || description ? hint : props["aria-describedby"]
            }
          >
            {thumb === "rounded" && <SmoothFace radius="scaled" />}
            {showValue !== false && (
              <span
                aria-hidden="true"
                dir="ltr"
                data-floating={showValue === "floating"}
                style={
                  {
                    "--fraction":
                      (side === "right" ? max - v : v - min) / (max - min || 1),
                  } as React.CSSProperties
                }
                className={s.bubble}
              >
                <SmoothFace radius={6} />
                <RollingValue value={v} text={formatValue(v)} />
              </span>
            )}
          </Base.Thumb>
        ))}
      </Base.Root>
      <Feedback error={error} gap={4}>
        {(error || description) && (
          <span id={hint} role={error ? "alert" : undefined} className={s.note}>
            {error || description}
          </span>
        )}
      </Feedback>
    </div>
  );
}
