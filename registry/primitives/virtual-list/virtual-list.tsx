"use client";
import { useScrollEdges } from "../../foundation/scroll-edges";
import {
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type ComponentPropsWithRef,
  type Ref,
} from "react";
import "../../foundation/tokens.css";
import { SmoothFace } from "../../foundation/smooth-face";
import type { ControlSize } from "../../foundation/field";
import ui from "../../foundation/surface.module.css";
import smooth from "../../foundation/smooth.module.css";
import s from "./virtual-list.module.css";
import { offsets, windowFor, indexAt } from "./model";

export type VirtualListHandle = {
  scrollToIndex: (index: number, align?: "start" | "center" | "end") => void;
};
export type VirtualListProps<T> = Omit<
  ComponentPropsWithRef<"div">,
  "children"
> & {
  label: string;
  fadeEdges?: boolean;
  items: readonly T[];
  itemKey: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => ReactNode;
  size?: ControlSize;
  variant?: "plain" | "outline" | "striped";
  height?: number;
  estimate?: number;
  overscan?: number;
  initialIndex?: number;
  apiRef?: Ref<VirtualListHandle>;
  loading?: boolean;
  emptyMessage?: ReactNode;
  error?: ReactNode;
  onRangeChange?: (start: number, endExclusive: number) => void;
};

