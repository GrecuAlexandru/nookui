"use client";
import { CloseMark } from "../../foundation/feedback";
import "../../foundation/tokens.css";
import s from "./alert.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import type { ComponentPropsWithRef, ReactNode } from "react";
export type AlertProps = Omit<ComponentPropsWithRef<"div">, "title"> & {
  title?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
  variant?: "soft" | "solid" | "outline" | "surface";
  size?: ControlSize;
};
export function Alert({
  title,
  icon,
  children,
  action,
  onDismiss,
  tone = "neutral",
  variant = "soft",
  size = "md",
  className,
  ...props
}: AlertProps) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      {...props}
      className={[ui.box, ui.enter, s.alert, className]
        .filter(Boolean)
        .join(" ")}
      data-tone={tone}
      data-variant={variant}
      data-size={size}
    >
      <SmoothFace />
      {icon && <span className={s.icon}>{icon}</span>}
      <div className={s.copy}>
        {title && <strong>{title}</strong>}
        {children}
        {action && <div>{action}</div>}
      </div>
      {onDismiss && (
        <button
          className={ui.action}
          aria-label="Dismiss"
          type="button"
          onClick={onDismiss}
        >
          <SmoothFace radius={6} />
          <CloseMark />
        </button>
      )}
    </div>
  );
}
