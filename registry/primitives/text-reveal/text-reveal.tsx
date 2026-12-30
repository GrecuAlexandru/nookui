"use client";
import type { CSSProperties } from "react";
import {
  units,
  cadence,
  type MotionTextProps,
  type TextUnit,
} from "../../foundation/kinetic";
import "../../foundation/tokens.css";
import s from "../../foundation/kinetic.module.css";

export type TextRevealProps = MotionTextProps & {
  unit?: TextUnit;
  direction?: "up" | "down" | "start" | "end";
  variant?: "slide" | "fade" | "scale" | "wipe";
  delay?: number;
  replay?: number | string;
  animate?: boolean;
};
export function TextReveal({
  children,
  variant = "slide",
  direction = "up",
  duration = 300,
  delay = 0,
  stagger = 32,
  className,
  unit = "word",
  size,
  replay = 0,
  animate = true,
  ...props
}: TextRevealProps) {
  const tokens = units(children, unit);
  const horizontal = direction === "start" || direction === "end";
  const offset = direction === "up" || direction === "start" ? ".5em" : "-.5em";
  const total = tokens.filter((t) => t.trim()).length;
  let n = 0;
  return (
    <span
      {...props}
      className={[s.text, className].filter(Boolean).join(" ")}
      data-size={size}
    >
      <span className={s.spoken}>{children}</span>
      <span key={JSON.stringify([children, replay])} aria-hidden>
        {tokens.map((part, index) => {
          if (!part.trim()) return part;
          const style = {
            "--time": Math.max(0, duration) + "ms",
            "--wait": Math.max(0, delay) + cadence(n++, total, stagger) + "ms",
            "--dx":
              variant === "slide" && horizontal
                ? "calc(var(--nook-inline-sign,1) * " + offset + ")"
                : "0em",
            "--dy": variant === "slide" && !horizontal ? offset : "0em",
            "--zoom": variant === "scale" ? 0.93 : 1,
          } as CSSProperties;
          return (
            <span
              key={index}
              className={[
                s.part,
                animate && (variant === "wipe" ? s.wipe : s.appear),
              ]
                .filter(Boolean)
                .join(" ")}
              style={style}
            >
              {part}
            </span>
          );
        })}
      </span>
    </span>
  );
}
