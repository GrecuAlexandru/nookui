"use client";
import "../../foundation/tokens.css";
import {
  type ReactNode,
  type ComponentPropsWithRef,
  type CSSProperties,
  useRef,
  useLayoutEffect,
  useState,
} from "react";
import { type ControlSize } from "../../foundation/field";
import { SmoothFace } from "../../foundation/smooth-face";
import s from "./toast-stack.module.css";
import w from "../../foundation/workflow.module.css";
import { Button } from "../../primitives/button/button";
import { Toast as Base } from "radix-ui";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CheckmarkCircle02Icon,
  AlertCircleIcon,
  InformationCircleIcon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
export type StackToast = {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  tone?: "neutral" | "success" | "danger" | "info";
  icon?: ReactNode;
  duration?: number;
  action?: { label: string; onClick: () => void };
  dismissible?: boolean;
};
export type ToastStackProps = Omit<
  ComponentPropsWithRef<typeof Base.Viewport>,
  "children" | "onChange" | "defaultValue"
> & {
  value?: readonly StackToast[];
  defaultValue?: readonly StackToast[];
  onChange?: (toasts: StackToast[]) => void;
  onDismiss?: (id: string) => void;
  size?: ControlSize;
  duration?: number;
  limit?: number;
  variant?: "stack" | "list";
  position?:
    "inline" | "bottom-left" | "bottom-right" | "top-left" | "top-right";
};
export function ToastStack({
  value,
  defaultValue = [],
  onChange,
  onDismiss,
  size = "md",
  duration = 5000,
  limit = 4,
  variant = "stack",
  position = "bottom-right",
  className,
  ...props
}: ToastStackProps) {
  const [local, set] = useState(defaultValue),
    items = value ?? local,
    visible = items.slice(0, Math.max(1, limit)),
    expanded = variant === "list",
    pending = useRef(new Set<string>());
  useLayoutEffect(() => {
    pending.current.clear();
  }, [items]);
  function dismiss(id: string) {
    pending.current.add(id);
    const next = items.filter((t) => !pending.current.has(t.id));
    set(next);
    onDismiss?.(id);
    onChange?.(next);
  }
  return (
    <Base.Provider
      duration={duration || Infinity}
      swipeDirection={position.endsWith("left") ? "left" : "right"}
    >
      {visible.map((toast, i) => (
        <Base.Root
          key={toast.id}
          open
          duration={(toast.duration ?? duration) || Infinity}
          onOpenChange={(v) => {
            if (!v) dismiss(toast.id);
          }}
          data-depth={i}
          data-tone={toast.tone ?? "neutral"}
          className={[w.panel, w.notice, s.toast].join(" ")}
          style={
            {
              "--depth": i,
              order: i,
              zIndex: visible.length - i,
            } as CSSProperties
          }
        >
          <SmoothFace radius={14} />
          <span
            key={toast.tone}
            className={toast.tone === "success" ? w.done : w.swap}
          >
            {toast.icon ?? (
              <HugeiconsIcon
                size={18}
                icon={
                  toast.tone === "success"
                    ? CheckmarkCircle02Icon
                    : toast.tone === "danger"
                      ? AlertCircleIcon
                      : InformationCircleIcon
                }
              />
            )}
          </span>
          <div className={w.copy}>
            <Base.Title className={w.title}>{toast.title}</Base.Title>
            {toast.description && (
              <Base.Description className={w.detail}>
                {toast.description}
              </Base.Description>
            )}
          </div>
          {toast.action && (
            <Base.Action altText={toast.action.label} asChild>
              <Button
                size="sm"
                variant="soft"
                onClick={(e) => {
                  e.preventDefault();
                  dismiss(toast.id);
                  toast.action?.onClick();
                }}
              >
                {toast.action.label}
              </Button>
            </Base.Action>
          )}
          {toast.dismissible !== false && (
            <Base.Close asChild>
              <Button
                className={w.action}
                size="sm"
                variant="ghost"
                iconOnly
                aria-label="Dismiss"
              >
                <HugeiconsIcon icon={Cancel01Icon} />
              </Button>
            </Base.Close>
          )}
        </Base.Root>
      ))}
      <Base.Viewport
        data-nook-scroll=""
        {...props}
        className={[w.root, s.viewport, className].join(" ")}
        data-size={size}
        data-position={position}
        data-expanded={expanded}
      />
    </Base.Provider>
  );
}
