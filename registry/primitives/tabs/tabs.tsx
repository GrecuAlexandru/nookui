"use client";
import s from "./tabs.module.css";

import "../../foundation/tokens.css";
import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { SmoothFace } from "../../foundation/smooth-face";
import { useControl } from "../../foundation/use-control";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import type { ControlSize } from "../../foundation/field";
import rail from "../../foundation/rail.module.css";

import { Tabs as Base } from "radix-ui";
export type TabOption = {
  value: string;
  label: string;
  icon?: ReactNode;
  count?: ReactNode;
  content: ReactNode;
  disabled?: boolean;
};
export type TabsProps = Omit<
  ComponentPropsWithRef<typeof Base.Root>,
  "onChange" | "onValueChange" | "children"
> & {
  label: string;
  items: readonly TabOption[];
  onChange?: (value: string) => void;
  size?: ControlSize;
  variant?: "underline" | "surface" | "solid" | "outline" | "pill" | "soft";
  iconOnly?: boolean;
  fullWidth?: boolean;
  disabled?: boolean;
  loop?: boolean;
  keepMounted?: boolean;
};
export function Tabs({
  label,
  items,
  onChange,
  value,
  defaultValue,
  variant = "underline",
  orientation = "horizontal",
  size = "md",
  iconOnly,
  disabled,
  fullWidth,
  keepMounted,
  loop = true,
  ref,
  className,
  ...rest
}: TabsProps) {
  const [selected, set, node] = useControl<string, HTMLDivElement>(
    value,
    defaultValue ?? items.find((i) => !i.disabled)?.value ?? "",
    ref,
  );
  const id = useId(),
    reduced = useReducedMotion();
  return (
    <Base.Root
      {...rest}
      ref={node}
      className={[s.root, className].filter(Boolean).join(" ")}
      orientation={orientation}
      value={selected}
      onValueChange={(v) => {
        set(v);
        onChange?.(v);
      }}
    >
      <div data-nook-scroll="" className={rail.viewport}>
        <Base.List
          className={rail.rail}
          aria-label={label}
          loop={loop}
          data-size={size}
          data-full={fullWidth}
          data-variant={variant}
        >
          <SmoothFace />
          {items.map((i) => (
            <Base.Trigger
              key={i.value}
              value={i.value}
              disabled={disabled || i.disabled}
              className={rail.item}
              data-selected={selected === i.value}
              data-icon={iconOnly}
              aria-label={i.label}
              title={iconOnly ? i.label : undefined}
            >
              {selected === i.value && (
                <motion.span
                  className={rail.indicator}
                  aria-hidden
                  layoutId={reduced ? undefined : id}
                  transition={transitionFor("indicator", reduced)}
                >
                  {variant !== "underline" && variant !== "pill" && (
                    <SmoothFace radius={8} />
                  )}
                </motion.span>
              )}
              {i.icon}
              {(!iconOnly || !i.icon) && (
                <span className={s.label}>{i.label}</span>
              )}
              {i.count != null && <span className={rail.count}>{i.count}</span>}
            </Base.Trigger>
          ))}
        </Base.List>
      </div>
      {items.map((i) => (
        <Base.Content
          key={i.value}
          value={i.value}
          forceMount={keepMounted ? true : undefined}
          className={s.panel}
        >
          {i.content}
        </Base.Content>
      ))}
    </Base.Root>
  );
}
