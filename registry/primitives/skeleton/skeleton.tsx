"use client";
import "../../foundation/tokens.css";
import s from "./skeleton.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import type { CSSProperties, ComponentPropsWithRef } from "react";
export type SkeletonProps = ComponentPropsWithRef<"div"> & {
  loading?: boolean;
  variant?: "text" | "circle" | "block";
  animation?: "pulse" | "wave" | "none";
  lines?: number;
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
};
export function Skeleton({
  loading = true,
  variant = "text",
  animation = "wave",
  lines = 1,
  width,
  height,
  children,
  style,
  className,
  ...props
}: SkeletonProps) {
  return (
    <div
      {...props}
      aria-busy={loading}
      className={[s.root, className].filter(Boolean).join(" ")}
      style={style}
    >
      {loading
        ? Array.from({ length: variant === "text" ? lines : 1 }, (_, i) => (
            <span
              key={i}
              aria-hidden
              className={s.shape}
              data-animation={animation}
              data-variant={variant}
              style={{
                width:
                  width ??
                  (variant === "circle"
                    ? 40
                    : lines > 1 && i === lines - 1
                      ? "65%"
                      : "100%"),
                height:
                  height ??
                  (variant === "circle"
                    ? (width ?? 40)
                    : variant === "block"
                      ? 88
                      : 12),
              }}
            >
              {variant !== "circle" && (
                <SmoothFace radius={variant === "text" ? 5 : 11} />
              )}
            </span>
          ))
        : children}
    </div>
  );
}
