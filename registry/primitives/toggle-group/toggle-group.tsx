"use client";
import {
  useId,
  useRef,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";
import { ToggleGroup as Base } from "radix-ui";
import { motion } from "motion/react";
import { transitionFor, useReducedMotion } from "../../foundation/motion";
import { useControl } from "../../foundation/use-control";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import "../../foundation/tokens.css";
import s from "./toggle-group.module.css";
export type ToggleOption = {
  value: string;
  label: string;
  icon?: ReactNode;
  count?: ReactNode;
  disabled?: boolean;
};
type Selection<T> = {
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
};
export type ToggleGroupProps = Omit<
  ComponentPropsWithRef<"div">,
  "defaultValue" | "onChange" | "children" | "dir"
> & {
  dir?: "ltr" | "rtl";
  label: string;
  options: readonly ToggleOption[];
  size?: ControlSize;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  iconOnly?: boolean;
  orientation?: "horizontal" | "vertical";
  variant?: "solid" | "soft" | "outline" | "ghost";
  wrap?: boolean;
  maxSelected?: number;
} & (
    | ({ multiple?: false } & Selection<string>)
    | ({ multiple: true } & Selection<string[]>)
  );
export function ToggleGroup({
  value,
  defaultValue,
  onChange,
  multiple,
  ref,
  options,
  label,
  orientation = "horizontal",
  iconOnly,
  variant = "solid",
  size = "md",
  disabled,
  name,
  required,
  maxSelected,
  wrap,
  className,
  ...props
}: ToggleGroupProps) {
  const [selected, set, node] = useControl<string | string[], HTMLDivElement>(
    value,
    defaultValue ?? (multiple ? [] : ""),
    ref,
  );
  const indicator = useRef<HTMLSpanElement>(null);
  const id = useId(),
    reduced = useReducedMotion();
  const values = Array.isArray(selected)
    ? selected
    : selected
      ? [selected]
      : [];
  const mode = multiple
    ? {
        type: "multiple" as const,
        value: values,
        onValueChange: (v: string[]) => {
          if (required && !v.length) return;
          set(v);
          onChange?.(v);
        },
      }
    : {
        type: "single" as const,
        value: values[0] ?? "",
        onValueChange: (v: string) => {
          if (required && !v) return;
          set(v);
          onChange?.(v);
        },
      };
  return (
    <Base.Root
      aria-label={label}
      {...props}
      {...mode}
      ref={node}
      className={[s.root, className].join(" ")}
      role={multiple ? "group" : "radiogroup"}
      orientation={orientation}
      disabled={disabled}
      data-size={size}
      data-variant={variant}
      data-wrap={wrap}
    >
      {options.map((o) => {
        const active = values.includes(o.value),
          compact = iconOnly && !!o.icon;
        return (
          <Base.Item
            key={o.value}
            value={o.value}
            onKeyDown={(event) => {
              if (
                multiple ||
                event.defaultPrevented ||
                event.metaKey ||
                event.ctrlKey ||
                event.altKey ||
                event.shiftKey
              )
                return;
              const rtl =
                getComputedStyle(event.currentTarget).direction === "rtl";
              const forward =
                orientation === "vertical"
                  ? "ArrowDown"
                  : rtl
                    ? "ArrowLeft"
                    : "ArrowRight";
              const back =
                orientation === "vertical"
                  ? "ArrowUp"
                  : rtl
                    ? "ArrowRight"
                    : "ArrowLeft";
              if (event.key !== forward && event.key !== back) return;
              const enabled = options.filter((item) => !item.disabled);
              const index = enabled.indexOf(o);
              const next =
                enabled[
                  (index + (event.key === forward ? 1 : -1) + enabled.length) %
                    enabled.length
                ];
              if (!next) return;
              event.preventDefault();
              node.current
                ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
                .item(options.indexOf(next))
                ?.focus();
              if (next.value !== selected) {
                set(next.value);
                onChange?.(next.value);
              }
            }}
            aria-label={o.label}
            title={compact ? o.label : undefined}
            disabled={
              o.disabled ||
              (multiple &&
                !active &&
                maxSelected !== undefined &&
                values.length >= maxSelected)
            }
            className={s.item}
            data-icon={compact}
          >
            <SmoothFace radius={9} />
            {active && (
              <motion.span
                aria-hidden
                ref={multiple ? undefined : indicator}
                initial={false}
                onLayoutAnimationStart={() =>
                  indicator.current?.setAttribute("data-moving", "")
                }
                onLayoutAnimationComplete={() =>
                  indicator.current?.removeAttribute("data-moving")
                }
                layoutId={multiple || reduced ? undefined : id}
                data-multiple={multiple}
                transition={transitionFor("indicator", reduced)}
                className={s.indicator}
              >
                <SmoothFace radius={9} />
              </motion.span>
            )}
            <span className={s.content}>
              {o.icon}
              {!compact && o.label}
              {o.count != null && <span className={s.count}>{o.count}</span>}
            </span>
          </Base.Item>
        );
      })}
      {name &&
        values.map((v) => (
          <input
            key={v}
            type="hidden"
            name={name}
            value={v}
            disabled={disabled}
          />
        ))}
    </Base.Root>
  );
}
