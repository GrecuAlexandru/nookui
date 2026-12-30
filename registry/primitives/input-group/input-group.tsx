"use client";
import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import "../../foundation/tokens.css";
import { Feedback } from "../../foundation/feedback";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import s from "./input-group.module.css";
export type InputGroupProps = Omit<
  ComponentPropsWithRef<"input">,
  "size" | "prefix" | "children"
> & {
  size?: ControlSize;
  label?: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  prefix?: ReactNode;
  suffix?: ReactNode;
  variant?: "outline" | "soft" | "ghost" | "surface" | "underlined";
  divided?: boolean;
  rootClassName?: string;
};
export function InputGroup({
  size = "md",
  variant = "outline",
  label,
  prefix,
  suffix,
  description,
  error,
  className,
  rootClassName,
  divided,
  id,
  ...props
}: InputGroupProps) {
  const uid = useId(),
    hint = uid + "-hint",
    note = error || description;
  return (
    <div
      className={[ui.stack, s.group, rootClassName].filter(Boolean).join(" ")}
      data-size={size}
      data-invalid={!!error || props["aria-invalid"]}
      data-disabled={props.disabled}
    >
      {label && <label htmlFor={id ?? uid}>{label}</label>}
      <div
        className={ui.field + " " + s.field}
        data-variant={variant}
        data-divided={divided}
      >
        <SmoothFace />
        {prefix != null && <span className={s.prefix}>{prefix}</span>}
        <input
          {...props}
          className={[ui.input, s.entry, className].filter(Boolean).join(" ")}
          id={id ?? uid}
          aria-invalid={!!error || props["aria-invalid"]}
          aria-describedby={
            [props["aria-describedby"], note && hint]
              .filter(Boolean)
              .join(" ") || undefined
          }
        />
        {suffix != null && <span className={s.suffix}>{suffix}</span>}
      </div>
      <Feedback error={error}>
        {note && (
          <span
            id={hint}
            role={error ? "alert" : undefined}
            className={error ? ui.error : ui.hint}
          >
            {note}
          </span>
        )}
      </Feedback>
    </div>
  );
}
