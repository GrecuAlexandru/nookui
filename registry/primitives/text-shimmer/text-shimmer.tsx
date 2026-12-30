"use client";
import {
  useEffect,
  useImperativeHandle,
  useRef,
  type CSSProperties,
} from "react";
import type { MotionTextProps } from "../../foundation/kinetic";
import "../../foundation/tokens.css";
import k from "../../foundation/kinetic.module.css";
import s from "./text-shimmer.module.css";

export type TextShimmerProps = Omit<MotionTextProps, "stagger"> & {
  active?: boolean;
  repeat?: number | "infinite";
  direction?: "forward" | "reverse";
  highlight?: string;
  band?: number;
};
export function TextShimmer({
  children,
  ref,
  size,
  className,
  style,
  active = true,
  duration = 1700,
  repeat = "infinite",
  direction = "forward",
  highlight,
  band = 1.5,
  ...props
}: TextShimmerProps) {
  const node = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => node.current!, []);
  useEffect(() => {
    const el = node.current!;
    if (!active) return;
    let visible = true;
    function sync() {
      el.style.animationPlayState =
        visible && !document.hidden ? "running" : "paused";
    }
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            visible = entries.at(-1)?.isIntersecting ?? true;
            sync();
          });
    observer?.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [active]);
  return (
    <span
      ref={node}
      className={[k.text, s.shimmer, className].filter(Boolean).join(" ")}
      {...props}
      data-size={size}
      data-active={active && duration > 0}
      data-direction={direction}
      style={
        {
          "--band": Math.max(0.1, band) + "em",
          "--shine": highlight,
          "--time": duration + "ms",
          "--repeat": typeof repeat === "number" ? Math.max(0, repeat) : repeat,
          ...style,
        } as CSSProperties
      }
    >
      <span key={children}>{children}</span>
    </span>
  );
}
