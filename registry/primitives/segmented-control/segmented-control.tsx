"use client";
import s from "./segmented-control.module.css";

import "../../foundation/tokens.css";
import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { SmoothFace } from "../../foundation/smooth-face";
import { useControl } from "../../foundation/use-control";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import type { ControlSize } from "../../foundation/field";
import rail from "../../foundation/rail.module.css";

export type Segment = {
  value: string;
  label: string;
  "aria-label"?: string;
  icon?: ReactNode;
  count?: ReactNode;
  disabled?: boolean;
};
type Selection<T> = {
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
};
export type SegmentedControlProps = Omit<
  ComponentPropsWithRef<"div">,
  "onChange" | "defaultValue" | "children"
> & {
  label: string;
  options: readonly Segment[];
  variant?: "surface" | "soft" | "solid" | "outline" | "pill";
  size?: ControlSize;
  orientation?: "horizontal" | "vertical";
  fullWidth?: boolean;
  iconOnly?: boolean;
  disabled?: boolean;
  name?: string;
  required?: boolean;
} & (
    | ({ multiple?: false } & Selection<string>)
    | ({ multiple: true } & Selection<string[]>)
  );
export function SegmentedControl(props: SegmentedControlProps) {
  const {
    label,
    options,
    size = "md",
    variant = "surface",
    orientation = "horizontal",
    fullWidth,
    iconOnly,
    disabled,
    multiple,
    name,
    required,
    onChange,
    value,
    defaultValue,
    ref,
    className,
    ...rest
  } = props;
  const id = useId(),
    reduced = useReducedMotion();
  const [selected, set, node] = useControl<string | string[], HTMLDivElement>(
    value,
    defaultValue ?? (multiple ? [] : ""),
    ref,
  );
  return (
    <div
      data-nook-scroll=""
      {...rest}
      className={[rail.viewport, className].filter(Boolean).join(" ")}
      ref={node}
    >
      <div
        role={multiple ? "group" : "radiogroup"}
        aria-label={label}
        aria-orientation={multiple ? undefined : orientation}
        aria-required={(!multiple && required) || undefined}
        className={rail.rail}
        data-size={size}
        data-full={fullWidth}
        data-variant={variant}
        data-orientation={orientation}
      >
        <SmoothFace />
        {options.map((o) => {
          const active = Array.isArray(selected)
            ? selected.includes(o.value)
            : selected === o.value;
          return (
            <label
              key={o.value}
              className={rail.item}
              data-icon={iconOnly}
              data-selected={active}
              title={iconOnly ? o.label : undefined}
            >
              <input
                type={multiple ? "checkbox" : "radio"}
                aria-label={o["aria-label"] ?? o.label}
                className={s.input}
                name={name ?? (multiple ? undefined : id)}
                required={!multiple && required}
                value={o.value}
                checked={active}
                disabled={disabled || o.disabled}
                onChange={() => {
                  if (multiple) {
                    const values = Array.isArray(selected) ? selected : [];
                    const next = active
                      ? values.filter((v) => v !== o.value)
                      : [...values, o.value];
                    set(next);
                    onChange?.(next);
                  } else {
                    set(o.value);
                    onChange?.(o.value);
                  }
                }}
              />
              {active && (
                <motion.span
                  aria-hidden
                  layoutId={multiple || reduced ? undefined : id}
                  initial={false}
                  data-multiple={multiple}
                  transition={transitionFor("indicator", reduced)}
                  className={rail.indicator}
                >
                  {variant !== "pill" && <SmoothFace radius={8} />}
                </motion.span>
              )}
              {o.icon}
              {(!iconOnly || !o.icon) && o.label}
              {o.count != null && <span className={rail.count}>{o.count}</span>}
            </label>
          );
        })}
      </div>
    </div>
  );
}
