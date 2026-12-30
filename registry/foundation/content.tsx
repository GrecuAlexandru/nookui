"use client";
import {
  useState,
  useRef,
  useLayoutEffect,
  type ReactNode,
  type PointerEvent,
} from "react";
import { SmoothFace } from "./smooth-face";
import ui from "./surface.module.css";
import s from "./content.module.css";
import "./tokens.css";

export function useValue<T>(
  value: T | undefined,
  initial: T,
  onChange?: (value: T) => void,
) {
  const [local, set] = useState(initial);
  return [
    value === undefined ? local : value,
    (next: T) => {
      if (value === undefined) set(next);
      onChange?.(next);
    },
  ] as const;
}
// Only restore focus when a retry removed the focused action. A host or
// user who moved focus during loading keeps their own destination.
export function useRetryFocus(onRetry?: () => void) {
  const previous = useRef<Element | null>(null);
  function retry() {
    previous.current = document.activeElement;
    onRetry?.();
  }
  function focusOnRecovery(target: HTMLElement | null) {
    if (!target || !previous.current) return;
    if (
      !previous.current.isConnected &&
      target.ownerDocument.activeElement === target.ownerDocument.body
    )
      target.focus({ preventScroll: true });
    previous.current = null;
  }
  return { retry: onRetry ? retry : undefined, focusOnRecovery };
}

export type ContentState = {
  loading?: boolean;
  error?: ReactNode;
  onRetry?: () => void;
  emptyMessage?: ReactNode;
};
export function ContentNotice({
  loading,
  error,
  onRetry,
  emptyMessage = "Nothing here yet",
  retryRef,
}: ContentState & { retryRef?: React.Ref<HTMLButtonElement> }) {
  return (
    <div
      key={loading ? "busy" : error ? "error" : "empty"}
      className={s.notice}
      role={error && !loading ? "alert" : "status"}
    >
      {loading ? "Loading…" : error || emptyMessage}
      {!loading && error && onRetry ? (
        <button
          ref={retryRef}
          type="button"
          className={ui.action}
          onClick={onRetry}
        >
          <SmoothFace radius={7} />
          Retry
        </button>
      ) : null}
    </div>
  );
}

// Lock to the primary axis after a small slop. Leave scrolling and controls alone.
export function useSwipe(
  onSwipe: (direction: 1 | -1) => void,
  disabled = false,
  vertical = false,
) {
  const drag = useRef<{
    id: number;
    start: number;
    cross: number;
    at: number;
  } | null>(null);
  const [offset, set] = useState(0);
  const axis = (e: PointerEvent) => (vertical ? e.clientY : e.clientX);
  const cross = (e: PointerEvent) => (vertical ? e.clientX : e.clientY);
  const cancel = () => {
    drag.current = null;
    set(0);
  };
  return {
    offset,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLDivElement>) {
        if (
          disabled ||
          !e.isPrimary ||
          e.button !== 0 ||
          (e.target as Element).closest(
            "a,button,input,textarea,select,[contenteditable=true]",
          )
        )
          return;
        drag.current = {
          id: e.pointerId,
          start: axis(e),
          cross: cross(e),
          at: e.timeStamp,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove(e: PointerEvent<HTMLDivElement>) {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const delta = axis(e) - d.start;
        if (
          !offset &&
          Math.abs(cross(e) - d.cross) > Math.max(Math.abs(delta), 6)
        ) {
          cancel();
          return;
        }
        if (offset || Math.abs(delta) > 6) set(delta);
      },
      onPointerUp(e: PointerEvent<HTMLDivElement>) {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const distance = axis(e) - d.start,
          span = vertical
            ? e.currentTarget.clientHeight
            : e.currentTarget.clientWidth;
        cancel();
        if (
          Math.abs(distance) > Math.min(70, span * 0.22) ||
          (Math.abs(distance) > 14 &&
            Math.abs(distance) / (e.timeStamp - d.at) > 0.45)
        )
          onSwipe(distance > 0 ? 1 : -1);
      },
      onLostPointerCapture: cancel,
      onPointerCancel: cancel,
    },
  };
}

export function useLineLimit(lines?: number) {
  const body = useRef<HTMLDivElement>(null);
  const [heights, set] = useState<{ full: number; short: number }>();
  useLayoutEffect(() => {
    const el = body.current;
    if (!el || !lines) return;
    function measure() {
      if (!el) return;
      const full = el.offsetHeight,
        short = Math.ceil(
          Math.max(1, lines!) * parseFloat(getComputedStyle(el).lineHeight),
        );
      set((old) =>
        old?.full === full && old.short === short ? old : { full, short },
      );
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [lines]);
  return {
    body,
    heights: lines && heights && heights.full > heights.short ? heights : null,
  };
}
