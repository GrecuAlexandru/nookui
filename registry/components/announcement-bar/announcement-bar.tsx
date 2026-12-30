"use client";
import "../../foundation/tokens.css";
import {
  type ReactNode,
  type ComponentPropsWithRef,
  useEffect,
  useState,
  useCallback,
} from "react";
import { type ControlSize } from "../../foundation/field";
import { useReducedMotion } from "../../foundation/motion";
import s from "./announcement-bar.module.css";
import w from "../../foundation/workflow.module.css";
import { Button } from "../../primitives/button/button";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  ArrowRight02Icon,
  ArrowLeft01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
export type Announcement = {
  id: string;
  message: ReactNode;
  icon?: ReactNode;
  action?: { label: string; onClick: () => void };
};
export type AnnouncementBarProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "onChange" | "defaultValue"
> & {
  messages: readonly Announcement[];
  label?: string;
  size?: ControlSize;
  variant?: "outline" | "soft" | "inverse" | "pixels" | "gradient" | "grid";
  value?: number;
  defaultValue?: number;
  onChange?: (index: number) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  dismissible?: boolean;
  interval?: number;
  disabled?: boolean;
  controls?: boolean;
};
export function AnnouncementBar({
  messages,
  label = "Announcements",
  size = "md",
  variant = "outline",
  value,
  defaultValue = 0,
  onChange,
  open,
  defaultOpen = true,
  onOpenChange,
  dismissible = true,
  interval = 0,
  disabled,
  controls = true,
  className,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: AnnouncementBarProps) {
  const [local, set] = useState(defaultValue),
    [show, display] = useState(defaultOpen),
    [direction, turn] = useState(1),
    [hover, enter] = useState(false),
    [focus, track] = useState(false),
    [paused, pause] = useState(false),
    reduce = useReducedMotion();
  const length = messages.length,
    index = Math.min(length - 1, Math.max(0, value ?? local)),
    message = messages[index],
    visible = open ?? show,
    auto = interval > 0 && length > 1 && !reduce;
  const move = useCallback(
    (step: number) => {
      const next = (index + step + length) % length;
      set(next);
      turn(step);
      onChange?.(next);
    },
    [index, length, onChange],
  );
  useEffect(() => {
    if (!visible || !auto || hover || focus || disabled || paused) return;
    const timer = setTimeout(() => move(1), Math.max(2000, interval));
    return () => clearTimeout(timer);
  }, [auto, visible, hover, focus, disabled, paused, interval, move]);
  if (!visible || !message) return null;
  return (
    <div
      role="region"
      aria-label={label}
      {...props}
      className={[w.root, s.bar, className].join(" ")}
      data-size={size}
      data-variant={variant}
      data-disabled={disabled}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") enter(true);
        onPointerEnter?.(e);
      }}
      onPointerLeave={(e) => {
        enter(false);
        onPointerLeave?.(e);
      }}
      onFocus={(e) => {
        track(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) track(false);
        onBlur?.(e);
      }}
    >
      <div className={s.body} data-multiple={length > 1 && (controls || auto)}>
        <div className={s.line} aria-live={auto && !paused ? "off" : "polite"}>
          <div
            className={s.message}
            key={message.id}
            data-reverse={direction < 0}
          >
            <span className={s.text}>
              {message.icon}
              <span>{message.message}</span>
            </span>
            {message.action && (
              <Button
                size="sm"
                variant="ghost"
                className={s.link}
                disabled={disabled}
                onClick={message.action.onClick}
              >
                {message.action.label}
                <HugeiconsIcon aria-hidden icon={ArrowRight02Icon} size={14} />
              </Button>
            )}
          </div>
        </div>
        {(auto || (controls && length > 1) || dismissible) && (
          <div className={w.tools + " " + s.controls}>
            {auto && (
              <Button
                disabled={disabled}
                variant="ghost"
                size="sm"
                onClick={() => pause(!paused)}
              >
                {paused ? "Play" : "Pause"}
              </Button>
            )}
            {controls && length > 1 && (
              <>
                <Button
                  disabled={disabled}
                  variant="ghost"
                  iconOnly
                  aria-label="Previous announcement"
                  className={w.action}
                  onClick={() => move(-1)}
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} />
                </Button>
                <span className={w.time}>
                  {index + 1} / {length}
                </span>
                <Button
                  disabled={disabled}
                  variant="ghost"
                  iconOnly
                  aria-label="Next announcement"
                  className={w.action}
                  onClick={() => move(1)}
                >
                  <HugeiconsIcon icon={ArrowRight01Icon} />
                </Button>
              </>
            )}
            {dismissible && (
              <Button
                variant="ghost"
                className={w.action}
                iconOnly
                disabled={disabled}
                aria-label="Dismiss announcement"
                onClick={() => {
                  display(false);
                  onOpenChange?.(false);
                }}
              >
                <HugeiconsIcon icon={Cancel01Icon} />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
