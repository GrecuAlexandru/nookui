"use client";
import { InsetButton } from "../../primitives/button/button";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { Dialog } from "../../primitives/dialog/dialog";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import { useValue } from "../../foundation/content";
import ui from "../../foundation/surface.module.css";
import shared from "../../foundation/content.module.css";
import s from "./expandable-card.module.css";

export type ExpandableCardProps = Omit<
  ComponentPropsWithRef<"article">,
  "title"
> & {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  footer?: ReactNode;
  size?: ControlSize;
  variant?: "plain" | "soft" | "outline";
  mode?: "inline" | "dialog";
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (value: boolean) => void;
  disabled?: boolean;
  expandedWidth?: number | string;
};

export function ExpandableCard({
  mode = "inline",
  title,
  description,
  icon,
  footer,
  variant = "outline",
  size = "md",
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  expandedWidth,
  disabled,
  children,
  className = "",
  style,
  onKeyDown,
  ...props
}: ExpandableCardProps) {
  const id = useId(),
    [open, change] = useValue(expanded, defaultExpanded, onExpandedChange);
  const inline = mode === "inline";
  const trigger = (
    <InsetButton
      layout="option"
      radius={8}
      className={s.trigger}
      aria-controls={inline ? id : undefined}
      aria-expanded={inline ? open : undefined}
      disabled={disabled}
      onClick={inline ? () => change(!open) : undefined}
    >
      {icon}
      <span>
        <strong>{title}</strong>
        {description && <span>{description}</span>}
      </span>
      {inline ? (
        <IconMorph name="chevron" active={open} size={16} />
      ) : (
        <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} aria-hidden />
      )}
    </InsetButton>
  );
  return (
    <article
      {...props}
      className={[ui.box, s.card, className].join(" ")}
      data-size={size}
      data-variant={variant}
      style={{
        ...style,
        ...(inline && open && expandedWidth ? { width: expandedWidth } : {}),
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (
          inline &&
          !disabled &&
          open &&
          !e.defaultPrevented &&
          e.key === "Escape"
        ) {
          e.currentTarget.querySelector("button")?.focus();
          change(false);
          e.stopPropagation();
        }
      }}
    >
      {variant !== "plain" && <SmoothFace />}
      {inline ? (
        <>
          {trigger}
          <div className={shared.detail} data-open={open} inert={!open} id={id}>
            <div>
              <div className={s.body}>
                {children}
                {footer && <footer>{footer}</footer>}
              </div>
            </div>
          </div>
        </>
      ) : (
        <Dialog
          title={title}
          size={size}
          description={description}
          trigger={trigger}
          footer={footer}
          open={open}
          onOpenChange={change}
        >
          {children}
        </Dialog>
      )}
    </article>
  );
}
