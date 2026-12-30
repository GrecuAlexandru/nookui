"use client";
import "../../foundation/tokens.css";
import s from "./separator.module.css";
import { type ControlSize } from "../../foundation/field";
import type { ComponentPropsWithRef } from "react";
export type SeparatorProps = ComponentPropsWithRef<"div"> & {
  orientation?: "vertical" | "horizontal";
  decorative?: boolean;
  variant?: "solid" | "dashed" | "dotted";
  align?: "start" | "center" | "end";
  size?: ControlSize;
};
export function Separator({
  orientation = "horizontal",
  decorative = false,
  align = "center",
  size = "md",
  variant = "solid",
  children,
  className,
  ...props
}: SeparatorProps) {
  return (
    <div
      role={decorative ? "presentation" : "separator"}
      aria-orientation={decorative ? undefined : orientation}
      {...props}
      className={[s.line, className].filter(Boolean).join(" ")}
      data-size={size}
      data-orientation={orientation}
      data-variant={variant}
      data-align={align}
    >
      {children}
    </div>
  );
}
