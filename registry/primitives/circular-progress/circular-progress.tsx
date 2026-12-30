"use client";
import { useProgress } from "../../foundation/use-progress";
import "../../foundation/tokens.css";
import s from "./circular-progress.module.css";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import type { ComponentPropsWithRef, ReactNode } from "react";
export type CircularProgressProps = Omit<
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
  strokeWidth?: number;
  variant?: "ring" | "gauge";
  children?: ReactNode;
};
export function CircularProgress({
  value,
  min = 0,
  max = 100,
  label,
  size = "md",
  tone,
  showValue,
  hideLabel,
  formatValue,
  strokeWidth = 4,
  variant = "ring",
  children,
  className,
  ...props
}: CircularProgressProps) {
  const { attrs, style, busy, surface, percent, custom, digits } = useProgress(
    value,
    min,
    max,
    label,
    formatValue,
  );
  const d = typeof size === "number" ? size : { sm: 48, md: 80, lg: 112 }[size];
  const stroke = Math.max(0.5, Math.min(24, strokeWidth));
  const gauge = variant === "gauge" && !busy;
  return (
    <div
      {...props}
      data-tone={tone}
      className={[ui.stack, s.root, className].filter(Boolean).join(" ")}
      data-busy={busy}
    >
      <div
        {...attrs}
        ref={surface}
        className={s.ring}
        data-gauge={gauge}
        style={{
          ...style,
          width: d,
          height: gauge ? d * 0.88 : d,
          fontSize: Math.max(10, d * 0.225),
        }}
      >
        <svg
          width={d}
          height={d}
          viewBox="0 0 56 56"
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          aria-hidden
        >
          <circle
            className={s.track}
            cx={28}
            cy={28}
            r={28 - stroke / 2 - 0.5}
            pathLength="100"
          />
          <circle
            className={s.fill}
            cx={28}
            cy={28}
            r={28 - stroke / 2 - 0.5}
            pathLength="100"
          />
        </svg>
        <div className={s.center}>
          {children ??
            (showValue && !busy && (
              <span aria-hidden className={s.readout}>
                {custom ?? (
                  <>
                    <span ref={digits}>{percent}</span>
                    <span className={s.unit}>%</span>
                  </>
                )}
              </span>
            ))}
        </div>
      </div>
      {!hideLabel && (
        <span key={label} className={s.label}>
          {label}
        </span>
      )}
    </div>
  );
}
