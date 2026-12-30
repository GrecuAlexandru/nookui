"use client";
import "../../foundation/tokens.css";
import s from "../../foundation/dialog.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { usePortalTheme } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { AlertDialog as Base } from "radix-ui";
import type { ReactNode, ReactElement, ComponentPropsWithRef } from "react";
import { Button } from "../../primitives/button/button";
export type AlertDialogProps = Omit<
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
  cancelLabel?: string;
  confirmLabel?: string;
  onConfirm?: () => void;
  danger?: boolean;
  busy?: boolean;
};
export function AlertDialog({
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
  cancelLabel = "Cancel",
  confirmLabel = "Continue",
  onConfirm,
  danger,
  busy,
  ...props
}: AlertDialogProps) {
  const [parent, attach] = usePortalTheme();
  return (
    <Base.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
    >
      {trigger && (
        <Base.Trigger asChild ref={attach}>
          {trigger}
        </Base.Trigger>
      )}
      <Base.Portal container={container}>
        <Base.Overlay className={s.backdrop} />
        <Base.Content
          {...props}
          {...(!description && !props["aria-describedby"]
            ? { "aria-describedby": undefined }
            : {})}
          data-size={size}
          data-position={"center"}
          data-nook-theme={theme ?? parent}
          className={[ui.box, s.panel, className].filter(Boolean).join(" ")}
        >
          <SmoothFace radius={16} />
          <div className={s.head}>
            <Base.Title className={s.title}>{title}</Base.Title>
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
          <footer className={s.footer}>
            <Base.Cancel asChild>
              <Button aria-disabled={busy} variant="secondary">
                {cancelLabel}
              </Button>
            </Base.Cancel>
            <Base.Action asChild>
              <Button
                loading={busy}
                variant={danger ? "destructive" : "primary"}
                onClick={onConfirm}
              >
                {confirmLabel}
              </Button>
            </Base.Action>
          </footer>
        </Base.Content>
      </Base.Portal>
    </Base.Root>
  );
}
