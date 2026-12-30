"use client";
import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import "../../foundation/tokens.css";
import type { ControlSize } from "../../foundation/field";
import { Feedback } from "../../foundation/feedback";
import { SmoothFace } from "../../foundation/smooth-face";
import ui from "../../foundation/surface.module.css";
import s from "./fieldset.module.css";
export type FieldsetProps = ComponentPropsWithRef<"fieldset"> & {
  legend: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  size?: ControlSize;
  variant?: "plain" | "outline" | "soft";
  orientation?: "horizontal" | "vertical";
};
export function Fieldset({
  size = "md",
  variant = "plain",
  orientation = "vertical",
  legend,
  description,
  error,
  className,
  children,
  ...props
}: FieldsetProps) {
  const hint = useId();
  const note = error || description;
  return (
    <fieldset
      {...props}
      className={[ui.box, s.group, className].filter(Boolean).join(" ")}
      data-size={size}
      data-variant={variant}
      aria-invalid={!!error || props["aria-invalid"]}
      aria-describedby={
        [props["aria-describedby"], note && hint].filter(Boolean).join(" ") ||
        undefined
      }
    >
      <legend className={s.legend}>{legend}</legend>
      {variant !== "plain" && <SmoothFace />}
      <div className={s.body} data-orientation={orientation}>
        {children}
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
    </fieldset>
  );
}
