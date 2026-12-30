"use client";
import "../../foundation/tokens.css";
import {
  type ReactNode,
  type ComponentPropsWithRef,
  type CSSProperties,
  useRef,
  useState,
} from "react";
import { type ControlSize } from "../../foundation/field";
import { SmoothFace } from "../../foundation/smooth-face";
import s from "./swipe-actions.module.css";
import w from "../../foundation/workflow.module.css";
import smooth from "../../foundation/smooth.module.css";
import { Button } from "../../primitives/button/button";
import { DropdownMenu } from "../../primitives/dropdown-menu/dropdown-menu";
import { HugeiconsIcon } from "@hugeicons/react";
import { MoreHorizontalIcon } from "@hugeicons/core-free-icons";
export type RowAction = {
  id: string;
  label: string;
  icon?: ReactNode;
  tone?: "neutral" | "primary" | "danger";
  disabled?: boolean;
  onSelect: () => void;
};
type Side = "leading" | "trailing" | null;
export type SwipeActionsProps = Omit<
  ComponentPropsWithRef<"div">,
  "onChange" | "defaultValue"
> & {
  label: string;
  leading?: readonly RowAction[];
  trailing?: readonly RowAction[];
  size?: ControlSize;
  disabled?: boolean;
  fullSwipe?: boolean;
  value?: Side;
  defaultValue?: Side;
  onChange?: (side: Side) => void;
  actionWidth?: number;
  variant?: "outline" | "soft";
};
export function SwipeActions({
  label,
  leading = [],
  trailing = [],
  size = "md",
  disabled,
  fullSwipe = false,
  value,
  defaultValue = null,
  onChange,
  actionWidth = 72,
  variant = "outline",
  children,
  className,
  onKeyDown,
  onBlur,
  ...props
}: SwipeActionsProps) {
  const [local, set] = useState<Side>(defaultValue),
    [offset, move] = useState<number | null>(null),
    drag = useRef<{
      id: number;
      x: number;
      y: number;
      start: number;
      moving: boolean;
      dir: number;
    } | null>(null),
    button = useRef<HTMLButtonElement>(null),
    preventClick = useRef(false);
  const side = disabled ? null : value === undefined ? local : value,
    distance = (items: readonly RowAction[]) =>
      Math.min(items.length * Math.max(44, actionWidth), 240),
    start =
      side === "leading"
        ? distance(leading)
        : side === "trailing"
          ? -distance(trailing)
          : 0,
    x = offset ?? start;
  function reveal(next: Side) {
    set(next);
    onChange?.(next);
  }
  function select(item: RowAction) {
    if (item.disabled || disabled) return;
    reveal(null);
    button.current?.focus({ preventScroll: true });
    item.onSelect();
  }
  function clear() {
    drag.current = null;
    move(null);
  }
  return (
    <div
      role="group"
      aria-label={label}
      {...props}
      className={[w.root, s.root, smooth.clip, className].join(" ")}
      data-disabled={disabled}
      data-size={size}
      onBlur={(e) => {
        onBlur?.(e);
        if (side && !e.currentTarget.contains(e.relatedTarget)) reveal(null);
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (disabled || e.defaultPrevented) return;
        const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
        if (e.key === "Escape" && side) {
          e.stopPropagation();
          button.current?.focus();
          reveal(null);
        } else if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
          e.preventDefault();
          const next = (e.key === "ArrowLeft") !== rtl ? "trailing" : "leading";
          reveal(
            side || !(next === "trailing" ? trailing : leading).length
              ? null
              : next,
          );
        }
      }}
    >
      {(["leading", "trailing"] as const).map((edge) => {
        const actions = edge === "leading" ? leading : trailing;
        if (!actions.length) return null;
        const width = Math.max(0, edge === "leading" ? x : -x);
        const extent = distance(actions);
        const hidden = edge !== side || offset !== null;
        return (
          <div
            key={edge}
            className={s.base}
            data-side={edge}
            data-nook-scroll=""
            aria-hidden={hidden}
            inert={hidden}
            style={
              {
                width,
                "--reveal": Math.min(1, width / extent),
                "--slot-width":
                  Math.max(44, extent / actions.length) - 6 + "px",
              } as CSSProperties
            }
          >
            {actions.map((item) => (
              <Button
                key={item.id}
                variant={
                  item.tone === "danger"
                    ? "destructive"
                    : item.tone === "primary"
                      ? "primary"
                      : "soft"
                }
                size="sm"
                disabled={item.disabled || disabled}
                onClick={() => select(item)}
              >
                {item.icon}
                <span className={s.caption}>{item.label}</span>
              </Button>
            ))}
          </div>
        );
      })}
      <div
        data-moving={offset !== null}
        data-variant={variant}
        className={[w.line, w.panel, s.front].join(" ")}
        style={{ "--offset": x + "px" } as CSSProperties}
        onPointerDown={(e) => {
          preventClick.current = false;
          if (
            disabled ||
            e.button !== 0 ||
            !e.isPrimary ||
            (e.target as Element).closest("button,input,a,textarea,select")
          )
            return;
          drag.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            start,
            moving: false,
            dir: getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1,
          };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id !== e.pointerId || e.buttons === 0) return;
          const dx = (e.clientX - d.x) * d.dir;
          if (!d.moving) {
            if (Math.abs(e.clientY - d.y) > Math.abs(dx)) {
              clear();
              return;
            }
            if (Math.abs(dx) < 5) return;
            d.moving = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          const width = e.currentTarget.clientWidth - 38;
          move(
            Math.max(
              -Math.min(width, distance(trailing) + (trailing.length ? 18 : 0)),
              Math.min(
                width,
                distance(leading) + (leading.length ? 18 : 0),
                d.start + dx,
              ),
            ),
          );
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (d?.id !== e.pointerId) return;
          clear();
          if (!d.moving) return;
          preventClick.current = true;
          const x = d.start + (e.clientX - d.x) * d.dir,
            items = x > 0 ? leading : trailing;
          if (
            fullSwipe &&
            Math.abs(x) > e.currentTarget.clientWidth * 0.72 &&
            items[0] &&
            !items[0].disabled
          ) {
            select(items[0]);
            return;
          }
          reveal(
            items.length && Math.abs(x) > Math.min(distance(items) * 0.45, 54)
              ? x > 0
                ? "leading"
                : "trailing"
              : null,
          );
        }}
        onLostPointerCapture={(e) => {
          // A touch on nested content transfers its implicit capture to us.
          if (e.target === e.currentTarget && e.pointerId === drag.current?.id)
            clear();
        }}
        onPointerCancel={(e) => {
          if (e.pointerId === drag.current?.id) clear();
        }}
        onClickCapture={(e) => {
          if (preventClick.current && e.detail) {
            preventClick.current = false;
            e.preventDefault();
            e.stopPropagation();
          } else if (side) {
            reveal(null);
            e.stopPropagation();
            e.preventDefault();
          }
        }}
      >
        <SmoothFace />
        <div className={w.copy}>{children}</div>
        <DropdownMenu
          size={size}
          align="end"
          items={[...leading, ...trailing].map((a) => ({
            id: a.id,
            label: a.label,
            icon: a.icon,
            disabled: a.disabled,
            danger: a.tone === "danger",
            onSelect: () => {
              reveal(null);
              a.onSelect();
            },
          }))}
        >
          <Button
            ref={button}
            variant="ghost"
            className={w.action}
            iconOnly
            disabled={disabled || (!leading.length && !trailing.length)}
            aria-label={"Actions for " + label}
          >
            <HugeiconsIcon icon={MoreHorizontalIcon} />
          </Button>
        </DropdownMenu>
      </div>
    </div>
  );
}
