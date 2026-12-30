"use client";
import { IconMorph } from "../../foundation/icon-morph";
import "../../foundation/tokens.css";
import s from "./collapsible.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { Collapsible as Base } from "radix-ui";
import type { ReactNode, ComponentPropsWithRef } from "react";
export type CollapsibleProps = Omit<
  ComponentPropsWithRef<typeof Base.Root>,
  "asChild"
> & {
  trigger: ReactNode;
  size?: ControlSize;
  variant?: "outline" | "plain" | "soft";
  indicator?: boolean;
};
export function Collapsible({
  trigger,
  children,
  variant = "plain",
  size = "md",
  indicator = true,
  className,
  ...props
}: CollapsibleProps) {
  return (
    <Base.Root
      {...props}
      data-size={size}
      data-variant={variant}
      className={[ui.box, s.root, className].filter(Boolean).join(" ")}
    >
      <SmoothFace />
      <Base.Trigger className={ui.option + " " + s.trigger}>
        <SmoothFace radius={8} />
        {trigger}
        {indicator && (
          <IconMorph
            name="chevron"
            data-disclosure=""
            size={14}
            strokeWidth={2}
            className={s.arrow}
            active={false}
          />
        )}
      </Base.Trigger>
      <Base.Content className={s.content}>
        <div className={s.body}>{children}</div>
      </Base.Content>
    </Base.Root>
  );
}
