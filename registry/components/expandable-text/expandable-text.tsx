"use client";
import { InsetButton } from "../../primitives/button/button";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useId, type ComponentPropsWithRef } from "react";

import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import { useLineLimit, useValue } from "../../foundation/content";
import ui from "../../foundation/surface.module.css";
import s from "./expandable-text.module.css";
export type ExpandableTextProps = ComponentPropsWithRef<"div"> & {
  lines?: number;
  size?: ControlSize;
  variant?: "plain" | "soft" | "outline";
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
  moreLabel?: string;
  lessLabel?: string;
  disabled?: boolean;
};
export function ExpandableText({
  children,
  lines = 3,
  size = "md",
  variant = "plain",
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  moreLabel = "Read more",
  lessLabel = "Show less",
  disabled,
  className = "",
  ...props
}: ExpandableTextProps) {
  const id = useId(),
    [open, change] = useValue(expanded, defaultExpanded, onExpandedChange);
  const { body, heights } = useLineLimit(Math.max(lines, 1));
  return (
    <div
      {...props}
      className={[ui.box, s.frame, className].join(" ")}
      data-size={size}
      data-variant={variant}
    >
      {variant !== "plain" && <SmoothFace />}
      <div
        className={s.window}
        id={id}
        data-cut={!!heights && !open}
        style={{
          height: heights ? (open ? heights.full : heights.short) : undefined,
        }}
        onFocusCapture={(e) => {
          if (
            heights &&
            !open &&
            !disabled &&
            e.target.getBoundingClientRect().bottom >
              e.currentTarget.getBoundingClientRect().bottom
          )
            change(true);
        }}
      >
        <div ref={body} className={s.copy}>
          {children}
        </div>
      </div>
      {heights && (
        <InsetButton
          radius={6}
          aria-expanded={open}
          aria-controls={id}
          disabled={disabled}
          onClick={() => change(!open)}
        >
          {open ? lessLabel : moreLabel}
          <IconMorph name="chevron" active={open} size={14} />
        </InsetButton>
      )}
    </div>
  );
}
