"use client";
import {
  useState,
  useRef,
  useLayoutEffect,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { motion, useMotionValue, useTransform, animate } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { useValue } from "../../foundation/content";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import clip from "../../foundation/smooth.module.css";
import s from "./image-compare.module.css";

export type ImageCompareProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  before: ReactNode;
  after: ReactNode;
  labels?: readonly [string, string] | false;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  onCommit?: (value: number) => void;
  orientation?: "horizontal" | "vertical";
  size?: ControlSize;
  aspectRatio?: string;
  step?: number;
  disabled?: boolean;
  readOnly?: boolean;
  label?: string;
};
const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function ImageCompare({
  before,
  after,
  labels = ["Before", "After"],
  label = "Before and after",
  value,
  defaultValue = 50,
  onChange,
  onCommit,
  orientation = "horizontal",
  size = "md",
  aspectRatio = "3 / 2",
  step = 1,
  disabled,
  readOnly,
  className = "",
  style,
  ...props
}: ImageCompareProps) {
  const [state, change] = useValue(value, defaultValue, onChange),
    position = clamp(state);
  const vertical = orientation === "vertical",
    locked = disabled || readOnly;
  const pointer = useRef<{
    id: number;
    x: number;
    y: number;
    pending: boolean;
    offset: number;
    value: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const progress = useMotionValue(position),
    reduced = useReducedMotion();
  const crop = useTransform(progress, (v) =>
    vertical
      ? "inset(0 0 " + (100 - v) + "% 0)"
      : "inset(0 " + (100 - v) + "% 0 0)",
  );
  const split = useTransform(progress, (v) => v + "%");
  const handlePosition = useTransform(
    progress,
    (v) =>
      "clamp(calc(var(--h)/2 + 5px), " +
      v +
      "%, calc(100% - var(--h)/2 - 5px))",
  );
  const first = useTransform(progress, [8, 36], [0, 1]),
    second = useTransform(progress, [64, 92], [1, 0]);
  useLayoutEffect(() => {
    // Pointer movement writes fractional positions directly. Parent updates
    // and snaps only take over after the gesture releases.
    if (dragging) return;
    if (reduced) {
      progress.jump(position);
      return;
    }
    const control = animate(
      progress,
      position,
      transitionFor("indicator", reduced),
    );
    return () => control.stop();
  }, [position, dragging, reduced, progress]);
  function relative(el: HTMLElement, x: number, y: number) {
    const rect = el.getBoundingClientRect();
    return vertical
      ? (100 * (y - rect.top)) / rect.height
      : (100 * (el.matches(":dir(rtl)") ? rect.right - x : x - rect.left)) /
          rect.width;
  }
  function update(raw: number) {
    const delta = Math.max(0.01, step);
    const next =
      raw >= 100
        ? 100
        : clamp(Number((Math.round(raw / delta) * delta).toFixed(4)));
    const gesture = pointer.current;
    if (next !== (gesture?.value ?? position)) {
      if (gesture) gesture.value = next;
      change(next);
    }
    return next;
  }
  function follow(e: React.PointerEvent<HTMLDivElement>, release = false) {
    const gesture = pointer.current;
    if (!gesture || gesture.id !== e.pointerId || locked) return;
    if (gesture.pending) {
      const along = Math.abs(
        vertical ? e.clientY - gesture.y : e.clientX - gesture.x,
      );
      const across = Math.abs(
        vertical ? e.clientX - gesture.x : e.clientY - gesture.y,
      );
      if (!release && Math.max(along, across) < 5) return;
      if (across > along && across > 5) {
        cancel();
        return;
      }
      gesture.pending = false;
      setDragging(true);
    }
    const raw = clamp(
      relative(e.currentTarget, e.clientX, e.clientY) - gesture.offset,
    );
    progress.jump(raw);
    const next = update(raw);
    if (release) onCommit?.(next);
  }
  function cancel() {
    pointer.current = null;
    setDragging(false);
  }
  return (
    <div
      {...props}
      className={[ui.box, s.frame, className].join(" ")}
      data-size={size}
      data-axis={orientation}
      data-disabled={!!disabled}
      style={{ aspectRatio, ...style }}
    >
      <div className={s.view + " " + clip.clip}>
        <div className={s.picture}>{after}</div>
        <motion.div className={s.picture} style={{ clipPath: crop }}>
          {before}
        </motion.div>
        {labels && (
          <>
            <motion.span className={s.label} style={{ opacity: first }}>
              <SmoothFace radius={6} />
              {labels[0]}
            </motion.span>
            <motion.span
              className={s.label + " " + s.end}
              style={{ opacity: second }}
            >
              <SmoothFace radius={6} />
              {labels[1]}
            </motion.span>
          </>
        )}
        <div
          role="slider"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={position}
          aria-valuetext={position + "% " + (labels ? labels[0] : "before")}
          aria-orientation={orientation}
          aria-disabled={disabled}
          aria-readonly={readOnly}
          tabIndex={disabled ? -1 : 0}
          className={s.slider}
          onPointerDown={(e) => {
            if (locked || e.button !== 0 || !e.isPrimary) return;
            const el = e.currentTarget;
            el.focus({ preventScroll: true });
            el.setPointerCapture(e.pointerId);
            const raw = relative(el, e.clientX, e.clientY);
            const handle = (e.target as Element).closest("[data-handle]");
            const pending = !handle && e.pointerType === "touch";
            pointer.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              pending,
              offset: handle ? raw - progress.get() : 0,
              value: position,
            };
            if (!pending) {
              setDragging(true);
              if (!handle) follow(e);
            }
          }}
          onPointerMove={(e) => follow(e)}
          onPointerUp={(e) => {
            if (pointer.current?.id !== e.pointerId) return;
            follow(e, true);
            cancel();
          }}
          onLostPointerCapture={(e) => {
            if (pointer.current?.id === e.pointerId) cancel();
          }}
          onPointerCancel={(e) => {
            if (pointer.current?.id === e.pointerId) cancel();
          }}
          onKeyDown={(e) => {
            if (locked) return;
            const by = Math.max(0.01, step) * (e.shiftKey ? 10 : 1);
            const across =
              !vertical && e.currentTarget.matches(":dir(rtl)") ? -by : by;
            const moves: Record<string, number> = {
              Home: 0,
              End: 100,
              ArrowRight: position + across,
              ArrowLeft: position - across,
              ArrowUp: position + (vertical ? -by : by),
              ArrowDown: position + (vertical ? by : -by),
              PageUp: position + 10,
              PageDown: position - 10,
            };
            if (Object.hasOwn(moves, e.key)) {
              e.preventDefault();
              const next = update(moves[e.key]!);
              onCommit?.(next);
            }
          }}
        >
          <motion.span
            aria-hidden
            className={s.divider}
            style={vertical ? { top: split } : { left: split }}
          />
          <motion.span
            data-handle=""
            aria-hidden
            className={s.handle}
            style={
              vertical ? { top: handlePosition } : { left: handlePosition }
            }
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={13} />
            <HugeiconsIcon icon={ArrowRight01Icon} size={13} />
          </motion.span>
        </div>
      </div>
    </div>
  );
}
