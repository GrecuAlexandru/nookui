"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeftToLineIcon,
  ArrowRightToLineIcon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
} from "@hugeicons/core-free-icons";
import { RollingValue } from "../../foundation/rolling-value";
import "../../foundation/tokens.css";
import s from "./pagination.module.css";
import { SmoothFace } from "../../foundation/smooth-face";
import { useControl } from "../../foundation/use-control";
import { type ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import type { ComponentPropsWithRef } from "react";
export type PaginationProps = Omit<
  ComponentPropsWithRef<"nav">,
  "onChange" | "defaultValue"
> & {
  count: number;
  value?: number;
  defaultValue?: number;
  onChange?: (page: number) => void;
  siblings?: number;
  boundaries?: number;
  edges?: boolean;
  variant?: "plain" | "outline" | "compact" | "pill";
  size?: ControlSize;
  disabled?: boolean;
};
export function Pagination({
  count,
  value,
  defaultValue = 1,
  onChange,
  siblings = 1,
  boundaries = 1,
  edges,
  variant = "plain",
  size = "md",
  disabled,
  ref,
  className,
  ...props
}: PaginationProps) {
  const [local, set, node] = useControl(value, defaultValue, ref);
  const total = Math.max(1, Math.floor(count)),
    page = Math.min(total, Math.max(1, local));
  function button(
    i: number,
    name?: string,
    icon?: "first" | "previous" | "next" | "last",
  ) {
    const unavailable = i < 1 || i > total || (!!name && i === page);
    return (
      <button
        key={name ?? i}
        type="button"
        className={ui.action}
        aria-current={!name && i === page ? "page" : undefined}
        aria-label={name ?? "Page " + i}
        disabled={disabled}
        aria-disabled={unavailable || undefined}
        tabIndex={unavailable ? -1 : undefined}
        onClick={() => {
          if (unavailable) return;
          set(i);
          onChange?.(i);
        }}
      >
        {variant !== "pill" && <SmoothFace radius={8} />}
        {icon ? (
          <HugeiconsIcon
            aria-hidden
            size={16}
            strokeWidth={2}
            icon={
              {
                first: ArrowLeftToLineIcon,
                last: ArrowRightToLineIcon,
                previous: ArrowLeft01Icon,
                next: ArrowRight01Icon,
              }[icon]
            }
          />
        ) : (
          i
        )}
      </button>
    );
  }
  const nums = new Set<number>([page]);
  for (let i = 1; i <= Math.min(total, boundaries); i++) {
    nums.add(i);
    nums.add(total - i + 1);
  }
  for (
    let i = Math.max(1, page - siblings);
    i <= Math.min(total, page + siblings);
    i++
  )
    nums.add(i);
  return (
    <nav
      aria-label="Pagination"
      {...props}
      ref={node}
      className={[ui.line, s.pages, className].filter(Boolean).join(" ")}
      data-size={size}
      data-variant={variant}
    >
      {edges && button(1, "First page", "first")}
      {button(page - 1, "Previous page", "previous")}
      {variant === "compact" ? (
        <span aria-live="polite">
          <RollingValue value={page} text={page + " / " + total} />
        </span>
      ) : (
        [...nums]
          .sort((a, b) => a - b)
          .map((i, k, all) => {
            const prev = all[k - 1];
            return prev && i - prev > 1
              ? [
                  i - prev === 2 ? (
                    button(i - 1)
                  ) : (
                    <span aria-hidden key={"gap" + i}>
                      …
                    </span>
                  ),
                  button(i),
                ]
              : button(i);
          })
      )}
      {button(page + 1, "Next page", "next")}
      {edges && button(total, "Last page", "last")}
    </nav>
  );
}
