import { SmoothFace } from "../../foundation/smooth-face";
import type { ComponentPropsWithRef } from "react";
import "../../foundation/tokens.css";
import styles from "../../foundation/field.module.css";
import surface from "../../foundation/surface.module.css";
import type { FieldVariant } from "../../foundation/field";

export type InputProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "size"
> & {
  size?: number | "sm" | "md" | "lg";
  /** In a compound field the parent supplies the face, sizing and focus border. */
  variant?: FieldVariant | "inset";
  type?: "text" | "email" | "search" | "tel" | "url" | "password";
};
export function Input({
  type = "text",
  size,
  variant = "outline",
  className = "",
  ...props
}: InputProps) {
  if (variant === "inset") {
    return (
      <input
        {...props}
        type={type}
        size={typeof size === "number" ? size : undefined}
        className={[surface.input, className].filter(Boolean).join(" ")}
      />
    );
  }
  return (
    <span className={styles.frame}>
      <input
        type={type}
        size={typeof size === "number" ? size : undefined}
        className={[
          styles.input,
          styles[variant],
          typeof size === "string" && styles[size],
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...props}
      />
      <SmoothFace className={styles.face} ringClassName={styles.ring} />
    </span>
  );
}
