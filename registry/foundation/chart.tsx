"use client";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ComponentPropsWithRef,
  type ReactNode,
  type PointerEvent,
} from "react";
import {
  chartColor,
  clamp,
  numberText,
  type ChartKey,
  type ChartPalette,
} from "./chart-geometry";
import type { ControlSize } from "./field";
import { SmoothFace } from "./smooth-face";
import "./tokens.css";
import s from "./chart.module.css";
import ui from "./surface.module.css";

export type ChartProps = Omit<
  ComponentPropsWithRef<"figure">,
  "children" | "onSelect" | "onChange" | "defaultValue"
> & {
  label: string;
  hideLabel?: boolean;
  description?: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  size?: ControlSize;
  width?: number | string;
  height?: number;
  variant?: "outline" | "plain" | "soft";
  formatValue?: (value: number) => string;
  palette?: ChartPalette;
  loading?: boolean;
  loadingLabel?: string;
  error?: ReactNode;
  emptyLabel?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  interactive?: boolean;
  legend?: boolean;
  legendPosition?: "top" | "bottom";
  legendMarker?: "dot" | "line" | "bar";
  tooltip?: boolean | "inline";
  hiddenKeys?: readonly string[];
  defaultHiddenKeys?: readonly string[];
  onHiddenKeysChange?: (keys: string[]) => void;
  activeIndex?: number | null;
  defaultActiveIndex?: number | null;
  onActiveChange?: (index: number | null) => void;
  renderTooltip?: (point: ChartPoint) => ReactNode;
};
export type ChartPoint = {
  label: string;
  values: readonly { label: string; value: string; color?: string }[];
  x: number;
  y: number;
  activate?: () => void;
};
export type ChartEntry = ChartKey & { color: string; summary?: string };
export type Plot = {
  width: number;
  height: number;
  size: ControlSize;
  active: number | null;
  highlight: string | null;
  visible: ChartEntry[];
  entries: ChartEntry[];
  format: (value: number) => string;
};
export type Drawing = {
  marks?: ReactNode;
  points?: ChartPoint[];
  /** Static data rows can be reused while the cursor moves. */
  rows?: ReactNode;
  height?: number;
  top?: ReactNode;
  bottom?: ReactNode;
  empty?: boolean;
  hit?: (x: number, y: number) => number | null;
  step?: (i: number, key: string) => number;
  escape?: () => void;
};
type FrameProps = ChartProps & {
  keys?: readonly (ChartKey & { summary?: string; dashed?: boolean })[];
  retainMutedPlot?: boolean;
  /** Keep dense calendars legible in a narrower viewport. */
  minPlotWidth?: number;
  draw: (plot: Plot) => Drawing;
};
export function chartSummary(point: ChartPoint) {
  return [
    point.label,
    ...point.values.map((v) => v.label + " " + v.value),
  ].join(", ");
}

export function ChartRows({
  points,
}: {
  points: readonly Pick<ChartPoint, "label" | "values">[];
}) {
  return (
    <tbody>
      {points.map((point, i) => (
        <tr key={i}>
          <th scope="row">{point.label}</th>
          <td>{point.values.map((v) => v.label + " " + v.value).join(", ")}</td>
        </tr>
      ))}
    </tbody>
  );
}

