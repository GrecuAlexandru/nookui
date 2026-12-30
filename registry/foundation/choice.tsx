"use client";
import { Feedback } from "./feedback";
import { useId, type ReactNode, type ComponentPropsWithRef } from "react";
import type { ControlSize } from "./field";
import "./tokens.css";
import { SmoothFace } from "./smooth-face";
import s from "./choice.module.css";

export type ChoiceProps = Omit<
  ComponentPropsWithRef<"input">,
  "size" | "type" | "children" | "role"
> & {
  size?: ControlSize;
  label?: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  placement?: "start" | "end";
  variant?: "plain" | "card" | "soft" | "outline";
  rootClassName?: string;
};
export function Choice({
  size = "md",
  label,
  description,
  error,
  placement = "start",
  variant = "plain",
  rootClassName,
  kind,
  children,
  className,
  "aria-describedby": describedBy,
  ...props
}: ChoiceProps & {
  kind: "checkbox" | "switch" | "radio";
  children: ReactNode;
}) {
  const hint = useId();
  const title = useId();
  const text = error || description;
  return (
    <label
      className={[s.root, s[size], s[variant], rootClassName]
        .filter(Boolean)
        .join(" ")}
      data-placement={placement}
    >
      {variant === "card" && <SmoothFace />}
      <span className={s.control}>
        <input
          {...props}
          type={kind === "radio" ? "radio" : "checkbox"}
          role={kind === "switch" ? "switch" : undefined}
          aria-labelledby={
            props["aria-labelledby"] ??
            (label && !props["aria-label"] ? title : undefined)
          }
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={
            [describedBy, text ? hint : null].filter(Boolean).join(" ") ||
            undefined
          }
          className={[s.native, className].filter(Boolean).join(" ")}
        />
        {children}
      </span>
      {(label || text) && (
        <span className={s.copy}>
          {label && <span id={title}>{label}</span>}
          <Feedback gap={label ? 3 : 0} error={error}>
            {text && (
              <span
                className={s.hint}
                id={hint}
                role={error ? "alert" : undefined}
              >
                {text}
              </span>
            )}
          </Feedback>
        </span>
      )}
    </label>
  );
}
