"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";

import "../../foundation/tokens.css";
import s from "../../foundation/dialog.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { usePortalTheme } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { Dialog as Base } from "radix-ui";
import type { ReactNode, ReactElement, ComponentPropsWithRef } from "react";
export type DialogProps = Omit<
  ComponentPropsWithRef<typeof Base.Content>,
  "title" | "children" | "asChild"
> & {
  trigger?: ReactElement;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (v: boolean) => void;
  size?: ControlSize | "full";
  theme?: "light" | "dark";
  container?: HTMLElement;
  footer?: ReactNode;
  backdropClassName?: string;
  side?: "center" | "left" | "right" | "top" | "bottom";
  flush?: boolean;
  showClose?: boolean;
  modal?: boolean;
};
export function Dialog({
  trigger,
  title,
  description,
  children,
  open,
  defaultOpen,
  onOpenChange,
  size = "md",
  theme,
  container,
  className,
  backdropClassName,
  footer,
  side = "center",
  flush = false,
  showClose = true,
  modal,
  ...props
}: DialogProps) {
  const [parent, attach] = usePortalTheme();
  return (
    <Base.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      modal={modal}
    >
      {trigger && (
        <Base.Trigger asChild ref={attach}>
          {trigger}
        </Base.Trigger>
      )}
      <Base.Portal container={container}>
        <Base.Overlay
          className={[s.backdrop, backdropClassName].filter(Boolean).join(" ")}
          data-drawer={side !== "center" || undefined}
        />
        <Base.Content
          {...props}
          {...(!description && !props["aria-describedby"]
            ? { "aria-describedby": undefined }
            : {})}
          data-size={size}
          data-position={side}
          data-flush={(flush && side !== "center") || undefined}
          data-nook-theme={theme ?? parent}
          className={[ui.box, s.panel, className].filter(Boolean).join(" ")}
        >
          <SmoothFace radius={flush && side !== "center" ? 0 : 16} />
          <div className={s.head}>
            <Base.Title className={s.title}>{title}</Base.Title>
            {showClose && (
              <Base.Close aria-label="Close" className={ui.action}>
                <SmoothFace radius={7} />
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  size={16}
                  strokeWidth={1.6}
                  aria-hidden
                />
              </Base.Close>
            )}
          </div>
          {description && (
            <Base.Description className={s.description}>
              {description}
            </Base.Description>
          )}
          {children && (
            <div data-nook-scroll="" className={s.body}>
              {children}
            </div>
          )}
          {footer && <footer className={s.footer}>{footer}</footer>}
        </Base.Content>
      </Base.Portal>
    </Base.Root>
  );
}
export const DialogClose = Base.Close;
