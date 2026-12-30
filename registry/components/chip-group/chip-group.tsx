"use client";
import { ButtonBase } from "../../primitives/button/button";
import { IconMorph } from "../../primitives/icon-morph/icon-morph";
import { useState, useRef } from "react";
import {
  ToggleGroup,
  type ToggleGroupProps,
} from "../../primitives/toggle-group/toggle-group";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { SmoothFace } from "../../foundation/smooth-face";
import s from "./chip-group.module.css";
export type ChipGroupProps = ToggleGroupProps & {
  showCheck?: boolean;
  maxVisible?: number;
  collapseLabel?: string;
  expandLabel?: (count: number) => string;
};
export function ChipGroup({
  showCheck = true,
  maxVisible = Infinity,
  collapseLabel = "Less",
  expandLabel = (n) => "+" + n + " more",
  options,
  variant = "outline",
  ...props
}: ChipGroupProps) {
  const [expanded, show] = useState(false),
    wrap = useRef<HTMLDivElement>(null);
  const limit = Math.max(1, Math.floor(maxVisible)),
    hidden = options.length - limit;
  return (
    <div className={s.wrap} ref={wrap}>
      <ToggleGroup
        {...props}
        wrap
        variant={variant}
        options={(expanded ? options : options.slice(0, limit)).map((o) =>
          !showCheck || o.icon
            ? o
            : {
                ...o,
                icon: (
                  <span aria-hidden className={s.check}>
                    <HugeiconsIcon
                      icon={Tick02Icon}
                      size={14}
                      strokeWidth={2}
                    />
                  </span>
                ),
              },
        )}
      />
      {hidden > 0 && (
        <ButtonBase
          className={s.more}
          aria-expanded={expanded}
          disabled={props.disabled}
          onClick={() => {
            show(!expanded);
            if (!expanded)
              requestAnimationFrame(() =>
                wrap.current
                  ?.querySelectorAll<HTMLButtonElement>("[data-state]")
                  .item(limit)
                  ?.focus(),
              );
          }}
        >
          <SmoothFace radius={8} />
          {expanded ? collapseLabel : expandLabel(hidden)}
          <IconMorph name="chevron" active={expanded} size={14} />
        </ButtonBase>
      )}
    </div>
  );
}
