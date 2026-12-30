"use client";
import { IconMorph } from "../../foundation/icon-morph";
import "../../foundation/tokens.css";
import s from "./accordion.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import { Accordion as Base } from "radix-ui";
import type { ReactNode, ComponentPropsWithRef } from "react";
type Choice<T> = { value?: T; defaultValue?: T; onChange?: (value: T) => void };
export type AccordionProps = Omit<
  ComponentPropsWithRef<"div">,
  "dir" | "children" | "defaultValue" | "onChange"
> & {
  dir?: "ltr" | "rtl";
  items: readonly {
    value: string;
    title: ReactNode;
    content: ReactNode;
    disabled?: boolean;
    icon?: ReactNode;
  }[];
  disabled?: boolean;
  variant?: "plain" | "outline" | "soft" | "separated";
  size?: ControlSize;
  indicator?: "chevron" | "plus" | "none";
} & (
    | ({ multiple?: false; collapsible?: boolean } & Choice<string>)
    | ({ multiple: true; collapsible?: never } & Choice<string[]>)
  );
export function Accordion({
  items,
  size = "md",
  variant = "outline",
  indicator = "chevron",
  multiple,
  collapsible,
  defaultValue,
  value,
  onChange,
  className,
  ...props
}: AccordionProps) {
  const selection = multiple
    ? {
        type: "multiple" as const,
        value,
        defaultValue,
        onValueChange: onChange,
      }
    : {
        type: "single" as const,
        collapsible: collapsible ?? true,
        value,
        defaultValue,
        onValueChange: onChange,
      };
  return (
    <Base.Root
      {...props}
      {...selection}
      data-size={size}
      data-variant={variant}
      className={[ui.box, s.root, className].filter(Boolean).join(" ")}
    >
      {variant !== "separated" && <SmoothFace />}
      {items.map((i) => (
        <Base.Item
          value={i.value}
          className={s.item}
          disabled={i.disabled}
          key={i.value}
        >
          {variant === "separated" && <SmoothFace />}
          <Base.Header className={s.heading}>
            <Base.Trigger className={ui.option + " " + s.trigger}>
              <SmoothFace radius={8} />
              {i.icon}
              {i.title}
              {indicator === "chevron" ? (
                <IconMorph
                  name="chevron"
                  data-disclosure=""
                  size={14}
                  strokeWidth={2}
                  className={s.arrow}
                  active={false}
                />
              ) : indicator === "plus" ? (
                <IconMorph
                  name="expand"
                  data-disclosure=""
                  className={s.arrow}
                  active={false}
                  size={14}
                  strokeWidth={2}
                />
              ) : null}
            </Base.Trigger>
          </Base.Header>
          <Base.Content className={s.content}>
            <div className={s.body}>{i.content}</div>
          </Base.Content>
        </Base.Item>
      ))}
    </Base.Root>
  );
}