export function VirtualList<T>({
  label,
  fadeEdges = true,
  items,
  itemKey,
  renderItem,
  size = "md",
  variant = "outline",
  ref,
  className,
  style,
  height = 228,
  estimate = size === "sm" ? 36 : size === "lg" ? 52 : 44,
  overscan = 3,
  initialIndex = 0,
  apiRef,
  onScroll,
  onFocus,
  onBlur,
  onKeyDown,
  loading,
  error,
  emptyMessage = "No items",
  onRangeChange,
  ...props
}: VirtualListProps<T>) {
  const [measurements, record] = useState<Map<string, number>>(() => new Map());
  const keys = useMemo(() => items.map(itemKey), [items, itemKey]);
  const starts = useMemo(
    () => offsets(keys, measurements, Math.max(1, estimate)),
    [keys, measurements, estimate],
  );
  const maxHeight = starts.at(-1)!;
  const [top, scroll] = useState(() => starts[initialIndex] ?? 0);
  const [focused, pin] = useState<string | null>(null);
  const [active, activate] = useState<number | null>(null);
  const pendingFocus = useRef<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current!, []);
  const initialized = useRef(false);
  const anchor = useRef<{ key: string; delta: number } | null>(null);
  const [start, end] = windowFor(
    starts,
    top,
    height,
    Math.max(0, Math.floor(overscan)),
  );
  const rows = Array.from({ length: end - start }, (_, i) => start + i);
  if (focused !== null) {
    const index = keys.indexOf(focused);
    if (index >= 0 && index < start) rows.unshift(index);
    else if (index >= end) rows.push(index);
  }
  const status = loading
    ? "Loading…"
    : error || (!items.length && emptyMessage);
  useScrollEdges(root, fadeEdges && !status);
  useImperativeHandle(
    apiRef,
    () => ({
      scrollToIndex(index, align = "start") {
        const row = Math.min(items.length - 1, Math.max(0, Math.floor(index)));
        if (root.current && starts[row] != null) {
          const space = height - (starts[row + 1]! - starts[row]!);
          root.current.scrollTop =
            starts[row]! -
            (align === "center" ? space * 0.5 : align === "end" ? space : 0);
        }
      },
    }),
    [height, items.length, starts],
  );
  useLayoutEffect(() => {
    const node = root.current;
    if (!node || status) return;
    if (!initialized.current) {
      node.scrollTop = starts[initialIndex] ?? 0;
      initialized.current = true;
    } else if (anchor.current) {
      const index = keys.indexOf(anchor.current.key);
      if (index !== -1) node.scrollTop = starts[index]! + anchor.current.delta;
      anchor.current = null;
    }
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      let next: Map<string, number> | undefined;
      for (const entry of entries) {
        const index = Number((entry.target as HTMLElement).dataset.row);
        const key = keys[index];
        const h =
          entry.borderBoxSize[0]?.blockSize ??
          entry.target.getBoundingClientRect().height;
        if (key === undefined || !h || measurements.get(key) === h) continue;
        next ??= new Map(measurements);
        next.set(key, h);
      }
      if (!next) return;
      // Preserve the first visible item's offset while overscan rows settle.
      const first = indexAt(starts, node.scrollTop);
      anchor.current = {
        key: keys[first]!,
        delta: node.scrollTop - starts[first]!,
      };
      record(next);
    });
    node
      .querySelectorAll(":scope > div > [data-row]")
      .forEach((row) => observer.observe(row, { box: "border-box" }));
    return () => observer.disconnect();
  }, [start, end, keys, starts, measurements, status, initialIndex, focused]);
  useLayoutEffect(() => {
    const index = pendingFocus.current;
    if (index === null) return;
    const row = root.current?.querySelector<HTMLElement>(
      '[data-row="' + index + '"]',
    );
    if (row) {
      pendingFocus.current = null;
      row.focus({ preventScroll: true });
    }
  }, [active, start, end]);
  useLayoutEffect(() => {
    if (!status) onRangeChange?.(start, end);
  }, [start, end, status, onRangeChange]);
  return (
    <div
      className={ui.box + " " + s.frame}
      data-size={size}
      data-variant={variant}
    >
      {variant !== "plain" && <SmoothFace />}
      <div
        data-nook-scroll=""
        {...props}
        className={[smooth.clip, smooth.edges, s.scroll, className]
          .filter(Boolean)
          .join(" ")}
        style={{ height: status ? "auto" : height, ...style }}
        ref={root}
        tabIndex={props.tabIndex ?? 0}
        role="list"
        aria-label={label}
        aria-busy={loading}

        onScroll={(e) => {
          scroll(e.currentTarget.scrollTop);
          onScroll?.(e);
        }}
        onFocus={(e) => {
          onFocus?.(e);
          const row = e.target.closest<HTMLElement>("[data-row]");
          if (row && e.currentTarget.contains(row))
            pin(keys[Number(row.dataset.row)] ?? null);
        }}
        onBlur={(e) => {
          onBlur?.(e);
          pin(null);
          if (!e.currentTarget.contains(e.relatedTarget)) activate(null);
        }}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (
            (e.target !== e.currentTarget &&
              !(e.target as HTMLElement).hasAttribute("data-row")) ||
            e.defaultPrevented ||
            status
          )
            return;
          const i = active ?? indexAt(starts, e.currentTarget.scrollTop);
          // Page by measured pixels. A wrapped or expanded row can fill most
          // of a page, so an estimate-based row count can skip visible items.
          const y = starts[i] ?? 0;
          const steps: Record<string, number> = {
            ArrowDown: i + 1,
            ArrowUp: i - 1,
            PageDown: Math.max(i + 1, indexAt(starts, y + height)),
            PageUp: Math.min(i - 1, indexAt(starts, y - height)),
            Home: 0,
            End: items.length - 1,
          };
          const next = steps[e.key];
          if (typeof next !== "number") return;
          e.preventDefault();
          const index = Math.max(0, Math.min(items.length - 1, next));
          pendingFocus.current = index;
          activate(index);
          const node = e.currentTarget;
          if (starts[index]! < node.scrollTop) node.scrollTop = starts[index]!;
          else if (starts[index + 1]! > node.scrollTop + height)
            node.scrollTop = starts[index + 1]! - height;
          scroll(node.scrollTop);
        }}
      >
        {status ? (
          <div role="listitem" className={s.status}>
            <div role={error ? "alert" : "status"} className={ui.enter}>
              {status}
            </div>
          </div>
        ) : (
          <div
            role="presentation"
            style={{ height: maxHeight }}
            className={s.spacer}
          >
            {rows.map((i) => (
              <div
                role="listitem"
                tabIndex={-1}
                key={keys[i]}
                data-row={i}
                data-active={active === i}
                data-stripe={i % 2 === 1}
                aria-setsize={items.length}
                aria-posinset={i + 1}
                className={s.row}
                style={{ top: starts[i] }}
              >
                {renderItem(items[i]!, i)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
