"use client";
import { useProgress } from "../../foundation/use-progress";
import "../../foundation/tokens.css";
import s from "./progress.module.css";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import type { ComponentPropsWithRef } from "react";
export type ProgressProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "role"
> & {
  value?: number | null;
  min?: number;
  max?: number;
  size?: ControlSize | number;
  label: string;
  showValue?: boolean;
  hideLabel?: boolean;
  tone?: "neutral" | "success" | "danger" | "info";
  formatValue?: (value: number) => string;
  variant?: "solid" | "striped" | "segments";
  segments?: number;
};
export function Progress({
  value,
  min = 0,
  max = 100,
  label,
  size = "md",
  tone,
  showValue,
  hideLabel,
  formatValue,
  variant = "solid",
  segments = 10,
  className,
  ...props
}: ProgressProps) {
  const { attrs, style, busy, surface, percent, custom, digits } = useProgress(
    value,
    min,
    max,
    label,
    formatValue,
  );
  return (
    <div
      {...props}
      data-tone={tone}
      className={[ui.stack, s.root, className].filter(Boolean).join(" ")}
      data-busy={busy}
    >
      {(!hideLabel || (showValue && !busy)) && (
        <div className={ui.line + " " + s.labels}>
          {!hideLabel && (
            <span key={label} className={s.label}>
              {label}
            </span>
          )}
          {showValue && !busy && (
            <span className={s.amount} aria-hidden="true">
              <svg
                width="15"
                height="15"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path pathLength="1" d="m3 8 3.25 3.25L13 4.5" />
              </svg>
              {custom ?? (
                <>
                  <span ref={digits}>{percent}</span>%
                </>
              )}
            </span>
          )}
        </div>
      )}
      <div
        {...attrs}
        ref={surface}
        className={s.track}
        data-variant={variant}
        style={{
          ...style,
          height:
            typeof size === "number" ? size : { sm: 4, md: 6, lg: 10 }[size],
        }}
      >
        <div className={s.fill} />
        {variant === "segments" && (
          <div aria-hidden className={s.dividers}>
            {Array.from(
              { length: Math.max(1, Math.min(200, Math.trunc(segments))) },
              (_, i) => (
                <span key={i} />
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}
