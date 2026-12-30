"use client";
import { DrawnTick } from "../../foundation/check-mark";
import "../../foundation/tokens.css";
import s from "./stepper.module.css";
import { useControl } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import type { ComponentPropsWithRef, ReactNode } from "react";
export type StepperProps = Omit<
  ComponentPropsWithRef<"ol">,
  "onChange" | "defaultValue"
> & {
  steps: readonly {
    label: string;
    description?: string;
    icon?: ReactNode;
    disabled?: boolean;
    error?: boolean;
  }[];
  value?: number;
  defaultValue?: number;
  onChange?: (index: number) => void;
  linear?: boolean;
  readOnly?: boolean;
  size?: ControlSize;
  orientation?: "horizontal" | "vertical";
  variant?: "number" | "dot" | "icon";
};
export function Stepper({
  steps,
  value,
  defaultValue = 0,
  onChange,
  linear,
  readOnly,
  size = "md",
  orientation = "horizontal",
  variant = "number",
  ref,
  className,
  ...props
}: StepperProps) {
  const [selected, set, node] = useControl(value, defaultValue, ref);
  return (
    <ol
      data-nook-scroll=""
      {...props}
      ref={node}
      className={[ui.line, s.steps, className].filter(Boolean).join(" ")}
      data-orientation={orientation}
      data-size={size}
      data-variant={variant}
    >
      {steps.map((step, i) => (
        <li key={i} data-error={step.error} data-done={i < selected}>
          <button
            type="button"
            aria-current={i === selected ? "step" : undefined}
            disabled={step.disabled || (linear && i > selected + 1)}
            aria-disabled={readOnly}
            onClick={() => {
              if (!readOnly) {
                set(i);
                onChange?.(i);
              }
            }}
          >
            <span className={s.mark} aria-hidden>
              {variant === "dot" ? null : step.error ? (
                "!"
              ) : i < selected ? (
                <DrawnTick className={s.tick} />
              ) : (
                (variant === "icon" && step.icon) || i + 1
              )}
            </span>
            <span>
              {step.label}
              {step.error && " (error)"}
              {step.description && <small>{step.description}</small>}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
