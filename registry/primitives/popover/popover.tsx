"use client";
import "../../foundation/tokens.css";
import s from "./popover.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { usePortalTheme } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import overlay from "../../foundation/overlay.module.css";
import { Popover as Base } from "radix-ui";
import type { ReactElement, ComponentPropsWithRef } from "react";
export type PopoverProps = Omit<
  ComponentPropsWithRef<typeof Base.Content>,
  "asChild"
> & {
  trigger: ReactElement;
  label: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  size?: ControlSize;
  theme?: "light" | "dark";
  container?: HTMLElement;
  arrow?: boolean;
};
export const PopoverClose = Base.Close;
export function Popover({
  trigger,
  label,
  children,
  open,
  defaultOpen,
  onOpenChange,
  modal,
  size = "md",
  theme,
  container,
  arrow,
  sideOffset = 8,
  collisionPadding = 12,
  className,
  ...props
}: PopoverProps) {
  const [parent, attach] = usePortalTheme();
  return (
    <Base.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      modal={modal}
    >
      <Base.Trigger asChild ref={attach}>
        {trigger}
      </Base.Trigger>
      <Base.Portal container={container}>
        <Base.Content
          aria-label={label}
          {...props}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          data-size={size}
          data-nook-theme={theme ?? parent}
          className={[overlay.panel, s.panel, className]
            .filter(Boolean)
            .join(" ")}
        >
          <SmoothFace />
          <div data-nook-scroll="" className={s.body}>
            {children}
          </div>
          {arrow && <Base.Arrow className={overlay.arrow} />}
        </Base.Content>
      </Base.Portal>
    </Base.Root>
  );
}
