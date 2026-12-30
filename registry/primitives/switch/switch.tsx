"use client";
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  motion,
  useSpring,
  useTransform,
  type MotionStyle,
} from "motion/react";
import { presets, useReducedMotion } from "../../foundation/motion";
import { Choice, type ChoiceProps } from "../../foundation/choice";
import { SmoothFace } from "../../foundation/smooth-face";
import s from "./switch.module.css";
export type SwitchProps = ChoiceProps & {
  onIcon?: ReactNode;
  offIcon?: ReactNode;
  track?: "pill" | "rounded" | "slim";
};
export function Switch({
  onIcon,
  offIcon,
  track = "pill",
  ref,
  onChange,
  checked,
  defaultChecked,
  disabled,
  ...props
}: SwitchProps) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!, []);
  const reduced = useReducedMotion();
  const position = useSpring(
    (checked ?? defaultChecked) ? 1 : 0,
    presets.toggle,
  );
  const pressure = useSpring(0, presets.toggle);

  // The leading edge leaves first, even for a tap that's shorter than a frame.
  // A held press keeps the outside edge pinned until release.
  const stretch = useTransform(() => {
    const p = position.get();
    const held = pressure.get();
    return held + (1 - held) * 0.85 * 4 * p * (1 - p);
  });

  useLayoutEffect(() => {
    const node = input.current!;
    const target = node.checked ? 1 : 0;
    if (reduced || node.matches(":disabled")) {
      position.jump(target);
      pressure.jump(0);
    } else {
      position.set(target);
    }
  }, [checked, disabled, reduced, position, pressure]);

  useLayoutEffect(() => {
    const node = input.current!;
    const label = node.closest("label")!;
    const form = node.form;
    const reset = () =>
      queueMicrotask(() => {
        pressure.jump(0);
        position.jump(node.checked ? 1 : 0);
      });
    const press = () => {
      if (!reduced && !node.matches(":disabled")) pressure.set(1);
    };
    const release = () => pressure.set(0);
    const down = (e: PointerEvent) => {
      if (e.button === 0) press();
    };
    const keyDown = (e: KeyboardEvent) => {
      if (e.key === " " && !e.repeat) press();
    };
    const keyUp = (e: KeyboardEvent) => {
      if (e.key === " ") release();
    };
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    label.addEventListener("pointerdown", down, options);
    label.addEventListener("pointerup", release, options);
    label.addEventListener("pointerleave", release, options);
    label.addEventListener("pointercancel", release, options);
    node.addEventListener("keydown", keyDown, options);
    node.addEventListener("keyup", keyUp, options);
    node.addEventListener("blur", release, options);
    window.addEventListener("blur", release, options);
    form?.addEventListener("reset", reset, options);
    return () => listeners.abort();
  }, [position, pressure, reduced, props.form]);

  return (
    <Choice
      {...props}
      kind="switch"
      ref={input}
      checked={checked}
      defaultChecked={defaultChecked}
      disabled={disabled}
      onChange={(event) => {
        if (checked === undefined) {
          const target = event.currentTarget.checked ? 1 : 0;
          if (reduced) position.jump(target);
          else position.set(target);
        }
        onChange?.(event);
      }}
    >
      <span className={s.track} dir={props.dir} data-track={track} aria-hidden>
        {track === "rounded" && <SmoothFace radius="scaled" />}
        <motion.span
          className={s.thumb}
          style={
            { "--progress": position, "--stretch": stretch } as MotionStyle
          }
        >
          {track === "rounded" && <SmoothFace radius="scaled" />}
          <span>{offIcon}</span>
          <span>{onIcon}</span>
        </motion.span>
      </span>
    </Choice>
  );
}
