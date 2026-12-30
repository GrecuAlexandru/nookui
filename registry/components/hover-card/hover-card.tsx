"use client";
import "../../foundation/tokens.css";
import {
  type ReactElement,
  type ComponentPropsWithRef,
  useRef,
  useEffect,
  useState,
} from "react";
import { type ControlSize } from "../../foundation/field";
import { SmoothFace } from "../../foundation/smooth-face";
import { usePortalTheme } from "../../foundation/use-control";
import s from "./hover-card.module.css";
import w from "../../foundation/workflow.module.css";
import overlay from "../../foundation/overlay.module.css";
import { Popover as Base } from "radix-ui";
export type HoverCardProps = Omit<
  ComponentPropsWithRef<typeof Base.Content>,
  "asChild"
> & {
  trigger: ReactElement;
  label: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  openDelay?: number;
  closeDelay?: number;
  disabled?: boolean;
  size?: ControlSize;
  theme?: "light" | "dark";
  container?: HTMLElement;
  arrow?: boolean;
};
export function HoverCard({
  trigger,
  label,
  open,
  defaultOpen = false,
  onOpenChange,
  openDelay = 180,
  closeDelay = 150,
  disabled,
  size = "md",
  theme,
  container,
  arrow,
  children,
  className,
  sideOffset = 7,
  collisionPadding = 12,
  onPointerEnter,
  onPointerLeave,
  onFocusCapture,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: HoverCardProps) {
  const [parent, attach] = usePortalTheme(),
    [shown, set] = useState(defaultOpen),
    visible = !disabled && (open ?? shown);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    pinned = useRef(false),
    keyboard = useRef(false);
  function stop() {
    clearTimeout(timer.current);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  function toggle(next: boolean) {
    stop();
    if (disabled && next) return;
    if (!next) pinned.current = false;
    set(next);
    onOpenChange?.(next);
  }
  function schedule(next: boolean) {
    stop();
    if (!pinned.current && next !== visible && !disabled)
      timer.current = setTimeout(
        () => toggle(next),
        next ? openDelay : closeDelay,
      );
  }
  return (
    <Base.Root
      open={visible}
      onOpenChange={(next) => {
        if (!pinned.current && visible && !next) {
          pinned.current = true;
          stop();
          return;
        }
        toggle(next);
      }}
    >
      <Base.Trigger
        asChild
        ref={attach}
        disabled={disabled}
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch") schedule(true);
        }}
        onPointerLeave={() => schedule(false)}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) schedule(true);
        }}
        onBlur={() => schedule(false)}
        onClick={(e) => {
          stop();
          keyboard.current = e.detail === 0;
          if (!visible) pinned.current = true;
        }}
      >
        {trigger}
      </Base.Trigger>
      <Base.Portal container={container}>
        <Base.Content
          {...props}
          aria-label={label}
          data-size={size}
          data-nook-theme={theme ?? parent}
          collisionPadding={collisionPadding}
          sideOffset={sideOffset}
          className={[overlay.panel, w.root, s.panel, className].join(" ")}
          onPointerEnter={(e) => {
            stop();
            onPointerEnter?.(e);
          }}
          onPointerLeave={(e) => {
            if (!e.currentTarget.contains(document.activeElement))
              schedule(false);
            onPointerLeave?.(e);
          }}
          onFocusCapture={(e) => {
            stop();
            pinned.current = true;
            onFocusCapture?.(e);
          }}
          onOpenAutoFocus={(e) => {
            onOpenAutoFocus?.(e);
            if (!keyboard.current) e.preventDefault();
          }}
          onCloseAutoFocus={(e) => {
            onCloseAutoFocus?.(e);
            if (!keyboard.current) e.preventDefault();
            keyboard.current = false;
          }}
          onEscapeKeyDown={(e) => {
            pinned.current = true;
            props.onEscapeKeyDown?.(e);
          }}
          onInteractOutside={(e) => {
            pinned.current = true;
            props.onInteractOutside?.(e);
          }}
        >
          <SmoothFace />
          <div data-nook-scroll="" className={s.scroll}>
            {children}
          </div>
          {arrow && <Base.Arrow className={overlay.arrow} />}
        </Base.Content>
      </Base.Portal>
    </Base.Root>
  );
}
