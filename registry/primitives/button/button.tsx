"use client";
import type { ComponentPropsWithRef } from "react";
import { SmoothFace } from "../../foundation/smooth-face";
import "../../foundation/tokens.css";
import surface from "../../foundation/surface.module.css";
import styles from "./button.module.css";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "soft"
  | "outline"
  | "ghost"
  | "link"
  | "destructive"
  | "destructiveSoft";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonProps = ComponentPropsWithRef<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Supply aria-label or aria-labelledby for an icon-only action. */
  iconOnly?: boolean;
  loading?: boolean;
};

// Illustrated and draggable targets supply their own geometry. All button
// layouts block clicks for aria-disabled controls, including keyboard
// activation. Keep the actual button as the ref target and first DOM node.
export function ButtonBase({
  type = "button",
  onClick,
  ...props
}: ComponentPropsWithRef<"button">) {
  const blocked =
    props["aria-disabled"] === true || props["aria-disabled"] === "true";
  return (
    <button
      {...props}
      type={type}
      onClick={
        blocked
          ? (event) => {
              event.preventDefault();
              event.stopPropagation();
            }
          : onClick
      }
    />
  );
}

// Compound controls size their own rows. Keep direct grid/flex children and
// the local Smooth radius while sharing press, focus and selection styles.
export function InsetButton({
  layout = "action",
  radius = 8,
  children,
  className,
  ...props
}: ComponentPropsWithRef<"button"> & {
  layout?: "action" | "option";
  radius?: number | "scaled";
}) {
  return (
    <ButtonBase
      {...props}
      className={[surface[layout], className].filter(Boolean).join(" ")}
    >
      <SmoothFace radius={radius} />
      {children}
    </ButtonBase>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  iconOnly = false,
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <ButtonBase
      {...props}
      className={[
        styles.button,
        styles[variant],
        styles[size],
        iconOnly && styles.iconOnly,
        loading && styles.loading,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-disabled={loading || props["aria-disabled"]}
      aria-busy={loading || props["aria-busy"]}
    >
      <SmoothFace className={styles.face} ringClassName={styles.ring} />
      <span className={styles.content}>{children}</span>
      {loading && <span className={styles.spinner} aria-hidden="true" />}
    </ButtonBase>
  );
}
