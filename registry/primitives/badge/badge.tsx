"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import s from "./badge.module.css";

import "../../foundation/tokens.css";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { ControlSize } from "../../foundation/field";
import { SmoothFace } from "../../foundation/smooth-face";
export type BadgeProps = ComponentPropsWithRef<"span"> & {
  size?: ControlSize;
  variant?: "soft" | "solid" | "outline" | "surface" | "ghost";
  tone?: "neutral" | "info" | "success" | "warning" | "danger" | "violet";
  shape?: "rounded" | "pill";
  dot?: boolean;
  icon?: ReactNode;
  trailingIcon?: ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
  disabled?: boolean;
  max?: number;
};
export function Badge({
  size = "md",
  variant = "soft",
  tone = "neutral",
  shape = "rounded",
  dot,
  icon,
  trailingIcon,
  onRemove,
  removeLabel,
  children,
  disabled,
  max,
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      {...props}
      className={[s.root, className].filter(Boolean).join(" ")}
      data-tone={tone}
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      aria-disabled={disabled || undefined}
    >
      {shape === "rounded" && <SmoothFace radius="scaled" />}
      {dot && <span className={s.dot} aria-hidden />}
      {icon}
      {children != null && (
        <span className={s.text}>
          {typeof children === "number" && max != null && children > max
            ? max + "+"
            : children}
        </span>
      )}
      {trailingIcon}
      {onRemove && (
        <button
          type="button"
          className={s.remove}
          disabled={disabled}
          aria-label={
            removeLabel ??
            (typeof children === "string" ? "Remove " + children : "Remove")
          }
          onClick={onRemove}
        >
          <HugeiconsIcon
            icon={Cancel01Icon}
            size={12}
            strokeWidth={2}
            aria-hidden
          />
        </button>
      )}
    </span>
  );
}
