"use client";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { Toolbar } from "radix-ui";
import { Button, type ButtonSize } from "../../primitives/button/button";
import { Tooltip, TooltipGroup } from "../../primitives/tooltip/tooltip";
import { SmoothFace } from "../../foundation/smooth-face";
import s from "./floating-button-group.module.css";
export type FloatingAction = {
  id: string;
  label: string;
  shortcut?: string;
  icon?: ReactNode;
  iconOnly?: boolean;
  pressed?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
};
export type FloatingButtonGroupProps = Omit<
  ComponentPropsWithRef<typeof Toolbar.Root>,
  "children"
> & {
  items: readonly (FloatingAction | { separator: true; id: string })[];
  label: string;
  variant?: "floating" | "muted";
  iconOnly?: boolean;
  size?: ButtonSize;
  disabled?: boolean;
  tooltipSide?: "top" | "bottom" | "left" | "right";
  onAction?: (id: string) => void;
};
export function FloatingButtonGroup({
  items,
  label,
  iconOnly = true,
  size,
  orientation = "horizontal",
  variant = "floating",
  disabled,
  tooltipSide,
  onAction,
  className,
  ...props
}: FloatingButtonGroupProps) {
  return (
    <Toolbar.Root
      aria-label={label}
      {...props}
      orientation={orientation}
      className={[s.toolbar, className].join(" ")}
      data-variant={variant}
    >
      <SmoothFace />
      <TooltipGroup>
        {items.map((i) => {
          if ("separator" in i)
            return <Toolbar.Separator key={i.id} className={s.rule} />;
          const compact = !!i.icon && (i.iconOnly ?? iconOnly);
          return (
            <Tooltip
              key={i.id}
              content={i.label}
              shortcut={i.shortcut}
              disabled={!compact && !i.shortcut}
              side={
                tooltipSide ?? (orientation === "vertical" ? "right" : "top")
              }
            >
              <Toolbar.Button asChild disabled={disabled || i.disabled}>
                <Button
                  size={size}
                  variant={i.pressed ? "primary" : "ghost"}
                  iconOnly={compact}
                  aria-label={i.label}
                  aria-pressed={i.pressed}
                  onClick={() => {
                    i.onSelect?.();
                    onAction?.(i.id);
                  }}
                >
                  {i.icon}
                  {!compact && i.label}
                </Button>
              </Toolbar.Button>
            </Tooltip>
          );
        })}
      </TooltipGroup>
    </Toolbar.Root>
  );
}
