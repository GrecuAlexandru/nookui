"use client";
import w from "../../foundation/workflow.module.css";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  CheckmarkCircle02Icon,
  AlertCircleIcon,
  InformationCircleIcon,
} from "@hugeicons/core-free-icons";
import "../../foundation/tokens.css";
import s from "./toast.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { Toast as Base } from "radix-ui";
import { useState, type ComponentPropsWithRef, type ReactNode } from "react";
export type ToastProps = Omit<
  ComponentPropsWithRef<typeof Base.Root>,
  "title" | "children"
> & {
  title: ReactNode;
  description?: ReactNode;
  action?: string;
  onAction?: () => void;
  icon?: ReactNode;
  size?: ControlSize;
  position?:
    | "top-left"
    | "top"
    | "top-right"
    | "bottom-left"
    | "bottom"
    | "bottom-right";
  swipeDirection?: "up" | "down" | "left" | "right";
  dismissible?: boolean;
  tone?: "neutral" | "success" | "danger" | "info";
  variant?: "surface" | "inverse";
};
export function Toast({
  title,
  description,
  action,
  onAction,
  icon,
  position = "bottom-right",
  swipeDirection = position.endsWith("left") ? "left" : "right",
  size = "md",
  dismissible = true,
  tone = "neutral",
  variant = "surface",
  className,
  open,
  defaultOpen = true,
  onOpenChange,
  ...props
}: ToastProps) {
  const [uncontrolledOpen, setOpen] = useState(defaultOpen);
  const visible = open ?? uncontrolledOpen;
  return (
    <Base.Provider swipeDirection={swipeDirection}>
      <Base.Root
        {...props}
        open={visible}
        onOpenChange={(next) => {
          if (open === undefined) setOpen(next);
          onOpenChange?.(next);
        }}
        className={[ui.box, w.root, w.notice, s.toast, className]
          .filter(Boolean)
          .join(" ")}
        data-tone={tone}
        data-size={size}
        data-variant={variant}
      >
        <SmoothFace radius={14} />
        {icon !== undefined
          ? icon
          : tone !== "neutral" && (
              <span className={tone === "success" ? w.done : w.swap}>
                <HugeiconsIcon
                  size={18}
                  icon={
                    tone === "success"
                      ? CheckmarkCircle02Icon
                      : tone === "danger"
                        ? AlertCircleIcon
                        : InformationCircleIcon
                  }
                />
              </span>
            )}
        <div className={w.copy}>
          <Base.Title className={w.title}>{title}</Base.Title>
          {description && (
            <Base.Description className={w.detail}>
              {description}
            </Base.Description>
          )}
        </div>
        {action && (
          <Base.Action
            altText={action}
            onClick={onAction}
            className={ui.action}
          >
            <SmoothFace radius={7} />
            {action}
          </Base.Action>
        )}
        {dismissible && (
          <Base.Close aria-label="Dismiss" className={ui.action}>
            <SmoothFace radius={7} />
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </Base.Close>
        )}
      </Base.Root>
      <Base.Viewport
        hotkey={visible ? undefined : []}
        className={s.viewport}
        data-position={position}
      />
    </Base.Provider>
  );
}