export function ChartFrame({
  label,
  hideLabel,
  description,
  header,
  footer,
  size = "md",
  width,
  height,
  variant = "outline",
  formatValue = numberText,
  palette,
  loading,
  loadingLabel = "Loading",
  error,
  emptyLabel = "No data available",
  onRetry,
  retryLabel = "Retry",
  interactive = true,
  legend = true,
  legendPosition = "bottom",
  legendMarker = "dot",
  tooltip = true,
  hiddenKeys,
  defaultHiddenKeys = [],
  onHiddenKeysChange,
  activeIndex,
  defaultActiveIndex = null,
  onActiveChange,
  renderTooltip,
  keys = [],
  retainMutedPlot = false,
  minPlotWidth = 0,
  draw,
  className,
  style,
  ...rest
}: FrameProps) {
  const [hidden, setHidden] = useState<readonly string[]>(defaultHiddenKeys);
  const muted = hiddenKeys ?? hidden;
  const [preview, setPreview] = useState<string | null>(null);
  const [local, setActive] = useState<number | null>(defaultActiveIndex);
  const [space, setSpace] = useState(280);
  const [entered, reveal] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const previousError = useRef(false);
  const instructions = useId();
  // A new intrinsic width can add a week. Measure before paint instead of
  // showing a scrollbar at the previous width until ResizeObserver runs.
  useLayoutEffect(() => {
    setSpace(Math.max(1, stage.current!.clientWidth));
  }, [width, minPlotWidth]);
  useLayoutEffect(() => {
    const node = stage.current!;
    const resize = () => setSpace(Math.max(1, node.clientWidth));
    const ro =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    ro?.observe(node);
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((events) => {
            if (events.some((e) => e.isIntersecting)) {
              reveal(true);
              io?.disconnect();
            }
          });
    io?.observe(node);
    return () => {
      ro?.disconnect();
      io?.disconnect();
    };
  }, []);
  useLayoutEffect(() => {
    if (previousError.current && !error && !loading) {
      previousError.current = false;
      if (document.activeElement === document.body)
        (plot.current?.tabIndex === 0 ? plot.current : stage.current)?.focus({
          preventScroll: true,
        });
    }
  }, [loading, error]);
  const entries = keys.map((item, i) => ({
    ...item,
    color: item.color ?? chartColor(i, palette),
  }));
  const visible = entries.filter((item) => !muted.includes(item.key));
  const allOff = !retainMutedPlot && entries.length > 0 && visible.length === 0;
  const active = activeIndex === undefined ? local : activeIndex;
  const baseHeight = Math.max(1, height ?? { sm: 128, md: 164, lg: 208 }[size]);
  const plotWidth = Math.max(space, minPlotWidth);
  const scrolling = plotWidth > space;
  const [offset, setOffset] = useState(0);
  const keyboard = useRef(false);
  const rail = useRef<HTMLInputElement>(null);
  const model = draw({
    width: plotWidth,
    height: baseHeight,
    size,
    active,
    highlight: preview,
    entries,
    visible,
    format: formatValue,
  });
  const h = Math.max(1, model.height ?? baseHeight);
  const points = model.points ?? [];
  const current = active === null ? undefined : points[active];
  const currentX = current?.x;
  useLayoutEffect(() => {
    const node = plot.current;
    if (!node || !scrolling || !rail.current) return;
    rail.current.valueAsNumber = node.scrollLeft;
    if (!keyboard.current || currentX == null) return;
    const inset = Math.min(space / 4, 24);
    const x = currentX - node.scrollLeft;
    if (x < inset) node.scrollLeft = currentX - inset;
    else if (x > space - inset) node.scrollLeft = currentX - space + inset;
    rail.current.valueAsNumber = node.scrollLeft;
    setOffset(node.scrollLeft);
  }, [scrolling, space, currentX, plotWidth]);
  const show = interactive && points.length > 0;
  const unavailable = !!(loading || error || model.empty || allOff);
  function activate(index: number | null) {
    const next =
      index === null || !points.length
        ? null
        : clamp(index, 0, points.length - 1);
    if (next === active) return;
    setActive(next);
    onActiveChange?.(next);
  }
  function track(e: PointerEvent<HTMLDivElement>) {
    if (!show || !e.isPrimary) return;
    keyboard.current = false;
    if (scrolling) setOffset(e.currentTarget.scrollLeft);
    const box = (
      scrolling ? e.currentTarget.querySelector("svg")! : e.currentTarget
    ).getBoundingClientRect();
    const x = ((e.clientX - box.left) * plotWidth) / (box.width || 1),
      y = ((e.clientY - box.top) * h) / (box.height || 1);
    if (model.hit) {
      activate(model.hit(x, y));
      return;
    }
    let distance = Infinity,
      id = 0;
    points.forEach((point, i) => {
      const next = Math.abs(point.x - x);
      if (next < distance) {
        distance = next;
        id = i;
      }
    });
    activate(id);
  }
  const keyRow = legend &&
    !loading &&
    !error &&
    (!model.empty || muted.length > 0) &&
    entries.length > 0 && (
      <div
        className={s.legend}
        data-marker={legendMarker}
        role="group"
        aria-label={label + " series"}
      >
        {entries.map((item) => {
          const enabled = !muted.includes(item.key);
          const content = (
            <>
              <i
                className={s.dot}
                data-dashed={item.dashed || undefined}
                aria-hidden
                style={{ color: item.color, backgroundColor: item.color }}
              />
              {item.label}
              {item.summary && <b>{item.summary}</b>}
            </>
          );
          return interactive ? (
            <button
              type="button"
              key={item.key}
              aria-pressed={enabled}
              className={[ui.action, s.legendItem].join(" ")}
              onFocus={() => setPreview(item.key)}
              onBlur={() => setPreview(null)}
              onPointerEnter={() => setPreview(item.key)}
              onPointerLeave={() => setPreview(null)}
              onClick={() => {
                const next = enabled
                  ? [...muted, item.key]
                  : muted.filter((k) => k !== item.key);
                setHidden(next);
                onHiddenKeysChange?.(next);
                activate(null);
                setPreview(null);
              }}
            >
              <SmoothFace radius={7} />
              {content}
            </button>
          ) : (
            <span key={item.key} className={s.legendItem}>
              {content}
            </span>
          );
        })}
      </div>
    );
  function readout(point: ChartPoint) {
    return (
      renderTooltip?.(point) ?? (
        <>
          <strong>{point.label}</strong>
          {point.values.map((v, i) => (
            <div className={s.row} key={i}>
              <span>
                {v.color && (
                  <i className={s.dot} style={{ backgroundColor: v.color }} />
                )}
                {v.label}
              </span>
              <b>{v.value}</b>
            </div>
          ))}
        </>
      )
    );
  }
  // With the inline readout, keep the latest observation visible at rest.
  const pinned = tooltip === "inline" && (current ?? points.at(-1));
  return (
    <figure
      {...rest}
      className={[ui.box, s.frame, className].filter(Boolean).join(" ")}
      style={{ width, ...style }}
      data-size={size}
      data-variant={variant}
      aria-label={label}
      aria-busy={!!loading}
    >
      <SmoothFace />
      {(!hideLabel || header || description) && (
        <figcaption className={s.caption}>
          <div className={s.row}>
            {!hideLabel && <strong>{label}</strong>}
            {header}
          </div>
          {description && <div className={s.muted}>{description}</div>}
        </figcaption>
      )}
      {legendPosition === "top" && keyRow}
      <div className={s.stage} ref={stage} tabIndex={-1} data-entered={entered}>
        {unavailable ? (
          <div
            className={s.state}
            style={{ minHeight: Math.max(h, 56) }}
            role={error ? "alert" : "status"}
          >
            {loading ? (
              <>
                <span className={s.loading} aria-hidden />
                {loadingLabel}
              </>
            ) : error ? (
              <>
                <span className={ui.error}>{error}</span>
                {onRetry && (
                  <button
                    type="button"
                    className={ui.action}
                    onClick={() => {
                      previousError.current = true;
                      onRetry();
                    }}
                  >
                    <SmoothFace radius={7} />
                    {retryLabel}
                  </button>
                )}
              </>
            ) : allOff ? (
              legendPosition === "top" ? (
                "Select a series above"
              ) : (
                "Select a series below"
              )
            ) : (
              emptyLabel
            )}
          </div>
        ) : (
          <>
            {model.top}
            {model.marks && (
              <div
                ref={plot}
                className={s.plot}
                data-scrollable={scrolling || undefined}
                style={
                  scrolling
                    ? {
                        overflowX: "auto",
                        touchAction: "auto",
                        direction: "ltr",
                        scrollbarWidth: "none",
                      }
                    : { height: h }
                }
                onScroll={
                  scrolling
                    ? (e) => {
                        if (rail.current)
                          rail.current.valueAsNumber =
                            e.currentTarget.scrollLeft;
                        if (!keyboard.current) activate(null);
                      }
                    : undefined
                }
                onWheel={
                  scrolling
                    ? () => {
                        keyboard.current = false;
                      }
                    : undefined
                }
                tabIndex={show ? 0 : undefined}
                role={show ? "slider" : undefined}
                aria-label={show ? label : undefined}
                aria-describedby={show ? instructions : undefined}
                aria-valuemin={show ? 1 : undefined}
                aria-valuemax={show ? points.length : undefined}
                aria-valuenow={show ? (current ? active! + 1 : 1) : undefined}
                aria-valuetext={
                  show ? chartSummary(current ?? points[0]!) : undefined
                }
                onPointerMove={track}
                onPointerDown={track}
                onPointerLeave={(e) => {
                  if (
                    e.pointerType === "mouse" &&
                    !e.currentTarget.matches(":focus-visible")
                  )
                    activate(null);
                }}
                onPointerCancel={() => activate(null)}
                onBlur={() => activate(null)}
                onFocus={(e) => {
                  keyboard.current = e.currentTarget.matches(":focus-visible");
                  if (keyboard.current && !current) activate(0);
                }}
                onClick={() => current?.activate?.()}
                onKeyDown={(event) => {
                  if (!show || event.defaultPrevented) return;
                  keyboard.current = true;
                  const key = event.key,
                    i = current ? active! : 0;
                  if (key === "Escape") {
                    activate(null);
                    model.escape?.();
                  } else if (key === "Enter" || key === " ") {
                    if (!current?.activate) return;
                    current.activate();
                  } else if (key === "Home") activate(0);
                  else if (key === "End") activate(points.length - 1);
                  else if (key === "PageUp" || key === "PageDown")
                    activate(i + (key === "PageUp" ? 10 : -10));
                  else if (
                    [
                      "ArrowLeft",
                      "ArrowRight",
                      "ArrowUp",
                      "ArrowDown",
                    ].includes(key)
                  ) {
                    activate(
                      model.step
                        ? model.step(i, key)
                        : i +
                            (key === "ArrowLeft" || key === "ArrowDown"
                              ? -1
                              : 1),
                    );
                  } else return;
                  event.preventDefault();
                }}
              >
                <svg
                  aria-hidden
                  className={s.graph}
                  viewBox={"0 0 " + plotWidth + " " + h}
                  width={scrolling ? plotWidth : "100%"}
                  height={h}
                  direction="ltr"
                  preserveAspectRatio="none"
                >
                  {model.marks}
                </svg>
                {show && tooltip === true && current && (
                  <div
                    className={s.follow}
                    style={{
                      left: scrolling
                        ? current.x
                        : clamp(current.x / space, 0, 1) * 100 + "%",
                      transform:
                        "translateX(" +
                        -100 *
                          clamp(
                            (current.x - (scrolling ? offset : 0)) / space,
                            0,
                            1,
                          ) +
                        "%)",
                      ...(current.y > h / 2 ? { top: 0 } : { bottom: 0 }),
                    }}
                  >
                    <div className={s.tip} role="tooltip">
                      <SmoothFace radius={8} />
                      {readout(current)}
                    </div>
                  </div>
                )}
              </div>
            )}
            {scrolling && model.marks && (
              <input
                ref={rail}
                type="range"
                min={0}
                max={Math.ceil(plotWidth - space)}
                defaultValue={0}
                className={s.rail}
                aria-label={"Scroll " + label}
                style={
                  {
                    "--thumb": Math.max(6, (space / plotWidth) * 100) + "%",
                  } as CSSProperties
                }
                onInput={(event) => {
                  keyboard.current = false;
                  if (plot.current)
                    plot.current.scrollLeft = event.currentTarget.valueAsNumber;
                }}
              />
            )}
            {model.bottom}
            {pinned && (
              <div className={s.inline} data-chart-readout="" aria-hidden>
                {readout(pinned)}
              </div>
            )}
            {show && (
              <span className={s.sr} id={instructions}>
                Use arrow keys to inspect values. Home and End jump to the first
                and last.{" "}
                {points.some((p) => p.activate) &&
                  "Enter selects. Escape returns."}
              </span>
            )}
            {!!points.length && (
              <table className={s.sr}>
                <caption>{label}</caption>
                {model.rows ?? <ChartRows points={points} />}
              </table>
            )}
          </>
        )}
      </div>
      {legendPosition === "bottom" && keyRow}
      {footer}
    </figure>
  );
}
