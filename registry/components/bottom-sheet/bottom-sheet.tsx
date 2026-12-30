"use client";
import { ButtonBase } from "../../primitives/button/button";
import { Tooltip } from "../../primitives/tooltip/tooltip";
import "../../foundation/tokens.css";
import { useRef, useState } from "react";
import { type ControlSize } from "../../foundation/field";
import s from "./bottom-sheet.module.css";
import { Dialog, type DialogProps } from "../../primitives/dialog/dialog";
export { DialogClose as BottomSheetClose } from "../../primitives/dialog/dialog";
export type BottomSheetProps = Omit<DialogProps, "side" | "flush" | "size"> & {
  size?: ControlSize;
  variant?: "inset" | "flush";
  fitContent?: boolean;
  detents?: readonly number[];
  detent?: number;
  defaultDetent?: number;
  onDetentChange?: (index: number) => void;
  dismissible?: boolean;
  handleLabel?: string;
  draggable?: boolean;
};
export function sheetStops(values: readonly number[]) {
  const stops = Array.from(
    new Set(values.filter((x) => Number.isFinite(x) && x > 0 && x <= 1)),
  ).sort((a, b) => a - b);
  return stops.length ? stops : [0.45, 0.9];
}
export function BottomSheet({
  size = "md",
  variant = "inset",
  detents,
  fitContent = detents === undefined,
  detent,
  defaultDetent = 0,
  onDetentChange,
  dismissible = true,
  draggable = true,
  handleLabel = "Sheet height",
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  backdropClassName,
  style,
  children,
  onEscapeKeyDown,
  onInteractOutside,
  showClose = dismissible,
  ...props
}: BottomSheetProps) {
  const stops = sheetStops(detents ?? [0.45, 0.9]),
    [index, select] = useState(defaultDetent),
    [shown, set] = useState(defaultOpen),
    [height, resize] = useState<number | null>(null);
  const drag = useRef<{
      y: number;
      start: number;
      id: number;
      vh: number;
      ceiling: number;
    } | null>(null),
    current = Math.max(
      0,
      Math.min(stops.length - 1, Math.round(detent ?? index)),
    ),
    fraction = stops[current]!,
    heightLabel = Math.round(fraction * 100) + "%";
  function snap(i: number) {
    const next = Math.max(0, Math.min(stops.length - 1, i));
    if (next !== current) {
      select(next);
      onDetentChange?.(next);
    }
  }
  function toggle(next: boolean) {
    drag.current = null;
    resize(null);
    set(next);
    onOpenChange?.(next);
  }
  return (
    <Dialog
      {...props}
      open={open ?? shown}
      onOpenChange={toggle}
      showClose={showClose}
      size={size}
      side="bottom"
      flush={variant === "flush"}
      data-handle={draggable}
      data-moving={height !== null}
      className={[s.sheet, className].join(" ")}
      backdropClassName={[s.backdrop, backdropClassName]
        .filter(Boolean)
        .join(" ")}
      style={{
        [fitContent ? "maxHeight" : "height"]:
          height === null
            ? `min(${fraction * 100}dvh, 100dvh - ${variant === "flush" ? 0 : 24}px)`
            : height,
        ...style,
      }}
      onEscapeKeyDown={(e) => {
        onEscapeKeyDown?.(e);
        if (!dismissible) e.preventDefault();
      }}
      onInteractOutside={(e) => {
        onInteractOutside?.(e);
        if (!dismissible) e.preventDefault();
      }}
    >
      {draggable && (
        <Tooltip
          disabled={height !== null}
          content={heightLabel}
          // Radix sends Escape to the topmost layer. A height hint must
          // preserve the sheet's one-key dismissal and host cancellation.
          onEscapeKeyDown={(event) => {
            onEscapeKeyDown?.(event);
            if (dismissible && !event.defaultPrevented) toggle(false);
          }}
        >
          <ButtonBase
            className={s.grip}
            aria-label={handleLabel}
            aria-description={
              heightLabel +
              ". Drag or use arrow keys to resize. Press Enter to cycle."
            }
            onKeyDown={(e) => {
              const next = (
                {
                  ArrowUp: current + 1,
                  ArrowDown: current - 1,
                  Home: 0,
                  End: stops.length - 1,
                } as Record<string, number>
              )[e.key];
              if (next !== undefined) {
                e.preventDefault();
                snap(next);
              }
            }}
            onClick={(e) => {
              if (e.detail === 0) snap((current + 1) % stops.length);
            }}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              const vh = window.visualViewport?.height ?? window.innerHeight;
              const sheet =
                e.currentTarget.closest<HTMLElement>("[role=dialog]")!;
              const body = e.currentTarget.parentElement!;
              const start = sheet.getBoundingClientRect().height;
              // A content-sized stop can be much shorter than its viewport cap.
              // Compare drags with the actual reachable heights, including any scrollable body.
              const ceiling = fitContent
                ? (start + body.scrollHeight - body.clientHeight) / vh
                : 1;
              drag.current = {
                id: e.pointerId,
                start,
                ceiling,
                vh,
                y: e.clientY,
              };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (d?.id !== e.pointerId) return;
              resize(
                Math.max(
                  100,
                  Math.min(
                    d.vh * Math.min(d.ceiling, stops.at(-1)!),
                    d.start + d.y - e.clientY,
                  ),
                ),
              );
            }}
            onPointerUp={(e) => {
              const d = drag.current;
              if (d?.id !== e.pointerId) return;
              drag.current = null;
              resize(null);
              const delta = d.y - e.clientY,
                ratio = (d.start + delta) / d.vh;
              if (Math.abs(delta) < 4) {
                snap((current + 1) % stops.length);
                return;
              }
              if (
                dismissible &&
                ratio < Math.min(d.ceiling, stops[0]!) * 0.68
              ) {
                toggle(false);
                return;
              }
              snap(
                stops.reduce(
                  (best, x, i) =>
                    Math.abs(Math.min(x, d.ceiling) - ratio) <
                    Math.abs(Math.min(stops[best]!, d.ceiling) - ratio)
                      ? i
                      : best,
                  current,
                ),
              );
            }}
            onLostPointerCapture={() => {
              drag.current = null;
              resize(null);
            }}
          >
            <span />
          </ButtonBase>
        </Tooltip>
      )}
      {children}
    </Dialog>
  );
}
