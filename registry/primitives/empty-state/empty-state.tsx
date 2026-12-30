"use client";
import "../../foundation/tokens.css";
import s from "./empty-state.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import type { ComponentPropsWithRef, ReactNode } from "react";
export type EmptyStateProps = Omit<ComponentPropsWithRef<"div">, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  variant?: "plain" | "outline" | "soft" | "dashed";
  align?: "start" | "center";
  size?: ControlSize;
};
export function EmptyState({
  title,
  icon,
  description,
  actions,
  children,
  align = "center",
  size = "md",
  variant = "plain",
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      {...props}
      data-variant={variant}
      data-align={align}
      data-size={size}
      className={[ui.box, ui.enter, s.empty, className]
        .filter(Boolean)
        .join(" ")}
    >
      <SmoothFace />
      {icon && <span className={s.icon}>{icon}</span>}
      <strong>{title}</strong>
      {description && <div className={s.copy}>{description}</div>}
      {children}
      {actions && <div className={s.actions}>{actions}</div>}
    </div>
  );
}
