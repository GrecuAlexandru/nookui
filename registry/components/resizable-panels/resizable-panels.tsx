"use client";
import "../../foundation/tokens.css";
import {
  type ReactNode,
  type ComponentPropsWithRef,
  useRef,
  useState,
  useId,
} from "react";
import { type ControlSize } from "../../foundation/field";
import { SmoothFace } from "../../foundation/smooth-face";
import s from "./resizable-panels.module.css";
import smooth from "../../foundation/smooth.module.css";
import w from "../../foundation/workflow.module.css";
export type PanelSpec = {
  id: string;
  label: string;
  content: ReactNode;
  min?: number;
  max?: number;
  initial?: number;
  collapsible?: boolean;
};
export type ResizablePanelsProps = Omit<
  ComponentPropsWithRef<"div">,
  "onChange" | "defaultValue" | "children"
> & {
  panels: readonly PanelSpec[];
  value?: readonly number[];
  defaultValue?: readonly number[];
  onChange?: (sizes: number[]) => void;
  onCommit?: (sizes: readonly number[]) => void;
  orientation?: "horizontal" | "vertical";
  size?: ControlSize;
  disabled?: boolean;
  step?: number;
  variant?: "outline" | "soft" | "plain";
  label?: string;
};
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));
export function panelLayout(
  panels: readonly PanelSpec[],
  values?: readonly number[],
) {
  const count = panels.length;
  if (!count) return [];
  const raw = panels.map((p, i) => values?.[i] ?? p.initial ?? 100 / count),
    sum = raw.reduce((a, b) => a + b, 0);
  const low = panels.map((p, i) =>
      p.collapsible && raw[i] === 0 ? 0 : clamp(p.min ?? 10, 0, 100),
    ),
    high = panels.map((p, i) =>
      p.collapsible && raw[i] === 0 ? 0 : clamp(p.max ?? 100, low[i]!, 100),
    );
  if (
    low.reduce((a, b) => a + b, 0) > 100 ||
    high.reduce((a, b) => a + b, 0) < 100
  )
    return panels.map(() => 100 / count);
  const result = raw.map((v, i) =>
    clamp(sum > 0 ? (100 * v) / sum : 100 / count, low[i]!, high[i]!),
  );
  for (let i = 0; i < count; i++) {
    const diff = 100 - result.reduce((a, b) => a + b, 0);
    if (Math.abs(diff) < 1e-6) break;
    const eligible = result.filter((x, j) =>
      diff > 0 ? x < high[j]! : x > low[j]!,
    ).length;
    result.forEach((v, j) => {
      result[j] = clamp(v + diff / eligible, low[j]!, high[j]!);
    });
  }
  return result;
}
export function resizePair(
  panels: readonly PanelSpec[],
  sizes: readonly number[],
  index: number,
  target: number,
) {
  const result = [...sizes],
    left = panels[index]!,
    right = panels[index + 1]!,
    total = sizes[index]! + sizes[index + 1]!;
  const min = Math.max(left.min ?? 10, total - (right.max ?? 100)),
    max = Math.min(left.max ?? 100, total - (right.min ?? 10));
  let next = min <= max ? clamp(target, min, max) : sizes[index]!;
  if (left.collapsible && target < min * 0.5 && total <= (right.max ?? 100))
    next = 0;
  else if (
    right.collapsible &&
    target > total - (total - max) * 0.5 &&
    total <= (left.max ?? 100)
  )
    next = total;
  result[index] = next;
  result[index + 1] = total - next;
  return result;
}
export function ResizablePanels({
  panels,
  value,
  defaultValue,
  onChange,
  onCommit,
  orientation = "horizontal",
  size = "md",
  disabled,
  step = 2,
  variant = "outline",
  label = "Resizable panels",
  className,
  ...props
}: ResizablePanelsProps) {
  const [local, set] = useState(() => panelLayout(panels, defaultValue)),
    [active, mark] = useState<number | null>(null),
    base = useId(),
    vertical = orientation === "vertical",
    sizes = panelLayout(panels, value ?? local),
    drag = useRef<{
      id: number;
      start: number;
      scale: number;
      from: number[];
      last: number[];
    } | null>(null);
  function change(next: number[], commit = false) {
    set(next);
    onChange?.(next);
    if (commit) onCommit?.(next);
  }
  function finish(cancel = false) {
    const d = drag.current;
    if (!d) return;
    mark(null);
    drag.current = null;
    if (cancel) change(d.from);
    else onCommit?.(d.last);
  }
  function reset(i: number) {
    const original = panelLayout(panels, defaultValue);
    change(resizePair(panels, sizes, i, original[i]!), true);
  }
  return (
    <div
      {...props}
      aria-label={label}
      role="group"
      data-moving={active !== null}
      data-size={size}
      data-variant={variant}
      data-vertical={vertical}
      className={[w.root, s.root, className].join(" ")}
    >
      {panels.map((p, i) => {
        const before = panels[i - 1],
          at = sizes[i - 1] ?? 0,
          total = at + sizes[i]!;
        const min = before ? resizePair(panels, sizes, i - 1, 0)[i - 1]! : 0,
          max = before ? resizePair(panels, sizes, i - 1, total)[i - 1]! : 100;
        return (
          <div className={s.pair} key={p.id}>
            {before && (
              <div
                className={s.handle}
                role="separator"
                aria-controls={base + (i - 1)}
                aria-label={"Resize " + before.label + " and " + p.label}
                aria-valuemin={Math.round(min)}
                aria-valuemax={Math.round(max)}
                aria-valuenow={Math.round(at)}
                aria-valuetext={Math.round(at) + "%"}
                aria-orientation={vertical ? "horizontal" : "vertical"}
                aria-disabled={disabled}
                tabIndex={disabled ? -1 : 0}
                onPointerDown={(e) => {
                  if (disabled || !e.isPrimary || e.button !== 0) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const wrapper = e.currentTarget.parentElement!.parentElement!,
                    length = Array.from(
                      wrapper.querySelectorAll<HTMLElement>(
                        ":scope > div > [role=region]",
                      ),
                    ).reduce(
                      (a, node) =>
                        a + (vertical ? node.offsetHeight : node.offsetWidth),
                      0,
                    );
                  drag.current = {
                    id: e.pointerId,
                    start: vertical ? e.clientY : e.clientX,
                    scale:
                      (!vertical &&
                      getComputedStyle(wrapper).direction === "rtl"
                        ? -100
                        : 100) / Math.max(1, length),
                    from: sizes,
                    last: sizes,
                  };
                  mark(i);
                }}
                onPointerMove={(e) => {
                  const d = drag.current;
                  if (!d || d.id !== e.pointerId) return;
                  d.last = resizePair(
                    panels,
                    d.from,
                    i - 1,
                    d.from[i - 1]! +
                      ((vertical ? e.clientY : e.clientX) - d.start) * d.scale,
                  );
                  change(d.last);
                }}
                onPointerUp={() => finish()}
                onPointerCancel={() => finish(true)}
                onLostPointerCapture={() => finish(true)}
                onDoubleClick={() => {
                  if (!disabled) reset(i - 1);
                }}
                onKeyDown={(e) => {
                  if (disabled) return;
                  if (e.key === "Escape" && drag.current) {
                    e.preventDefault();
                    e.stopPropagation();
                    finish(true);
                    return;
                  }
                  const inc =
                    (vertical ||
                    getComputedStyle(e.currentTarget).direction !== "rtl"
                      ? 1
                      : -1) *
                    step *
                    (e.shiftKey ? 5 : 1);
                  let target: number;
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (
                      at === 0 ||
                      at === total ||
                      (!before.collapsible && !p.collapsible)
                    )
                      return reset(i - 1);
                    target = before.collapsible ? 0 : total;
                  } else if (e.key === "Home") target = 0;
                  else if (e.key === "End") target = total;
                  else if (e.key === (vertical ? "ArrowUp" : "ArrowLeft"))
                    target = at - inc;
                  else if (e.key === (vertical ? "ArrowDown" : "ArrowRight"))
                    target = at + inc;
                  else return;
                  e.preventDefault();
                  change(resizePair(panels, sizes, i - 1, target), true);
                }}
              />
            )}
            <div
              role="region"
              aria-label={p.label}
              inert={sizes[i] === 0}
              id={base + i}
              className={s.pane}
              style={{ flexGrow: sizes[i] }}
            >
              <SmoothFace />
              <div
                data-nook-scroll=""
                className={s.content + " " + smooth.clip}
              >
                {p.content}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
