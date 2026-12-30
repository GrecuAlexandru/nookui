"use client";
import type { CSSProperties, ComponentPropsWithRef } from "react";
import "../../foundation/tokens.css";
import { useFitWidth } from "../../foundation/fit-width";
import s from "./status-dot.module.css";
type Shape = "dot" | "ring" | "bar" | "moon" | "diamond";
type Tone = "neutral" | "success" | "danger" | "warning" | "info";
const presets: Record<string, [Tone, Shape]> = {
  online: ["success", "dot"],
  offline: ["neutral", "ring"],
  busy: ["danger", "bar"],
  away: ["warning", "moon"],
  degraded: ["warning", "diamond"],
  connecting: ["neutral", "ring"],
};
export type StatusDotProps = Omit<ComponentPropsWithRef<"span">, "children"> & {
  status: string;
  label?: string;
  showLabel?: boolean;
  tone?: Tone;
  shape?: Shape;
  size?: "sm" | "md" | "lg";
  /** Disable every visual transition, including the live halo. */
  animated?: boolean;
  /** Override the online/connecting halo without disabling transitions. */
  pulse?: boolean;
  announce?: boolean;
};
export function StatusDot({
  status,
  label = status.charAt(0).toUpperCase() + status.slice(1),
  tone,
  shape,
  showLabel = true,
  size = "md",
  animated = true,
  pulse = status === "online" || status === "connecting",
  announce,
  color,
  style,
  className,
  ...props
}: StatusDotProps) {
  const measure = useFitWidth(animated ? "content" : "fill");
  const preset = Object.hasOwn(presets, status) ? presets[status] : undefined;
  return (
    <span
      role={announce ? "status" : showLabel ? undefined : "img"}
      aria-label={!showLabel ? label : undefined}
      {...props}
      className={[s.root, className].join(" ")}
      data-size={size}
      data-animated={animated}
      data-tone={tone ?? preset?.[0] ?? "neutral"}
      style={{ ...style, "--custom": color } as CSSProperties}
    >
      <span
        aria-hidden
        key={status}
        className={s.mark}
        data-shape={shape ?? preset?.[1] ?? "dot"}
        data-pulse={pulse && animated}
      />
      {showLabel && (
        <span className={s.slot}>
          <span ref={measure}>
            <span key={label} className={s.label}>
              {label}
            </span>
          </span>
        </span>
      )}
    </span>
  );
}
