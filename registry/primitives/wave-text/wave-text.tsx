"use client";
import { useRef, useImperativeHandle, useEffect, useEffectEvent } from "react";
import { units, cadence, type MotionTextProps } from "../../foundation/kinetic";
import { useReducedMotion } from "../../foundation/motion";
import "../../foundation/tokens.css";
import s from "../../foundation/kinetic.module.css";

export type WaveTextProps = MotionTextProps & {
  trigger?: "in-view" | "pointer" | "both" | "manual";
  replay?: number | string;
  amplitude?: number;
  variant?: "lift" | "tilt" | "pulse";
  direction?: "forward" | "reverse" | "center";
  unit?: "letter" | "word";
  highlight?: string;
};
export function WaveText({
  ref,
  children,
  trigger = "both",
  variant = "lift",
  direction = "forward",
  unit = "letter",
  highlight,
  amplitude = 0.25,
  replay = 0,
  duration = 420,
  stagger = 24,
  size,
  className,
  onPointerEnter,
  onPointerDown,
  onFocus,
  ...props
}: WaveTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const animations = useRef<Animation[]>([]);
  useImperativeHandle(ref, () => root.current!, []);
  function play(clientX?: number) {
    const el = root.current;
    if (!el || reduced || duration <= 0 || !el.animate) return;
    const faces = Array.from(el.querySelectorAll<HTMLElement>("[data-wave]"));
    const style = getComputedStyle(el);
    const easing = style.getPropertyValue("--nook-smooth").trim() || "ease-out";
    const box = el.getBoundingClientRect();
    const fraction =
      clientX === undefined
        ? 0
        : Math.min(
            1,
            Math.max(0, (clientX - box.left) / Math.max(1, box.width)),
          );
    const from =
      clientX !== undefined
        ? style.direction === "rtl"
          ? 1 - fraction
          : fraction
        : direction === "forward"
          ? 0
          : direction === "reverse"
            ? 1
            : 0.5;
    const peak =
      variant === "tilt"
        ? "rotate(-9deg) translateY(" + -amplitude * 0.6 + "em)"
        : variant === "pulse"
          ? "scale(" + (1 + amplitude * 0.5) + ")"
          : "translateY(" + -amplitude + "em)";
    const start = faces.map((face) => getComputedStyle(face).transform);
    animations.current.forEach((a) => a.cancel());
    animations.current = faces.map((face, i) =>
      face.animate(
        [
          { transform: start[i], easing },
          {
            transform: peak,
            color: highlight ?? style.color,
            offset: 0.46,
            easing,
          },
          { transform: "none", color: style.color },
        ],
        {
          duration,
          delay: cadence(
            Math.abs(i - from * (faces.length - 1)),
            faces.length,
            stagger,
            320,
          ),
          fill: "backwards",
        },
      ),
    );
  }
  const sweep = useEffectEvent(() => play());
  const previous = useRef(replay);
  useEffect(() => {
    const el = root.current!;
    const running = animations.current;
    if (reduced) {
      previous.current = replay;
      running.forEach((a) => a.cancel());
      return;
    }
    const changed = previous.current !== replay;
    previous.current = replay;
    if (changed) sweep();
    if (
      changed ||
      trigger === "manual" ||
      trigger === "pointer" ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        sweep();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced, replay, children, trigger]);
  const interactive = trigger === "pointer" || trigger === "both";
  return (
    <span
      ref={root}
      {...props}
      data-size={size}
      className={[s.text, className].filter(Boolean).join(" ")}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (interactive && e.pointerType !== "touch" && !e.defaultPrevented)
          play(e.clientX);
      }}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (interactive && e.pointerType === "touch" && !e.defaultPrevented)
          play(e.clientX);
      }}
      onFocus={(e) => {
        onFocus?.(e);
        if (interactive && !e.defaultPrevented) play();
      }}
    >
      <span className={s.spoken}>{children}</span>
      <span aria-hidden>
        {units(children, unit).map((token, i) =>
          token.trim() ? (
            <span key={i} className={s.part} data-wave="">
              {token}
            </span>
          ) : (
            token
          ),
        )}
      </span>
    </span>
  );
}
