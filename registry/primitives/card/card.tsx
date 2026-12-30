"use client";
import "../../foundation/tokens.css";
import s from "./card.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import type { ReactNode, ComponentPropsWithRef } from "react";
export type CardProps = Omit<ComponentPropsWithRef<"article">, "title"> & {
  title?: ReactNode;
  description?: ReactNode;
  media?: ReactNode;
  footer?: ReactNode;
  action?: ReactNode;
  variant?: "outline" | "raised" | "plain" | "soft";
  size?: ControlSize;
  interactive?: boolean;
};
export function Card({
  title,
  description,
  action,
  media,
  footer,
  variant = "outline",
  size = "md",
  interactive,
  children,
  className,
  ...props
}: CardProps) {
  return (
    <article
      {...props}
      data-size={size}
      data-variant={variant}
      data-interactive={interactive}
      className={[ui.box, s.card, className].filter(Boolean).join(" ")}
    >
      <SmoothFace radius={14} />
      {media}
      {(title || description || action) && (
        <header>
          <div>
            {title && <strong>{title}</strong>}
            {description && <p>{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
      {footer && <footer>{footer}</footer>}
    </article>
  );
}
