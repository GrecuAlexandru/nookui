"use client";
import { SliderOverlay } from "../../foundation/slider-overlay";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import { useState, useRef, type ComponentPropsWithRef } from "react";
import { motion } from "motion/react";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import { RollingValue } from "../../foundation/rolling-value";
import m from "./ruler-slider.module.css";
export type RulerSliderProps = Omit<
  ComponentPropsWithRef<"input">,
  | "size"
  | "min"
  | "max"
  | "step"
  | "type"
  | "value"
  | "defaultValue"
  | "onChange"
  | "children"
> & {
  label: string;
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  majorEvery?: number;
  spacing?: number;
  unit?: string;
  formatValue?: (n: number) => string;
  onChange?: (n: number) => void;
  onCommit?: (n: number) => void;
  size?: ControlSize;
  momentum?: boolean;
  showLabels?: boolean;
  readout?: "center" | "inline";
  description?: string;
  error?: string;
};
export function RulerSlider({
  label,
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  largeStep,
  majorEvery = 10,
  spacing = 10,
  unit = "",
  formatValue = String,
  onChange,
  onCommit,
  size = "md",
  momentum = true,
  showLabels = true,
  readout = "center",
  description,
  error,
  ref,
  className,
  ...props
}: RulerSliderProps) {
  const interval = step > 0 ? step : 1,
    dist = Math.max(5, spacing),
    major = Math.max(1, Math.round(majorEvery)),
    total = Math.max(0, Math.floor((max - min) / interval + 1e-8)),
    end = min + total * interval;
  const snap = (i: number) =>
    Number(
      (min + Math.max(0, Math.min(total, Math.round(i))) * interval).toFixed(
        10,
      ),
    );
  const [v, set, input] = useControl<number, HTMLInputElement>(
      value,
      defaultValue ?? min,
      ref,
    ),
    [dragging, drag] = useState<number | null>(null),
    reduced = useReducedMotion();
  const index = Math.max(0, Math.min(total, Math.round((v - min) / interval)));
  const start = Math.max(0, index - 120),
    last = Math.min(total, index + 120),
    sign = props.dir === "rtl" ? -1 : 1;
  const pointer = useRef<{
    id: number;
    start: number;
    left: number;
    last: number;
    time: number;
    velocity: number;
    moving: boolean;
    value: number;
  } | null>(null);
  function update(n: number, done: boolean) {
    if (props.disabled || props.readOnly) return;
    const next = snap(n);
    if (next !== v) {
      set(next);
      onChange?.(next);
    }
    if (done) onCommit?.(next);
  }
  function cancelDrag(id: number) {
    const active = pointer.current;
    if (!active || active.id !== id) return;
    pointer.current = null;
    drag(null);
    if (active.moving) update(active.start, false);
  }
  return (
    <div
      className={[ui.stack, m.scale].join(" ")}
      data-size={size}
      dir={props.dir}
      data-readout={readout}
      data-disabled={props.disabled}
      data-dragging={dragging !== null}
    >
      <div className={m.head}>
        <span>{label}</span>
        <span className={m.readout} dir="ltr">
          <RollingValue value={v} text={formatValue(v)} />
          {unit && <small>{unit}</small>}
        </span>
      </div>
      <div
        className={[m.ruler, s.surface].join(" ")}
        data-disabled={props.disabled}
      >
        <SmoothFace />
        <div className={m.window} aria-hidden>
          <motion.div
            className={m.tape}
            initial={false}
            animate={{ x: -sign * (dragging ?? index) * dist }}
            transition={transitionFor("indicator", reduced || dragging != null)}
          >
            {Array.from({ length: last - start + 1 }, (_, i) => {
              const tick = i + start,
                large = tick % major === 0;
              return (
                <span
                  key={tick}
                  style={{ left: tick * dist * sign }}
                  data-major={large}
                  data-current={tick === index}
                  data-middle={tick % major === Math.floor(major / 2)}
                >
                  {large && showLabels && <small>{snap(tick)}</small>}
                </span>
              );
            })}
          </motion.div>
          <i className={m.needle} />
        </div>
        <SliderOverlay
          {...props}
          aria-label={label}
          aria-invalid={!!error}
          aria-valuetext={formatValue(v) + " " + unit}
          ref={input}
          min={min}
          max={end}
          step={interval}
          value={v}
          className={[m.input, className].join(" ")}
          onChange={(e) =>
            update((Number(e.target.value) - min) / interval, true)
          }
          onKeyDown={(e) => {
            props.onKeyDown?.(e);
            if (e.defaultPrevented) return;
            const direction = (
              {
                ArrowRight: sign,
                ArrowLeft: -sign,
                ArrowUp: 1,
                ArrowDown: -1,
                PageUp: 1,
                PageDown: -1,
              } as Record<string, number>
            )[e.key];
            if (direction || e.key === "Home" || e.key === "End") {
              e.preventDefault();
              update(
                direction
                  ? index +
                      direction *
                        (e.shiftKey || e.key.startsWith("Page")
                          ? (largeStep ?? major * interval) / interval
                          : 1)
                  : e.key === "Home"
                    ? 0
                    : total,
                true,
              );
            }
          }}
          onPointerDown={(e) => {
            props.onPointerDown?.(e);
            if (
              e.defaultPrevented ||
              props.disabled ||
              props.readOnly ||
              e.button !== 0 ||
              !e.isPrimary
            )
              return;
            e.preventDefault();
            e.currentTarget.focus();
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current = {
              id: e.pointerId,
              start: index,
              left: e.clientX,
              last: e.clientX,
              time: e.timeStamp,
              velocity: 0,
              moving: false,
              value: index,
            };
          }}
          onPointerMove={(e) => {
            props.onPointerMove?.(e);
            const p = pointer.current;
            if (!p || e.pointerId !== p.id) return;
            if (!p.moving && Math.abs(e.clientX - p.left) < 3) return;
            p.moving = true;
            const x = p.start - (sign * (e.clientX - p.left)) / dist,
              clamped = Math.max(0, Math.min(total, x));
            p.velocity =
              (sign * (p.last - e.clientX)) /
              Math.max(8, e.timeStamp - p.time) /
              dist;
            p.time = e.timeStamp;
            p.last = e.clientX;
            p.value = x;
            drag(
              reduced ? clamped : clamped + 2 * Math.tanh((x - clamped) / 2),
            );
            update(x, false);
          }}
          onPointerUp={(e) => {
            props.onPointerUp?.(e);
            const p = pointer.current;
            if (!p || p.id !== e.pointerId) return;
            pointer.current = null;
            drag(null);
            const r = e.currentTarget.getBoundingClientRect(),
              coast =
                momentum && !reduced && e.timeStamp - p.time < 75
                  ? Math.max(-major * 2, Math.min(major * 2, p.velocity * 115))
                  : 0;
            update(
              p.moving
                ? p.value + coast
                : p.start + (sign * (e.clientX - r.left - r.width / 2)) / dist,
              true,
            );
          }}
          onPointerCancel={(e) => {
            props.onPointerCancel?.(e);
            cancelDrag(e.pointerId);
          }}
          onLostPointerCapture={(e) => {
            props.onLostPointerCapture?.(e);
            cancelDrag(e.pointerId);
          }}
        />
      </div>
      {(error || description) && (
        <span
          role={error ? "alert" : undefined}
          className={error ? ui.error : ui.hint}
        >
          {error || description}
        </span>
      )}
    </div>
  );
}
