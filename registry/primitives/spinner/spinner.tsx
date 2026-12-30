"use client";
import "../../foundation/tokens.css";
import s from "./spinner.module.css";
import { type ControlSize } from "../../foundation/field";
import type { ComponentPropsWithRef } from "react";
export type SpinnerProps = ComponentPropsWithRef<"span"> & {
  size?: ControlSize | number;
  variant?: "ring" | "dots" | "bars" | "orbit" | "spokes" | "ripple" | "tiles";
  label?: string;
};
export function Spinner({
  size = "md",
  variant = "ring",
  label = "Loading",
  className,
  style,
  ...props
}: SpinnerProps) {
  const d = typeof size === "number" ? size : { sm: 14, md: 20, lg: 30 }[size];
  return (
    <span
      role="status"
      aria-label={label}
      {...props}
      className={[s.root, className].filter(Boolean).join(" ")}
      data-variant={variant}
      style={{
        height: d,
        width: variant === "dots" || variant === "bars" ? d * 1.5 : d,
        fontSize: d,
        ...style,
      }}
    >
      {variant === "orbit" ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2.5"
          aria-hidden
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            pathLength="100"
            strokeDasharray="64 36"
          />
        </svg>
      ) : variant === "spokes" ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2.45"
          aria-hidden
        >
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              d="M12 2V6"
              transform={"rotate(" + i * 36 + " 12 12)"}
              opacity={0.18 + i * 0.09}
              style={{ animationDelay: i * 86 - 860 + "ms" }}
            />
          ))}
        </svg>
      ) : variant === "ripple" ? (
        <>
          <span />
          <span />
        </>
      ) : variant === "tiles" ? (
        <>
          <span />
          <span />
          <span />
          <span />
        </>
      ) : (
        variant !== "ring" &&
        [0, 1, 2].map((i) => (
          <i key={i} style={{ animationDelay: i * 110 + "ms" }} />
        ))
      )}
    </span>
  );
}
