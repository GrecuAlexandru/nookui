"use client";
import { useControl } from "../../foundation/use-control";
import ui from "../../foundation/surface.module.css";
import s from "../../foundation/editing.module.css";
import "../../foundation/tokens.css";
import { Slider, type SliderProps } from "../../primitives/slider/slider";
import { Button } from "../../primitives/button/button";
import {
  motion,
  useSpring,
  useTransform,
  type MotionStyle,
} from "motion/react";
import { presets, useReducedMotion } from "../../foundation/motion";
import { SmoothFace } from "../../foundation/smooth-face";
import { RollingValue } from "../../foundation/rolling-value";
import { useRef, type ReactNode } from "react";
import m from "./elastic-slider.module.css";
export type ElasticSliderProps = Omit<
  SliderProps,
  | "value"
  | "defaultValue"
  | "onChange"
  | "onValueCommit"
  | "orientation"
  | "marks"
  | "minStepsBetweenThumbs"
> & {
  value?: number;
  defaultValue?: number;
  onChange?: (v: number) => void;
  onCommit?: (v: number) => void;
  largeStep?: number;
  resistance?: number;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  marks?: readonly (number | { value: number; label?: string })[];
};
export function ElasticSlider({
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  largeStep = step * 10,
  onChange,
  onCommit,
  label,
  formatValue = String,
  startIcon,
  endIcon,
  resistance = 24,
  marks,
  hideLabel,
  showValue = true,
  ref,
  size = "md",
  ...props
}: ElasticSliderProps) {
  const [v, set, root] = useControl<number, HTMLSpanElement>(
    value,
    defaultValue ?? min,
    ref,
  );
  const drag = useRef<{ x: number; right: number; id: number } | null>(null);
  const reduced = useReducedMotion();
  const pull = useSpring(0, presets.toggle);
  const span = useRef(1);
  // Only the rail stretches. The thumb and controls translate without
  // distorting their faces or changing the pointer's measurement frame.
  const band = useTransform(pull, (px) => {
    const stretch = Math.abs(px) / span.current;
    return `translateX(${px / 2}px) scale(${1 + stretch}, ${1 - stretch * 2.5})`;
  });
  const offset = useTransform(pull, (px) => px + "px");
  const left = useTransform(pull, (px) => Math.min(0, px) * 0.68);
  const right = useTransform(pull, (px) => Math.max(0, px) * 0.68);
  function end() {
    drag.current = null;
    pull.set(0);
  }
  function moveBy(amount: number) {
    if (props.disabled || step <= 0) return;
    const snapped = min + Math.round((v + amount - min) / step) * step;
    const next = Math.max(min, Math.min(max, Number(snapped.toFixed(10))));
    if (next === v) return;
    set(next);
    onChange?.(next);
    onCommit?.(next);
  }
  function edge(icon: ReactNode, start: boolean) {
    if (!icon) return null;
    const decrease = start !== !!props.inverted;
    const atLimit = decrease ? v <= min : v >= max;
    const x = start === (props.dir === "rtl") ? right : left;
    return (
      <motion.span className={s.icon} style={reduced ? {} : { x }}>
        <Button
          className={m.edge}
          size="sm"
          variant="ghost"
          iconOnly
          disabled={props.disabled}
          aria-disabled={atLimit}
          aria-label={(decrease ? "Decrease " : "Increase ") + label}
          onClick={(event) =>
            moveBy((decrease ? -1 : 1) * (event.shiftKey ? largeStep : step))
          }
        >
          {icon}
        </Button>
      </motion.span>
    );
  }
  return (
    <div
      className={[ui.stack, m.control].join(" ")}
      data-size={size}
      dir={props.dir}
      data-variant={props.variant ?? "plain"}
      data-disabled={props.disabled}
    >
      {(!hideLabel || showValue === true) && (
        <div className={[s.header, m.header].join(" ")}>
          {!hideLabel && <span>{label}</span>}
          {showValue === true && (
            <span className={m.readout} dir="ltr">
              <SmoothFace radius={7} />
              <RollingValue value={v} text={formatValue(v)} />
            </span>
          )}
        </div>
      )}
      <div className={[s.row, m.row].join(" ")}>
        {edge(startIcon, true)}
        <motion.div
          className={[s.flex, m.track].join(" ")}
          style={
            reduced ? {} : ({ "--band": band, "--pull": offset } as MotionStyle)
          }
        >
          <Slider
            {...props}
            label={label}
            hideLabel
            size={size}
            ref={root}
            value={[v]}
            min={min}
            max={max}
            step={step}
            formatValue={formatValue}
            showValue={showValue ? "floating" : false}
            marks={marks?.map((a) =>
              typeof a === "number" ? { value: a } : a,
            )}
            onChange={(a) => {
              set(a[0]!);
              onChange?.(a[0]!);
            }}
            onValueCommit={(a) => onCommit?.(a[0]!)}
            onKeyDown={(e) => {
              props.onKeyDown?.(e);
              if (
                !e.defaultPrevented &&
                !props.disabled &&
                ["PageUp", "PageDown"].includes(e.key)
              ) {
                e.preventDefault();
                moveBy((e.key === "PageUp" ? 1 : -1) * largeStep);
              }
            }}
            onPointerDown={(e) => {
              props.onPointerDown?.(e);
              if (
                e.defaultPrevented ||
                reduced ||
                props.disabled ||
                !e.isPrimary ||
                e.button !== 0
              )
                return;
              const r = e.currentTarget.getBoundingClientRect();
              span.current = Math.max(1, r.width);
              drag.current = { x: r.left, right: r.right, id: e.pointerId };
            }}
            onPointerMove={(e) => {
              props.onPointerMove?.(e);
              const d = drag.current;
              if (!d || d.id !== e.pointerId || e.defaultPrevented || reduced)
                return;
              const extra =
                  e.clientX - Math.max(d.x, Math.min(d.right, e.clientX)),
                stretch =
                  Math.min(Math.max(0, resistance), (d.right - d.x) * 0.14) *
                  Math.tanh(extra / 52);
              pull.jump(stretch);
            }}
            onPointerUp={(e) => {
              end();
              props.onPointerUp?.(e);
            }}
            onPointerCancel={(e) => {
              end();
              props.onPointerCancel?.(e);
            }}
            onLostPointerCapture={(e) => {
              end();
              props.onLostPointerCapture?.(e);
            }}
          />
        </motion.div>
        {edge(endIcon, false)}
      </div>
    </div>
  );
}
